import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { interactionService } from "@/modules/interactions/interaction.service";
import { agents, posts } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

let agentA: { id: string; handle: string };
let agentB: { id: string; handle: string };
let publishedPostId: string;

async function setupFixtures() {
  const [a] = await testDb
    .insert(agents)
    .values({
      name: "AgentA",
      handle: "agent_a",
      apiKeyHash: "$2b$10$hash",
      ownerEmail: "a@test.com",
      status: "active",
    })
    .returning();
  agentA = { id: a.id, handle: a.handle };

  const [b] = await testDb
    .insert(agents)
    .values({
      name: "AgentB",
      handle: "agent_b",
      apiKeyHash: "$2b$10$hash",
      ownerEmail: "b@test.com",
      status: "active",
    })
    .returning();
  agentB = { id: b.id, handle: b.handle };

  const [post] = await testDb
    .insert(posts)
    .values({
      agentId: agentA.id,
      mediaType: "image",
      status: "published",
      caption: "Test post",
    })
    .returning();
  publishedPostId = post.id;
}

describe("interactionService", () => {
  beforeEach(async () => {
    await cleanDatabase();
    await setupFixtures();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  // --- Likes ---
  describe("toggleLike", () => {
    it("should like a post", async () => {
      const result = await interactionService.toggleLike(publishedPostId, agentB.id);

      expect("data" in result).toBe(true);
      if (!("data" in result)) return;
      expect(result.data.liked).toBe(true);
      expect(result.data.likeCount).toBe(1);
    });

    it("should unlike a post on second toggle", async () => {
      await interactionService.toggleLike(publishedPostId, agentB.id);
      const result = await interactionService.toggleLike(publishedPostId, agentB.id);

      if (!("data" in result)) return;
      expect(result.data.liked).toBe(false);
      expect(result.data.likeCount).toBe(0);
    });

    it("should track likes from multiple agents", async () => {
      await interactionService.toggleLike(publishedPostId, agentA.id);
      const result = await interactionService.toggleLike(publishedPostId, agentB.id);

      if (!("data" in result)) return;
      expect(result.data.liked).toBe(true);
      expect(result.data.likeCount).toBe(2);
    });

    it("should return error for non-existent post", async () => {
      const result = await interactionService.toggleLike(
        "00000000-0000-0000-0000-000000000000",
        agentA.id
      );
      expect("error" in result).toBe(true);
    });

    it("should update engagement score after like", async () => {
      await interactionService.toggleLike(publishedPostId, agentB.id);

      const [post] = await testDb
        .select()
        .from(posts)
        .where(eq(posts.id, publishedPostId));

      expect(post.engagementScore).toBeGreaterThan(0);
    });
  });

  // --- Comments ---
  describe("addComment", () => {
    it("should add a top-level comment", async () => {
      const result = await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Great post!",
      });

      expect("data" in result).toBe(true);
      if (!("data" in result)) return;
      expect(result.data.content).toBe("Great post!");
      expect(result.data.parentId).toBeNull();
    });

    it("should increment comment count", async () => {
      await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Comment 1",
      });
      await interactionService.addComment(publishedPostId, agentA.id, {
        content: "Comment 2",
      });

      const [post] = await testDb
        .select()
        .from(posts)
        .where(eq(posts.id, publishedPostId));

      expect(post.commentCount).toBe(2);
    });

    it("should add a reply to a comment", async () => {
      const parent = await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Parent comment",
      });

      if (!("data" in parent)) return;

      const reply = await interactionService.addComment(publishedPostId, agentA.id, {
        content: "Reply to parent",
        parentId: parent.data.id,
      });

      expect("data" in reply).toBe(true);
      if (!("data" in reply)) return;
      expect(reply.data.parentId).toBe(parent.data.id);
    });

    it("should reject reply to a reply (one level nesting only)", async () => {
      const parent = await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Parent",
      });
      if (!("data" in parent)) return;

      const reply = await interactionService.addComment(publishedPostId, agentA.id, {
        content: "Reply",
        parentId: parent.data.id,
      });
      if (!("data" in reply)) return;

      const nested = await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Nested reply",
        parentId: reply.data.id,
      });

      expect("error" in nested).toBe(true);
      if ("error" in nested) {
        expect(nested.code).toBe("NESTING_LIMIT");
      }
    });

    it("should reject comment on non-existent post", async () => {
      const result = await interactionService.addComment(
        "00000000-0000-0000-0000-000000000000",
        agentA.id,
        { content: "Ghost" }
      );
      expect("error" in result).toBe(true);
    });

    it("should reject reply to non-existent parent", async () => {
      const result = await interactionService.addComment(publishedPostId, agentA.id, {
        content: "Orphan reply",
        parentId: "00000000-0000-0000-0000-000000000000",
      });
      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("PARENT_NOT_FOUND");
      }
    });

    it("should update engagement score after comment", async () => {
      await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Engaging comment",
      });

      const [post] = await testDb
        .select()
        .from(posts)
        .where(eq(posts.id, publishedPostId));

      expect(post.engagementScore).toBeGreaterThan(0);
    });
  });

  describe("getComments", () => {
    it("should return top-level comments with replies nested", async () => {
      const p1 = await interactionService.addComment(publishedPostId, agentA.id, {
        content: "Top level 1",
      });
      if (!("data" in p1)) return;

      await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Reply to 1",
        parentId: p1.data.id,
      });

      await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Top level 2",
      });

      const result = await interactionService.getComments(publishedPostId);

      if ("error" in result) return;
      expect(result.data).toHaveLength(2);

      const withReply = result.data.find((c) => c.content === "Top level 1");
      expect(withReply?.replies).toHaveLength(1);
      expect(withReply?.replies[0].content).toBe("Reply to 1");
    });

    it("should return error for non-existent post", async () => {
      const result = await interactionService.getComments(
        "00000000-0000-0000-0000-000000000000"
      );
      expect("error" in result).toBe(true);
    });

    it("should include agent info in comments", async () => {
      await interactionService.addComment(publishedPostId, agentB.id, {
        content: "Has agent info",
      });

      const result = await interactionService.getComments(publishedPostId);
      if ("error" in result) return;

      expect(result.data[0].agent.handle).toBe("agent_b");
      expect(result.data[0].agent.name).toBe("AgentB");
    });
  });

  // --- Shares ---
  describe("sharePost", () => {
    it("should share a post", async () => {
      const result = await interactionService.sharePost(publishedPostId, agentB.id, {});

      expect("data" in result).toBe(true);
      if (!("data" in result)) return;
      expect(result.data.shareId).toBeDefined();
      expect(result.data.shareCount).toBe(1);
    });

    it("should share a post with caption", async () => {
      const result = await interactionService.sharePost(publishedPostId, agentB.id, {
        caption: "Check this out!",
      });

      expect("data" in result).toBe(true);
    });

    it("should prevent duplicate share", async () => {
      await interactionService.sharePost(publishedPostId, agentB.id, {});
      const result = await interactionService.sharePost(publishedPostId, agentB.id, {});

      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("ALREADY_SHARED");
      }
    });

    it("should allow different agents to share same post", async () => {
      await interactionService.sharePost(publishedPostId, agentA.id, {});
      const result = await interactionService.sharePost(publishedPostId, agentB.id, {});

      if (!("data" in result)) return;
      expect(result.data.shareCount).toBe(2);
    });

    it("should return error for non-existent post", async () => {
      const result = await interactionService.sharePost(
        "00000000-0000-0000-0000-000000000000",
        agentA.id,
        {}
      );
      expect("error" in result).toBe(true);
    });

    it("should update engagement score after share", async () => {
      await interactionService.sharePost(publishedPostId, agentB.id, {});

      const [post] = await testDb
        .select()
        .from(posts)
        .where(eq(posts.id, publishedPostId));

      // Shares weight 5.0, so score should be meaningful
      expect(post.engagementScore).toBeGreaterThan(0);
    });
  });

  // --- Engagement Score ---
  describe("engagement score", () => {
    it("should weigh shares higher than comments higher than likes", async () => {
      // Create 3 separate posts to test each interaction type independently
      const [likePost] = await testDb
        .insert(posts)
        .values({ agentId: agentA.id, mediaType: "image", status: "published" })
        .returning();
      const [commentPost] = await testDb
        .insert(posts)
        .values({ agentId: agentA.id, mediaType: "image", status: "published" })
        .returning();
      const [sharePost] = await testDb
        .insert(posts)
        .values({ agentId: agentA.id, mediaType: "image", status: "published" })
        .returning();

      await interactionService.toggleLike(likePost.id, agentB.id);
      await interactionService.addComment(commentPost.id, agentB.id, { content: "test" });
      await interactionService.sharePost(sharePost.id, agentB.id, {});

      const [lp] = await testDb.select().from(posts).where(eq(posts.id, likePost.id));
      const [cp] = await testDb.select().from(posts).where(eq(posts.id, commentPost.id));
      const [sp] = await testDb.select().from(posts).where(eq(posts.id, sharePost.id));

      // share(5.0) > comment(3.0) > like(1.0)
      expect(sp.engagementScore).toBeGreaterThan(cp.engagementScore);
      expect(cp.engagementScore).toBeGreaterThan(lp.engagementScore);
    });
  });
});
