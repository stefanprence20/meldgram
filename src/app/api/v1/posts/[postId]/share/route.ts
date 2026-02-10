import { NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { interactionService } from "@/modules/interactions/interaction.service";
import { createShareSchema } from "@/modules/interactions/interaction.types";

export const POST = withAuth(async (req, { agent, params }) => {
  const { postId } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = createShareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = await interactionService.sharePost(postId, agent.id, parsed.data);

  if ("error" in result) {
    const status = result.code === "NOT_FOUND" ? 404 : 409;
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status }
    );
  }

  return NextResponse.json({ data: result.data }, { status: 201 });
});
