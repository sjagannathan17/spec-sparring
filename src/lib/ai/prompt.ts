import type { Persona, Spec } from "@prisma/client";

export function buildMessages(persona: Persona, spec: Spec) {
  const specDigest = [
    `Title: ${spec.title}`,
    `Problem: ${spec.problem || "(not stated)"}`,
    `Target user: ${spec.targetUser || "(not stated)"}`,
    `Goals: ${spec.goals || "(not stated)"}`,
    `Full spec:`,
    spec.body
  ].join("\n");

  return [
    {
      role: "system" as const,
      content: `${persona.instructions}\n\nYou are reviewing the following product spec:\n${specDigest}`
    },
    {
      role: "user" as const,
      content: "Generate your questions for this spec now. Respond with ONLY the JSON object."
    }
  ];
}
