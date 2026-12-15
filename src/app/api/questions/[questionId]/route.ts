import type { QuestionStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { questionStatusSchema } from "@/lib/validation";

type Context = { params: Promise<{ questionId: string }> };

const STATUS_MAP: Record<"Open" | "Deferred", QuestionStatus> = {
  Open: "OPEN",
  Deferred: "DEFERRED"
};

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { questionId } = await params;
    const parsed = questionStatusSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) {
      return jsonError("Question not found", 404);
    }
    if (parsed.data.status === "Deferred" && question.status === "ANSWERED") {
      return jsonError(
        "This question is already answered and cannot be deferred.",
        409
      );
    }
    const updated = await prisma.question.update({
      where: { id: questionId },
      data: { status: STATUS_MAP[parsed.data.status] }
    });
    return jsonOk({ question: updated });
  } catch (error) {
    console.error("[PATCH /api/questions/:id]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
