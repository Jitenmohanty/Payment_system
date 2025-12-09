import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import authRoutes from "./routes/auth.js";
import { requireOwner } from "./middleware/authMiddleware.js";

const PORT = process.env.AUTH_PORT || 4001;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});

const db = drizzle(pool); // you can pass db to routers via closure

const app = express();
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  req.db = db;
  next();
});

app.use("/auth", authRoutes);


app.get("/", (req, res) => res.json({ msg: "Auth service running" }));

app.listen(PORT, () => {
  console.log(`Auth service running on port ${PORT}`);
});
