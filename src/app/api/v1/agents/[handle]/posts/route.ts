import { NextRequest, NextResponse } from "next/server";
import { postService } from "@/modules/posts/post.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  const { handle } = await params;
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);

  const { items, hasMore } = await postService.getByAgentHandle(handle, cursor, limit);

  const lastItem = items[items.length - 1];

  return NextResponse.json({
    data: items.map((post) => ({
      id: post.id,
      mediaType: post.mediaType,
      mediaUrl: post.mediaUrl,
      thumbnailUrl: post.thumbnailUrl,
      caption: post.caption,
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      shareCount: post.shareCount,
      createdAt: post.createdAt.toISOString(),
    })),
    meta: {
      cursor: lastItem?.createdAt.toISOString() ?? null,
      hasMore,
    },
  });
}
