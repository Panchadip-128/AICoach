import { NextResponse } from "next/server";
import { evaluateInterviewAnswer, generateInterviewQuestion, resolveApiKey } from "@/lib/gemini";
import type { InterviewMode } from "@/types/career";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: "question" | "evaluate";
      targetRole?: string;
      mode?: InterviewMode;
      leadershipPrinciple?: string;
      gapSkills?: string[];
      previousQuestions?: string[];
      question?: string;
      skillTested?: string;
      userAnswer?: string;
    };
    const apiKey = resolveApiKey(request.headers.get("x-gemini-api-key"));
    const targetRole = body.targetRole || "Applied Scientist (GenAI & ML Research)";
    const mode: InterviewMode = body.mode || "ML Science & GenAI";
    if (body.action === "evaluate") {
      if (!body.question || !body.userAnswer || body.userAnswer.trim().length < 5) return NextResponse.json({ error: "Provide an answer first." }, { status: 400 });
      return NextResponse.json(
        await evaluateInterviewAnswer({
          targetRole,
          mode,
          leadershipPrinciple: body.leadershipPrinciple,
          question: body.question,
          skillTested: body.skillTested || targetRole,
          userAnswer: body.userAnswer,
          apiKey,
        })
      );
    }
    return NextResponse.json(
      await generateInterviewQuestion({
        targetRole,
        mode,
        leadershipPrinciple: body.leadershipPrinciple,
        gapSkills: body.gapSkills ?? [],
        previousQuestions: body.previousQuestions ?? [],
        apiKey,
      })
    );
  } catch {
    return NextResponse.json({ error: "Interview failed" }, { status: 500 });
  }
}
