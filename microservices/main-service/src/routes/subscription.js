import express from "express";
import Stripe from "stripe";
import { organisationBilling } from "../../../schema.js";
import { eq } from "drizzle-orm";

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

router.post("/create-subscription", async (req, res) => {
  const db = req.db;
  const { organisationId, priceId, customerName, customerEmail } = req.body;

  try {
    const stripe = getStripe();

    const [billing] = await db
      .select()
      .from(organisationBilling)
      .where(eq(organisationBilling.organisationId, organisationId));

    let customerId = billing.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        name: customerName,
        email: customerEmail,

        // ✅ REQUIRED FOR INDIA
        address: {
          line1: "Billing Address",
          city: "Mumbai",
          state: "MH",
          postal_code: "400001",
          country: "IN"
        },

        metadata: { organisationId }
      });

      customerId = customer.id;

      await db.update(organisationBilling)
        .set({ stripeCustomerId: customerId })
        .where(eq(organisationBilling.organisationId, organisationId));
    }

    // ✅ INDIA-SAFE SETUP INTENT
    const setupIntent = await stripe.setupIntents.create({
      customer: customerId,
      payment_method_types: ["card"],
      usage: "off_session"
    });

    res.json({
      ok: true,
      clientSecret: setupIntent.client_secret,
      customerId,
      priceId
    });

  } catch (err) {
    console.error("SUBSCRIPTION SETUP ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});


router.post("/confirm-subscription", async (req, res) => {
  const db = req.db;
  const { organisationId, priceId, paymentMethodId, customerId } = req.body;

  try {
    const stripe = getStripe();

    // 1️⃣ Attach card
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId
    });

    // 2️⃣ Set default
    await stripe.customers.update(customerId, {
      invoice_settings: { default_payment_method: paymentMethodId }
    });

    // 3️⃣ Create subscription
    const subscription = await stripe.subscriptions.create({
      customer: customerId,
      items: [{ price: priceId }],
      payment_behavior: "default_incomplete",
      expand: ["latest_invoice.payment_intent"]
    });

    // 4️⃣ Save subscription in DB (PENDING)
    await db.update(organisationBilling)
      .set({
        stripeSubscriptionId: subscription.id,
        recurringStatus: "pending"
      })
      .where(eq(organisationBilling.organisationId, organisationId));

    // ✅ IMPORTANT: return first invoice payment intent
    const paymentIntent =
      subscription.latest_invoice.payment_intent;

    return res.json({
      ok: true,
      subscriptionId: subscription.id,
      clientSecret: paymentIntent.client_secret
    });

  } catch (err) {
    console.error("SUBSCRIPTION FINAL ERROR:", err);
    res.status(500).json({ error: err.message });
  }
});


export default router;
