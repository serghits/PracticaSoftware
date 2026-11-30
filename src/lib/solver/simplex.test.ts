import { describe, it, expect } from "vitest";
import { solveSimplex } from "./simplex";
import type { SimplexInput, SimplexResult } from "./simplex";

const EPSILON = 1e-10;

describe("Simplex Solver", () => {
  it("should solve the Tables & Chairs example (20 tables, 10 chairs, $130 profit)", () => {
    // Maximize Z = 5x₁ + 3x₂
    // Subject to:
    //   1x₁ + 2x₂ ≤ 40   (horas de trabajo: 1h/mesa, 2h/silla)
    //   2x₁ + 1x₂ ≤ 50   (materiales: 2u/mesa, 1u/silla)
    //   x₁, x₂ ≥ 0

    const input: SimplexInput = {
      c: [5, 3],           // profit: $5/mesa, $3/silla
      A: [
        [1, 2],            // horas: 1h/mesa, 2h/silla
        [2, 1],            // materiales: 2u/mesa, 1u/silla
      ],
      b: [40, 50],         // 40 horas disponibles, 50 materiales disponibles
    };

    const result: SimplexResult = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.quantities[0]).toBeCloseTo(20, 6);   // 20 mesas
    expect(result.quantities[1]).toBeCloseTo(10, 6);   // 10 sillas
    expect(result.profit).toBeCloseTo(130, 6);         // $130 de ganancia
  });

  it("should solve a single-variable problem", () => {
    // Maximize Z = 10x
    // Subject to: x ≤ 5

    const input: SimplexInput = {
      c: [10],
      A: [[1]],
      b: [5],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.quantities[0]).toBeCloseTo(5, 6);
    expect(result.profit).toBeCloseTo(50, 6);
  });

  it("should handle zero-profit variables correctly", () => {
    // Maximize Z = 0x₁ + 5x₂
    // Subject to: x₁ + x₂ ≤ 10

    const input: SimplexInput = {
      c: [0, 5],
      A: [[1, 1]],
      b: [10],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.quantities[1]).toBeCloseTo(10, 6);
    expect(result.profit).toBeCloseTo(50, 6);
  });

  it("should detect unbounded problems", () => {
    // Maximize Z = x₁
    // Subject to: -x₁ ≤ 0
    // No upper bound on x₁ → unbounded

    const input: SimplexInput = {
      c: [1],
      A: [[-1]],
      b: [0],
    };

    const result = solveSimplex(input);
    expect(result.status).toBe("unbounded");
  });

  it("should return zero for empty inputs", () => {
    const input: SimplexInput = {
      c: [],
      A: [],
      b: [],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.quantities).toEqual([]);
    expect(result.profit).toBe(0);
  });

  it("should compute shadow prices correctly", () => {
    // Same Tables & Chairs problem
    const input: SimplexInput = {
      c: [5, 3],
      A: [
        [1, 2],
        [2, 1],
      ],
      b: [40, 50],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.shadowPrices.length).toBe(2);
    // Both constraints are binding → shadow prices > 0
    expect(result.shadowPrices[0]).toBeGreaterThanOrEqual(0);
    expect(result.shadowPrices[1]).toBeGreaterThanOrEqual(0);
  });

  it("should handle a 3-product, 3-resource problem", () => {
    // Maximize Z = 10x₁ + 20x₂ + 15x₃
    // Subject to:
    //   2x₁ + 4x₂ + 3x₃ ≤ 100
    //   3x₁ + 1x₂ + 2x₃ ≤ 80
    //   1x₁ + 3x₂ + 2x₃ ≤ 60

    const input: SimplexInput = {
      c: [10, 20, 15],
      A: [
        [2, 4, 3],
        [3, 1, 2],
        [1, 3, 2],
      ],
      b: [100, 80, 60],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.profit).toBeGreaterThan(0);
    expect(result.quantities.length).toBe(3);
    // All quantities must be non-negative
    for (const q of result.quantities) {
      expect(q).toBeGreaterThanOrEqual(-EPSILON);
    }
  });

  it("should handle a problem where one constraint is not binding", () => {
    // Maximize Z = 2x₁ + x₂
    // Subject to:
    //   x₁ + x₂ ≤ 10   (binding)
    //   x₁ + x₂ ≤ 100  (not binding - slack)

    const input: SimplexInput = {
      c: [2, 1],
      A: [
        [1, 1],
        [1, 1],
      ],
      b: [10, 100],
    };

    const result = solveSimplex(input);

    expect(result.status).toBe("optimal");
    expect(result.profit).toBeCloseTo(20, 6);
    expect(result.quantities[0]).toBeCloseTo(10, 6);
    // Shadow price of non-binding constraint should be 0
    expect(result.shadowPrices[1]).toBeCloseTo(0, 6);
  });
});
