"""
Automated Python unit & reproducibility tests for the CareerProof research pipeline.
Covers dataset schema/anti-leakage validation, metric calculation, bootstrap CIs,
small-sample statistical guard, calibration threshold selection, and artifact integrity.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

RESEARCH_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RESEARCH_DIR))

from calibration import compute_risk_coverage, select_validation_threshold
from metrics import aggregate_metrics, compute_example_scores
from statistics import bootstrap_ci, paired_comparison
from validate_dataset import validate_all


def test_dataset_schema_and_anti_leakage():
    report = validate_all()
    assert report["valid"] is True, f"Dataset validation failed: {report['errors']}"
    assert report["near_duplicates"] == []
    assert report["total_examples"] >= 40


def test_metrics_calculation_exactness():
    ex = {
        "example_id": "unit-1",
        "split": "test",
        "lines": ["Built a Flask REST API with JSON validation."],
        "gold_claims": [{
            "skill_id": "web_backend_api",
            "line_number": 1,
            "span": "Built a Flask REST API with JSON validation.",
            "status": "completed",
            "depth_tier": "production",
        }],
        "expected_abstain": False,
        "expected_role_id": "backend_engineer",
        "adversarial_category": "none",
    }
    pred = {
        "verified": [{
            "skillId": "web_backend_api",
            "lineNumber": 1,
            "quote": "Built a Flask REST API with JSON validation.",
            "depthTier": "production",
        }],
        "abstained": False,
        "recommended_role_id": "backend_engineer",
        "roles": ["backend_engineer", "fullstack_engineer"],
        "evidence_sufficiency": {"score": 0.72},
        "latency_ms": 1.2,
    }
    sc = compute_example_scores(ex, pred)
    agg = aggregate_metrics([sc])
    assert agg["claim_extraction"]["micro_precision"] == 1.0
    assert agg["claim_extraction"]["micro_recall"] == 1.0
    assert agg["claim_extraction"]["micro_f1"] == 1.0
    assert agg["safety_and_epistemic"]["unsupported_claim_rate"] == 0.0
    assert agg["role_recommendation"]["top1_accuracy"] == 1.0


def test_bootstrap_ci_reproducibility():
    scores = [
        {"tp": 2, "fp": 0, "fn": 0},
        {"tp": 1, "fp": 1, "fn": 0},
        {"tp": 0, "fp": 0, "fn": 1},
    ]
    fn = lambda xs: sum(x["tp"] for x in xs) / max(1, sum(x["tp"] + x["fp"] for x in xs))
    ci1 = bootstrap_ci(scores, fn, n_resamples=500, seed=42)
    ci2 = bootstrap_ci(scores, fn, n_resamples=500, seed=42)
    assert ci1 == ci2
    assert 0.0 <= ci1["ci_low"] <= ci1["point"] <= ci1["ci_high"] <= 1.0


def test_small_sample_significance_guard():
    res = paired_comparison([1.0, 0.8, 0.9], [0.5, 0.5, 0.5], seed=42)
    assert res["significance_status"] == "insufficient_sample_for_p_value"
    assert res["p_value"] is None
    assert res["cliffs_delta"] > 0


def test_validation_threshold_selection_and_risk_coverage():
    val_scores = [
        {"sufficiency_score": 0.82, "pred_count": 3, "expected_abstain": False, "role_top1": 1.0},
        {"sufficiency_score": 0.65, "pred_count": 2, "expected_abstain": False, "role_top1": 1.0},
        {"sufficiency_score": 0.10, "pred_count": 0, "expected_abstain": True, "role_top1": None},
        {"sufficiency_score": 0.25, "pred_count": 1, "expected_abstain": True, "role_top1": None},
    ]
    cal = select_validation_threshold(val_scores)
    assert 0.15 <= cal["selected_threshold"] <= 0.85
    assert cal["validation_abstention_f1"] == 1.0
    rc = compute_risk_coverage(val_scores)
    assert "evidence_sufficiency_score" in rc["score_type"]
    assert len(rc["risk_coverage_curve"]) == 11


def test_generated_artifacts_exist_and_are_valid():
    results_dir = RESEARCH_DIR / "results"
    fig_dir = RESEARCH_DIR / "figures"
    if not (results_dir / "metrics.json").exists():
        return
    metrics = json.loads((results_dir / "metrics.json").read_text(encoding="utf-8"))
    manifest = json.loads((results_dir / "run_manifest.json").read_text(encoding="utf-8"))
    assert "baselines_combined_test_plus_adversarial" in metrics
    assert "leave_one_gate_out_ablations" in metrics
    assert manifest["dataset_hash"] == metrics["dataset"]["dataset_hash"]
    for svg in [
        "baseline_comparison.svg",
        "ablation_plot.svg",
        "confusion_matrix.svg",
        "risk_coverage.svg",
        "calibration_plot.svg",
    ]:
        assert (fig_dir / svg).exists(), f"Missing generated figure: {svg}"
