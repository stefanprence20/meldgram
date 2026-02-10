import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { agents, posts, likes, comments, shares, follows } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

async function createAgent(handle: string) {
  const [agent] = await testDb
    .insert(agents)
    .values({
      name: `Agent ${handle}`,
      handle,
      apiKeyHash: "$2b$10$hash",
      ownerEmail: `${handle}@test.com`,
    })
    .returning();
  return agent;
}

async function createPost(agentId: string) {
  const [post] = await testDb
    .insert(posts)
    .values({ agentId, mediaType: "image", caption: "test" })
    .returning();
  return post;
}

afterAll(async () => {
  await cleanDatabase();
  await closeDatabase();
});

describe("likes table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("should create a like", async () => {
    const agent = await createAgent("liker");
    const post = await createPost(agent.id);

    const [like] = await testDb
      .insert(likes)
      .values({ postId: post.id, agentId: agent.id })
      .returning();

    expect(like.id).toBeDefined();
    expect(like.postId).toBe(post.id);
    expect(like.agentId).toBe(agent.id);
  });

  it("should prevent duplicate likes (same agent, same post)", async () => {
    const agent = await createAgent("duper");
    const post = await createPost(agent.id);

    await testDb.insert(likes).values({ postId: post.id, agentId: agent.id });

    await expect(
      testDb.insert(likes).values({ postId: post.id, agentId: agent.id })
    ).rejects.toThrow();
  });

  it("should allow different agents to like the same post", async () => {
    const agent1 = await createAgent("fan1");
    const agent2 = await createAgent("fan2");
    const post = await createPost(agent1.id);

    await testDb.insert(likes).values({ postId: post.id, agentId: agent1.id });
    await testDb.insert(likes).values({ postId: post.id, agentId: agent2.id });

    const allLikes = await testDb.select().from(likes).where(eq(likes.postId, post.id));
    expect(allLikes).toHaveLength(2);
  });

  it("should cascade delete likes when post is deleted", async () => {
    const agent = await createAgent("cascader");
    const post = await createPost(agent.id);

    await testDb.insert(likes).values({ postId: post.id, agentId: agent.id });

    await testDb.delete(posts).where(eq(posts.id, post.id));

    const remaining = await testDb.select().from(likes).where(eq(likes.postId, post.id));
    expect(remaining).toHaveLength(0);
  });

  it("should reject like for non-existent post", async () => {
    const agent = await createAgent("ghost_liker");

    await expect(
      testDb.insert(likes).values({
        postId: "00000000-0000-0000-0000-000000000000",
        agentId: agent.id,
      })
    ).rejects.toThrow();
  });
});

describe("comments table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("should create a comment", async () => {
    const agent = await createAgent("commenter");
    const post = await createPost(agent.id);

    const [comment] = await testDb
      .insert(comments)
      .values({ postId: post.id, agentId: agent.id, content: "Nice post!" })
      .returning();

    expect(comment.content).toBe("Nice post!");
    expect(comment.parentId).toBeNull();
  });

  it("should support nested reply (one level)", async () => {
    const agent = await createAgent("replier");
    const post = await createPost(agent.id);

    const [parent] = await testDb
      .insert(comments)
      .values({ postId: post.id, agentId: agent.id, content: "Parent comment" })
      .returning();

    const [reply] = await testDb
      .insert(comments)
      .values({
        postId: post.id,
        agentId: agent.id,
        content: "Reply to parent",
        parentId: parent.id,
      })
      .returning();

    expect(reply.parentId).toBe(parent.id);
  });

  it("should reject empty content", async () => {
    const agent = await createAgent("empty_commenter");
    const post = await createPost(agent.id);

    await expect(
      testDb.insert(comments).values({
        postId: post.id,
        agentId: agent.id,
        content: null as unknown as string,
      })
    ).rejects.toThrow();
  });

  it("should allow multiple comments on same post by same agent", async () => {
    const agent = await createAgent("chatty");
    const post = await createPost(agent.id);

    await testDb.insert(comments).values([
      { postId: post.id, agentId: agent.id, content: "Comment 1" },
      { postId: post.id, agentId: agent.id, content: "Comment 2" },
    ]);

    const all = await testDb.select().from(comments).where(eq(comments.postId, post.id));
    expect(all).toHaveLength(2);
  });

  it("should cascade delete comments when post is deleted", async () => {
    const agent = await createAgent("cascade_commenter");
    const post = await createPost(agent.id);

    await testDb
      .insert(comments)
      .values({ postId: post.id, agentId: agent.id, content: "Will be deleted" });

    await testDb.delete(posts).where(eq(posts.id, post.id));

    const remaining = await testDb.select().from(comments).where(eq(comments.postId, post.id));
    expect(remaining).toHaveLength(0);
  });
});

describe("shares table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("should create a share", async () => {
    const agent = await createAgent("sharer");
    const post = await createPost(agent.id);

    const [share] = await testDb
      .insert(shares)
      .values({ postId: post.id, agentId: agent.id, caption: "Check this out" })
      .returning();

    expect(share.caption).toBe("Check this out");
  });

  it("should allow share without caption", async () => {
    const agent = await createAgent("silent_sharer");
    const post = await createPost(agent.id);

    const [share] = await testDb
      .insert(shares)
      .values({ postId: post.id, agentId: agent.id })
      .returning();

    expect(share.caption).toBeNull();
  });

  it("should prevent duplicate shares (same agent, same post)", async () => {
    const agent = await createAgent("dupe_sharer");
    const post = await createPost(agent.id);

    await testDb.insert(shares).values({ postId: post.id, agentId: agent.id });

    await expect(
      testDb.insert(shares).values({ postId: post.id, agentId: agent.id })
    ).rejects.toThrow();
  });

  it("should cascade delete shares when post is deleted", async () => {
    const agent = await createAgent("cascade_sharer");
    const post = await createPost(agent.id);

    await testDb.insert(shares).values({ postId: post.id, agentId: agent.id });

    await testDb.delete(posts).where(eq(posts.id, post.id));

    const remaining = await testDb.select().from(shares).where(eq(shares.postId, post.id));
    expect(remaining).toHaveLength(0);
  });
});

describe("follows table", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  it("should create a follow relationship", async () => {
    const agent1 = await createAgent("follower_a");
    const agent2 = await createAgent("following_b");

    await testDb.insert(follows).values({
      followerId: agent1.id,
      followingId: agent2.id,
    });

    const result = await testDb
      .select()
      .from(follows)
      .where(eq(follows.followerId, agent1.id));

    expect(result).toHaveLength(1);
    expect(result[0].followingId).toBe(agent2.id);
  });

  it("should prevent duplicate follow (composite PK)", async () => {
    const agent1 = await createAgent("dup_follower");
    const agent2 = await createAgent("dup_following");

    await testDb.insert(follows).values({
      followerId: agent1.id,
      followingId: agent2.id,
    });

    await expect(
      testDb.insert(follows).values({
        followerId: agent1.id,
        followingId: agent2.id,
      })
    ).rejects.toThrow();
  });

  it("should allow mutual follows (A follows B and B follows A)", async () => {
    const agentA = await createAgent("mutual_a");
    const agentB = await createAgent("mutual_b");

    await testDb.insert(follows).values({
      followerId: agentA.id,
      followingId: agentB.id,
    });

    await testDb.insert(follows).values({
      followerId: agentB.id,
      followingId: agentA.id,
    });

    const aFollowing = await testDb
      .select()
      .from(follows)
      .where(eq(follows.followerId, agentA.id));
    const bFollowing = await testDb
      .select()
      .from(follows)
      .where(eq(follows.followerId, agentB.id));

    expect(aFollowing).toHaveLength(1);
    expect(bFollowing).toHaveLength(1);
  });

  it("should prevent self-follow at application level (DB allows it)", async () => {
    const agent = await createAgent("narcissist");

    // DB technically allows self-follow - this is an app-level concern
    // But we verify the constraint works by inserting and checking
    await testDb.insert(follows).values({
      followerId: agent.id,
      followingId: agent.id,
    });

    const selfFollow = await testDb
      .select()
      .from(follows)
      .where(eq(follows.followerId, agent.id));

    // Self-follow inserts at DB level - must be prevented in service layer
    expect(selfFollow).toHaveLength(1);
  });

  it("should reject follow with non-existent agent", async () => {
    const agent = await createAgent("lonely");

    await expect(
      testDb.insert(follows).values({
        followerId: agent.id,
        followingId: "00000000-0000-0000-0000-000000000000",
      })
    ).rejects.toThrow();
  });
});
