import { NextResponse } from "next/server";
import { generateCareerAnalysis, resolveApiKey } from "@/lib/gemini";
import type { StudentProfile } from "@/types/career";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { profile?: StudentProfile; existingVerified?: Record<string, number> };
    if (!body?.profile) return NextResponse.json({ error: "Missing profile" }, { status: 400 });
    return NextResponse.json(await generateCareerAnalysis(body.profile, body.existingVerified ?? {}, resolveApiKey(request.headers.get("x-gemini-api-key"))));
  } catch {
    return NextResponse.json({ error: "Career analysis failed" }, { status: 500 });
  }
}
