import { NextResponse } from "next/server";
import { loadWorkspaceFromDb, saveWorkspaceToDb } from "@/db";
import type { WorkspaceState } from "@/types/career";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing workspace id" }, { status: 400 });
  return NextResponse.json({ state: await loadWorkspaceFromDb(id) });
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { state?: WorkspaceState };
    if (!body?.state?.workspaceId) return NextResponse.json({ error: "Invalid workspace" }, { status: 400 });
    const persisted = await saveWorkspaceToDb(body.state);
    return NextResponse.json({ ok: true, persisted });
  } catch {
    return NextResponse.json({ error: "Failed to save workspace" }, { status: 500 });
  }
}
