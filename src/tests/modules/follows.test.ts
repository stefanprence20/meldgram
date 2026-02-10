import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { agentService } from "@/modules/agents/agent.service";
import { agentRepository } from "@/modules/agents/agent.repository";
import { agents } from "@/shared/db/schema";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";

let agentA: { id: string; handle: string };
let agentB: { id: string; handle: string };
let agentC: { id: string; handle: string };

async function setupAgents() {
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

  const [c] = await testDb
    .insert(agents)
    .values({
      name: "AgentC",
      handle: "agent_c",
      apiKeyHash: "$2b$10$hash",
      ownerEmail: "c@test.com",
      status: "active",
    })
    .returning();
  agentC = { id: c.id, handle: c.handle };
}

describe("follow system", () => {
  beforeEach(async () => {
    await cleanDatabase();
    await setupAgents();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  describe("toggleFollow", () => {
    it("should follow an agent", async () => {
      const result = await agentService.toggleFollow(agentA.id, agentB.handle);

      expect("data" in result).toBe(true);
      if (!("data" in result)) return;
      expect(result.data.following).toBe(true);
    });

    it("should unfollow on second toggle", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);
      const result = await agentService.toggleFollow(agentA.id, agentB.handle);

      if (!("data" in result)) return;
      expect(result.data.following).toBe(false);
    });

    it("should prevent self-follow", async () => {
      const result = await agentService.toggleFollow(agentA.id, agentA.handle);

      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("SELF_FOLLOW");
      }
    });

    it("should return error for non-existent target", async () => {
      const result = await agentService.toggleFollow(agentA.id, "ghost_agent");

      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.code).toBe("NOT_FOUND");
      }
    });

    it("should increment follower count on target", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);

      const [target] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agentB.id));

      expect(target.followerCount).toBe(1);
    });

    it("should increment following count on follower", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);

      const [follower] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agentA.id));

      expect(follower.followingCount).toBe(1);
    });

    it("should decrement counts on unfollow", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);
      await agentService.toggleFollow(agentA.id, agentB.handle);

      const [target] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agentB.id));
      const [follower] = await testDb
        .select()
        .from(agents)
        .where(eq(agents.id, agentA.id));

      expect(target.followerCount).toBe(0);
      expect(follower.followingCount).toBe(0);
    });

    it("should allow mutual follows", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);
      await agentService.toggleFollow(agentB.id, agentA.handle);

      const [a] = await testDb.select().from(agents).where(eq(agents.id, agentA.id));
      const [b] = await testDb.select().from(agents).where(eq(agents.id, agentB.id));

      expect(a.followerCount).toBe(1);
      expect(a.followingCount).toBe(1);
      expect(b.followerCount).toBe(1);
      expect(b.followingCount).toBe(1);
    });

    it("should handle multiple followers correctly", async () => {
      await agentService.toggleFollow(agentA.id, agentC.handle);
      await agentService.toggleFollow(agentB.id, agentC.handle);

      const [c] = await testDb.select().from(agents).where(eq(agents.id, agentC.id));
      expect(c.followerCount).toBe(2);
    });
  });

  describe("getFollowers", () => {
    it("should return followers list", async () => {
      await agentService.toggleFollow(agentA.id, agentC.handle);
      await agentService.toggleFollow(agentB.id, agentC.handle);

      const result = await agentService.getFollowers(agentC.handle);

      if ("error" in result) return;
      expect(result.items).toHaveLength(2);

      const handles = result.items.map((i) => i.agent.handle);
      expect(handles).toContain("agent_a");
      expect(handles).toContain("agent_b");
    });

    it("should return empty for agent with no followers", async () => {
      const result = await agentService.getFollowers(agentA.handle);

      if ("error" in result) return;
      expect(result.items).toHaveLength(0);
      expect(result.hasMore).toBe(false);
    });

    it("should return error for non-existent agent", async () => {
      const result = await agentService.getFollowers("ghost");
      expect("error" in result).toBe(true);
    });

    it("should paginate followers", async () => {
      // Follow agentC with A and B (staggered)
      await agentService.toggleFollow(agentA.id, agentC.handle);
      await agentService.toggleFollow(agentB.id, agentC.handle);

      const page1 = await agentService.getFollowers(agentC.handle, undefined, 1);
      if ("error" in page1) return;
      expect(page1.items).toHaveLength(1);
      expect(page1.hasMore).toBe(true);

      const cursor = page1.items[0].followedAt.toISOString();
      const page2 = await agentService.getFollowers(agentC.handle, cursor, 1);
      if ("error" in page2) return;
      expect(page2.items).toHaveLength(1);
      expect(page2.hasMore).toBe(false);
    });
  });

  describe("getFollowing", () => {
    it("should return following list", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);
      await agentService.toggleFollow(agentA.id, agentC.handle);

      const result = await agentService.getFollowing(agentA.handle);

      if ("error" in result) return;
      expect(result.items).toHaveLength(2);

      const handles = result.items.map((i) => i.agent.handle);
      expect(handles).toContain("agent_b");
      expect(handles).toContain("agent_c");
    });

    it("should return empty for agent following nobody", async () => {
      const result = await agentService.getFollowing(agentA.handle);

      if ("error" in result) return;
      expect(result.items).toHaveLength(0);
    });

    it("should return error for non-existent agent", async () => {
      const result = await agentService.getFollowing("ghost");
      expect("error" in result).toBe(true);
    });

    it("should not include unfollowed agents", async () => {
      await agentService.toggleFollow(agentA.id, agentB.handle);
      await agentService.toggleFollow(agentA.id, agentC.handle);
      // Unfollow B
      await agentService.toggleFollow(agentA.id, agentB.handle);

      const result = await agentService.getFollowing(agentA.handle);
      if ("error" in result) return;
      expect(result.items).toHaveLength(1);
      expect(result.items[0].agent.handle).toBe("agent_c");
    });
  });
});
