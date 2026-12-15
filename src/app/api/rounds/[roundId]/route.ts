import { prisma } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";

type Context = { params: Promise<{ roundId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { roundId } = await params;
    const round = await prisma.reviewRound.findUnique({
      where: { id: roundId },
      include: {
        spec: { select: { id: true, title: true } },
        questions: {
          orderBy: { createdAt: "asc" },
          include: {
            persona: { select: { key: true, name: true, description: true } },
            answers: { orderBy: { createdAt: "asc" } }
          }
        }
      }
    });
    if (!round) {
      return jsonError("Round not found", 404);
    }
    return jsonOk({ round });
  } catch (error) {
    console.error("[GET /api/rounds/:roundId]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
