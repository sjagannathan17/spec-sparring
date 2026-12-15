import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { readinessScore, unresolvedBlockerCount } from "@/lib/score";
import { canBuild } from "@/lib/verdict";
import { verdictSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const parsed = verdictSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }

    const spec = await prisma.spec.findUnique({
      where: { id },
      include: { rounds: { include: { questions: { select: { severity: true, status: true } } } } }
    });
    if (!spec) {
      return jsonError("Spec not found", 404);
    }
    const questions = spec.rounds.flatMap((round) => round.questions);

    if (parsed.data.verdict === "Build") {
      const blockers = unresolvedBlockerCount(questions);
      if (!canBuild(questions)) {
        return jsonError(
          `Cannot mark as Build: ${blockers} Blocker question(s) are still open or deferred across all rounds. Resolve or answer them first.`,
          409
        );
      }
      const updated = await prisma.spec.update({
        where: { id },
        data: { verdict: "BUILD", verdictReason: null }
      });
      return jsonOk({
        spec: updated,
        readiness: readinessScore(questions),
        unresolvedBlockers: blockers
      });
    }

    const updated = await prisma.spec.update({
      where: { id },
      data: { verdict: "DONT_BUILD", verdictReason: parsed.data.reason ?? "" }
    });
    return jsonOk({ spec: updated });
  } catch (error) {
    console.error("[POST /api/specs/:id/verdict]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
