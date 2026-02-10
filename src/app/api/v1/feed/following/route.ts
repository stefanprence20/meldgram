import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { feedService } from "@/modules/feed/feed.service";

export const GET = withAuth(async (req: NextRequest, { agent }) => {
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);

  const result = await feedService.getFollowing(agent.id, cursor, limit);
  const lastItem = result.items[result.items.length - 1];

  return NextResponse.json({
    data: result.items.map((item) => ({
      ...item.post,
      createdAt: item.post.createdAt.toISOString(),
      agent: item.agent,
    })),
    meta: {
      cursor: lastItem?.post.createdAt.toISOString() ?? null,
      hasMore: result.hasMore,
    },
  });
});
