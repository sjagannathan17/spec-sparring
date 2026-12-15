import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { answerSchema } from "@/lib/validation";

type Context = { params: Promise<{ questionId: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const { questionId } = await params;
    const parsed = answerSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    if (!question) {
      return jsonError("Question not found", 404);
    }
    const result = await prisma.$transaction(async (tx) => {
      const answer = await tx.answer.create({
        data: { questionId, text: parsed.data.text }
      });
      await tx.question.update({
        where: { id: questionId },
        data: { status: "ANSWERED" }
      });
      return answer;
    });
    return jsonOk({ answer: result, questionStatus: "ANSWERED" }, 201);
  } catch (error) {
    console.error("[POST /api/questions/:id/answers]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
