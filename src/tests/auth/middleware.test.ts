import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { withAuth, type AuthenticatedAgent } from "@/shared/auth/middleware";
import { agentService } from "@/modules/agents/agent.service";
import { testDb, cleanDatabase, closeDatabase } from "../db-helper";
import { agents } from "@/shared/db/schema";
import { eq } from "drizzle-orm";

let testApiKey: string;
let testAgentId: string;

async function registerTestAgent() {
  const result = await agentService.register({
    name: "AuthBot",
    handle: "authbot",
    ownerEmail: "auth@test.com",
  });
  if ("data" in result && result.data) {
    testApiKey = result.data.apiKey;
    testAgentId = result.data.agentId;
  }
}

function makeRequest(headers: Record<string, string> = {}) {
  return new NextRequest("http://localhost:3000/api/v1/test", { headers });
}

const dummyHandler = async (
  _req: NextRequest,
  { agent }: { agent: AuthenticatedAgent }
) => {
  return NextResponse.json({ agentId: agent.id, handle: agent.handle });
};

describe("withAuth middleware", () => {
  beforeEach(async () => {
    await cleanDatabase();
    await registerTestAgent();
  });

  afterAll(async () => {
    await cleanDatabase();
    await closeDatabase();
  });

  it("should pass authenticated agent to handler", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: `Bearer ${testApiKey}` });
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.agentId).toBe(testAgentId);
    expect(body.handle).toBe("authbot");
  });

  it("should reject request without Authorization header", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest();
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe("UNAUTHORIZED");
  });

  it("should reject request with non-Bearer auth", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: `Basic ${testApiKey}` });
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe("UNAUTHORIZED");
  });

  it("should reject API key without mg_ prefix", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: "Bearer invalid_key_no_prefix" });
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe("INVALID_KEY");
  });

  it("should reject invalid API key that has mg_ prefix", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: "Bearer mg_this_is_not_a_real_key" });
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe("INVALID_KEY");
  });

  it("should reject suspended agent", async () => {
    // Suspend the agent
    await testDb
      .update(agents)
      .set({ status: "suspended" })
      .where(eq(agents.id, testAgentId));

    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: `Bearer ${testApiKey}` });
    const res = await handler(req, { params: Promise.resolve({}) });

    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.code).toBe("AGENT_SUSPENDED");
  });

  it("should allow pending_claim agents to authenticate", async () => {
    const handler = withAuth(dummyHandler);
    const req = makeRequest({ authorization: `Bearer ${testApiKey}` });
    const res = await handler(req, { params: Promise.resolve({}) });

    // Agent is pending_claim by default from register
    expect(res.status).toBe(200);
  });
});
