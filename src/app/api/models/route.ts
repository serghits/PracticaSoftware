import { NextRequest, NextResponse } from "next/server";
import { createModelSchema } from "@/validators";
import { createModel, listModels } from "@/services/modelService";
import type { ApiResponse } from "@/validators";
import type { FullModel } from "@/services/modelService";
import type { Model } from "@/lib/db/schema";

/**
 * GET /api/models — List all models.
 */
export async function GET(): Promise<NextResponse<ApiResponse<Model[]>>> {
  try {
    const allModels = await listModels();
    return NextResponse.json({ success: true, data: allModels });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Error desconocido.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/models — Create a complete model (products, resources, consumptions).
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<FullModel>>> {
  try {
    const body: unknown = await request.json();

    // Validate input with Zod
    const parsed = createModelSchema.safeParse(body);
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

    const result = await createModel(parsed.data);

    return NextResponse.json({ success: true, data: result }, { status: 201 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Error desconocido.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
