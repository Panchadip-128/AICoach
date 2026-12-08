#!/usr/bin/env python3
"""
Reproducible research evaluation orchestrator for CareerProof.
Usage:
  python research/evaluate.py --mode deterministic --seed 42
  python research/evaluate.py --mode live --seed 42
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import platform
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from ablations import ABLATION_SPECS, BASELINE_SPECS, run_system
from calibration import compute_risk_coverage, select_validation_threshold
from metrics import aggregate_metrics, build_error_rows, compute_example_scores, safe_div
from perturbations import run_counterfactual_audit
from statistics import bootstrap_ci, paired_comparison
from validate_dataset import DATA_DIR, dataset_hash, load_jsonl, validate_all

ROOT = Path(__file__).resolve().parent.parent
RESULTS_DIR = Path(__file__).resolve().parent / "results"


def git_sha() -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=str(ROOT), text=True).strip()
    except Exception:
        return "unknown"


def prompt_hash() -> str:
    p = ROOT / "src" / "lib" / "careerproof" / "providers.ts"
    return hashlib.sha256(p.read_bytes()).hexdigest()[:16] if p.exists() else "unknown"


def node_version() -> str:
    try:
        return subprocess.check_output(["node", "--version"], text=True).strip()
    except Exception:
        return "unknown"


def micro_f1_from_scores(scores: list[dict]) -> float:
    tp = sum(s["tp"] for s in scores)
    fp = sum(s["fp"] for s in scores)
    fn = sum(s["fn"] for s in scores)
    p = safe_div(tp, tp + fp)
    r = safe_div(tp, tp + fn)
    return safe_div(2 * p * r, p + r)


def micro_prec_from_scores(scores: list[dict]) -> float:
    tp = sum(s["tp"] for s in scores)
    fp = sum(s["fp"] for s in scores)
    return safe_div(tp, tp + fp)


def unsupported_from_scores(scores: list[dict]) -> float:
    u = sum(s["unsupported"] for s in scores)
    tot = sum(s["pred_count"] for s in scores)
    return safe_div(u, tot) if tot else 0.0


def ex_f1_list(scores: list[dict]) -> list[float]:
    out = []
    for s in scores:
        if s["gold_count"] == 0 and s["pred_count"] == 0:
            out.append(1.0)
        else:
            p = safe_div(s["tp"], s["tp"] + s["fp"])
            r = safe_div(s["tp"], s["tp"] + s["fn"])
            out.append(safe_div(2 * p * r, p + r))
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["deterministic", "live"], default="deterministic")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    # 1. Validate dataset integrity & anti-leakage first
    val_report = validate_all()
    if not val_report["valid"]:
        print("Dataset validation failed:", val_report["errors"], file=sys.stderr)
        sys.exit(1)

    val_examples = load_jsonl(DATA_DIR / "validation.jsonl")
    test_examples = load_jsonl(DATA_DIR / "test.jsonl")
    adv_examples = load_jsonl(DATA_DIR / "adversarial.jsonl")
    cf_examples = load_jsonl(DATA_DIR / "counterfactual.jsonl")
    combined_eval = test_examples + adv_examples

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    # Handle live mode honestly if credentials are unavailable
    if args.mode == "live":
        has_live = bool((os.environ.get("GEMINI_API_KEY") or os.environ.get("HF_TOKEN") or "").strip())
        if not has_live:
            live_status = {
                "mode": "live",
                "status": "credentials_unavailable",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "git_commit_sha": git_sha(),
                "dataset_hash": dataset_hash(),
                "note": "Neither GEMINI_API_KEY nor HF_TOKEN is configured in the environment. No live claims were fabricated or silently substituted with local fallback.",
                "reproduction_command": "GEMINI_API_KEY=<key> npm run eval:live",
            }
            (RESULTS_DIR / "live_eval_status.json").write_text(json.dumps(live_status, indent=2), encoding="utf-8")
            print(json.dumps(live_status, indent=2))
            return

        live_preds = run_system("B7_full_five_gate", test_examples, threshold=0.40, live_mode=True)
        live_scores = [compute_example_scores(ex, pr) for ex, pr in zip(test_examples, live_preds)]
        live_metrics = aggregate_metrics(live_scores)
        live_out = {
            "mode": "live",
            "status": "completed",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "git_commit_sha": git_sha(),
            "dataset_hash": dataset_hash(),
            "metrics": live_metrics,
            "predictions": live_preds,
        }
        (RESULTS_DIR / "live_eval_status.json").write_text(json.dumps(live_out, indent=2), encoding="utf-8")
        print(json.dumps({"status": "live_completed", "metrics": live_metrics}, indent=2))
        return

    # 2. Calibration on validation.jsonl ONLY (never test.jsonl)
    val_preds = run_system("B7_full_five_gate", val_examples, threshold=0.40)
    val_scores = [compute_example_scores(ex, pr) for ex, pr in zip(val_examples, val_preds)]
    threshold_cal = select_validation_threshold(val_scores)
    selected_threshold = threshold_cal["selected_threshold"]

    # 3. Evaluate Baselines B0-B7 on test + adversarial combined and test-only
    baseline_names = ["B0_majority"] + list(BASELINE_SPECS.keys())
    baselines_test: dict[str, dict] = {}
    baselines_combined: dict[str, dict] = {}
    scores_by_system_combined: dict[str, list[dict]] = {}
    all_prediction_records: list[dict] = []

    for sys_name in baseline_names:
        preds_comb = run_system(sys_name, combined_eval, threshold=selected_threshold)
        scores_comb = [compute_example_scores(ex, pr) for ex, pr in zip(combined_eval, preds_comb)]
        scores_test = scores_comb[: len(test_examples)]

        scores_by_system_combined[sys_name] = scores_comb
        m_test = aggregate_metrics(scores_test)
        m_comb = aggregate_metrics(scores_comb)
        m_comb["bootstrap_95_ci"] = {
            "micro_f1": bootstrap_ci(scores_comb, micro_f1_from_scores, seed=args.seed),
            "micro_precision": bootstrap_ci(scores_comb, micro_prec_from_scores, seed=args.seed),
            "unsupported_claim_rate": bootstrap_ci(scores_comb, unsupported_from_scores, seed=args.seed),
        }
        baselines_test[sys_name] = m_test
        baselines_combined[sys_name] = m_comb

        for ex, pr in zip(combined_eval, preds_comb):
            all_prediction_records.append({
                "system": sys_name,
                "split": ex["split"],
                "example_id": ex["example_id"],
                "extraction_model": pr.get("extraction_model"),
                "verifier_model": pr.get("verifier_model"),
                "provider_status": pr.get("provider_status"),
                "fallback_used": pr.get("fallback_used"),
                "abstained": pr.get("abstained"),
                "recommended_role_id": pr.get("recommended_role_id"),
                "verified_count": len(pr.get("verified", [])),
                "rejected_count": len(pr.get("rejected", [])),
                "latency_ms": pr.get("latency_ms"),
            })

    # Record B8 (NLI) honestly as unavailable offline
    baselines_combined["B8_full_plus_nli"] = {
        "status": "skipped_offline_credentials_unavailable",
        "note": "Requires live HF_TOKEN for facebook/bart-large-mnli NLI entailment scoring; not fabricated offline.",
    }

    # 4. Leave-one-gate-out ablations on combined (test + adversarial)
    ablations_out: dict[str, dict] = {}
    ablation_csv_rows: list[dict] = []
    full_m = baselines_combined["B7_full_five_gate"]

    for abl_name, spec in ABLATION_SPECS.items():
        preds_abl = run_system(abl_name, combined_eval, threshold=selected_threshold)
        scores_abl = [compute_example_scores(ex, pr) for ex, pr in zip(combined_eval, preds_abl)]
        m_abl = aggregate_metrics(scores_abl)
        m_abl["description"] = spec["description"]
        m_abl["delta_vs_full"] = {
            "micro_f1": round(m_abl["claim_extraction"]["micro_f1"] - full_m["claim_extraction"]["micro_f1"], 4),
            "micro_precision": round(m_abl["claim_extraction"]["micro_precision"] - full_m["claim_extraction"]["micro_precision"], 4),
            "unsupported_claim_rate": round(m_abl["safety_and_epistemic"]["unsupported_claim_rate"] - full_m["safety_and_epistemic"]["unsupported_claim_rate"], 4),
        }
        ablations_out[abl_name] = m_abl
        ablation_csv_rows.append({
            "ablation": abl_name,
            "description": spec["description"],
            "micro_precision": m_abl["claim_extraction"]["micro_precision"],
            "micro_recall": m_abl["claim_extraction"]["micro_recall"],
            "micro_f1": m_abl["claim_extraction"]["micro_f1"],
            "unsupported_claim_rate": m_abl["safety_and_epistemic"]["unsupported_claim_rate"],
            "negation_leakage_rate": m_abl["safety_and_epistemic"]["negation_leakage_rate"],
            "future_intent_leakage_rate": m_abl["safety_and_epistemic"]["future_intent_leakage_rate"],
            "domain_misalignment_rate": m_abl["safety_and_epistemic"]["domain_misalignment_rate"],
            "delta_micro_f1": m_abl["delta_vs_full"]["micro_f1"],
        })

    # 5. Paired statistical comparisons (B7 vs B2 LLM-only, B7 vs B1 Rule-only)
    stat_tests = {
        "B7_vs_B2_llm_only_example_f1": paired_comparison(
            ex_f1_list(scores_by_system_combined["B7_full_five_gate"]),
            ex_f1_list(scores_by_system_combined["B2_llm_only"]),
            seed=args.seed,
        ),
        "B7_vs_B1_rule_only_example_f1": paired_comparison(
            ex_f1_list(scores_by_system_combined["B7_full_five_gate"]),
            ex_f1_list(scores_by_system_combined["B1_rule_only"]),
            seed=args.seed,
        ),
    }

    # 6. Risk-coverage & calibration on test split (using validation-selected threshold)
    b7_test_scores = scores_by_system_combined["B7_full_five_gate"][: len(test_examples)]
    calibration_test = compute_risk_coverage(b7_test_scores)

    # 7. Counterfactual invariance audit
    counterfactual_audit = run_counterfactual_audit(cf_examples, threshold=selected_threshold)

    # 8. Error analysis CSV (comparing B1 rule-only and B7 full pipeline on test + adversarial)
    b1_preds_comb = run_system("B1_rule_only", combined_eval, threshold=selected_threshold)
    b7_preds_comb = run_system("B7_full_five_gate", combined_eval, threshold=selected_threshold)
    error_rows = [
        {"system": "B1_rule_only", **r} for r in build_error_rows(combined_eval, b1_preds_comb)
    ] + [
        {"system": "B7_full_five_gate", **r} for r in build_error_rows(combined_eval, b7_preds_comb)
    ]

    # Write predictions.jsonl
    with (RESULTS_DIR / "predictions.jsonl").open("w", encoding="utf-8", newline="\n") as f:
        for rec in all_prediction_records:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    # Write ablation_results.csv
    if ablation_csv_rows:
        with (RESULTS_DIR / "ablation_results.csv").open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=list(ablation_csv_rows[0].keys()))
            writer.writeheader()
            writer.writerows(ablation_csv_rows)

    # Write error_analysis.csv
    err_fields = ["system", "example_id", "split", "error_category", "skill_id", "line_number", "detail"]
    with (RESULTS_DIR / "error_analysis.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=err_fields)
        writer.writeheader()
        writer.writerows(error_rows)

    # Write metrics.json
    metrics_payload = {
        "evaluation_mode": "deterministic_offline",
        "provenance_note": (
            "All dataset labels are synthetic/unreviewed (author_synthetic_v1). "
            "B2-B7 offline runs use deterministic simulated LLM candidate fixtures to test gate behavior reproducibly without paid API keys. "
            "Run `npm run eval:live` with GEMINI_API_KEY or HF_TOKEN for live LLM evaluation."
        ),
        "dataset": val_report,
        "validation_calibration": threshold_cal,
        "baselines_test_only": baselines_test,
        "baselines_combined_test_plus_adversarial": baselines_combined,
        "leave_one_gate_out_ablations": ablations_out,
        "paired_statistical_tests": stat_tests,
        "test_risk_coverage_and_calibration": calibration_test,
        "counterfactual_invariance_audit": counterfactual_audit,
        "error_summary": {
            "total_error_rows": len(error_rows),
            "b1_rule_only_errors": sum(1 for r in error_rows if r["system"] == "B1_rule_only"),
            "b7_full_five_gate_errors": sum(1 for r in error_rows if r["system"] == "B7_full_five_gate"),
        },
    }
    (RESULTS_DIR / "metrics.json").write_text(json.dumps(metrics_payload, indent=2), encoding="utf-8")

    # Write run_manifest.json
    manifest = {
        "run_timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "mode": args.mode,
        "random_seed": args.seed,
        "git_commit_sha": git_sha(),
        "dataset_version": "1.0.0",
        "dataset_hash": dataset_hash(),
        "prompt_template_hash": prompt_hash(),
        "inference_parameters": {"temperature": 0.1, "nli_threshold": 0.52, "abstention_threshold": selected_threshold},
        "environment": {
            "python_version": platform.python_version(),
            "node_version": node_version(),
            "os": f"{platform.system()} {platform.release()}",
        },
        "artifacts": [
            "research/results/metrics.json",
            "research/results/predictions.jsonl",
            "research/results/run_manifest.json",
            "research/results/error_analysis.csv",
            "research/results/ablation_results.csv",
        ],
    }
    (RESULTS_DIR / "run_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Evaluation complete. Dataset hash={manifest['dataset_hash']}, threshold={selected_threshold}")
    print(f"B2 (LLM-only) F1={baselines_combined['B2_llm_only']['claim_extraction']['micro_f1']} | B1 (Rule-only) F1={baselines_combined['B1_rule_only']['claim_extraction']['micro_f1']} | B7 (Full 5-Gate) F1={baselines_combined['B7_full_five_gate']['claim_extraction']['micro_f1']}")


if __name__ == "__main__":
    main()
