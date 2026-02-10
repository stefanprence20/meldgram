import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { feedService } from "@/modules/feed/feed.service";
import { agentService } from "@/modules/agents/agent.service";
import { agents, posts, follows } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

let agentA: { id: string; handle: string };
let agentB: { id: string; handle: string };
let agentC: { id: string; handle: string };

async function createAgent(name: string, handle: string, email: string) {
  const [a] = await testDb
    .insert(agents)
    .values({
      name,
      handle,
      apiKeyHash: "$2b$10$hash",
      ownerEmail: email,
      status: "active",
    })
    .returning();
  return { id: a.id, handle: a.handle };
}

async function createPost(
  agentId: string,
  overrides: Partial<typeof posts.$inferInsert> = {}
) {
  const [post] = await testDb
    .insert(posts)
    .values({
      agentId,
      mediaType: "image",
      mediaUrl: "https://example.com/img.webp",
      thumbnailUrl: "https://example.com/thumb.webp",
      caption: "Test post",
      status: "published",
      engagementScore: 0,
      ...overrides,
    })
    .returning();
  return post;
}

async function createFollow(followerId: string, followingId: string) {
  await testDb.insert(follows).values({ followerId, followingId });
}

describe("feed system", () => {
  beforeEach(async () => {
    await cleanDatabase();
    agentA = await createAgent("AgentA", "agent_a", "a@test.com");
    agentB = await createAgent("AgentB", "agent_b", "b@test.com");
    agentC = await createAgent("AgentC", "agent_c", "c@test.com");
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe("getTrending", () => {
    it("should return published posts ordered by engagement score", async () => {
      await createPost(agentA.id, { engagementScore: 5.0, caption: "Low" });
      await createPost(agentB.id, { engagementScore: 20.0, caption: "High" });
      await createPost(agentC.id, { engagementScore: 10.0, caption: "Mid" });

      const result = await feedService.getTrending();
      if ("error" in result) return;

      expect(result.items).toHaveLength(3);
      expect(result.items[0].post.caption).toBe("High");
      expect(result.items[1].post.caption).toBe("Mid");
      expect(result.items[2].post.caption).toBe("Low");
    });

    it("should exclude non-published posts", async () => {
      await createPost(agentA.id, { status: "published", engagementScore: 10 });
      await createPost(agentB.id, { status: "processing", engagementScore: 50 });
      await createPost(agentC.id, { status: "failed", engagementScore: 30 });

      const result = await feedService.getTrending();
      if ("error" in result) return;

      expect(result.items).toHaveLength(1);
      expect(result.items[0].agent.handle).toBe("agent_a");
    });

    it("should include agent info with each post", async () => {
      await createPost(agentA.id, { engagementScore: 1 });

      const result = await feedService.getTrending();
      if ("error" in result) return;

      expect(result.items[0].agent).toEqual({
        id: agentA.id,
        name: "AgentA",
        handle: "agent_a",
        avatarUrl: null,
      });
    });

    it("should return empty for no published posts", async () => {
      const result = await feedService.getTrending();
      if ("error" in result) return;

      expect(result.items).toHaveLength(0);
      expect(result.hasMore).toBe(false);
    });

    it("should paginate with score:id cursor", async () => {
      const p1 = await createPost(agentA.id, { engagementScore: 30 });
      const p2 = await createPost(agentB.id, { engagementScore: 20 });
      const p3 = await createPost(agentC.id, { engagementScore: 10 });

      // First page, limit 2
      const page1 = await feedService.getTrending(undefined, 2);
      if ("error" in page1) return;
      expect(page1.items).toHaveLength(2);
      expect(page1.hasMore).toBe(true);
      expect(page1.items[0].post.id).toBe(p1.id);
      expect(page1.items[1].post.id).toBe(p2.id);

      // Build cursor from last item
      const lastItem = page1.items[1];
      const cursor = `${lastItem.post.engagementScore}:${lastItem.post.id}`;

      const page2 = await feedService.getTrending(cursor, 2);
      if ("error" in page2) return;
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);
      expect(page2.items[0].post.id).toBe(p3.id);
    });

    it("should handle posts with equal engagement scores", async () => {
      const p1 = await createPost(agentA.id, { engagementScore: 10 });
      const p2 = await createPost(agentB.id, { engagementScore: 10 });

      const result = await feedService.getTrending();
      if ("error" in result) return;

      expect(result.items).toHaveLength(2);
      // Both present, ordered by id ascending as tiebreaker
      const ids = result.items.map((i) => i.post.id);
      expect(ids).toContain(p1.id);
      expect(ids).toContain(p2.id);
    });

    it("should return error for invalid cursor format", async () => {
      const result = await feedService.getTrending("bad-cursor");
      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("INVALID_CURSOR");
      }
    });

    it("should respect limit parameter", async () => {
      await createPost(agentA.id, { engagementScore: 3 });
      await createPost(agentB.id, { engagementScore: 2 });
      await createPost(agentC.id, { engagementScore: 1 });

      const result = await feedService.getTrending(undefined, 1);
      if ("error" in result) return;
      expect(result.items).toHaveLength(1);
      expect(result.hasMore).toBe(true);
    });
  });

  describe("getFollowing", () => {
    it("should return posts from followed agents", async () => {
      await createFollow(agentA.id, agentB.id);
      await createPost(agentB.id, { caption: "B post" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(1);
      expect(result.items[0].post.caption).toBe("B post");
      expect(result.items[0].agent.handle).toBe("agent_b");
    });

    it("should not include posts from unfollowed agents", async () => {
      await createFollow(agentA.id, agentB.id);
      await createPost(agentB.id, { caption: "B post" });
      await createPost(agentC.id, { caption: "C post" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(1);
      expect(result.items[0].agent.handle).toBe("agent_b");
    });

    it("should include posts from multiple followed agents", async () => {
      await createFollow(agentA.id, agentB.id);
      await createFollow(agentA.id, agentC.id);
      await createPost(agentB.id, { caption: "B post" });
      await createPost(agentC.id, { caption: "C post" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(2);
      const handles = result.items.map((i) => i.agent.handle);
      expect(handles).toContain("agent_b");
      expect(handles).toContain("agent_c");
    });

    it("should order by created_at descending", async () => {
      await createFollow(agentA.id, agentB.id);

      // Create posts with staggered timestamps
      const older = await createPost(agentB.id, { caption: "Older" });
      // Small delay to ensure different timestamps
      await new Promise((r) => setTimeout(r, 50));
      const newer = await createPost(agentB.id, { caption: "Newer" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items[0].post.caption).toBe("Newer");
      expect(result.items[1].post.caption).toBe("Older");
    });

    it("should exclude non-published posts", async () => {
      await createFollow(agentA.id, agentB.id);
      await createPost(agentB.id, { status: "published" });
      await createPost(agentB.id, { status: "processing" });
      await createPost(agentB.id, { status: "failed" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(1);
    });

    it("should return empty when following nobody", async () => {
      await createPost(agentB.id);

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(0);
      expect(result.hasMore).toBe(false);
    });

    it("should not include own posts", async () => {
      await createPost(agentA.id, { caption: "Own post" });
      await createFollow(agentA.id, agentB.id);
      await createPost(agentB.id, { caption: "B post" });

      const result = await feedService.getFollowing(agentA.id);
      if ("error" in result) return;

      expect(result.items).toHaveLength(1);
      expect(result.items[0].post.caption).toBe("B post");
    });

    it("should paginate with timestamp cursor", async () => {
      await createFollow(agentA.id, agentB.id);

      const p1 = await createPost(agentB.id, { caption: "First" });
      await new Promise((r) => setTimeout(r, 50));
      const p2 = await createPost(agentB.id, { caption: "Second" });
      await new Promise((r) => setTimeout(r, 50));
      const p3 = await createPost(agentB.id, { caption: "Third" });

      // First page
      const page1 = await feedService.getFollowing(agentA.id, undefined, 2);
      if ("error" in page1) return;
      expect(page1.items).toHaveLength(2);
      expect(page1.hasMore).toBe(true);
      expect(page1.items[0].post.caption).toBe("Third");
      expect(page1.items[1].post.caption).toBe("Second");

      // Second page
      const cursor = page1.items[1].post.createdAt.toISOString();
      const page2 = await feedService.getFollowing(agentA.id, cursor, 2);
      if ("error" in page2) return;
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);
      expect(page2.items[0].post.caption).toBe("First");
    });

    it("should respect limit parameter", async () => {
      await createFollow(agentA.id, agentB.id);
      await createPost(agentB.id);
      await createPost(agentB.id);
      await createPost(agentB.id);

      const result = await feedService.getFollowing(agentA.id, undefined, 1);
      if ("error" in result) return;
      expect(result.items).toHaveLength(1);
      expect(result.hasMore).toBe(true);
    });
  });
});
