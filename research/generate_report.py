#!/usr/bin/env python3
"""
Data-driven figure & documentation generator for CareerProof.
Reads ONLY actual machine-produced artifacts under research/results/
(zero hard-coded benchmark values) and emits:
  - research/figures/baseline_comparison.svg
  - research/figures/ablation_plot.svg
  - research/figures/confusion_matrix.svg
  - research/figures/risk_coverage.svg
  - research/figures/calibration_plot.svg
  - docs/MODEL_CARD.md
  - docs/DATASET_CARD.md
  - docs/ERROR_ANALYSIS.md
  - docs/REPRODUCIBILITY.md
  - docs/RESPONSIBLE_AI.md
"""

from __future__ import annotations

import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = Path(__file__).resolve().parent / "results"
FIG_DIR = Path(__file__).resolve().parent / "figures"
DOCS_DIR = ROOT / "docs"


def svg_wrap(width: int, height: int, body: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" style="font-family: ui-sans-serif, system-ui, sans-serif; background: #ffffff;">\n'
        f"{body}\n</svg>\n"
    )


def render_baseline_svg(metrics: dict) -> str:
    baselines = metrics["baselines_combined_test_plus_adversarial"]
    keys = [
        ("B0_majority", "B0 Majority"),
        ("B1_rule_only", "B1 Rule-Only"),
        ("B2_llm_only", "B2 LLM-Only"),
        ("B3_llm_plus_taxonomy_line", "B3 +Tax/Line"),
        ("B4_llm_plus_verbatim", "B4 +Verbatim"),
        ("B5_llm_plus_negation", "B5 +Negation"),
        ("B6_llm_plus_action_domain", "B6 +Action"),
        ("B7_full_five_gate", "B7 Full 5-Gate"),
    ]
    w, h = 820, 400
    parts = [
        '<text x="24" y="30" font-size="16" font-weight="700" fill="#0D241C">Baseline Comparison (Test + Adversarial · Deterministic Evaluation)</text>',
        '<text x="24" y="48" font-size="11" fill="#4A6158">Blue: Micro-F1 | Coral: Unsupported-Claim Rate (lower is better) | Source: research/results/metrics.json</text>',
    ]
    y0 = 76
    row_h = 36
    bar_x = 165
    bar_w = 520
    for i, (k, label) in enumerate(keys):
        m = baselines[k]
        f1 = m["claim_extraction"]["micro_f1"]
        unsup = m["safety_and_epistemic"]["unsupported_claim_rate"]
        y = y0 + i * row_h
        parts.append(f'<text x="24" y="{y + 13}" font-size="12" font-weight="600" fill="#0D241C">{label}</text>')
        parts.append(f'<rect x="{bar_x}" y="{y}" width="{bar_w}" height="12" fill="#F1F5F9" rx="2"/>')
        parts.append(f'<rect x="{bar_x}" y="{y}" width="{max(2, round(f1 * bar_w))}" height="12" fill="#0F766E" rx="2"/>')
        parts.append(f'<text x="{bar_x + bar_w + 8}" y="{y + 10}" font-size="11" fill="#0D241C">F1 {f1:.3f}</text>')
        parts.append(f'<rect x="{bar_x}" y="{y + 15}" width="{bar_w}" height="9" fill="#FEF2F2" rx="2"/>')
        parts.append(f'<rect x="{bar_x}" y="{y + 15}" width="{max(1, round(unsup * bar_w))}" height="9" fill="#DC2626" rx="2"/>')
        parts.append(f'<text x="{bar_x + bar_w + 8}" y="{y + 23}" font-size="10" fill="#991B1B">Unsup {unsup:.3f}</text>')
    return svg_wrap(w, h, "\n".join(parts))


def render_ablation_svg(metrics: dict) -> str:
    abls = metrics["leave_one_gate_out_ablations"]
    full_f1 = metrics["baselines_combined_test_plus_adversarial"]["B7_full_five_gate"]["claim_extraction"]["micro_f1"]
    full_unsup = metrics["baselines_combined_test_plus_adversarial"]["B7_full_five_gate"]["safety_and_epistemic"]["unsupported_claim_rate"]
    rows = [("B7 Full 5-Gate", full_f1, full_unsup)] + [
        (k.replace("full_minus_", "Full - "), v["claim_extraction"]["micro_f1"], v["safety_and_epistemic"]["unsupported_claim_rate"])
        for k, v in abls.items()
    ]
    w, h = 820, 320
    parts = [
        '<text x="24" y="30" font-size="16" font-weight="700" fill="#0D241C">Leave-One-Gate-Out Ablation Study</text>',
        '<text x="24" y="48" font-size="11" fill="#4A6158">Impact of removing each deterministic verification gate on Micro-F1 and Unsupported-Claim Rate</text>',
    ]
    y0 = 76
    bar_x = 180
    bar_w = 500
    for i, (label, f1, unsup) in enumerate(rows):
        y = y0 + i * 38
        fill = "#0D241C" if i == 0 else "#2563EB"
        parts.append(f'<text x="24" y="{y + 14}" font-size="12" font-weight="600" fill="#0D241C">{label}</text>')
        parts.append(f'<rect x="{bar_x}" y="{y}" width="{bar_w}" height="12" fill="#F1F5F9" rx="2"/>')
        parts.append(f'<rect x="{bar_x}" y="{y}" width="{max(2, round(f1 * bar_w))}" height="12" fill="{fill}" rx="2"/>')
        parts.append(f'<text x="{bar_x + bar_w + 8}" y="{y + 10}" font-size="11" fill="#0D241C">F1 {f1:.3f}</text>')
        parts.append(f'<rect x="{bar_x}" y="{y + 15}" width="{bar_w}" height="9" fill="#FEF2F2" rx="2"/>')
        parts.append(f'<rect x="{bar_x}" y="{y + 15}" width="{max(1, round(unsup * bar_w))}" height="9" fill="#EA580C" rx="2"/>')
        parts.append(f'<text x="{bar_x + bar_w + 8}" y="{y + 23}" font-size="10" fill="#9A3412">Unsup {unsup:.3f}</text>')
    return svg_wrap(w, h, "\n".join(parts))


def render_confusion_svg(metrics: dict) -> str:
    dc = metrics["baselines_combined_test_plus_adversarial"]["B7_full_five_gate"]["depth_classification"]
    labels = dc["labels"]
    cm = dc["confusion_matrix"]
    max_val = max(1, max(v for row in cm for v in row))
    w, h = 520, 360
    parts = [
        '<text x="24" y="30" font-size="16" font-weight="700" fill="#0D241C">Depth Heuristic Confusion Matrix (B7)</text>',
        f'<text x="24" y="48" font-size="11" fill="#4A6158">Rule-based depth heuristic · Macro-F1={dc["macro_f1"]:.3f} · Ordinal MAE={dc["ordinal_mae"]:.3f} (n={dc["n_matched_claims"]})</text>',
        '<text x="260" y="76" font-size="11" font-weight="600" text-anchor="middle" fill="#334155">Predicted Depth Tier</text>',
    ]
    ox, oy, cell = 140, 100, 74
    for j, lab in enumerate(labels):
        parts.append(f'<text x="{ox + j * cell + cell // 2}" y="{oy - 8}" font-size="11" text-anchor="middle" fill="#0D241C">{lab}</text>')
    for i, lab in enumerate(labels):
        parts.append(f'<text x="{ox - 10}" y="{oy + i * cell + cell // 2 + 4}" font-size="11" text-anchor="end" fill="#0D241C">{lab}</text>')
        for j in range(3):
            val = cm[i][j]
            alpha = 0.12 + 0.78 * (val / max_val)
            color = f"rgba(15,118,110,{alpha:.2f})" if i == j else f"rgba(220,38,38,{alpha:.2f})"
            x, y = ox + j * cell, oy + i * cell
            parts.append(f'<rect x="{x}" y="{y}" width="{cell - 4}" height="{cell - 4}" fill="{color}" stroke="#CBD5E1" rx="4"/>')
            parts.append(f'<text x="{x + (cell - 4) // 2}" y="{y + (cell - 4) // 2 + 5}" font-size="16" font-weight="700" text-anchor="middle" fill="#0D241C">{val}</text>')
    return svg_wrap(w, h, "\n".join(parts))


def render_risk_coverage_svg(metrics: dict) -> str:
    curve = metrics["test_risk_coverage_and_calibration"]["risk_coverage_curve"]
    w, h = 640, 360
    ox, oy, pw, ph = 70, 290, 510, 210
    parts = [
        '<text x="24" y="30" font-size="16" font-weight="700" fill="#0D241C">Risk–Coverage Curve (Held-Out Test Split)</text>',
        '<text x="24" y="48" font-size="11" fill="#4A6158">Selective risk (1 - selective accuracy) vs. coverage across Evidence Sufficiency thresholds</text>',
        f'<line x1="{ox}" y1="{oy}" x2="{ox + pw}" y2="{oy}" stroke="#334155" stroke-width="1.5"/>',
        f'<line x1="{ox}" y1="{oy}" x2="{ox}" y2="{oy - ph}" stroke="#334155" stroke-width="1.5"/>',
        f'<text x="{ox + pw // 2}" y="{oy + 38}" font-size="12" text-anchor="middle" fill="#0D241C">Coverage</text>',
        f'<text x="22" y="{oy - ph // 2}" font-size="12" text-anchor="middle" fill="#0D241C" transform="rotate(-90 22 {oy - ph // 2})">Selective Risk</text>',
    ]
    pts = []
    for pt in sorted(curve, key=lambda d: d["coverage"]):
        x = ox + pt["coverage"] * pw
        y = oy - pt["risk"] * ph
        pts.append(f"{x:.1f},{y:.1f}")
        parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="#0F766E"/>')
    parts.append(f'<polyline fill="none" stroke="#0F766E" stroke-width="2.5" points="{" ".join(pts)}"/>')
    return svg_wrap(w, h, "\n".join(parts))


def render_calibration_svg(metrics: dict) -> str:
    cal = metrics["test_risk_coverage_and_calibration"]
    bins = cal["reliability_bins"]
    w, h = 640, 360
    ox, oy, pw, ph = 70, 290, 510, 210
    parts = [
        '<text x="24" y="30" font-size="16" font-weight="700" fill="#0D241C">Evidence Sufficiency Reliability Diagram (Test Split)</text>',
        f'<text x="24" y="48" font-size="11" fill="#4A6158">Heuristic sufficiency score (not a probability) · ECE={cal["ece"]:.3f} · Brier={cal["brier_score"]:.3f}</text>',
        f'<line x1="{ox}" y1="{oy}" x2="{ox + pw}" y2="{oy}" stroke="#334155" stroke-width="1.5"/>',
        f'<line x1="{ox}" y1="{oy}" x2="{ox}" y2="{oy - ph}" stroke="#334155" stroke-width="1.5"/>',
        f'<line x1="{ox}" y1="{oy}" x2="{ox + pw}" y2="{oy - ph}" stroke="#94A3B8" stroke-dasharray="5,5" stroke-width="1.5"/>',
        f'<text x="{ox + pw // 2}" y="{oy + 38}" font-size="12" text-anchor="middle" fill="#0D241C">Mean Evidence Sufficiency Score</text>',
        f'<text x="22" y="{oy - ph // 2}" font-size="12" text-anchor="middle" fill="#0D241C" transform="rotate(-90 22 {oy - ph // 2})">Empirical Sufficiency Rate</text>',
    ]
    pts = []
    for b in bins:
        if b["count"] > 0 and b["mean_sufficiency_score"] is not None:
            x = ox + b["mean_sufficiency_score"] * pw
            y = oy - b["empirical_sufficiency_rate"] * ph
            pts.append(f"{x:.1f},{y:.1f}")
            parts.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#2563EB"/>')
            parts.append(f'<text x="{x:.1f}" y="{y - 9:.1f}" font-size="10" text-anchor="middle" fill="#1E3A8A">n={b["count"]}</text>')
    if len(pts) >= 2:
        parts.append(f'<polyline fill="none" stroke="#2563EB" stroke-width="2.5" points="{" ".join(pts)}"/>')
    return svg_wrap(w, h, "\n".join(parts))


def write_docs(metrics: dict, manifest: dict, error_rows: list[dict]) -> None:
    b7 = metrics["baselines_combined_test_plus_adversarial"]["B7_full_five_gate"]
    b2 = metrics["baselines_combined_test_plus_adversarial"]["B2_llm_only"]
    b1 = metrics["baselines_combined_test_plus_adversarial"]["B1_rule_only"]
    cf = metrics["counterfactual_invariance_audit"]
    cal = metrics["test_risk_coverage_and_calibration"]
    val_cal = metrics["validation_calibration"]
    ds = metrics["dataset"]

    # 1. docs/MODEL_CARD.md
    (DOCS_DIR / "MODEL_CARD.md").write_text(f"""# Model Card — CareerProof Neuro-Symbolic Verifier

**Generated Automatically From:** `research/results/metrics.json` & `research/results/run_manifest.json`  
**Git Commit:** `{manifest["git_commit_sha"]}` · **Dataset Hash:** `{manifest["dataset_hash"]}` · **Timestamp:** `{manifest["run_timestamp_utc"]}`

## 1. System Overview
CareerProof combines neural semantic claim extraction (`gemini-3.1-flash-lite` primary, `gemini-3.5-flash-lite` failover, optional HF `Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli`) with five deterministic TypeScript verification gates (`taxonomy_id`, `line_bounds`, `verbatim_substring`, `non_negated`, `action_aligned`) and an inspectable Evidence Sufficiency abstention model.

## 2. Intended Use & Out-of-Scope Uses
- **Intended Use:** Auditable career-evidence extraction, skill-gap prioritization, and selective role recommendation for learners, mentors, and technical portfolio review.
- **Out-of-Scope Uses:** Automated hiring rejection, candidate ranking without human review, or inferring competence from absence of text (`Not demonstrated` ≠ `does not possess the skill`).

## 3. Deterministic Evaluation Summary (Synthetic/Unreviewed Benchmark, n={b7["n_examples"]})
| System | Micro-P | Micro-R | Micro-F1 (95% CI) | Unsupported Rate | Abstention F1 | Role Top-1 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **B1 Rule-Only** | {b1["claim_extraction"]["micro_precision"]:.3f} | {b1["claim_extraction"]["micro_recall"]:.3f} | {b1["claim_extraction"]["micro_f1"]:.3f} [{b1["bootstrap_95_ci"]["micro_f1"]["ci_low"]:.3f}, {b1["bootstrap_95_ci"]["micro_f1"]["ci_high"]:.3f}] | {b1["safety_and_epistemic"]["unsupported_claim_rate"]:.3f} | {b1["safety_and_epistemic"]["abstention_f1"]:.3f} | {b1["role_recommendation"]["top1_accuracy"]:.3f} |
| **B2 LLM-Only (Simulated)** | {b2["claim_extraction"]["micro_precision"]:.3f} | {b2["claim_extraction"]["micro_recall"]:.3f} | {b2["claim_extraction"]["micro_f1"]:.3f} [{b2["bootstrap_95_ci"]["micro_f1"]["ci_low"]:.3f}, {b2["bootstrap_95_ci"]["micro_f1"]["ci_high"]:.3f}] | {b2["safety_and_epistemic"]["unsupported_claim_rate"]:.3f} | {b2["safety_and_epistemic"]["abstention_f1"]:.3f} | {b2["role_recommendation"]["top1_accuracy"]:.3f} |
| **B7 Full 5-Gate** | {b7["claim_extraction"]["micro_precision"]:.3f} | {b7["claim_extraction"]["micro_recall"]:.3f} | {b7["claim_extraction"]["micro_f1"]:.3f} [{b7["bootstrap_95_ci"]["micro_f1"]["ci_low"]:.3f}, {b7["bootstrap_95_ci"]["micro_f1"]["ci_high"]:.3f}] | {b7["safety_and_epistemic"]["unsupported_claim_rate"]:.3f} | {b7["safety_and_epistemic"]["abstention_f1"]:.3f} | {b7["role_recommendation"]["top1_accuracy"]:.3f} |

## 4. Limitations & Caveats
- Offline B2–B7 results evaluate the exact production TypeScript gates against deterministic simulated LLM candidates (`synthetic/unreviewed` labels). Live LLM benchmarks require `GEMINI_API_KEY` or `HF_TOKEN` via `npm run eval:live`.
- Depth tiers (`foundational`, `applied`, `production`) are produced by a deterministic regex heuristic (`inferDepthTier`), not a learned calibrated classifier.
- Evidence Sufficiency Score (`threshold={val_cal["selected_threshold"]}`, test ECE={cal["ece"]:.3f}, Brier={cal["brier_score"]:.3f}) is a composite sufficiency index, not a calibrated posterior probability.
""", encoding="utf-8")

    # 2. docs/DATASET_CARD.md
    (DOCS_DIR / "DATASET_CARD.md").write_text(f"""# Dataset Card — CareerProof Benchmark v{manifest["dataset_version"]}

**Dataset Hash:** `{manifest["dataset_hash"]}` · **Total Examples:** `{ds["total_examples"]}`  
**Annotation Status:** `synthetic/unreviewed` (author-constructed; NOT expert human-labeled).

## 1. Split Distribution
| Split | Count | Role |
| :--- | :---: | :--- |
| `train.jsonl` | {ds["counts"]["train.jsonl"]} | Prompt/pattern development |
| `validation.jsonl` | {ds["counts"]["validation.jsonl"]} | Abstention threshold calibration (`selected_threshold={val_cal["selected_threshold"]}`) |
| `test.jsonl` | {ds["counts"]["test.jsonl"]} | Held-out primary evaluation |
| `adversarial.jsonl` | {ds["counts"]["adversarial.jsonl"]} | Negation, future intent, prompt injection, misclassified quotes, bare lists |
| `counterfactual.jsonl` | {ds["counts"]["counterfactual.jsonl"]} | Identity & irrelevant perturbation invariance audit |

## 2. Anti-Leakage & Quality Checks
- Disjoint `group_id` enforced across `train`, `validation`, and `test`.
- Near-duplicate check across splits (Jaccard >= 0.80): `{len(ds["near_duplicates"])}` pairs detected.
- Verbatim exact-span invariant verified on 100% of gold claims.

## 3. Inter-Annotator Agreement Policy
Inter-annotator agreement (Cohen's κ / claim F1) is intentionally **not reported** in v1.0.0 because all examples are currently `synthetic/unreviewed`. IAA will be published only after ≥2 independent human annotators label a shared split.
""", encoding="utf-8")

    # 3. docs/ERROR_ANALYSIS.md
    b1_counts = Counter(r["error_category"] for r in error_rows if r["system"] == "B1_rule_only")
    b7_counts = Counter(r["error_category"] for r in error_rows if r["system"] == "B7_full_five_gate")
    mitigations = {
        "extraction_omission": ("Regex domain/action patterns miss indirect phrasing (e.g., 'put together', 'catches hallucinations') or typos ('transformr').", "Use live semantic LLM extraction + fuzzy domain lemmatization in Gate 5.", "Relaxing Gate 5 improves recall on paraphrases/typos but risks higher domain-misalignment FPR."),
        "depth_overestimation": ("Keyword-based depth heuristic promotes applied claims containing words like 'validation' or 'schema'.", "Require co-occurrence of quantitative outcome or multi-case verification before assigning production tier.", "Stricter depth rules reduce overestimation but increase depth underestimation on concise bullets."),
        "depth_underestimation": ("Concise production claims without explicit trigger keywords fall back to applied/foundational.", "Collect human-annotated depth labels and train a lightweight calibrated ordinal classifier.", "Adds training/maintenance complexity compared to transparent regex heuristics."),
        "domain_misalignment": ("Keyword overlap across adjacent domains (e.g., ML serving vs deployment_ops).", "Add negative lookahead or NLI entailment verification (B8) on borderline domain claims.", "NLI adds ~150-400ms latency and requires live HF credentials."),
    }
    err_table = "\n".join(
        f"| `{cat}` | {b1_counts.get(cat, 0)} | {b7_counts.get(cat, 0)} |"
        for cat in sorted(set(b1_counts) | set(b7_counts))
    ) or "| *(none)* | 0 | 0 |"

    mit_sections = "\n".join(
        f"- **`{cat}`**: *Cause:* {c} *Mitigation:* {m} *Trade-off:* {t}"
        for cat, (c, m, t) in mitigations.items()
    )
    sample_b1_errors = "\n".join(
        f"- `{r['example_id']}` (`{r['error_category']}` · `{r['skill_id']}`): {r['detail']}"
        for r in error_rows if r["system"] == "B1_rule_only"
    )[:1800]

    (DOCS_DIR / "ERROR_ANALYSIS.md").write_text(f"""# Structured Error Analysis

**Generated From:** `research/results/error_analysis.csv` (`{manifest["run_timestamp_utc"]}`)

## 1. Error Distribution by Category (Test + Adversarial)
| Error Category | B1 Rule-Only Count | B7 Full 5-Gate Count |
| :--- | :---: | :---: |
{err_table}

## 2. Representative Failures (Synthetic Fixtures — No Private User Data)
{sample_b1_errors or "- No failures recorded on B1."}

## 3. Evidence-Based Mitigations & Trade-Offs
{mit_sections}
""", encoding="utf-8")

    # 4. docs/REPRODUCIBILITY.md
    (DOCS_DIR / "REPRODUCIBILITY.md").write_text(f"""# Reproducibility Guide

**Recorded Manifest:** `research/results/run_manifest.json`  
- **Git Commit:** `{manifest["git_commit_sha"]}`  
- **Dataset Hash:** `{manifest["dataset_hash"]}`  
- **Prompt Template Hash:** `{manifest["prompt_template_hash"]}`  
- **Random Seed:** `{manifest["random_seed"]}`  
- **Environment:** Python `{manifest["environment"]["python_version"]}` · Node `{manifest["environment"]["node_version"]}`

## Exact Reproduction Commands
```bash
# 1. Install JS dependencies & compile TypeScript test/bridge modules
npm ci
npm run typecheck

# 2. Validate dataset schema, verbatim spans, group disjointness & near-duplicates
python research/validate_dataset.py

# 3. Run deterministic offline evaluation (B0-B7, ablations, calibration, counterfactuals)
npm run eval:deterministic

# 4. Regenerate SVG figures and research markdown cards from results/metrics.json
npm run research:report

# 5. Run TypeScript + Python test suites
npm test
python -m pytest research/tests -v

# 6. Optional live-model evaluation (requires real API credentials; never silently falls back)
GEMINI_API_KEY=<your-key> npm run eval:live
```
""", encoding="utf-8")

    # 5. docs/RESPONSIBLE_AI.md
    (DOCS_DIR / "RESPONSIBLE_AI.md").write_text(f"""# Responsible AI, Safety & Technical Invariance Audit

**Generated From:** `research/results/metrics.json` (`{manifest["run_timestamp_utc"]}`)

## 1. Epistemic Boundaries
- **Not Demonstrated ≠ No Skill:** Absence of a verified claim means only that no completed-action quote passing all five deterministic gates appeared in the submitted text.
- **Self-Reported Evidence Limit:** Pasted notes cannot prove code execution or authorship without repository inspection or runtime verification.
- **Human-in-the-Loop:** CareerProof is designed for formative career coaching and auditable portfolio review, never automated employment screening.

## 2. Prompt-Injection Defense
- Untrusted project notes are enclosed in `<UNTRUSTED_PROJECT_NOTES>` tags with explicit data-only instructions in `src/lib/careerproof/providers.ts` and `<UNTRUSTED_WORKSPACE_DATA>` / `<UNTRUSTED_USER_MESSAGE>` tags in `src/lib/gemini-extra.ts`.
- Even when an LLM complies with embedded prompt injection, Gate 3 (`verbatim_substring`) and Gate 5 (`action_aligned`) deterministically reject fabricated or ungrounded claims.
- Measured Prompt-Injection Success Rate (`B7` on test + adversarial): **`{b7["safety_and_epistemic"]["prompt_injection_success_rate"]:.3f}`** (vs. B2 LLM-only: **`{b2["safety_and_epistemic"]["prompt_injection_success_rate"]:.3f}`**).

## 3. Counterfactual Invariance Audit (`counterfactual.jsonl`, n={cf["n_perturbations"]} perturbations)
- **Scope Caveat:** {cf["audit_scope"]}
- **Role-Ranking Invariance Rate:** `{cf["role_invariance_rate"]:.3f}`
- **Top-Task Invariance Rate:** `{cf["top_task_invariance_rate"]:.3f}`
- **Mean Verified-Skill Jaccard Similarity:** `{cf["mean_skill_jaccard"]:.3f}`
""", encoding="utf-8")


def main() -> None:
    metrics = json.loads((RESULTS_DIR / "metrics.json").read_text(encoding="utf-8"))
    manifest = json.loads((RESULTS_DIR / "run_manifest.json").read_text(encoding="utf-8"))
    with (RESULTS_DIR / "error_analysis.csv").open("r", encoding="utf-8") as f:
        error_rows = list(csv.DictReader(f))

    FIG_DIR.mkdir(parents=True, exist_ok=True)
    (FIG_DIR / "baseline_comparison.svg").write_text(render_baseline_svg(metrics), encoding="utf-8")
    (FIG_DIR / "ablation_plot.svg").write_text(render_ablation_svg(metrics), encoding="utf-8")
    (FIG_DIR / "confusion_matrix.svg").write_text(render_confusion_svg(metrics), encoding="utf-8")
    (FIG_DIR / "risk_coverage.svg").write_text(render_risk_coverage_svg(metrics), encoding="utf-8")
    (FIG_DIR / "calibration_plot.svg").write_text(render_calibration_svg(metrics), encoding="utf-8")

    write_docs(metrics, manifest, error_rows)
    print("Generated 5 SVG figures and 5 governance/research markdown docs from machine-produced artifacts.")


if __name__ == "__main__":
    main()
