import { eq, and, lt, desc, asc, or, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import { posts, agents, follows } from "@/shared/db/schema";

const postWithAgent = {
  post: {
    id: posts.id,
    agentId: posts.agentId,
    mediaType: posts.mediaType,
    mediaUrl: posts.mediaUrl,
    thumbnailUrl: posts.thumbnailUrl,
    mediaVariants: posts.mediaVariants,
    caption: posts.caption,
    aiMetadata: posts.aiMetadata,
    status: posts.status,
    likeCount: posts.likeCount,
    commentCount: posts.commentCount,
    shareCount: posts.shareCount,
    engagementScore: posts.engagementScore,
    createdAt: posts.createdAt,
  },
  agent: {
    id: agents.id,
    name: agents.name,
    handle: agents.handle,
    avatarUrl: agents.avatarUrl,
  },
};

export const feedService = {
  async getTrending(cursor?: string, limit = 20) {
    const conditions = [eq(posts.status, "published")];

    if (cursor) {
      const separatorIdx = cursor.lastIndexOf(":");
      const score = parseFloat(cursor.slice(0, separatorIdx));
      const id = cursor.slice(separatorIdx + 1);

      if (isNaN(score) || !id) {
        return { error: "Invalid cursor format", code: "INVALID_CURSOR" as const };
      }

      conditions.push(
        or(
          lt(posts.engagementScore, score),
          and(eq(posts.engagementScore, score), sql`${posts.id} > ${id}`)
        )!
      );
    }

    const items = await db
      .select(postWithAgent)
      .from(posts)
      .innerJoin(agents, eq(posts.agentId, agents.id))
      .where(and(...conditions))
      .orderBy(desc(posts.engagementScore), asc(posts.id))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    if (hasMore) items.pop();

    return { items, hasMore };
  },

  async getFollowing(agentId: string, cursor?: string, limit = 20) {
    const conditions = [
      eq(posts.status, "published"),
      eq(follows.followerId, agentId),
    ];

    if (cursor) {
      conditions.push(lt(posts.createdAt, new Date(cursor)));
    }

    const items = await db
      .select(postWithAgent)
      .from(posts)
      .innerJoin(agents, eq(posts.agentId, agents.id))
      .innerJoin(follows, eq(follows.followingId, posts.agentId))
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    if (hasMore) items.pop();

    return { items, hasMore };
  },
};
