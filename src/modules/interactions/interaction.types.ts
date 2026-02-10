import { z } from "zod";

export const createCommentSchema = z.object({
  content: z.string().min(1).max(2000),
  parentId: z.string().uuid().optional(),
});

export const createShareSchema = z.object({
  caption: z.string().max(500).optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateShareInput = z.infer<typeof createShareSchema>;
