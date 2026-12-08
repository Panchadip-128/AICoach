# Model Card — CareerProof Neuro-Symbolic Verifier

**Generated Automatically From:** `research/results/metrics.json` & `research/results/run_manifest.json`  
**Git Commit:** `5ffa4327f53fed7321e3ac2bcfb2fda48e4d6a73` · **Dataset Hash:** `7893ca7f8ae701c1` · **Timestamp:** `2026-12-08T15:22:27.544607+00:00`

## 1. System Overview
CareerProof combines neural semantic claim extraction (`gemini-3.1-flash-lite` primary, `gemini-3.5-flash-lite` failover, optional HF `Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli`) with five deterministic TypeScript verification gates (`taxonomy_id`, `line_bounds`, `verbatim_substring`, `non_negated`, `action_aligned`) and an inspectable Evidence Sufficiency abstention model.

## 2. Intended Use & Out-of-Scope Uses
- **Intended Use:** Auditable career-evidence extraction, skill-gap prioritization, and selective role recommendation for learners, mentors, and technical portfolio review.
- **Out-of-Scope Uses:** Automated hiring rejection, candidate ranking without human review, or inferring competence from absence of text (`Not demonstrated` ≠ `does not possess the skill`).

## 3. Deterministic Evaluation Summary (Synthetic/Unreviewed Benchmark, n=26)
| System | Micro-P | Micro-R | Micro-F1 (95% CI) | Unsupported Rate | Abstention F1 | Role Top-1 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **B1 Rule-Only** | 0.778 | 0.921 | 0.843 [0.753, 0.921] | 0.222 | 0.897 | 0.909 |
| **B2 LLM-Only (Simulated)** | 0.594 | 1.000 | 0.745 [0.578, 0.857] | 0.406 | 0.421 | 1.000 |
| **B7 Full 5-Gate** | 1.000 | 0.895 | 0.944 [0.852, 1.000] | 0.000 | 0.968 | 0.909 |

## 4. Limitations & Caveats
- Offline B2–B7 results evaluate the exact production TypeScript gates against deterministic simulated LLM candidates (`synthetic/unreviewed` labels). Live LLM benchmarks require `GEMINI_API_KEY` or `HF_TOKEN` via `npm run eval:live`.
- Depth tiers (`foundational`, `applied`, `production`) are produced by a deterministic regex heuristic (`inferDepthTier`), not a learned calibrated classifier.
- Evidence Sufficiency Score (`threshold=0.4`, test ECE=0.208, Brier=0.103) is a composite sufficiency index, not a calibrated posterior probability.
