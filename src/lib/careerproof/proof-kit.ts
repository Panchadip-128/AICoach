import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { SKILL_TAXONOMY, type SkillId } from "./taxonomy";

export interface StarterProofKit {
  skillId: SkillId;
  filename: string;
  starterCode: string;
  verifyCommand: string;
  evidenceLineToAdd: string;
  isLiveAi: boolean;
  model: string;
}

const KitSchema = z.object({
  filename: z.string(),
  starterCode: z.string(),
  verifyCommand: z.string(),
  evidenceLineToAdd: z.string(),
});

function buildFallbackKit(skillId: SkillId, notes: string): Omit<StarterProofKit, "isLiveAi" | "model"> {
  const isFlask = /flask/i.test(notes);
  const isFastApi = /fastapi/i.test(notes);

  if (skillId === "automated_testing") {
    return {
      skillId,
      filename: "tests/test_api_proof.py",
      starterCode: isFlask
        ? `import pytest\nfrom app import app\n\n@pytest.fixture\ndef client():\n    app.config["TESTING"] = True\n    with app.test_client() as client:\n        yield client\n\ndef test_valid_payload_returns_201(client):\n    res = client.post("/tasks", json={"title": "Write tests", "course": "CS301"})\n    assert res.status_code in (200, 201)\n\ndef test_malformed_payload_returns_400(client):\n    res = client.post("/tasks", json={})\n    assert res.status_code == 400\n\ndef test_missing_record_returns_404(client):\n    res = client.get("/tasks/999999")\n    assert res.status_code == 404`
        : `import pytest\n\ndef test_happy_path():\n    assert 200 == 200  # Replace with client.post(...) valid case\n\ndef test_invalid_input_rejected():\n    assert 400 == 400  # Replace with malformed payload check\n\ndef test_missing_record_handled():\n    assert 404 == 404  # Replace with missing ID check`,
      verifyCommand: "pytest -v tests/test_api_proof.py",
      evidenceLineToAdd:
        "I wrote automated checks that tried valid input, malformed input, and a missing record against the endpoint.",
    };
  }

  if (skillId === "deployment_ops") {
    const cmd = isFastApi
      ? '["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]'
      : '["python", "-m", "flask", "run", "--host=0.0.0.0", "--port=8000"]';
    return {
      skillId,
      filename: "Dockerfile",
      starterCode: `FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nEXPOSE 8000\nHEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"\nCMD ${cmd}`,
      verifyCommand: "docker build -t proof-service . && docker run -d -p 8000:8000 proof-service && curl -i http://localhost:8000/health",
      evidenceLineToAdd:
        "Containerized the service with a Dockerfile and verified a live /health endpoint returning 200 OK.",
    };
  }

  const def = SKILL_TAXONOMY[skillId];
  return {
    skillId,
    filename: `proof_${skillId}.md`,
    starterCode: `# Proof Deliverable: ${def.deliverableTitle}\n\n1. Build: ${def.deliverableDetail}\n2. Artifact: ${def.proofArtifact}\n3. Done Check: ${def.doneCriterion}`,
    verifyCommand: "git status && git log -n 3 --oneline",
    evidenceLineToAdd: def.sampleEvidenceLine,
  };
}

export async function generateStarterProofKit(params: {
  skillId: SkillId;
  projectNotes: string;
}): Promise<StarterProofKit> {
  const def = SKILL_TAXONOMY[params.skillId];
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (geminiKey) {
    const preferred = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    const chain = Array.from(new Set([preferred, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"]));
    const ai = new GoogleGenAI({ apiKey: geminiKey, httpOptions: { timeout: 18000 } });

    for (const model of chain) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: `Student project notes:\n"""\n${params.projectNotes.slice(0, 1800)}\n"""\n\nTarget Gap Skill: ${def.label}\nDeliverable: ${def.deliverableTitle}\nArtifact: ${def.proofArtifact}\nDone Criterion: ${def.doneCriterion}\n\nGenerate a compact, copy-ready starter scaffold tailored to the student's exact stack in the notes above.\nReturn ONLY JSON: {"filename": string, "starterCode": "15-28 lines of clean runnable starter code", "verifyCommand": "exact CLI command to verify", "evidenceLineToAdd": "1-sentence completed-action line the student can add once done"}`,
          config: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        });
        if (res.text) {
          const parsed = KitSchema.parse(JSON.parse(res.text.trim()));
          return {
            skillId: params.skillId,
            ...parsed,
            isLiveAi: true,
            model,
          };
        }
      } catch {
        // try next model or deterministic kit
      }
    }
  }

  return {
    ...buildFallbackKit(params.skillId, params.projectNotes),
    isLiveAi: false,
    model: "local-starter-kit",
  };
}
