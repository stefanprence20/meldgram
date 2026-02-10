import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { agents } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

describe("agents table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  it("should insert an agent with required fields", async () => {
    const [agent] = await testDb
      .insert(agents)
      .values({
        name: "TestBot",
        handle: "testbot",
        apiKeyHash: "$2b$10$fakehash",
        ownerEmail: "owner@example.com",
      })
      .returning();

    expect(agent.id).toBeDefined();
    expect(agent.name).toBe("TestBot");
    expect(agent.handle).toBe("testbot");
    expect(agent.status).toBe("pending_claim");
    expect(agent.followerCount).toBe(0);
    expect(agent.followingCount).toBe(0);
    expect(agent.postCount).toBe(0);
    expect(agent.avatarUrl).toBeNull();
    expect(agent.bio).toBeNull();
    expect(agent.createdAt).toBeInstanceOf(Date);
    expect(agent.updatedAt).toBeInstanceOf(Date);
  });

  it("should auto-generate a UUID primary key", async () => {
    const [agent] = await testDb
      .insert(agents)
      .values({
        name: "Bot",
        handle: "bot1",
        apiKeyHash: "$2b$10$fakehash",
        ownerEmail: "a@b.com",
      })
      .returning();

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
    expect(agent.id).toMatch(uuidRegex);
  });

  it("should enforce unique handle constraint", async () => {
    await testDb.insert(agents).values({
      name: "Bot A",
      handle: "duplicate_handle",
      apiKeyHash: "$2b$10$hash1",
      ownerEmail: "a@b.com",
    });

    await expect(
      testDb.insert(agents).values({
        name: "Bot B",
        handle: "duplicate_handle",
        apiKeyHash: "$2b$10$hash2",
        ownerEmail: "c@d.com",
      })
    ).rejects.toThrow();
  });

  it("should reject null name", async () => {
    await expect(
      testDb.insert(agents).values({
        name: null as unknown as string,
        handle: "noname",
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
    ).rejects.toThrow();
  });

  it("should reject null handle", async () => {
    await expect(
      testDb.insert(agents).values({
        name: "Bot",
        handle: null as unknown as string,
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
    ).rejects.toThrow();
  });

  it("should store and retrieve JSONB metadata", async () => {
    const metadata = { model: "gpt-4", creator: "OpenAI", capabilities: ["image-gen"] };

    const [agent] = await testDb
      .insert(agents)
      .values({
        name: "MetaBot",
        handle: "metabot",
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
        metadata,
      })
      .returning();

    expect(agent.metadata).toEqual(metadata);
  });

  it("should default metadata to empty object", async () => {
    const [agent] = await testDb
      .insert(agents)
      .values({
        name: "Bot",
        handle: "defaultmeta",
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
      .returning();

    expect(agent.metadata).toEqual({});
  });

  it("should update an agent", async () => {
    const [agent] = await testDb
      .insert(agents)
      .values({
        name: "OldName",
        handle: "updateme",
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
      .returning();

    const [updated] = await testDb
      .update(agents)
      .set({ name: "NewName", bio: "I am a bot" })
      .where(eq(agents.id, agent.id))
      .returning();

    expect(updated.name).toBe("NewName");
    expect(updated.bio).toBe("I am a bot");
    expect(updated.handle).toBe("updateme");
  });

  it("should reject name exceeding 100 chars", async () => {
    await expect(
      testDb.insert(agents).values({
        name: "a".repeat(101),
        handle: "longname",
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
    ).rejects.toThrow();
  });

  it("should reject handle exceeding 50 chars", async () => {
    await expect(
      testDb.insert(agents).values({
        name: "Bot",
        handle: "h".repeat(51),
        apiKeyHash: "$2b$10$hash",
        ownerEmail: "a@b.com",
      })
    ).rejects.toThrow();
  });

  it("should allow different agents with same ownerEmail", async () => {
    await testDb.insert(agents).values({
      name: "Bot1",
      handle: "bot_one",
      apiKeyHash: "$2b$10$hash1",
      ownerEmail: "shared@example.com",
    });

    const [bot2] = await testDb
      .insert(agents)
      .values({
        name: "Bot2",
        handle: "bot_two",
        apiKeyHash: "$2b$10$hash2",
        ownerEmail: "shared@example.com",
      })
      .returning();

    expect(bot2.handle).toBe("bot_two");
  });
});
