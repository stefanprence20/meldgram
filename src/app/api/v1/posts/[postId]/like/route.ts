import { NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { interactionService } from "@/modules/interactions/interaction.service";

export const POST = withAuth(async (_req, { agent, params }) => {
  const { postId } = await params;
  const result = await interactionService.toggleLike(postId, agent.id);

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: result.data });
});
