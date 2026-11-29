import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import type { WorkspaceState } from "@/types/career";

let cachedClient: Client | null = null;
let tableInitialized = false;

function getDatabaseUrl(): string | null {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.VERCEL) return "file:/tmp/pathforge.db";
  const dataDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    return `file:${path.join(dataDir, "pathforge.db")}`;
  } catch {
    return null;
  }
}

async function getDb() {
  const url = getDatabaseUrl();
  if (!url) return null;
  if (!cachedClient) {
    cachedClient = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
  }
  if (!tableInitialized) {
    await cachedClient.execute(`
      CREATE TABLE IF NOT EXISTS workspaces (
        id TEXT PRIMARY KEY,
        persona_id TEXT,
        student_name TEXT NOT NULL,
        target_role TEXT NOT NULL,
        state_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    tableInitialized = true;
  }
  return drizzle(cachedClient, { schema });
}

export async function loadWorkspaceFromDb(workspaceId: string): Promise<WorkspaceState | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const rows = await db.select().from(schema.workspaces).where(eq(schema.workspaces.id, workspaceId)).limit(1);
    return rows.length ? (JSON.parse(rows[0].stateJson) as WorkspaceState) : null;
  } catch {
    return null;
  }
}

export async function saveWorkspaceToDb(state: WorkspaceState): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    const now = new Date().toISOString();
    const payload = {
      id: state.workspaceId,
      personaId: state.personaId ?? null,
      studentName: state.profile.name || "Student",
      targetRole: state.profile.careerGoal || "Undecided",
      stateJson: JSON.stringify({ ...state, lastSavedAt: now }),
      updatedAt: now,
    };
    await db
      .insert(schema.workspaces)
      .values(payload)
      .onConflictDoUpdate({
        target: schema.workspaces.id,
        set: {
          personaId: payload.personaId,
          studentName: payload.studentName,
          targetRole: payload.targetRole,
          stateJson: payload.stateJson,
          updatedAt: payload.updatedAt,
        },
      });
    return true;
  } catch {
    return false;
  }
}
