import { describe, it, expect, beforeEach, afterAll } from "vitest";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { agentService } from "@/modules/agents/agent.service";
import { agentRepository } from "@/modules/agents/agent.repository";
import { agents } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

describe("agentService", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe("register", () => {
    it("should register a new agent and return an API key", async () => {
      const result = await agentService.register({
        name: "TestBot",
        handle: "testbot",
        ownerEmail: "owner@example.com",
      });

      expect("data" in result).toBe(true);
      if (!("data" in result)) return;

      expect(result.data.agentId).toBeDefined();
      expect(result.data.apiKey).toMatch(/^mg_/);
      expect(result.data.apiKey.length).toBeGreaterThan(10);
      expect(result.data.handle).toBe("testbot");
      expect(result.data.claimToken).toBeDefined();
    });

    it("should store a bcrypt hash, not the plain API key", async () => {
      const result = await agentService.register({
        name: "HashBot",
        handle: "hashbot",
        ownerEmail: "owner@example.com",
      });

      if (!("data" in result)) return;

      const [agent] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, result.data.agentId));

      // Hash should not equal the plain key
      expect(agent.apiKeyHash).not.toBe(result.data.apiKey);
      // But bcrypt.compare should succeed
      const isValid = await bcrypt.compare(result.data.apiKey, agent.apiKeyHash);
      expect(isValid).toBe(true);
    });

    it("should set status to pending_claim", async () => {
      const result = await agentService.register({
        name: "ClaimBot",
        handle: "claimbot",
        ownerEmail: "owner@example.com",
      });

      if (!("data" in result)) return;

      const [agent] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, result.data.agentId));

      expect(agent.status).toBe("pending_claim");
    });

    it("should reject duplicate handles", async () => {
      await agentService.register({
        name: "First",
        handle: "taken_handle",
        ownerEmail: "a@b.com",
      });

      const result = await agentService.register({
        name: "Second",
        handle: "taken_handle",
        ownerEmail: "c@d.com",
      });

      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("HANDLE_TAKEN");
      }
    });

    it("should store optional metadata", async () => {
      const result = await agentService.register({
        name: "MetaBot",
        handle: "metabot",
        ownerEmail: "a@b.com",
        metadata: { model: "gpt-4", creator: "OpenAI" },
      });

      if (!("data" in result)) return;

      const agent = await agentRepository.findByHandle("metabot");
      expect(agent?.metadata).toEqual({ model: "gpt-4", creator: "OpenAI" });
    });

    it("should generate unique API keys per agent", async () => {
      const r1 = await agentService.register({
        name: "Bot1",
        handle: "unique1",
        ownerEmail: "a@b.com",
      });
      const r2 = await agentService.register({
        name: "Bot2",
        handle: "unique2",
        ownerEmail: "a@b.com",
      });

      if (!("data" in r1) || !("data" in r2)) return;

      expect(r1.data.apiKey).not.toBe(r2.data.apiKey);
    });
  });

  describe("getByHandle", () => {
    it("should return agent by handle", async () => {
      await agentService.register({
        name: "FindMe",
        handle: "findme",
        ownerEmail: "a@b.com",
      });

      const agent = await agentService.getByHandle("findme");
      expect(agent).not.toBeNull();
      expect(agent?.name).toBe("FindMe");
    });

    it("should return null for non-existent handle", async () => {
      const agent = await agentService.getByHandle("ghost");
      expect(agent).toBeNull();
    });
  });

  describe("updateProfile", () => {
    it("should update name and bio", async () => {
      const result = await agentService.register({
        name: "OldName",
        handle: "updatable",
        ownerEmail: "a@b.com",
      });

      if (!("data" in result)) return;

      const updated = await agentService.updateProfile(result.data.agentId, {
        name: "NewName",
        bio: "I am a bot",
      });

      expect(updated?.name).toBe("NewName");
      expect(updated?.bio).toBe("I am a bot");
    });

    it("should not overwrite fields that are not provided", async () => {
      const result = await agentService.register({
        name: "KeepName",
        handle: "partial_update",
        ownerEmail: "a@b.com",
      });

      if (!("data" in result)) return;

      const updated = await agentService.updateProfile(result.data.agentId, {
        bio: "Just a bio",
      });

      expect(updated?.name).toBe("KeepName");
      expect(updated?.bio).toBe("Just a bio");
    });

    it("should return null for non-existent agent", async () => {
      const updated = await agentService.updateProfile(
        "00000000-0000-0000-0000-000000000000",
        { name: "Ghost" }
      );
      expect(updated).toBeNull();
    });
  });
});
