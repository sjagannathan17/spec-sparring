import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { readinessScore, unresolvedBlockerCount } from "@/lib/score";
import { updateSpecSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

async function findSpecDetail(id: string) {
  return prisma.spec.findUnique({
    where: { id },
    include: {
      rounds: {
        orderBy: { createdAt: "asc" },
        include: {
          questions: {
            orderBy: { createdAt: "asc" },
            include: {
              persona: { select: { key: true, name: true, description: true } },
              answers: { orderBy: { createdAt: "asc" } }
            }
          }
        }
      }
    }
  });
}

export async function GET(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const spec = await findSpecDetail(id);
    if (!spec) {
      return jsonError("Spec not found", 404);
    }
    const questions = spec.rounds.flatMap((round) => round.questions);
    return jsonOk({
      spec,
      readiness: readinessScore(questions),
      unresolvedBlockers: unresolvedBlockerCount(questions)
    });
  } catch (error) {
    console.error("[GET /api/specs/:id]", error);
    return jsonError("Internal server error", 500);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const parsed = updateSpecSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }
    const data = parsed.data;
    if (Object.values(data).every((value) => value === undefined)) {
      return jsonError("No fields to update", 400);
    }
    const existing = await prisma.spec.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Spec not found", 404);
    }
    const spec = await prisma.spec.update({
      where: { id },
      data: { ...data, verdict: "PENDING", verdictReason: null }
    });
    return jsonOk({ spec });
  } catch (error) {
    console.error("[PATCH /api/specs/:id]", error);
    return jsonError("Internal server error", 500);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const existing = await prisma.spec.findUnique({ where: { id } });
    if (!existing) {
      return jsonError("Spec not found", 404);
    }
    await prisma.spec.delete({ where: { id } });
    return jsonOk({ success: true });
  } catch (error) {
    console.error("[DELETE /api/specs/:id]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
