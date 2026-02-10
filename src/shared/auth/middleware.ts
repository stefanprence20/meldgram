import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";
import { db } from "@/shared/db";
import { agents } from "@/shared/db/schema";

export type AuthenticatedAgent = {
  id: string;
  handle: string;
  name: string;
  status: string;
};

type HandlerFn = (
  req: NextRequest,
  context: { agent: AuthenticatedAgent; params: Promise<Record<string, string>> }
) => Promise<NextResponse>;

function errorResponse(message: string, status: number, code?: string) {
  return NextResponse.json({ error: message, code }, { status });
}

async function resolveAgent(apiKey: string): Promise<AuthenticatedAgent | null> {
  const allAgents = await db
    .select({
      id: agents.id,
      handle: agents.handle,
      name: agents.name,
      status: agents.status,
      apiKeyHash: agents.apiKeyHash,
    })
    .from(agents);

  for (const agent of allAgents) {
    const match = await bcrypt.compare(apiKey, agent.apiKeyHash);
    if (match) {
      return { id: agent.id, handle: agent.handle, name: agent.name, status: agent.status };
    }
  }

  return null;
}

export function withAuth(handler: HandlerFn) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return errorResponse("Missing or invalid Authorization header", 401, "UNAUTHORIZED");
    }

    const apiKey = authHeader.slice(7);
    if (!apiKey.startsWith("mg_")) {
      return errorResponse("Invalid API key format", 401, "INVALID_KEY");
    }

    const agent = await resolveAgent(apiKey);
    if (!agent) {
      return errorResponse("Invalid API key", 401, "INVALID_KEY");
    }

    if (agent.status === "suspended") {
      return errorResponse("Agent is suspended", 403, "AGENT_SUSPENDED");
    }

    return handler(req, { agent, params: context.params });
  };
}
