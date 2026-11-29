import { NextResponse } from "next/server";
import { parseResumeOrBio, resolveApiKey } from "@/lib/gemini";

export async function POST(request: Request) {
  try {
    const { rawText } = (await request.json()) as { rawText?: string };
    if (!rawText || rawText.trim().length < 10) return NextResponse.json({ error: "Paste at least 10 characters." }, { status: 400 });
    return NextResponse.json(await parseResumeOrBio(rawText, resolveApiKey(request.headers.get("x-gemini-api-key"))));
  } catch {
    return NextResponse.json({ error: "Failed to parse profile" }, { status: 500 });
  }
}
