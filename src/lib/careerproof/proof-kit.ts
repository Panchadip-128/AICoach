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

  if (skillId === "ml_evaluation_science") {
    return {
      skillId,
      filename: "evals/run_rag_eval.py",
      starterCode: `import json, random, statistics\n\nGOLDEN = [\n    {"q": "return policy window", "gold_id": "doc_12", "retrieved": ["doc_12", "doc_4"], "grounded": True},\n    {"q": "warranty exclusions", "gold_id": "doc_31", "retrieved": ["doc_9", "doc_31"], "grounded": True},\n    {"q": "international shipping", "gold_id": "doc_7", "retrieved": ["doc_3", "doc_8"], "grounded": False},\n]\n\ndef recall_at_k(items, k=5):\n    return sum(1 for x in items if x["gold_id"] in x["retrieved"][:k]) / len(items)\n\ndef bootstrap_ci(values, n=500, seed=42):\n    rng = random.Random(seed)\n    means = sorted(statistics.mean(rng.choices(values, k=len(values))) for _ in range(n))\n    return round(means[int(0.025 * n)], 3), round(means[int(0.975 * n)], 3)\n\nfaithfulness = [1.0 if x["grounded"] else 0.0 for x in GOLDEN]\nreport = {\n    "recall_at_5": round(recall_at_k(GOLDEN, 5), 3),\n    "faithfulness": round(statistics.mean(faithfulness), 3),\n    "faithfulness_95_ci": bootstrap_ci(faithfulness),\n}\nprint(json.dumps(report, indent=2))`,
      verifyCommand: "python evals/run_rag_eval.py",
      evidenceLineToAdd:
        "Built an automated evaluation harness measuring Recall@5, citation faithfulness, and 95% bootstrap confidence intervals across golden queries.",
    };
  }

  if (skillId === "llm_rag_agents") {
    return {
      skillId,
      filename: "src/rag_pipeline.py",
      starterCode: `from dataclasses import dataclass\nimport math\n\n@dataclass\nclass Chunk:\n    doc_id: str\n    text: str\n    embedding: list[float]\n\ndef cosine(a: list[float], b: list[float]) -> float:\n    dot = sum(x * y for x, y in zip(a, b))\n    return dot / (math.sqrt(sum(x*x for x in a)) * math.sqrt(sum(y*y for y in b)) + 1e-9)\n\ndef hybrid_retrieve(query: str, q_emb: list[float], chunks: list[Chunk], k: int = 3):\n    q_terms = set(query.lower().split())\n    scored = []\n    for c in chunks:\n        lexical = len(q_terms & set(c.text.lower().split())) / max(1, len(q_terms))\n        dense = cosine(q_emb, c.embedding)\n        scored.append((0.4 * lexical + 0.6 * dense, c))\n    return [c for _, c in sorted(scored, key=lambda x: x[0], reverse=True)[:k]]`,
      verifyCommand: "python -c \"import src.rag_pipeline as r; print('RAG module ready:', hasattr(r, 'hybrid_retrieve'))\"",
      evidenceLineToAdd:
        "Built a hybrid lexical and dense embedding RAG retriever returning top-k grounded source chunks with citation IDs.",
    };
  }

  if (skillId === "finetuning_alignment") {
    return {
      skillId,
      filename: "scripts/train_lora_sft.py",
      starterCode: `from peft import LoraConfig, get_peft_model\nfrom transformers import AutoModelForCausalLM, AutoTokenizer\nimport torch\n\nMODEL_ID = "Qwen/Qwen2.5-1.5B-Instruct"\ntokenizer = AutoTokenizer.from_pretrained(MODEL_ID)\nbase_model = AutoModelForCausalLM.from_pretrained(MODEL_ID, torch_dtype=torch.bfloat16)\n\nlora_cfg = LoraConfig(\n    r=16, lora_alpha=32, lora_dropout=0.05,\n    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],\n    task_type="CAUSAL_LM",\n)\nmodel = get_peft_model(base_model, lora_cfg)\nmodel.print_trainable_parameters()\n# Next: pass into TRL SFTTrainer / DPOTrainer and log held-out eval loss`,
      verifyCommand: "python scripts/train_lora_sft.py",
      evidenceLineToAdd:
        "Fine-tuned an open-weights LLM using PyTorch PEFT LoRA adapters and evaluated validation loss against the base checkpoint.",
    };
  }

  if (skillId === "deep_learning_research") {
    return {
      skillId,
      filename: "experiments/ablation_runner.py",
      starterCode: `import json, torch, torch.nn as nn\n\ndef run_ablation(use_layernorm: bool, seed: int = 42) -> float:\n    torch.manual_seed(seed)\n    x = torch.randn(128, 32)\n    y = (x[:, :4].sum(dim=1) > 0).float().unsqueeze(1)\n    layers = [nn.Linear(32, 64), nn.LayerNorm(64) if use_layernorm else nn.Identity(), nn.GELU(), nn.Linear(64, 1)]\n    model = nn.Sequential(*layers)\n    opt = torch.optim.AdamW(model.parameters(), lr=1e-2)\n    loss_fn = nn.BCEWithLogitsLoss()\n    for _ in range(80):\n        opt.zero_grad(); loss = loss_fn(model(x), y); loss.backward(); opt.step()\n    return round(float(loss.item()), 4)\n\nresults = {cfg: [run_ablation(cfg == "with_ln", s) for s in (7, 42, 99)] for cfg in ("baseline", "with_ln")}\nprint(json.dumps(results, indent=2))`,
      verifyCommand: "python experiments/ablation_runner.py",
      evidenceLineToAdd:
        "Implemented a seeded PyTorch ablation study comparing baseline vs LayerNorm variants across 3 random seeds with loss diagnostics.",
    };
  }

  if (skillId === "ml_systems_serving") {
    return {
      skillId,
      filename: "serving/benchmark_inference.py",
      starterCode: `import asyncio, time, statistics, urllib.request\n\nURL = "http://localhost:8000/health"\n\nasync def probe():\n    t0 = time.perf_counter()\n    await asyncio.to_thread(urllib.request.urlopen, URL, None, 5)\n    return (time.perf_counter() - t0) * 1000\n\nasync def main(n=40):\n    latencies = sorted(await asyncio.gather(*[probe() for _ in range(n)]))\n    p50 = latencies[int(0.50 * n)]\n    p95 = latencies[int(0.95 * n) - 1]\n    p99 = latencies[min(n - 1, int(0.99 * n))]\n    print(f"n={n} p50={p50:.1f}ms p95={p95:.1f}ms p99={p99:.1f}ms mean={statistics.mean(latencies):.1f}ms")\n\nasyncio.run(main())`,
      verifyCommand: "python serving/benchmark_inference.py",
      evidenceLineToAdd:
        "Benchmarked concurrent ML inference serving throughput and measured p50, p95, and p99 latency under load.",
    };
  }

  if (skillId === "algorithms_coding") {
    return {
      skillId,
      filename: "src/top_k_retriever.py",
      starterCode: `import heapq\nfrom typing import Iterable\n\ndef top_k_streaming(scored_docs: Iterable[tuple[float, str]], k: int) -> list[tuple[float, str]]:\n    """O(N log k) time, O(k) space min-heap top-k retrieval."""\n    if k <= 0:\n        return []\n    heap: list[tuple[float, str]] = []\n    for score, doc_id in scored_docs:\n        if len(heap) < k:\n            heapq.heappush(heap, (score, doc_id))\n        elif score > heap[0][0]:\n            heapq.heapreplace(heap, (score, doc_id))\n    return sorted(heap, key=lambda x: x[0], reverse=True)\n\nif __name__ == "__main__":\n    assert top_k_streaming([(0.2, "a"), (0.9, "b"), (0.7, "c")], 2) == [(0.9, "b"), (0.7, "c")]\n    print("All O(N log k) top-k checks passed.")`,
      verifyCommand: "python src/top_k_retriever.py",
      evidenceLineToAdd:
        "Implemented an O(N log k) min-heap top-k streaming retrieval algorithm in Python with complexity analysis and edge-case checks.",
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
