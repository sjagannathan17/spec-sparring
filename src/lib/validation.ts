import { z } from "zod";

export const createSpecSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  problem: z
    .string()
    .trim()
    .min(10, "Problem must be at least 10 characters"),
  targetUser: z
    .string()
    .trim()
    .min(10, "Target user must be at least 10 characters"),
  goals: z.string().trim().optional().default(""),
  body: z.string().trim().min(50, "Body must be at least 50 characters")
});

export const updateSpecSchema = z.object({
  title: z.string().trim().min(1, "Title is required").optional(),
  problem: z.string().trim().min(10, "Problem must be at least 10 characters").optional(),
  targetUser: z
    .string()
    .trim()
    .min(10, "Target user must be at least 10 characters")
    .optional(),
  goals: z.string().trim().optional(),
  body: z.string().trim().min(50, "Body must be at least 50 characters").optional()
});

export const startRoundSchema = z.object({
  personaKeys: z
    .array(z.string().trim().min(1, "Persona key must not be empty"))
    .min(1, "At least one persona is required")
});

export const answerSchema = z.object({
  text: z.string().trim().min(1, "Answer cannot be empty")
});

export const questionStatusSchema = z.object({
  status: z.enum(["Open", "Deferred"])
});

export const verdictSchema = z
  .object({
    verdict: z.enum(["Build", "Dont_Build"]),
    reason: z.string().trim().optional()
  })
  .superRefine((data, ctx) => {
    if (data.verdict === "Dont_Build" && !data.reason) {
      ctx.addIssue({
        code: "custom",
        message: "A reason is required for a Don't Build verdict",
        path: ["reason"]
      });
    }
  });

export type CreateSpecInput = z.infer<typeof createSpecSchema>;
export type UpdateSpecInput = z.infer<typeof updateSpecSchema>;
