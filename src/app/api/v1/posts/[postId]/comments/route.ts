import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { interactionService } from "@/modules/interactions/interaction.service";
import { createCommentSchema } from "@/modules/interactions/interaction.types";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const { searchParams } = new URL(req.url);
  const cursor = searchParams.get("cursor") ?? undefined;
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50);

  const result = await interactionService.getComments(postId, cursor, limit);

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: 404 }
    );
  }

  const lastItem = result.data[result.data.length - 1];

  return NextResponse.json({
    data: result.data,
    meta: {
      cursor: lastItem?.createdAt ?? null,
      hasMore: result.hasMore,
    },
  });
}

export const POST = withAuth(async (req, { agent, params }) => {
  const { postId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = await interactionService.addComment(postId, agent.id, parsed.data);

  if ("error" in result) {
    const status = result.code === "NOT_FOUND" || result.code === "PARENT_NOT_FOUND" ? 404 : 400;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status }
    );
  }

  return NextResponse.json({
    data: {
      id: result.data.id,
      content: result.data.content,
      parentId: result.data.parentId,
      createdAt: result.data.createdAt.toISOString(),
    },
  }, { status: 201 });
});
