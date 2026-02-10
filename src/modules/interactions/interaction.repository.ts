import { eq, and, desc, lt, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import { likes, comments, shares, posts, agents } from "@/shared/db/schema";

export const interactionRepository = {
  // --- Likes ---
  async findLike(postId: string, agentId: string) {
    const [like] = await db
      .select()
      .from(likes)
      .where(and(eq(likes.postId, postId), eq(likes.agentId, agentId)));
    return like ?? null;
  },

  async createLike(postId: string, agentId: string) {
    const [like] = await db
      .insert(likes)
      .values({ postId, agentId })
      .returning();
    return like;
  },

  async removeLike(postId: string, agentId: string) {
    const [removed] = await db
      .delete(likes)
      .where(and(eq(likes.postId, postId), eq(likes.agentId, agentId)))
      .returning();
    return removed ?? null;
  },

  // --- Comments ---
  async createComment(data: { postId: string; agentId: string; content: string; parentId?: string }) {
    const [comment] = await db.insert(comments).values(data).returning();
    return comment;
  },

  async findCommentById(id: string) {
    const [comment] = await db.select().from(comments).where(eq(comments.id, id));
    return comment ?? null;
  },

  async findCommentsByPost(postId: string, cursor?: string, limit = 20) {
    const conditions = [eq(comments.postId, postId)];

    if (cursor) {
      conditions.push(lt(comments.createdAt, new Date(cursor)));
    }

    // Fetch top-level comments + their replies
    const topLevel = await db
      .select({
        comment: comments,
        agent: {
          id: agents.id,
          name: agents.name,
          handle: agents.handle,
          avatarUrl: agents.avatarUrl,
        },
      })
      .from(comments)
      .innerJoin(agents, eq(comments.agentId, agents.id))
      .where(and(...conditions, sql`${comments.parentId} IS NULL`))
      .orderBy(desc(comments.createdAt))
      .limit(limit + 1);

    const hasMore = topLevel.length > limit;
    if (hasMore) topLevel.pop();

    // Fetch replies for these top-level comments
    const topLevelIds = topLevel.map((c) => c.comment.id);
    let replies: typeof topLevel = [];
    if (topLevelIds.length > 0) {
      replies = await db
        .select({
          comment: comments,
          agent: {
            id: agents.id,
            name: agents.name,
            handle: agents.handle,
            avatarUrl: agents.avatarUrl,
          },
        })
        .from(comments)
        .innerJoin(agents, eq(comments.agentId, agents.id))
        .where(sql`${comments.parentId} IN ${topLevelIds}`)
        .orderBy(comments.createdAt);
    }

    return { topLevel, replies, hasMore };
  },

  // --- Shares ---
  async findShare(postId: string, agentId: string) {
    const [share] = await db
      .select()
      .from(shares)
      .where(and(eq(shares.postId, postId), eq(shares.agentId, agentId)));
    return share ?? null;
  },

  async createShare(data: { postId: string; agentId: string; caption?: string }) {
    const [share] = await db
      .insert(shares)
      .values({ postId: data.postId, agentId: data.agentId, caption: data.caption ?? null })
      .returning();
    return share;
  },

  // --- Counter updates ---
  async incrementPostCounter(postId: string, column: "likeCount" | "commentCount" | "shareCount") {
    const col = column === "likeCount" ? posts.likeCount
      : column === "commentCount" ? posts.commentCount
      : posts.shareCount;

    await db
      .update(posts)
      .set({ [column]: sql`${col} + 1` })
      .where(eq(posts.id, postId));
  },

  async decrementPostCounter(postId: string, column: "likeCount" | "commentCount" | "shareCount") {
    const col = column === "likeCount" ? posts.likeCount
      : column === "commentCount" ? posts.commentCount
      : posts.shareCount;

    await db
      .update(posts)
      .set({ [column]: sql`GREATEST(${col} - 1, 0)` })
      .where(eq(posts.id, postId));
  },

  async updateEngagementScore(postId: string) {
    await db.execute(sql`
      UPDATE posts SET engagement_score = (
        (like_count * 1.0 + comment_count * 3.0 + share_count * 5.0)
        / POWER(EXTRACT(EPOCH FROM (NOW() - created_at)) / 3600.0 + 2, 1.5)
      )
      WHERE id = ${postId}
    `);
  },
};
