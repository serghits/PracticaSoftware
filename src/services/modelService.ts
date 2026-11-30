import { db } from "@/lib/db/client";
import {
  models,
  products,
  resources,
  productResources,
} from "@/lib/db/schema";
import type {
  Model,
  Product,
  Resource,
  ProductResource,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { CreateModelInput } from "@/validators";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface FullModel {
  model: Model;
  products: Product[];
  resources: Resource[];
  productResources: ProductResource[];
}

// ─── Service ───────────────────────────────────────────────────────────────────

/**
 * Creates a complete model with its products, resources, and consumption matrix.
 * All inserts are done sequentially to maintain referential integrity.
 */
export async function createModel(input: CreateModelInput): Promise<FullModel> {
  // 1. Insert the model
  const [newModel] = await db
    .insert(models)
    .values({ name: input.name })
    .returning();

  if (!newModel) {
    throw new Error("Failed to create model.");
  }

  // 2. Insert products
  const productValues = input.products.map((p) => ({
    modelId: newModel.id,
    name: p.name,
    profitPerUnit: p.profitPerUnit.toString(),
  }));

  const insertedProducts = await db
    .insert(products)
    .values(productValues)
    .returning();

  // 3. Insert resources
  const resourceValues = input.resources.map((r) => ({
    modelId: newModel.id,
    name: r.name,
    unit: r.unit,
    availableQuantity: r.availableQuantity.toString(),
  }));

  const insertedResources = await db
    .insert(resources)
    .values(resourceValues)
    .returning();

  // 4. Insert product-resource relationships
  const prValues = input.consumptions.map((c) => {
    const product = insertedProducts[c.productIndex];
    const resource = insertedResources[c.resourceIndex];

    if (!product || !resource) {
      throw new Error(
        `Invalid consumption index: productIndex=${c.productIndex}, resourceIndex=${c.resourceIndex}`
      );
    }

    return {
      productId: product.id,
      resourceId: resource.id,
      consumptionPerUnit: c.consumptionPerUnit.toString(),
    };
  });

  const insertedPR = await db
    .insert(productResources)
    .values(prValues)
    .returning();

  return {
    model: newModel,
    products: insertedProducts,
    resources: insertedResources,
    productResources: insertedPR,
  };
}

/**
 * Retrieves a full model by ID, including all products, resources, and consumptions.
 */
export async function getModelById(
  modelId: string
): Promise<FullModel | null> {
  const [model] = await db
    .select()
    .from(models)
    .where(eq(models.id, modelId))
    .limit(1);

  if (!model) {
    return null;
  }

  const modelProducts = await db
    .select()
    .from(products)
    .where(eq(products.modelId, modelId));

  const modelResources = await db
    .select()
    .from(resources)
    .where(eq(resources.modelId, modelId));

  const modelPR = await db
    .select()
    .from(productResources)
    .where(
      eq(
        productResources.productId,
        // We get all PRs for products in this model
        // This requires a subquery or join approach
        // For simplicity, we'll fetch per-product and merge
        modelProducts[0]?.id ?? ""
      )
    );

  // Better approach: fetch all PRs for all products in this model
  const allPRs: ProductResource[] = [];
  for (const product of modelProducts) {
    const prs = await db
      .select()
      .from(productResources)
      .where(eq(productResources.productId, product.id));
    allPRs.push(...prs);
  }

  return {
    model,
    products: modelProducts,
    resources: modelResources,
    productResources: allPRs,
  };
}

/**
 * Lists all models (metadata only).
 */
export async function listModels(): Promise<Model[]> {
  return db.select().from(models);
}
