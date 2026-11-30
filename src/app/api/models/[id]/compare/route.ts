import { NextRequest, NextResponse } from "next/server";
import { compareRequestSchema } from "@/validators";
import { compareModel } from "@/services/planService";
import type { ApiResponse } from "@/validators";
import type { CompareResult } from "@/services/planService";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/models/[id]/compare — Compare optimal vs manual plan.
 */
export async function POST(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse<ApiResponse<CompareResult>>> {
  try {
    const { id: modelId } = await context.params;
    const body: unknown = await request.json();

    const parsed = compareRequestSchema.safeParse(body);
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

    const result = await compareModel(
      modelId,
      parsed.data.manualQuantities,
      parsed.data.priorities
    );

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
