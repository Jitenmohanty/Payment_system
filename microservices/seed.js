// seed.js
import dotenv from "dotenv";
dotenv.config();

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import { organisations, users, organisationBilling, imageCollections } from "./schema.js";
import { eq } from "drizzle-orm";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : false,
});

const db = drizzle(pool);

async function seed() {
  try {
    console.log("🌱 Seeding...");

    const existing = await db.select().from(organisations).where(eq(organisations.email, "demo@company.com"));

    if (existing.length > 0) {
      console.log("Demo org already exists");
      return;
    }

    const [org] = await db.insert(organisations).values({
      name: "Demo Company",
      email: "demo@company.com",
      plan: "professional",
      paymentMode: "postpaid",
    }).returning();

    const adminPassword = await bcrypt.hash("admin123", 10);
    const [admin] = await db.insert(users).values({
      organisationId: org.id,
      name: "Admin User",
      email: "admin@demo.com",
      password: adminPassword,
      role: "admin",
    }).returning();

    const userPassword = await bcrypt.hash("user123", 10);
    const [user] = await db.insert(users).values({
      organisationId: org.id,
      name: "Regular User",
      email: "user@demo.com",
      password: userPassword,
      role: "user",
    }).returning();

    await db.insert(organisationBilling).values({
      organisationId: org.id,
      plan: "professional",
      paymentMode: "postpaid",
      prepaidBalance: "100.00",
    });

    await db.insert(imageCollections).values([
      {
        organisationId: org.id,
        userId: admin.id,
        imageCount: 5,
        description: "Product recognition batch 1",
      },
    ]);

    console.log("✅ Seed done. Admin: admin@demo.com / admin123");
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

seed();
