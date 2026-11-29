import { NextResponse } from "next/server";
import { generateTaskStudyGuide, resolveApiKey } from "@/lib/gemini";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { taskTitle?: string; skillTag?: string; targetRole?: string };
    if (!body?.taskTitle) return NextResponse.json({ error: "Missing taskTitle" }, { status: 400 });
    return NextResponse.json(await generateTaskStudyGuide({ taskTitle: body.taskTitle, skillTag: body.skillTag || "Engineering", targetRole: body.targetRole || "Software Engineer", apiKey: resolveApiKey(request.headers.get("x-gemini-api-key")) }));
  } catch {
    return NextResponse.json({ error: "Study guide failed" }, { status: 500 });
  }
}
