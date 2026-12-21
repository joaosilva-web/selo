import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  doublePrecision,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Cada lojista é um "tenant" do SaaS. Tudo abaixo dele carrega merchantId.
export const merchants = pgTable("merchants", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  color: text("color").notNull().default("#ff4f00"),
  logoUrl: text("logo_url"),
  stampsRequired: integer("stamps_required").notNull().default(10),
  rewardText: text("reward_text").notNull().default("Um item grátis"),
  // Página que o cliente abre pelo QR
  pageTitle: text("page_title"),
  pageDescription: text("page_description"),
  coverUrl: text("cover_url"),
  rules: text("rules"),
  instagram: text("instagram"),
  whatsapp: text("whatsapp"),
  address: text("address"),
  textColor: text("text_color", { enum: ["auto", "light", "dark"] }).notNull().default("auto"),
  logoStyle: text("logo_style", { enum: ["circle", "plain", "large"] }).notNull().default("circle"),
  requirePhone: boolean("require_phone").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Unidades físicas: viram merchantLocations (Google) e locations (Apple). Máximo 10.
export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    relevantText: text("relevant_text"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("locations_merchant_idx").on(t.merchantId)],
);

// Cliente final. O id é o serialNumber da Apple e o conteúdo do QR do passe.
export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    stamps: integer("stamps").notNull().default(0),
    totalStamps: integer("total_stamps").notNull().default(0),
    rewardsRedeemed: integer("rewards_redeemed").notNull().default(0),
    authToken: text("auth_token").notNull(),
    googleObjectCreated: boolean("google_object_created").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("customers_merchant_idx").on(t.merchantId)],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["stamp", "redeem"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_merchant_created_idx").on(t.merchantId, t.createdAt)],
);

// Aparelhos iOS que registraram um passe (web service da Apple Wallet).
export const appleRegistrations = pgTable(
  "apple_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deviceLibraryId: text("device_library_id").notNull(),
    pushToken: text("push_token").notNull(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("apple_reg_device_customer_idx").on(t.deviceLibraryId, t.customerId)],
);

export type Merchant = typeof merchants.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Location = typeof locations.$inferSelect;
