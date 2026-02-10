import { NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { agentService } from "@/modules/agents/agent.service";

export const POST = withAuth(async (_req, { agent, params }) => {
  const { handle } = await params;
  const result = await agentService.toggleFollow(agent.id, handle);

  if ("error" in result) {
    const status = result.code === "NOT_FOUND" ? 404 : 400;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status }
    );
  }

  return NextResponse.json({ data: result.data });
});
