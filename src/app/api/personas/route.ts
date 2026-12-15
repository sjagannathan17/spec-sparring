import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET() {
  try {
    const personas = await prisma.persona.findMany({
      orderBy: { key: "asc" },
      select: { key: true, name: true, description: true }
    });
    return jsonOk({ personas });
  } catch (error) {
    console.error("[GET /api/personas]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
