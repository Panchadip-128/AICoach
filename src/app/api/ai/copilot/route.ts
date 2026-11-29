import { NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini";
import { copilotReply, type CopilotContext, type CopilotMessage } from "@/lib/gemini-extra";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { message?: string; history?: CopilotMessage[]; context?: CopilotContext };
    if (!body?.message?.trim() || !body.context) return NextResponse.json({ error: "Missing message or context" }, { status: 400 });
    return NextResponse.json(await copilotReply({ message: body.message.slice(0, 1200), history: body.history ?? [], context: body.context, apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")) }));
  } catch {
    return NextResponse.json({ error: "Copilot failed" }, { status: 500 });
  }
}
