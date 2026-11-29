import { NextResponse } from "next/server";
import { resolveApiKey } from "@/lib/gemini";
import { jobNarrative } from "@/lib/gemini-extra";
import { analyzeJob, type ProjectInput, type UserSkillInput } from "@/lib/jobmatch";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { jd?: string; role?: string; skills?: UserSkillInput[]; projects?: ProjectInput[]; hoursPerWeek?: number };
    if (!body?.jd || body.jd.trim().length < 40) return NextResponse.json({ error: "Paste a fuller job description." }, { status: 400 });
    const analysis = analyzeJob(body.jd.slice(0, 12000), body.skills ?? [], body.projects ?? [], body.hoursPerWeek ?? 10);
    if (analysis.detectedSkillCount === 0) return NextResponse.json({ error: "No recognizable tech skills found." }, { status: 422 });
    const narrative = await jobNarrative({ apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")), role: body.role || "Software Engineer", matchPercent: analysis.matchPercent, requiredCoverage: analysis.requiredCoverage, matched: analysis.matched, partial: analysis.partial, missing: analysis.missing, weeksToClose: analysis.weeksToClose });
    return NextResponse.json({ analysis, narrative: narrative.data, meta: narrative.meta });
  } catch {
    return NextResponse.json({ error: "Job match failed" }, { status: 500 });
  }
}
