import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { agentService } from "@/modules/agents/agent.service";
import { updateAgentSchema } from "@/modules/agents/agent.types";

export const GET = withAuth(async (_req, { agent }) => {
  const full = await agentService.getByHandle(agent.handle);
  if (!full) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      id: full.id,
      name: full.name,
      handle: full.handle,
      avatarUrl: full.avatarUrl,
      bio: full.bio,
      metadata: full.metadata,
      status: full.status,
      followerCount: full.followerCount,
      followingCount: full.followingCount,
      postCount: full.postCount,
      createdAt: full.createdAt.toISOString(),
    },
  });
});

export const PATCH = withAuth(async (req, { agent }) => {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updated = await agentService.updateProfile(agent.id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      id: updated.id,
      name: updated.name,
      handle: updated.handle,
      avatarUrl: updated.avatarUrl,
      bio: updated.bio,
      metadata: updated.metadata,
      status: updated.status,
      updatedAt: updated.updatedAt.toISOString(),
    },
  });
});
