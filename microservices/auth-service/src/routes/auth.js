import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { organisations, users, organisationBilling } from "../../../schema.js";
import { eq } from "drizzle-orm";

const router = express.Router();

// Register organisation + admin (simple)
router.post("/register", async (req, res) => {
  const db = req.db;
  const {
    orgName,
    orgEmail,
    adminName,
    adminEmail,
    adminPassword,
    pricePerImage = 1,
    minimumBalance = 10,
  } = req.body;

  if (!orgName || !orgEmail || !adminName || !adminEmail || !adminPassword) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    // 1) Prevent duplicate organisation email
    const existingOrg = await db.select().from(organisations)
      .where(eq(organisations.email, orgEmail));

    if (existingOrg.length > 0) {
      return res.status(409).json({ error: "Organisation already exists" });
    }

    // 2) Create organisation
    const [org] = await db.insert(organisations)
      .values({
        name: orgName,
        email: orgEmail,
        plan: "basic",
        paymentMode: "prepaid"
      })
      .returning();

    // 3) Create OWNER user
    const hashed = await bcrypt.hash(adminPassword, 10);

    const [owner] = await db.insert(users)
      .values({
        organisationId: org.id,
        name: adminName,
        email: adminEmail,
        password: hashed,
        role: "owner"
      })
      .returning();

    // 4) Create Billing
    await db.insert(organisationBilling).values({
      organisationId: org.id,
      prepaidBalance: "0.00",
      pricePerImage: pricePerImage.toFixed(2),
      minimumBalance: minimumBalance.toFixed(2),
      plan: "basic",
      paymentMode: "prepaid"
    });

    return res.json({
      ok: true,
      organisation: org,
      owner
    });

  } catch(err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});


// Login
router.post("/login", async (req, res) => {
  const db = req.db;
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: "Missing fields" });

  try {
    // find user
    const usersFound = await db.select().from(users)
      .where(eq(users.email, email));

    if (!usersFound.length)
      return res.status(401).json({ error: "Invalid login" });

    const user = usersFound[0];

    // verify password
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: "Invalid login" });

    // load billing
    const [billing] = await db.select().from(organisationBilling)
      .where(eq(organisationBilling.organisationId, user.organisationId));

    if (!billing) return res.status(500).json({
      error: "Organisation billing missing"
    });

    // strict prepaid check
    let forcePayment = false;

    if (billing.paymentMode === "prepaid") {
      const balance = Number(billing.prepaidBalance);
      const min = Number(billing.minimumBalance);

      if (balance < min) {
        forcePayment = true;
      }
    }

    // issue jwt
    const payload = {
      userId: user.id,
      organisationId: user.organisationId,
      role: user.role,
      email: user.email
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d"
    });

    return res.json({
      token,
      user: payload,
      billing: {
        prepaidBalance: billing.prepaidBalance,
        pricePerImage: billing.pricePerImage,
        minimumBalance: billing.minimumBalance,
        paymentMode: billing.paymentMode,
        forcePayment
      }
    });

  } catch(err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
});


export default router;
