import express from "express";
import Stripe from "stripe";
import { organisationBilling, walletTransactions } from "../../../schema.js";

import { eq, sql } from "drizzle-orm";

const router = express.Router();

let stripeInstance = null;
function getStripe() {
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2022-11-15",
    });
  }
  return stripeInstance;
}

// webhook.js
router.post("/", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["stripe-signature"];
  const db = req.db;

  try {
    const stripe = getStripe();
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    console.log("✅ Webhook received:", event.type);

    // ✅ TOP-UP PAYMENT SUCCESS (PaymentIntent)
    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      const organisationId = paymentIntent.metadata.organisationId;
      const amountPaid = paymentIntent.amount / 100;

      console.log(`💰 Top-up success: Org ${organisationId}, Amount: ${amountPaid}`);

      if (organisationId) {
        const [billing] = await db
          .select()
          .from(organisationBilling)
          .where(eq(organisationBilling.organisationId, Number(organisationId)));

        if (billing) {
          const balanceBefore = parseFloat(billing.prepaidBalance || 0);
          const balanceAfter = balanceBefore + amountPaid;

          // Update balance
          await db.update(organisationBilling)
            .set({
              prepaidBalance: balanceAfter.toFixed(2),
              updatedAt: new Date(),
            })
            .where(eq(organisationBilling.organisationId, Number(organisationId)));

          // Record transaction
          await db.insert(walletTransactions).values({
            organisationId: Number(organisationId),
            type: "recharge",
            amount: amountPaid.toFixed(2),
            balanceBefore: balanceBefore.toFixed(2),
            balanceAfter: balanceAfter.toFixed(2),
            reference: paymentIntent.id,
            description: `Top-up via Stripe - ${paymentIntent.id}`,
          });

          console.log(`✅ Balance updated: ${balanceBefore} → ${balanceAfter}`);
        }
      }
    }

    // ✅ Recurring recharge success (Subscription)
    if (event.type === "invoice.payment_succeeded") {
      const invoice = event.data.object;
      const subscriptionId = invoice.subscription;
      const amountPaid = invoice.amount_paid / 100;

      console.log(`🔄 Subscription payment: ${subscriptionId}, Amount: ${amountPaid}`);

      const [billing] = await db
        .select()
        .from(organisationBilling)
        .where(eq(organisationBilling.stripeSubscriptionId, subscriptionId));

      if (billing) {
        const balanceBefore = parseFloat(billing.prepaidBalance || 0);
        const balanceAfter = balanceBefore + amountPaid;

        await db.update(organisationBilling)
          .set({
            prepaidBalance: balanceAfter.toFixed(2),
            recurringStatus: "active",
            updatedAt: new Date(),
          })
          .where(eq(organisationBilling.organisationId, billing.organisationId));

        // Record transaction
        await db.insert(walletTransactions).values({
          organisationId: billing.organisationId,
          type: "recharge",
          amount: amountPaid.toFixed(2),
          balanceBefore: balanceBefore.toFixed(2),
          balanceAfter: balanceAfter.toFixed(2),
          reference: subscriptionId,
          description: `Recurring subscription recharge - ${subscriptionId}`,
        });
      }
    }

    // ✅ Subscription cancelled
    if (event.type === "customer.subscription.deleted") {
      const subId = event.data.object.id;

      await db.update(organisationBilling)
        .set({ recurringStatus: "cancelled" })
        .where(eq(organisationBilling.stripeSubscriptionId, subId));

      console.log(`❌ Subscription cancelled: ${subId}`);
    }

    res.json({ received: true });

  } catch (err) {
    console.error("❌ Webhook Error:", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});



export default router;
