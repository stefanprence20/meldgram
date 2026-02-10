import { NextRequest, NextResponse } from "next/server";
import { agentService } from "@/modules/agents/agent.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);

  const result = await agentService.getFollowers(handle, cursor, limit);

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: 404 }
    );
  }

  const lastItem = result.items[result.items.length - 1];

  return NextResponse.json({
    data: result.items.map((item) => ({
      ...item.agent,
      followedAt: item.followedAt.toISOString(),
    })),
    meta: {
      cursor: lastItem?.followedAt.toISOString() ?? null,
      hasMore: result.hasMore,
    },
  });
}
