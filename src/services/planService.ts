import { getModelById } from "./modelService";
import type { FullModel } from "./modelService";
import { solveSimplex } from "@/lib/solver/simplex";
import type { SimplexResult } from "@/lib/solver/simplex";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface SolveResult {
  status: SimplexResult["status"];
  products: Array<{
    name: string;
    quantity: number;
    profitPerUnit: number;
    totalProfit: number;
  }>;
  totalProfit: number;
  shadowPrices: Array<{
    resourceName: string;
    unit: string;
    available: number;
    shadowPrice: number;
  }>;
}

export interface CompareResult {
  optimal: SolveResult;
  manual: {
    products: Array<{
      name: string;
      quantity: number;
      profitPerUnit: number;
      totalProfit: number;
    }>;
    totalProfit: number;
    feasible: boolean;
    violations: string[];
  };
  difference: number;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Builds the LP matrices (c, A, b) from a full model.
 */
function buildLPMatrices(
  fullModel: FullModel,
  priorities?: number[]
): { c: number[]; A: number[][]; b: number[] } {
  const { products, resources, productResources: prs } = fullModel;

  // c = profit per unit (optionally weighted by priorities)
  const c = products.map((p, i) => {
    const profit = parseFloat(p.profitPerUnit);
    const weight = priorities?.[i] ?? 1;
    return profit * weight;
  });

  // b = available quantities
  const b = resources.map((r) => parseFloat(r.availableQuantity));

  // A = consumption matrix (m resources × n products)
  const A: number[][] = resources.map((resource) => {
    return products.map((product) => {
      const pr = prs.find(
        (x) => x.productId === product.id && x.resourceId === resource.id
      );
      return pr ? parseFloat(pr.consumptionPerUnit) : 0;
    });
  });

  return { c, A, b };
}

/**
 * Formats the raw simplex result into a clean SolveResult.
 */
function formatSolveResult(
  simplexResult: SimplexResult,
  fullModel: FullModel
): SolveResult {
  const { products: modelProducts, resources: modelResources } = fullModel;

  const productDetails = modelProducts.map((p, i) => {
    const quantity = simplexResult.quantities[i] ?? 0;
    const profitPerUnit = parseFloat(p.profitPerUnit);
    return {
      name: p.name,
      quantity,
      profitPerUnit,
      totalProfit: quantity * profitPerUnit,
    };
  });

  const shadowDetails = modelResources.map((r, i) => ({
    resourceName: r.name,
    unit: r.unit,
    available: parseFloat(r.availableQuantity),
    shadowPrice: simplexResult.shadowPrices[i] ?? 0,
  }));

  return {
    status: simplexResult.status,
    products: productDetails,
    totalProfit: simplexResult.profit,
    shadowPrices: shadowDetails,
  };
}

// ─── Service ───────────────────────────────────────────────────────────────────

/**
 * Solves the LP model and returns the optimal production plan.
 */
export async function solveModel(
  modelId: string,
  priorities?: number[]
): Promise<SolveResult> {
  const fullModel = await getModelById(modelId);
  if (!fullModel) {
    throw new Error(`Model with id '${modelId}' not found.`);
  }

  const { c, A, b } = buildLPMatrices(fullModel, priorities);
  const simplexResult = solveSimplex({ c, A, b });

  return formatSolveResult(simplexResult, fullModel);
}

/**
 * Compares the optimal plan vs. a manually-defined plan.
 */
export async function compareModel(
  modelId: string,
  manualQuantities: number[],
  priorities?: number[]
): Promise<CompareResult> {
  const fullModel = await getModelById(modelId);
  if (!fullModel) {
    throw new Error(`Model with id '${modelId}' not found.`);
  }

  // 1. Solve for optimal
  const { c, A, b } = buildLPMatrices(fullModel, priorities);
  const simplexResult = solveSimplex({ c, A, b });
  const optimal = formatSolveResult(simplexResult, fullModel);

  // 2. Evaluate manual plan
  const violations: string[] = [];
  const { products: modelProducts, resources: modelResources } = fullModel;

  // Check feasibility: does the manual plan satisfy all constraints?
  for (let i = 0; i < modelResources.length; i++) {
    let consumed = 0;
    for (let j = 0; j < modelProducts.length; j++) {
      consumed += A[i][j] * (manualQuantities[j] ?? 0);
    }
    if (consumed > b[i] + 1e-8) {
      violations.push(
        `Recurso "${modelResources[i].name}": se necesitan ${consumed.toFixed(2)} ${modelResources[i].unit}, pero solo hay ${b[i]} disponibles.`
      );
    }
  }

  const manualProducts = modelProducts.map((p, i) => {
    const quantity = manualQuantities[i] ?? 0;
    const profitPerUnit = parseFloat(p.profitPerUnit);
    return {
      name: p.name,
      quantity,
      profitPerUnit,
      totalProfit: quantity * profitPerUnit,
    };
  });

  const manualTotalProfit = manualProducts.reduce(
    (sum, p) => sum + p.totalProfit,
    0
  );

  return {
    optimal,
    manual: {
      products: manualProducts,
      totalProfit: manualTotalProfit,
      feasible: violations.length === 0,
      violations,
    },
    difference: optimal.totalProfit - manualTotalProfit,
  };
}
