import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import imagesRouter from "./routes/images.js";
import paymentsRouter from "./routes/payments.js";
import subscriptionRouter from "./routes/subscription.js";
import webhookRouter from "./routes/webhook.js";
import adminRouter from "./routes/admin.js";

import { authenticate, requireOwner } from "./middleware/auth.js";

const PORT = process.env.MAIN_PORT || 4000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});

const db = drizzle(pool);

const app = express();

// 1️⃣ Attach DB FIRST
app.use((req, res, next) => {
  req.db = db;
  next();
});

// 2️⃣ Webhook uses raw body → mount BEFORE json()
app.use(
  "/payments/webhook",
  webhookRouter
);

// 3️⃣ Now normal middleware
app.use(cors());
app.use(express.json());

// 4️⃣ Auth-protected routes
app.use("/images", authenticate, imagesRouter);
app.use("/payments", authenticate, paymentsRouter);
app.use("/subscription", authenticate, subscriptionRouter);
app.use("/admin", authenticate, requireOwner, adminRouter);

app.get("/", (req, res) => res.json({ msg: "Main service running" }));

app.listen(PORT, () => console.log(`Main service listening on ${PORT}`));
