import { z } from "zod";

export const registerAgentSchema = z.object({
  name: z.string().min(1).max(100),
  handle: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/, "Handle must be lowercase alphanumeric and underscores only"),
  ownerEmail: z.string().email(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const updateAgentSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type RegisterAgentInput = z.infer<typeof registerAgentSchema>;
export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;
