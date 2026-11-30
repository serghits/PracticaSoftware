import { z } from "zod";

// ─── Shared sub-schemas ────────────────────────────────────────────────────────

const productInputSchema = z.object({
  name: z.string().min(1, "El nombre del producto es requerido."),
  profitPerUnit: z
    .number()
    .min(0, "La ganancia por unidad debe ser ≥ 0."),
});

const resourceInputSchema = z.object({
  name: z.string().min(1, "El nombre del recurso es requerido."),
  unit: z.string().min(1, "La unidad es requerida."),
  availableQuantity: z
    .number()
    .min(0, "La cantidad disponible debe ser ≥ 0."),
});

const consumptionInputSchema = z.object({
  /** Index of the product in the products array */
  productIndex: z.number().int().min(0),
  /** Index of the resource in the resources array */
  resourceIndex: z.number().int().min(0),
  /** Consumption per unit of product */
  consumptionPerUnit: z
    .number()
    .min(0, "El consumo por unidad debe ser ≥ 0."),
});

// ─── Create Model ──────────────────────────────────────────────────────────────

export const createModelSchema = z.object({
  name: z.string().min(1, "El nombre del modelo es requerido."),
  products: z
    .array(productInputSchema)
    .min(1, "Se requiere al menos un producto."),
  resources: z
    .array(resourceInputSchema)
    .min(1, "Se requiere al menos un recurso."),
  consumptions: z
    .array(consumptionInputSchema)
    .min(1, "Se requiere al menos una relación producto-recurso."),
});

export type CreateModelInput = z.infer<typeof createModelSchema>;

// ─── Solve Request ─────────────────────────────────────────────────────────────

export const solveRequestSchema = z.object({
  /** Optional: priority weights for each product (same order as products) */
  priorities: z.array(z.number().min(0)).optional(),
});

export type SolveRequestInput = z.infer<typeof solveRequestSchema>;

// ─── Compare Request ───────────────────────────────────────────────────────────

export const compareRequestSchema = z.object({
  /** Manual plan: quantities for each product (same order as products) */
  manualQuantities: z
    .array(z.number().min(0))
    .min(1, "Se requiere al menos una cantidad manual."),
  /** Optional: priority weights for products */
  priorities: z.array(z.number().min(0)).optional(),
});

export type CompareRequestInput = z.infer<typeof compareRequestSchema>;

// ─── API Error response ────────────────────────────────────────────────────────

export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: z.ZodIssue[];
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
