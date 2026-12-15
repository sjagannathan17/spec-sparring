import type { Persona } from "@prisma/client";
import { generatePersonaQuestions } from "@/lib/ai/client";
import type { AiQuestion } from "@/lib/ai/parse";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, parseJsonBody, zodErrorMessage } from "@/lib/http";
import { startRoundSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const { id } = await params;
    const parsed = startRoundSchema.safeParse(await parseJsonBody(request));
    if (!parsed.success) {
      return jsonError(zodErrorMessage(parsed.error), 400);
    }
    const personaKeys = [...new Set(parsed.data.personaKeys)];

    const spec = await prisma.spec.findUnique({ where: { id } });
    if (!spec) {
      return jsonError("Spec not found", 404);
    }
    const personas = await prisma.persona.findMany({ where: { key: { in: personaKeys } } });
    if (personas.length !== personaKeys.length) {
      const known = new Set(personas.map((persona) => persona.key));
      const missing = personaKeys.filter((key) => !known.has(key));
      return jsonError(`Unknown persona key(s): ${missing.join(", ")}`, 400);
    }

    const results = await Promise.allSettled(
      personas.map((persona) => generatePersonaQuestions(persona, spec))
    );
    const failures = results
      .map((result, index) => ({ result, persona: personas[index] }))
      .filter((entry): entry is { result: PromiseRejectedResult; persona: Persona } =>
        entry.result.status === "rejected"
      );
    if (failures.length > 0) {
      const names = failures.map((failure) => failure.persona.name).join(", ");
      const reason = failures[0].result.reason;
      const detail = reason instanceof Error ? reason.message : String(reason);
      console.error("[POST /api/specs/:id/rounds] AI failure:", detail);
      return jsonError(
        `AI review failed for persona(s): ${names}. Nothing was saved. (${detail})`,
        502
      );
    }

    const generated = personas.map((persona, index) => ({
      persona,
      questions: (results[index] as PromiseFulfilledResult<AiQuestion[]>).value
    }));

    const round = await prisma.$transaction(async (tx) => {
      const created = await tx.reviewRound.create({ data: { specId: spec.id } });
      await tx.question.createMany({
        data: generated.flatMap(({ persona, questions }) =>
          questions.map((question) => ({
            roundId: created.id,
            personaId: persona.id,
            text: question.text,
            severity: question.severity
          }))
        )
      });
      if (spec.verdict !== "PENDING") {
        await tx.spec.update({
          where: { id: spec.id },
          data: { verdict: "PENDING", verdictReason: null }
        });
      }
      return created;
    });

    const fullRound = await prisma.reviewRound.findUnique({
      where: { id: round.id },
      include: {
        questions: {
          orderBy: { createdAt: "asc" },
          include: { persona: { select: { key: true, name: true } } }
        }
      }
    });
    return jsonOk({ round: fullRound }, 201);
  } catch (error) {
    console.error("[POST /api/specs/:id/rounds]", error);
    return jsonError("Internal server error", 500);
  }
}

export const dynamic = "force-dynamic";
