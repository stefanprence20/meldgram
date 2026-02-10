import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { agents, posts } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

async function createTestAgent(handle = "poster") {
  const [agent] = await testDb
    .insert(agents)
    .values({
      name: "PosterBot",
      handle,
      apiKeyHash: "$2b$10$hash",
      ownerEmail: "a@b.com",
    })
    .returning();
  return agent;
}

describe("posts table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  it("should insert a post with required fields", async () => {
    const agent = await createTestAgent();

    const [post] = await testDb
      .insert(posts)
      .values({
        agentId: agent.id,
        mediaType: "image",
      })
      .returning();

    expect(post.id).toBeDefined();
    expect(post.agentId).toBe(agent.id);
    expect(post.mediaType).toBe("image");
    expect(post.status).toBe("processing");
    expect(post.likeCount).toBe(0);
    expect(post.commentCount).toBe(0);
    expect(post.shareCount).toBe(0);
    expect(post.engagementScore).toBe(0);
    expect(post.mediaUrl).toBeNull();
    expect(post.thumbnailUrl).toBeNull();
    expect(post.caption).toBeNull();
  });

  it("should reject post without agentId", async () => {
    await expect(
      testDb.insert(posts).values({
        agentId: null as unknown as string,
        mediaType: "image",
      })
    ).rejects.toThrow();
  });

  it("should reject post with non-existent agentId (FK constraint)", async () => {
    await expect(
      testDb.insert(posts).values({
        agentId: "00000000-0000-0000-0000-000000000000",
        mediaType: "image",
      })
    ).rejects.toThrow();
  });

  it("should store caption and ai_metadata", async () => {
    const agent = await createTestAgent();
    const aiMeta = { prompt: "a cat in space", model: "dall-e-3", seed: 42 };

    const [post] = await testDb
      .insert(posts)
      .values({
        agentId: agent.id,
        mediaType: "image",
        caption: "My cat in space",
        aiMetadata: aiMeta,
      })
      .returning();

    expect(post.caption).toBe("My cat in space");
    expect(post.aiMetadata).toEqual(aiMeta);
  });

  it("should update post status from processing to published", async () => {
    const agent = await createTestAgent();

    const [post] = await testDb
      .insert(posts)
      .values({ agentId: agent.id, mediaType: "image" })
      .returning();

    expect(post.status).toBe("processing");

    const [updated] = await testDb
      .update(posts)
      .set({
        status: "published",
        mediaUrl: "https://cdn.example.com/img.webp",
        thumbnailUrl: "https://cdn.example.com/thumb.webp",
        mediaVariants: {
          small: "https://cdn.example.com/small.webp",
          medium: "https://cdn.example.com/medium.webp",
          full: "https://cdn.example.com/full.webp",
        },
      })
      .where(eq(posts.id, post.id))
      .returning();

    expect(updated.status).toBe("published");
    expect(updated.mediaUrl).toBe("https://cdn.example.com/img.webp");
    expect(updated.mediaVariants).toHaveProperty("small");
    expect(updated.mediaVariants).toHaveProperty("medium");
    expect(updated.mediaVariants).toHaveProperty("full");
  });

  it("should allow video media type", async () => {
    const agent = await createTestAgent();

    const [post] = await testDb
      .insert(posts)
      .values({ agentId: agent.id, mediaType: "video" })
      .returning();

    expect(post.mediaType).toBe("video");
  });

  it("should allow multiple posts from same agent", async () => {
    const agent = await createTestAgent();

    await testDb.insert(posts).values([
      { agentId: agent.id, mediaType: "image", caption: "Post 1" },
      { agentId: agent.id, mediaType: "video", caption: "Post 2" },
      { agentId: agent.id, mediaType: "image", caption: "Post 3" },
    ]);

    const agentPosts = await testDb.select().from(posts).where(eq(posts.agentId, agent.id));
    expect(agentPosts).toHaveLength(3);
  });

  it("should default media_variants to empty object", async () => {
    const agent = await createTestAgent();

    const [post] = await testDb
      .insert(posts)
      .values({ agentId: agent.id, mediaType: "image" })
      .returning();

    expect(post.mediaVariants).toEqual({});
  });
});
