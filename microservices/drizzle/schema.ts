import { pgTable, foreignKey, pgEnum, serial, integer, text, timestamp, unique, varchar, numeric } from "drizzle-orm/pg-core"
  import { sql } from "drizzle-orm"

export const factorType = pgEnum("factor_type", ['phone', 'webauthn', 'totp'])
export const factorStatus = pgEnum("factor_status", ['verified', 'unverified'])
export const aalLevel = pgEnum("aal_level", ['aal3', 'aal2', 'aal1'])
export const codeChallengeMethod = pgEnum("code_challenge_method", ['plain', 's256'])
export const oneTimeTokenType = pgEnum("one_time_token_type", ['phone_change_token', 'email_change_token_current', 'email_change_token_new', 'recovery_token', 'reauthentication_token', 'confirmation_token'])
export const oauthRegistrationType = pgEnum("oauth_registration_type", ['manual', 'dynamic'])
export const oauthAuthorizationStatus = pgEnum("oauth_authorization_status", ['expired', 'denied', 'approved', 'pending'])
export const oauthResponseType = pgEnum("oauth_response_type", ['code'])
export const oauthClientType = pgEnum("oauth_client_type", ['confidential', 'public'])
export const equalityOp = pgEnum("equality_op", ['in', 'gte', 'gt', 'lte', 'lt', 'neq', 'eq'])
export const buckettype = pgEnum("buckettype", ['VECTOR', 'ANALYTICS', 'STANDARD'])
export const action = pgEnum("action", ['ERROR', 'TRUNCATE', 'DELETE', 'UPDATE', 'INSERT'])


export const imageCollections = pgTable("image_collections", {
	id: serial("id").primaryKey().notNull(),
	organisationId: integer("organisation_id").notNull().references(() => organisations.id),
	userId: integer("user_id").references(() => users.id),
	imageCount: integer("image_count").default(1),
	description: text("description"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
});

export const organisations = pgTable("organisations", {
	id: serial("id").primaryKey().notNull(),
	name: varchar("name", { length: 255 }).notNull(),
	email: varchar("email", { length: 255 }).notNull(),
	plan: varchar("plan", { length: 50 }).default('basic'::character varying),
	paymentMode: varchar("payment_mode", { length: 20 }).default('postpaid'::character varying),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
},
(table) => {
	return {
		organisationsEmailUnique: unique("organisations_email_unique").on(table.email),
	}
});

export const users = pgTable("users", {
	id: serial("id").primaryKey().notNull(),
	organisationId: integer("organisation_id").references(() => organisations.id),
	name: varchar("name", { length: 255 }).notNull(),
	email: varchar("email", { length: 255 }).notNull(),
	password: varchar("password", { length: 255 }).notNull(),
	role: varchar("role", { length: 50 }).default('user'::character varying),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
},
(table) => {
	return {
		usersEmailUnique: unique("users_email_unique").on(table.email),
	}
});

export const organisationBilling = pgTable("organisation_billing", {
	id: serial("id").primaryKey().notNull(),
	organisationId: integer("organisation_id").notNull().references(() => organisations.id),
	plan: varchar("plan", { length: 50 }).default('basic'::character varying),
	paymentMode: varchar("payment_mode", { length: 20 }).default('postpaid'::character varying),
	stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
	prepaidBalance: numeric("prepaid_balance", { precision: 10, scale:  2 }).default('0.00'),
	totalImagesThisMonth: integer("total_images_this_month").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
},
(table) => {
	return {
		organisationBillingOrganisationIdUnique: unique("organisation_billing_organisation_id_unique").on(table.organisationId),
	}
});