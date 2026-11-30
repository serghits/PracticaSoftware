import {
  pgTable,
  uuid,
  varchar,
  numeric,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── MODELS ────────────────────────────────────────────────────────────────────
export const models = pgTable("models", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const modelsRelations = relations(models, ({ many }) => ({
  products: many(products),
  resources: many(resources),
}));

// ─── PRODUCTS ──────────────────────────────────────────────────────────────────
export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  modelId: uuid("model_id")
    .notNull()
    .references(() => models.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  profitPerUnit: numeric("profit_per_unit", {
    precision: 12,
    scale: 4,
  }).notNull(),
});

export const productsRelations = relations(products, ({ one, many }) => ({
  model: one(models, {
    fields: [products.modelId],
    references: [models.id],
  }),
  productResources: many(productResources),
}));

// ─── RESOURCES ─────────────────────────────────────────────────────────────────
export const resources = pgTable("resources", {
  id: uuid("id").defaultRandom().primaryKey(),
  modelId: uuid("model_id")
    .notNull()
    .references(() => models.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  unit: varchar("unit", { length: 50 }).notNull(),
  availableQuantity: numeric("available_quantity", {
    precision: 12,
    scale: 4,
  }).notNull(),
});

export const resourcesRelations = relations(resources, ({ one, many }) => ({
  model: one(models, {
    fields: [resources.modelId],
    references: [models.id],
  }),
  productResources: many(productResources),
}));

// ─── PRODUCT_RESOURCES (Tabla pivote) ──────────────────────────────────────────
export const productResources = pgTable(
  "product_resources",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => resources.id, { onDelete: "cascade" }),
    consumptionPerUnit: numeric("consumption_per_unit", {
      precision: 12,
      scale: 4,
    }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.productId, table.resourceId] })]
);

export const productResourcesRelations = relations(
  productResources,
  ({ one }) => ({
    product: one(products, {
      fields: [productResources.productId],
      references: [products.id],
    }),
    resource: one(resources, {
      fields: [productResources.resourceId],
      references: [resources.id],
    }),
  })
);

// ─── Type Exports ──────────────────────────────────────────────────────────────
export type Model = typeof models.$inferSelect;
export type NewModel = typeof models.$inferInsert;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type Resource = typeof resources.$inferSelect;
export type NewResource = typeof resources.$inferInsert;
export type ProductResource = typeof productResources.$inferSelect;
export type NewProductResource = typeof productResources.$inferInsert;
