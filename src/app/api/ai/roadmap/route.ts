import { NextResponse } from "next/server";
import { generateAdaptiveRoadmap, resolveApiKey } from "@/lib/gemini";
import type { SkillGapReport, StudentProfile } from "@/types/career";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { profile?: StudentProfile; skillGap?: SkillGapReport | null; hoursPerWeek?: number; targetWeeks?: number; completedTaskTitles?: string[]; weakTopics?: string[]; adjustmentNote?: string };
    if (!body?.profile) return NextResponse.json({ error: "Missing profile" }, { status: 400 });
    return NextResponse.json(await generateAdaptiveRoadmap({ profile: body.profile, skillGap: body.skillGap ?? null, hoursPerWeek: body.hoursPerWeek ?? 10, targetWeeks: body.targetWeeks ?? 12, completedTaskTitles: body.completedTaskTitles ?? [], weakTopics: body.weakTopics ?? [], adjustmentNote: body.adjustmentNote, apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")) }));
  } catch {
    return NextResponse.json({ error: "Roadmap failed" }, { status: 500 });
  }
}
