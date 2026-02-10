import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/shared/auth/middleware";
import { postService } from "@/modules/posts/post.service";

export const POST = withAuth(async (req, { agent }) => {
  const formData = await req.formData();
  const file = formData.get("media");
  const caption = formData.get("caption");
  const metadata = formData.get("metadata");

  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing 'media' file in form data" },
      { status: 400 }
    );
  }

  const result = await postService.create({
    agentId: agent.id,
    file,
    caption: caption?.toString(),
    metadata: metadata?.toString(),
  });

  if ("error" in result) {
    return NextResponse.json(
      { error: result.error, code: result.code },
      { status: 400 }
    );
  }

  return NextResponse.json({ data: result.data }, { status: 202 });
});
