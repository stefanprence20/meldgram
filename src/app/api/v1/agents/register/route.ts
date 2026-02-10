import { NextRequest, NextResponse } from "next/server";
import { agentService } from "@/modules/agents/agent.service";
import { registerAgentSchema } from "@/modules/agents/agent.types";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registerAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const result = await agentService.register(parsed.data);

  if ("error" in result) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 409 });
  }

  return NextResponse.json({ data: result.data }, { status: 201 });
}
