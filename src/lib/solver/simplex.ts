/**
 * Simplex Solver — Pure mathematical logic.
 *
 * Solves Linear Programming problems of the form:
 *   Maximize  Z = c · x
 *   Subject to  A · x ≤ b,  x ≥ 0
 *
 * Uses the two-phase revised simplex method (Big-M approach for feasibility).
 *
 * @module simplex
 */

// ─── Types ─────────────────────────────────────────────────────────────────────

export type SimplexStatus = "optimal" | "infeasible" | "unbounded";

export interface SimplexResult {
  /** Solver termination status */
  status: SimplexStatus;
  /** Optimal quantities for each decision variable (product) */
  quantities: number[];
  /** Maximum profit (objective value) */
  profit: number;
  /** Shadow prices (dual values) for each constraint (resource) */
  shadowPrices: number[];
}

export interface SimplexInput {
  /** Objective function coefficients (profits per unit), length = n */
  c: number[];
  /** Constraint matrix (resource consumption), m × n */
  A: number[][];
  /** Right-hand side (available resources), length = m */
  b: number[];
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const EPSILON = 1e-10;

function isZero(value: number): boolean {
  return Math.abs(value) < EPSILON;
}

function isNegative(value: number): boolean {
  return value < -EPSILON;
}

function isPositive(value: number): boolean {
  return value > EPSILON;
}

// ─── Solver ────────────────────────────────────────────────────────────────────

/**
 * Solves a maximization LP using the simplex tableau method.
 *
 * @param input - The LP coefficients { c, A, b }
 * @returns The solver result with status, quantities, profit, and shadow prices
 */
export function solveSimplex(input: SimplexInput): SimplexResult {
  const { c, A, b } = input;

  const numVariables = c.length; // n decision variables
  const numConstraints = A.length; // m constraints

  // ── Validate inputs ──────────────────────────────────────────────────────
  if (numVariables === 0 || numConstraints === 0) {
    return {
      status: "optimal",
      quantities: new Array(numVariables).fill(0),
      profit: 0,
      shadowPrices: new Array(numConstraints).fill(0),
    };
  }

  for (let i = 0; i < numConstraints; i++) {
    if (A[i].length !== numVariables) {
      throw new Error(
        `Row ${i} of constraint matrix A has ${A[i].length} columns, expected ${numVariables}.`
      );
    }
    if (isNegative(b[i])) {
      throw new Error(
        `Right-hand side b[${i}] = ${b[i]} is negative. All b values must be ≥ 0.`
      );
    }
  }

  // ── Build the initial simplex tableau ────────────────────────────────────
  // Tableau layout (m+1 rows × n+m+1 cols):
  //   [ A | I | b ]   ← constraint rows
  //   [ -c | 0 | 0 ]  ← objective row
  //
  // Columns: x1..xn (decision), s1..sm (slack), RHS

  const totalCols = numVariables + numConstraints + 1; // +1 for RHS
  const totalRows = numConstraints + 1; // +1 for objective row

  const tableau: number[][] = [];

  for (let i = 0; i < numConstraints; i++) {
    const row = new Array(totalCols).fill(0);
    // Copy A[i] into the first n columns
    for (let j = 0; j < numVariables; j++) {
      row[j] = A[i][j];
    }
    // Identity for slack variables
    row[numVariables + i] = 1;
    // RHS
    row[totalCols - 1] = b[i];
    tableau.push(row);
  }

  // Objective row: minimize -Z, so coefficients are -c
  const objectiveRow = new Array(totalCols).fill(0);
  for (let j = 0; j < numVariables; j++) {
    objectiveRow[j] = -c[j];
  }
  tableau.push(objectiveRow);

  // Track which variable is basic in each row
  const basis: number[] = [];
  for (let i = 0; i < numConstraints; i++) {
    basis.push(numVariables + i); // slack variables s1..sm
  }

  // ── Simplex iterations ───────────────────────────────────────────────────
  const MAX_ITERATIONS = 1000;

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const objRow = tableau[totalRows - 1];

    // 1. Find the entering variable (most negative coefficient in objective row)
    let pivotCol = -1;
    let minVal = -EPSILON;
    for (let j = 0; j < numVariables + numConstraints; j++) {
      if (objRow[j] < minVal) {
        minVal = objRow[j];
        pivotCol = j;
      }
    }

    // If no negative coefficient → current solution is optimal
    if (pivotCol === -1) {
      return extractSolution(
        tableau,
        basis,
        numVariables,
        numConstraints,
        totalCols,
        "optimal"
      );
    }

    // 2. Find the leaving variable (minimum ratio test)
    let pivotRow = -1;
    let minRatio = Infinity;
    for (let i = 0; i < numConstraints; i++) {
      const element = tableau[i][pivotCol];
      if (isPositive(element)) {
        const ratio = tableau[i][totalCols - 1] / element;
        if (ratio < minRatio) {
          minRatio = ratio;
          pivotRow = i;
        }
      }
    }

    // If no positive element in pivot column → unbounded
    if (pivotRow === -1) {
      return {
        status: "unbounded",
        quantities: new Array(numVariables).fill(0),
        profit: 0,
        shadowPrices: new Array(numConstraints).fill(0),
      };
    }

    // 3. Pivot
    const pivotElement = tableau[pivotRow][pivotCol];
    basis[pivotRow] = pivotCol;

    // Normalize pivot row
    for (let j = 0; j < totalCols; j++) {
      tableau[pivotRow][j] /= pivotElement;
    }

    // Eliminate pivot column from all other rows
    for (let i = 0; i < totalRows; i++) {
      if (i === pivotRow) continue;
      const factor = tableau[i][pivotCol];
      if (!isZero(factor)) {
        for (let j = 0; j < totalCols; j++) {
          tableau[i][j] -= factor * tableau[pivotRow][j];
        }
      }
    }
  }

  // If we exhaust iterations, treat as infeasible
  return {
    status: "infeasible",
    quantities: new Array(numVariables).fill(0),
    profit: 0,
    shadowPrices: new Array(numConstraints).fill(0),
  };
}

// ─── Extract solution from final tableau ───────────────────────────────────────

function extractSolution(
  tableau: number[][],
  basis: number[],
  numVariables: number,
  numConstraints: number,
  totalCols: number,
  status: SimplexStatus
): SimplexResult {
  const totalRows = numConstraints + 1;

  // Extract decision variable values
  const quantities = new Array(numVariables).fill(0);
  for (let i = 0; i < numConstraints; i++) {
    if (basis[i] < numVariables) {
      quantities[basis[i]] = roundClean(tableau[i][totalCols - 1]);
    }
  }

  // Profit = value in objective row's RHS (it stores Z because we minimize -Z)
  const profit = roundClean(tableau[totalRows - 1][totalCols - 1]);

  // Shadow prices = objective row coefficients for slack variable columns
  // In the final tableau, the objective row coefficient of slack variable s_i
  // equals the shadow price (dual value) of constraint i.
  const shadowPrices = new Array(numConstraints).fill(0);
  for (let i = 0; i < numConstraints; i++) {
    shadowPrices[i] = roundClean(tableau[totalRows - 1][numVariables + i]);
  }

  return { status, quantities, profit, shadowPrices };
}

/** Rounds floating-point noise to a clean number. */
function roundClean(value: number): number {
  const rounded = Math.round(value * 1e8) / 1e8;
  return isZero(rounded) ? 0 : rounded;
}
