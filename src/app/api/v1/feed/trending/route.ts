import { NextRequest, NextResponse } from "next/server";
import { feedService } from "@/modules/feed/feed.service";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);

  const result = await feedService.getTrending(cursor, limit);

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: 400 }
    );
  }

  const lastItem = result.items[result.items.length - 1];
  const nextCursor = lastItem
    ? `${lastItem.post.engagementScore}:${lastItem.post.id}`
    : null;

  return NextResponse.json({
    data: result.items.map((item) => ({
      ...item.post,
      createdAt: item.post.createdAt.toISOString(),
      agent: item.agent,
    })),
    meta: {
      cursor: nextCursor,
      hasMore: result.hasMore,
    },
  });
}
