import { NextResponse } from "next/server";
import { ALLOWED_SKILL_IDS, type SkillId } from "@/lib/careerproof/taxonomy";
import { generateStarterProofKit } from "@/lib/careerproof/proof-kit";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      skillId?: string;
      projectNotes?: string;
    } | null;

    const skillId = String(body?.skillId || "") as SkillId;
    if (!ALLOWED_SKILL_IDS.includes(skillId)) {
      return NextResponse.json({ error: "Invalid skillId" }, { status: 400 });
    }
    const kit = await generateStarterProofKit({
      skillId,
      projectNotes: String(body?.projectNotes || ""),
    });
    return NextResponse.json(kit);
  } catch {
    return NextResponse.json({ error: "Failed to generate starter proof kit" }, { status: 500 });
  }
}
