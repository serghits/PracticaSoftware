import { NextRequest, NextResponse } from "next/server";
import { solveRequestSchema } from "@/validators";
import { solveModel } from "@/services/planService";
import type { ApiResponse } from "@/validators";
import type { SolveResult } from "@/services/planService";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/models/[id]/solve — Solve the LP model for optimal production plan.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<SolveResult>>> {
  try {
    const { id: modelId } = await context.params;

    // Parse body (may be empty for simple solve)
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      // Empty body is acceptable — solve without priorities
    }

    const parsed = solveRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Datos de entrada inválidos.",
          details: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const result = await solveModel(modelId, parsed.data.priorities);

    if (result.status === "infeasible") {
      return NextResponse.json(
        { success: false, error: "El modelo no tiene solución factible." },
        { status: 422 }
      );
    }

    if (result.status === "unbounded") {
      return NextResponse.json(
        { success: false, error: "El modelo es no acotado (unbounded)." },
        { status: 422 }
      );
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Error desconocido.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
