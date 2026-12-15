import type { Persona, Spec } from "@prisma/client";
import { buildMessages } from "./prompt";
import { parseAiJson, type AiQuestion } from "./parse";
import { mockQuestionsForPersona } from "./mock";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-4o-mini";
const OPENAI_TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2;

export function isMockMode(): boolean {
  return process.env.AI_MOCK === "1" || !process.env.OPENAI_API_KEY;
}

async function callOpenAi(persona: Persona, spec: Spec): Promise<AiQuestion[]> {
  const response = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: buildMessages(persona, spec),
      response_format: { type: "json_object" },
      temperature: 0.7
    }),
    signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS)
  });
  if (!response.ok) {
    throw new Error(`OpenAI responded with status ${response.status}`);
  }
  const data: unknown = await response.json();
  const content = (data as { choices?: { message?: { content?: unknown } }[] })?.choices?.[0]
    ?.message?.content;
  if (typeof content !== "string") {
    throw new Error("OpenAI returned no message content");
  }
  return parseAiJson(content);
}

export async function generatePersonaQuestions(
  persona: Persona,
  spec: Spec
): Promise<AiQuestion[]> {
  if (isMockMode()) {
    return mockQuestionsForPersona(persona.key, spec);
  }
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      return await callOpenAi(persona, spec);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
