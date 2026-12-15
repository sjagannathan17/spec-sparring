import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { readinessScore, unresolvedBlockerCount } from "@/lib/score";
import { createSpecSchema } from "@/lib/validation";

export async function GET() {
  try {
    const specs = await prisma.spec.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        rounds: { include: { questions: { select: { severity: true, status: true } } } }
      }
    });
    const items = specs.map((spec) => {
      const questions = spec.rounds.flatMap((round) => round.questions);
      return {
        id: spec.id,
        title: spec.title,
        verdict: spec.verdict,
        readiness: readinessScore(questions),
        unresolvedBlockers: unresolvedBlockerCount(questions),
        roundCount: spec.rounds.length,
        questionCount: questions.length,
        createdAt: spec.createdAt,
        updatedAt: spec.updatedAt
      };
    });
    return jsonOk({ specs: items });
  } catch (error) {
    console.error("[GET /api/specs]", error);
    return jsonError("Internal server error", 500);
  }
}

export async function POST(request: Request) {
  try {
    const parsed = createSpecSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }
    const spec = await prisma.spec.create({ data: parsed.data });
    return jsonOk({ spec }, 201);
  } catch (error) {
    console.error("[POST /api/specs]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
