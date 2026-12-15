import { z } from "zod";
import { zodErrorMessage } from "../http";

const severitySchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toUpperCase() : value),
  z.enum(["BLOCKER", "MAJOR", "MINOR"])
);

const rawQuestionSchema = z.object({
  text: z.string().trim().min(1, "question text must not be empty"),
  severity: severitySchema
});

const rawOutputSchema = z.object({
  questions: z
    .array(rawQuestionSchema)
    .min(2, "a persona must produce at least 2 questions")
    .max(4, "a persona must produce at most 4 questions")
});

export type AiQuestion = z.infer<typeof rawQuestionSchema>;

export class AiOutputError extends Error {}

function normalizeEnvelope(raw: unknown): unknown {
  if (Array.isArray(raw)) {
    return { questions: raw };
  }
  return raw;
}

export function parseAiQuestions(raw: unknown): AiQuestion[] {
  const result = rawOutputSchema.safeParse(normalizeEnvelope(raw));
  if (!result.success) {
    throw new AiOutputError(zodErrorMessage(result.error));
  }
  return result.data.questions;
}

export function parseAiJson(content: string): AiQuestion[] {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    throw new AiOutputError("AI response was not valid JSON");
  }
  return parseAiQuestions(raw);
}
