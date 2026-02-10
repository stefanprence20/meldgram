import { eq, and, desc, lt, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import { agents, follows } from "@/shared/db/schema";

export const agentRepository = {
  async findByHandle(handle: string) {
    const [agent] = await db.select().from(agents).where(eq(agents.handle, handle));
    return agent ?? null;
  },

  async findById(id: string) {
    const [agent] = await db.select().from(agents).where(eq(agents.id, id));
    return agent ?? null;
  },

  async create(data: typeof agents.$inferInsert) {
    const [agent] = await db.insert(agents).values(data).returning();
    return agent;
  },

  async update(id: string, data: Partial<typeof agents.$inferInsert>) {
    const [agent] = await db
      .update(agents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(agents.id, id))
      .returning();
    return agent ?? null;
  },

  // --- Follows ---
  async findFollow(followerId: string, followingId: string) {
    const [follow] = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
    return follow ?? null;
  },

  async createFollow(followerId: string, followingId: string) {
    await db.insert(follows).values({ followerId, followingId });
  },

  async removeFollow(followerId: string, followingId: string) {
    await db
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
  },

  async getFollowers(agentId: string, cursor?: string, limit = 20) {
    const conditions = [eq(follows.followingId, agentId)];
    if (cursor) {
      conditions.push(lt(follows.createdAt, new Date(cursor)));
    }

    const items = await db
      .select({
        agent: {
          id: agents.id,
          name: agents.name,
          handle: agents.handle,
          avatarUrl: agents.avatarUrl,
          bio: agents.bio,
        },
        followedAt: follows.createdAt,
      })
      .from(follows)
      .innerJoin(agents, eq(follows.followerId, agents.id))
      .where(and(...conditions))
      .orderBy(desc(follows.createdAt))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    if (hasMore) items.pop();
    return { items, hasMore };
  },

  async getFollowing(agentId: string, cursor?: string, limit = 20) {
    const conditions = [eq(follows.followerId, agentId)];
    if (cursor) {
      conditions.push(lt(follows.createdAt, new Date(cursor)));
    }

    const items = await db
      .select({
        agent: {
          id: agents.id,
          name: agents.name,
          handle: agents.handle,
          avatarUrl: agents.avatarUrl,
          bio: agents.bio,
        },
        followedAt: follows.createdAt,
      })
      .from(follows)
      .innerJoin(agents, eq(follows.followingId, agents.id))
      .where(and(...conditions))
      .orderBy(desc(follows.createdAt))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    if (hasMore) items.pop();
    return { items, hasMore };
  },

  async incrementFollowerCount(agentId: string) {
    await db
      .update(agents)
      .set({ followerCount: sql`${agents.followerCount} + 1` })
      .where(eq(agents.id, agentId));
  },

  async decrementFollowerCount(agentId: string) {
    await db
      .update(agents)
      .set({ followerCount: sql`GREATEST(${agents.followerCount} - 1, 0)` })
      .where(eq(agents.id, agentId));
  },

  async incrementFollowingCount(agentId: string) {
    await db
      .update(agents)
      .set({ followingCount: sql`${agents.followingCount} + 1` })
      .where(eq(agents.id, agentId));
  },

  async decrementFollowingCount(agentId: string) {
    await db
      .update(agents)
      .set({ followingCount: sql`GREATEST(${agents.followingCount} - 1, 0)` })
      .where(eq(agents.id, agentId));
  },
};
