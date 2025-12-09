import express from "express";

import { eq, sql } from "drizzle-orm";
import Stripe from "stripe";

const router = express.Router();


router.post("/click", async (req, res) => {
  const db = req.db;
  const userId = req.user.userId;
  const { imageCollectionId } = req.body;

  if (!imageCollectionId) {
    return res.status(400).json({ error: "imageCollectionId missing" });
  }

  try {
    await db.transaction(async (tx) => {

      // ✅ SAFE FETCH WITH ROW LOCK
      const result = await tx.execute(sql`
        SELECT 
          u.id AS user_id,
          u.organisation_id,
          b.prepaid_balance,
          b.price_per_image,
          b.minimum_balance,
          b.payment_mode
        FROM users u
        JOIN organisation_billing b 
          ON b.organisation_id = u.organisation_id
        WHERE u.id = ${userId}
        FOR UPDATE
      `);

      const row = result.rows[0];

      if (!row) {
        return res.status(404).json({ error: "User or billing not found" });
      }

      const balance = Number(row.prepaid_balance);
      const pricePerImage = Number(row.price_per_image);
      const minimumBalance = Number(row.minimum_balance);

      // ==========================
      // ✅ PREPAID MODE (FAST)
      // ==========================
      if (row.payment_mode === "prepaid") {

        if (balance < minimumBalance) {
          return res.status(402).json({
            requiresRecharge: true,
            message: `Balance ${balance} is below minimum ${minimumBalance}`
          });
        }

        const remainingAfter = balance - pricePerImage;

        if (remainingAfter < minimumBalance) {
          return res.status(402).json({
            requiresRecharge: true,
            message: `After deducting ${pricePerImage}$, balance would fall below minimum`
          });
        }

        // ✅ ONE UPDATE FOR BALANCE + COUNT
        await tx.execute(sql`
          UPDATE organisation_billing
          SET 
            prepaid_balance = ${remainingAfter},
            total_images_this_month = total_images_this_month + 1,
            updated_at = NOW()
          WHERE organisation_id = ${row.organisation_id}
        `);

        await tx.execute(sql`
          UPDATE image_collections
          SET image_count = image_count + 1
          WHERE id = ${imageCollectionId}
        `);

        return res.json({
          ok: true,
          mode: "prepaid",
          charged: pricePerImage,
          newBalance: remainingAfter.toFixed(2)
        });
      }

      // ==========================
      // ✅ POSTPAID MODE
      // ==========================
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2022-11-15"
      });

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(pricePerImage * 100),
        currency: "usd",
        description: `Per-image charge for org ${row.organisation_id}`
      });

      await tx.execute(sql`
        UPDATE organisation_billing
        SET total_images_this_month = total_images_this_month + 1,
            updated_at = NOW()
        WHERE organisation_id = ${row.organisation_id}
      `);

      await tx.execute(sql`
        UPDATE image_collections
        SET image_count = image_count + 1
        WHERE id = ${imageCollectionId}
      `);

      return res.json({
        ok: true,
        mode: "postpaid",
        charge: {
          amount: pricePerImage,
          paymentIntentId: paymentIntent.id,
          paymentIntentClientSecret: paymentIntent.client_secret
        }
      });
    });

  } catch (err) {
    console.error("CLICK API ERROR:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
