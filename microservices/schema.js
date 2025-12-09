// schema.js
import {
  pgTable,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  decimal,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const organisations = pgTable("organisations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  plan: varchar("plan", { length: 50 }).default("basic"),
  paymentMode: varchar("payment_mode", { length: 20 }).default("postpaid"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  organisationId: integer("organisation_id").references(() => organisations.id),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).default("user"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const imageCollections = pgTable("image_collections", {
  id: serial("id").primaryKey(),
  organisationId: integer("organisation_id").references(() => organisations.id).notNull(),
  userId: integer("user_id").references(() => users.id),
  imageCount: integer("image_count").default(1),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const organisationBilling = pgTable('organisation_billing', {
  id: serial('id').primaryKey(),
  organisationId: integer('organisation_id').references(() => organisations.id).notNull().unique(),
  
  plan: varchar('plan', { length: 50 }).default('basic'),
  paymentMode: varchar('payment_mode', { length: 20 }).default('prepaid'),

  prepaidBalance: decimal('prepaid_balance', { precision: 10, scale: 2 }).default('0.00'),

  pricePerImage: decimal('price_per_image', { precision: 10, scale: 2 }).default('0.05'),

  // 🆕 new field:
  minimumBalance: decimal('minimum_balance', { precision: 10, scale: 2 }).default('0.00'),

  totalImagesThisMonth: integer('total_images_this_month').default(0),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 255 }),
  recurringStatus: varchar("recurring_status", { length: 50 }).default("inactive"), 


  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const walletTransactions = pgTable("wallet_transactions", {
  id: serial("id").primaryKey(),

  organisationId: integer("organisation_id")
    .references(() => organisations.id)
    .notNull(),

  type: varchar("type", { length: 20 }).notNull(), 
  // 'recharge' | 'image_deduction' | 'refund' | 'adjustment'

  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),

  balanceBefore: decimal("balance_before", { precision: 10, scale: 2 }).notNull(),
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }).notNull(),

  reference: varchar("reference", { length: 255 }), 
  // Stripe PI ID, Image ID, Admin note, etc.

  description: text("description"),

  createdAt: timestamp("created_at").defaultNow(),
});




export const organisationsRelations = relations(organisations, ({ many }) => ({
  users: many(users),
  imageCollections: many(imageCollections),
  billing: many(organisationBilling),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  organisation: one(organisations, {
    fields: [users.organisationId],
    references: [organisations.id],
  }),
  imageCollections: many(imageCollections),
}));

export const imageCollectionsRelations = relations(imageCollections, ({ one }) => ({
  organisation: one(organisations, {
    fields: [imageCollections.organisationId],
    references: [organisations.id],
  }),
  user: one(users, {
    fields: [imageCollections.userId],
    references: [users.id],
  }),
}));

export const organisationBillingRelations = relations(organisationBilling, ({ one }) => ({
  organisation: one(organisations, {
    fields: [organisationBilling.organisationId],
    references: [organisations.id],
  }),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  organisation: one(organisations, {
    fields: [walletTransactions.organisationId],
    references: [organisations.id],
  }),
}));

