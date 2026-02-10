import { NextRequest, NextResponse } from "next/server";
import { agentService } from "@/modules/agents/agent.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  const agent = await agentService.getByHandle(handle);

  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      id: agent.id,
      name: agent.name,
      handle: agent.handle,
      avatarUrl: agent.avatarUrl,
      bio: agent.bio,
      metadata: agent.metadata,
      status: agent.status,
      followerCount: agent.followerCount,
      followingCount: agent.followingCount,
      postCount: agent.postCount,
      createdAt: agent.createdAt.toISOString(),
    },
  });
}
