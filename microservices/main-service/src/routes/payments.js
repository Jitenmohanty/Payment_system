import express from "express";
import Stripe from "stripe";
import { organisationBilling, walletTransactions } from "../../../schema.js";
import { eq, sql, desc } from "drizzle-orm";

const router = express.Router();

// Lazy instance
let stripeInstance = null;
function getStripe() {
  if (!stripeInstance) {
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2022-11-15",
    });
  }
  return stripeInstance;
}

// ==========================================
// TOP-UP PREPAID BALANCE  (INDIA COMPLIANT)
// ==========================================
router.post("/topup-prepaid", async (req, res) => {
  const db = req.db;
  const { organisationId, amount, customerName, customerEmail } = req.body;

  if (!organisationId || !amount || !customerName || !customerEmail) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const stripe = getStripe();
    const amountCents = Math.round(Number(amount) * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: "usd",

      description: `Prepaid top-up for org ${organisationId} - USD ${amount}`,

      automatic_payment_methods: { enabled: true },

      // Required for INDIA
      shipping: {
        name: customerName,
        address: {
          line1: "Billing Address",
          city: "Mumbai",
          postal_code: "400001",
          country: "IN",
        },
      },

      metadata: {
        organisationId: String(organisationId),
        amount: String(amount),
      },
    });

    return res.json({
      ok: true,
      client_secret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });

  } catch (err) {
    console.error("Stripe Error:", err);
    return res.status(500).json({ error: err.message });
  }
});


// ==========================================
// GET ORGANISATION BALANCE
// ==========================================
router.get("/balance/:organisationId", async (req, res) => {
  const db = req.db;
  const { organisationId } = req.params;

  try {
    const [billing] = await db
      .select()
      .from(organisationBilling)
      .where(eq(organisationBilling.organisationId, Number(organisationId)));

    if (!billing) {
      return res.status(404).json({ error: "Organisation not found" });
    }

    return res.json({
      organisationId: billing.organisationId,
      prepaidBalance: billing.prepaidBalance,
      pricePerImage: billing.pricePerImage,
      minimumBalance: billing.minimumBalance,
      totalImagesThisMonth: billing.totalImagesThisMonth,
    });
  } catch (err) {
    console.error("Balance API Error:", err);
    return res.status(500).json({ error: err.message });
  }
});


router.get("/last-recharge/:organisationId", async (req, res) => {
  const db = req.db;
  const { organisationId } = req.params;

  const [tx] = await db
    .select()
    .from(walletTransactions)
    .where(
      eq(walletTransactions.organisationId, Number(organisationId))
    )
    .orderBy(desc(walletTransactions.createdAt))
    .limit(1);

  if (!tx) return res.json({ lastRecharge: null });

  return res.json({
    lastRechargeAmount: tx.amount,
    lastBalanceAfter: tx.balanceAfter,
    reference: tx.reference,
    time: tx.createdAt,
  });
});

router.get("/wallet-history/:organisationId", async (req, res) => {
  const db = req.db;
  const { organisationId } = req.params;

  const history = await db
    .select()
    .from(walletTransactions)
    .where(eq(walletTransactions.organisationId, Number(organisationId)))
    .orderBy(desc(walletTransactions.createdAt));

  res.json(history);
});


export default router;
