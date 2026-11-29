import { NextResponse } from "next/server";
import {
  runEvidenceExtraction,
  type PreferredProvider,
} from "@/lib/careerproof/providers";
import { buildCareerProofPlan } from "@/lib/careerproof/planner";
import type { RoleId } from "@/lib/careerproof/taxonomy";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      input?: string;
      roleId?: RoleId;
      weeklyHours?: number;
      provider?: PreferredProvider;
      forceFallback?: boolean;
    } | null;

    const rawInput = typeof body?.input === "string" ? body.input.trim() : "";
    if (!rawInput) {
      return NextResponse.json(
        { error: "Please enter at least one line describing what you built, queried, tested, or shipped." },
        { status: 400 }
      );
    }
    if (rawInput.length < 15) {
      return NextResponse.json(
        { error: "Input is too short (minimum 15 characters). Add a concrete line about a project or task you completed." },
        { status: 400 }
      );
    }
    if (rawInput.length > 8000) {
      return NextResponse.json(
        { error: "Input exceeds 8,000 characters. Keep notes focused on your key projects." },
        { status: 400 }
      );
    }

    const forceMode: PreferredProvider = body?.forceFallback
      ? "local_fallback"
      : body?.provider ?? "auto";

    const extraction = await runEvidenceExtraction(rawInput, {
      forceMode,
    });

    const plan = buildCareerProofPlan({
      verified: extraction.validation.verified,
      rejected: extraction.validation.rejected,
      meta: extraction.meta,
      requestedRoleId: body?.roleId,
      weeklyHours: body?.weeklyHours,
    });

    return NextResponse.json(plan);
  } catch (error) {
    // Privacy rule: never log student profile text
    const msg = error instanceof Error ? error.message : "AI provider request failed";
    return NextResponse.json(
      {
        error: `AI analysis provider failed: ${msg}. Please retry or check server model configuration.`,
        retryable: true,
      },
      { status: 502 }
    );
  }
}
