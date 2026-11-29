import { NextResponse } from "next/server";
import { generatePortfolioProjects, resolveApiKey } from "@/lib/gemini";
import type { SkillGapReport, StudentProfile } from "@/types/career";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { profile?: StudentProfile; skillGap?: SkillGapReport | null; customDomain?: string; count?: number };
    if (!body?.profile) return NextResponse.json({ error: "Missing profile" }, { status: 400 });
    return NextResponse.json(await generatePortfolioProjects({ profile: body.profile, skillGap: body.skillGap ?? null, customDomain: body.customDomain, count: body.count ?? 2, apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")) }));
  } catch {
    return NextResponse.json({ error: "Projects failed" }, { status: 500 });
  }
}
