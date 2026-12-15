import { z } from "zod";

export const createSpecSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  problem: z.string().trim().optional().default(""),
  targetUser: z.string().trim().optional().default(""),
  goals: z.string().trim().optional().default(""),
  body: z.string().trim().min(50, "Body must be at least 50 characters")
});

export const updateSpecSchema = z.object({
  title: z.string().trim().min(1, "Title is required").optional(),
  problem: z.string().trim().optional(),
  targetUser: z.string().trim().optional(),
  goals: z.string().trim().optional(),
  body: z.string().trim().min(50, "Body must be at least 50 characters").optional()
});

export type CreateSpecInput = z.infer<typeof createSpecSchema>;
export type UpdateSpecInput = z.infer<typeof updateSpecSchema>;
