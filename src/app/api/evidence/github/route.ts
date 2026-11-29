import { NextResponse } from "next/server";
import { inspectPublicGithubRepo } from "@/lib/careerproof/github-inspector";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { repo?: string } | null;
    const repo = typeof body?.repo === "string" ? body.repo.trim() : "";
    if (!repo) {
      return NextResponse.json(
        { error: "Enter a public GitHub repository (owner/repo or URL)." },
        { status: 400 }
      );
    }
    const inspection = await inspectPublicGithubRepo(repo);
    return NextResponse.json(inspection);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect GitHub repository.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
