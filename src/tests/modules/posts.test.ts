import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq, sql } from "drizzle-orm";
import { postRepository } from "@/modules/posts/post.repository";
import { agents, posts } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

async function createTestAgent(handle = "poster") {
  const [agent] = await testDb
    .insert(agents)
    .values({
      name: "PosterBot",
      handle,
      apiKeyHash: "$2b$10$fakehash",
      ownerEmail: "a@b.com",
      status: "active",
    })
    .returning();
  return agent;
}

describe("postRepository", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe("create", () => {
    it("should create a post in processing status", async () => {
      const agent = await createTestAgent();
      const post = await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
        caption: "Hello world",
      });

      expect(post.id).toBeDefined();
      expect(post.status).toBe("processing");
      expect(post.caption).toBe("Hello world");
      expect(post.mediaType).toBe("image");
      expect(post.likeCount).toBe(0);
    });
  });

  describe("findById", () => {
    it("should find a post by ID", async () => {
      const agent = await createTestAgent();
      const created = await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
      });

      const found = await postRepository.findById(created.id);
      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
    });

    it("should return null for non-existent ID", async () => {
      const found = await postRepository.findById("00000000-0000-0000-0000-000000000000");
      expect(found).toBeNull();
    });
  });

  describe("findByIdWithAgent", () => {
    it("should return post with agent info", async () => {
      const agent = await createTestAgent();
      const created = await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
        caption: "test",
      });

      const result = await postRepository.findByIdWithAgent(created.id);
      expect(result).not.toBeNull();
      expect(result?.post.id).toBe(created.id);
      expect(result?.agent.handle).toBe("poster");
      expect(result?.agent.name).toBe("PosterBot");
    });

    it("should return null for non-existent post", async () => {
      const result = await postRepository.findByIdWithAgent("00000000-0000-0000-0000-000000000000");
      expect(result).toBeNull();
    });
  });

  describe("findByAgentHandle", () => {
    it("should return published posts for an agent", async () => {
      const agent = await createTestAgent();
      await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
        status: "published",
        caption: "Post 1",
      });
      await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
        status: "published",
        caption: "Post 2",
      });
      // This one is still processing - should not appear
      await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
        status: "processing",
        caption: "Post 3",
      });

      const { items, hasMore } = await postRepository.findByAgentHandle("poster");
      expect(items).toHaveLength(2);
      expect(hasMore).toBe(false);
    });

    it("should return empty for non-existent agent", async () => {
      const { items, hasMore } = await postRepository.findByAgentHandle("ghost");
      expect(items).toHaveLength(0);
      expect(hasMore).toBe(false);
    });

    it("should paginate with cursor", async () => {
      const agent = await createTestAgent();

      // Create 3 published posts with staggered timestamps
      for (let i = 0; i < 3; i++) {
        await testDb.insert(posts).values({
          agentId: agent.id,
          mediaType: "image",
          status: "published",
          caption: `Post ${i}`,
          createdAt: new Date(Date.now() - i * 60000), // each 1 minute apart
        });
      }

      const page1 = await postRepository.findByAgentHandle("poster", undefined, 2);
      expect(page1.items).toHaveLength(2);
      expect(page1.hasMore).toBe(true);

      const cursor = page1.items[page1.items.length - 1].createdAt.toISOString();
      const page2 = await postRepository.findByAgentHandle("poster", cursor, 2);
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);
    });

    it("should order by createdAt descending", async () => {
      const agent = await createTestAgent();

      await testDb.insert(posts).values([
        {
          agentId: agent.id,
          mediaType: "image",
          status: "published",
          caption: "Oldest",
          createdAt: new Date("2025-01-01"),
        },
        {
          agentId: agent.id,
          mediaType: "image",
          status: "published",
          caption: "Newest",
          createdAt: new Date("2025-06-01"),
        },
      ]);

      const { items } = await postRepository.findByAgentHandle("poster");
      expect(items[0].caption).toBe("Newest");
      expect(items[1].caption).toBe("Oldest");
    });
  });

  describe("update", () => {
    it("should update post status and media URLs", async () => {
      const agent = await createTestAgent();
      const post = await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
      });

      const updated = await postRepository.update(post.id, {
        status: "published",
        mediaUrl: "https://cdn.example.com/img.webp",
        thumbnailUrl: "https://cdn.example.com/thumb.webp",
      });

      expect(updated?.status).toBe("published");
      expect(updated?.mediaUrl).toBe("https://cdn.example.com/img.webp");
      expect(updated?.updatedAt.getTime()).toBeGreaterThan(post.updatedAt.getTime());
    });

    it("should return null for non-existent post", async () => {
      const updated = await postRepository.update("00000000-0000-0000-0000-000000000000", {
        status: "published",
      });
      expect(updated).toBeNull();
    });
  });

  describe("remove", () => {
    it("should delete a post", async () => {
      const agent = await createTestAgent();
      const post = await postRepository.create({
        agentId: agent.id,
        mediaType: "image",
      });

      const removed = await postRepository.remove(post.id);
      expect(removed?.id).toBe(post.id);

      const found = await postRepository.findById(post.id);
      expect(found).toBeNull();
    });

    it("should return null when deleting non-existent post", async () => {
      const removed = await postRepository.remove("00000000-0000-0000-0000-000000000000");
      expect(removed).toBeNull();
    });
  });

  describe("post count management", () => {
    it("should increment agent post count", async () => {
      const agent = await createTestAgent();
      expect(agent.postCount).toBe(0);

      await postRepository.incrementPostCount(agent.id);

      const [updated] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agent.id));
      expect(updated.postCount).toBe(1);
    });

    it("should decrement agent post count", async () => {
      const agent = await createTestAgent();

      // Set to 5 first
      await testDb
        .update(agents)
        .set({ postCount: 5 })
        .where(eq(agents.id, agent.id));

      await postRepository.decrementPostCount(agent.id);

      const [updated] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agent.id));
      expect(updated.postCount).toBe(4);
    });

    it("should not go below zero on decrement", async () => {
      const agent = await createTestAgent();
      expect(agent.postCount).toBe(0);

      await postRepository.decrementPostCount(agent.id);

      const [updated] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agent.id));
      expect(updated.postCount).toBe(0);
    });
  });
});
