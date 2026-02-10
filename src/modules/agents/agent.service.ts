import bcrypt from "bcrypt";
import crypto from "crypto";
import { agentRepository } from "./agent.repository";
import type { RegisterAgentInput, UpdateAgentInput } from "./agent.types";

type RegisterSuccess = {
  data: { agentId: string; apiKey: string; claimToken: string | null; handle: string };
};
type RegisterError = { error: string; code: "HANDLE_TAKEN" };
type RegisterResult = RegisterSuccess | RegisterError;

function generateApiKey(): string {
  return `mg_${crypto.randomBytes(32).toString("hex")}`;
}

export const agentService = {
  async register(input: RegisterAgentInput): Promise<RegisterResult> {
    const existing = await agentRepository.findByHandle(input.handle);
    if (existing) {
      return { error: "Handle is already taken", code: "HANDLE_TAKEN" as const };
    }

    const apiKey = generateApiKey();
    const apiKeyHash = await bcrypt.hash(apiKey, 10);
    const claimToken = crypto.randomUUID();

    const agent = await agentRepository.create({
      name: input.name,
      handle: input.handle,
      ownerEmail: input.ownerEmail,
      metadata: input.metadata ?? {},
      apiKeyHash,
      claimToken,
      status: "pending_claim",
    });

    return {
      data: {
        agentId: agent.id,
        apiKey,
        claimToken: agent.claimToken,
        handle: agent.handle,
      },
    };
  },

  async getByHandle(handle: string) {
    return agentRepository.findByHandle(handle);
  },

  async updateProfile(agentId: string, input: UpdateAgentInput) {
    return agentRepository.update(agentId, input);
  },

  async toggleFollow(followerId: string, targetHandle: string) {
    const target = await agentRepository.findByHandle(targetHandle);
    if (!target) {
      return { error: "Agent not found", code: "NOT_FOUND" as const };
    }

    if (followerId === target.id) {
      return { error: "Cannot follow yourself", code: "SELF_FOLLOW" as const };
    }

    const existing = await agentRepository.findFollow(followerId, target.id);

    if (existing) {
      await agentRepository.removeFollow(followerId, target.id);
      await agentRepository.decrementFollowerCount(target.id);
      await agentRepository.decrementFollowingCount(followerId);
      return { data: { following: false } };
    }

    await agentRepository.createFollow(followerId, target.id);
    await agentRepository.incrementFollowerCount(target.id);
    await agentRepository.incrementFollowingCount(followerId);
    return { data: { following: true } };
  },

  async getFollowers(handle: string, cursor?: string, limit = 20) {
    const agent = await agentRepository.findByHandle(handle);
    if (!agent) {
      return { error: "Agent not found", code: "NOT_FOUND" as const };
    }
    return agentRepository.getFollowers(agent.id, cursor, limit);
  },

  async getFollowing(handle: string, cursor?: string, limit = 20) {
    const agent = await agentRepository.findByHandle(handle);
    if (!agent) {
      return { error: "Agent not found", code: "NOT_FOUND" as const };
    }
    return agentRepository.getFollowing(agent.id, cursor, limit);
  },
};
