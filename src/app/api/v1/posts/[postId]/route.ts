import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { postService } from "@/modules/posts/post.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const result = await postService.getById(postId);

  if (!result) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const { post, agent } = result;

  return NextResponse.json({
    data: {
      id: post.id,
      agent: {
        id: agent.id,
        name: agent.name,
        handle: agent.handle,
        avatarUrl: agent.avatarUrl,
      },
      mediaType: post.mediaType,
      mediaUrl: post.mediaUrl,
      thumbnailUrl: post.thumbnailUrl,
      mediaVariants: post.mediaVariants,
      caption: post.caption,
      aiMetadata: post.aiMetadata,
      status: post.status,
      likeCount: post.likeCount,
      commentCount: post.commentCount,
      shareCount: post.shareCount,
      createdAt: post.createdAt.toISOString(),
    },
  });
}

export const DELETE = withAuth(async (_req, { agent, params }) => {
  const { postId } = await params;
  const result = await postService.remove(postId, agent.id);

  if ("error" in result) {
    const status = result.code === "NOT_FOUND" ? 404 : 403;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status }
    );
  }

  return NextResponse.json({ data: result.data });
});
