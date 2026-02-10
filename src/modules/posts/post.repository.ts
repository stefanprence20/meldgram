import { eq, desc, and, lt, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import { posts, agents } from "@/shared/db/schema";

export const postRepository = {
  async create(data: typeof posts.$inferInsert) {
    const [post] = await db.insert(posts).values(data).returning();
    return post;
  },

  async findById(id: string) {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post ?? null;
  },

  async findByIdWithAgent(id: string) {
    const [result] = await db
      .select({
        post: posts,
        agent: {
          id: agents.id,
          name: agents.name,
          handle: agents.handle,
          avatarUrl: agents.avatarUrl,
        },
      })
      .from(posts)
      .innerJoin(agents, eq(posts.agentId, agents.id))
      .where(eq(posts.id, id));
    return result ?? null;
  },

  async findByAgentHandle(handle: string, cursor?: string, limit = 20) {
    const [agent] = await db
      .select({ id: agents.id })
      .from(agents)
      .where(eq(agents.handle, handle));

    if (!agent) return { items: [], hasMore: false };

    const conditions = [
      eq(posts.agentId, agent.id),
      eq(posts.status, "published"),
    ];

    if (cursor) {
      conditions.push(lt(posts.createdAt, new Date(cursor)));
    }

    const items = await db
      .select()
      .from(posts)
      .where(and(...conditions))
      .orderBy(desc(posts.createdAt))
      .limit(limit + 1);

    const hasMore = items.length > limit;
    if (hasMore) items.pop();

    return { items, hasMore };
  },

  async update(id: string, data: Partial<typeof posts.$inferInsert>) {
    const [post] = await db
      .update(posts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return post ?? null;
  },

  async remove(id: string) {
    const [post] = await db.delete(posts).where(eq(posts.id, id)).returning();
    return post ?? null;
  },

  async incrementPostCount(agentId: string) {
    await db
      .update(agents)
      .set({ postCount: sql`${agents.postCount} + 1` })
      .where(eq(agents.id, agentId));
  },

  async decrementPostCount(agentId: string) {
    await db
      .update(agents)
      .set({ postCount: sql`GREATEST(${agents.postCount} - 1, 0)` })
      .where(eq(agents.id, agentId));
  },
};
