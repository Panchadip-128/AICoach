import { NextResponse } from "next/server";
import { generateSkillAssessment, resolveApiKey } from "@/lib/gemini";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { skillName?: string; targetRole?: string; declaredLevel?: number };
    if (!body?.skillName) return NextResponse.json({ error: "Missing skillName" }, { status: 400 });
    return NextResponse.json(await generateSkillAssessment({ skillName: body.skillName, targetRole: body.targetRole || "Software Engineer", declaredLevel: body.declaredLevel ?? 2, apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")) }));
  } catch {
    return NextResponse.json({ error: "Assessment failed" }, { status: 500 });
  }
}
