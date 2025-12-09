import express from "express";
import { organisations, organisationBilling } from "../../../schema.js";
import { eq } from "drizzle-orm";
import Stripe from "stripe";

const router = express.Router();

router.post("/organisation/create", async (req, res) => {
  const db = req.db;
  const {
    name,
    email,
    prepaidBalance = 0,
    pricePerImage = 1,
    minimumBalance = 0,
  } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }

  try {
    const existing = await db
      .select()
      .from(organisations)
      .where(eq(organisations.email, email));

    if (existing.length > 0) {
      return res.status(409).json({ error: "Organisation already exists" });
    }

    // Create organisation
    const [org] = await db
      .insert(organisations)
      .values({
        name,
        email,
        plan: "basic",
        paymentMode: "prepaid",
      })
      .returning();

    // Create billing with price per image
    const [billing] = await db.insert(organisationBilling).values({
      organisationId: org.id,
      plan: "basic",
      paymentMode: "prepaid",
      prepaidBalance: prepaidBalance.toFixed(2),
      pricePerImage: pricePerImage.toFixed(2),
      minimumBalance: minimumBalance.toFixed(2),
    });

    return res.json({
      ok: true,
      organisation: org,
      billing,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
