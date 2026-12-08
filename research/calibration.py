"""
Calibrated abstention & selective prediction diagnostics for CareerProof.
Selects abstention threshold ONLY on validation.jsonl (never test.jsonl).
Explicitly labels the score an "evidence sufficiency score", not a probabilistic posterior.
"""

from __future__ import annotations

from metrics import safe_div


def select_validation_threshold(val_scores: list[dict]) -> dict:
    """Grid-search abstention threshold in [0.15, 0.85] on validation split only."""
    best_t = 0.40
    best_f1 = -1.0
    sweep = []

    for step in range(15, 86, 5):
        t = round(step / 100.0, 2)
        tp = fp = fn = 0
        for s in val_scores:
            pred_abs = s["sufficiency_score"] < t or s["pred_count"] < 2
            exp_abs = s["expected_abstain"]
            if pred_abs and exp_abs:
                tp += 1
            elif pred_abs and not exp_abs:
                fp += 1
            elif not pred_abs and exp_abs:
                fn += 1
        p = safe_div(tp, tp + fp)
        r = safe_div(tp, tp + fn)
        f1 = safe_div(2 * p * r, p + r)
        sweep.append({"threshold": t, "abstention_precision": round(p, 4), "abstention_recall": round(r, 4), "abstention_f1": round(f1, 4)})
        if f1 > best_f1 or (f1 == best_f1 and abs(t - 0.40) < abs(best_t - 0.40)):
            best_f1 = f1
            best_t = t

    return {
        "selected_threshold": best_t,
        "validation_abstention_f1": round(best_f1, 4),
        "sweep": sweep,
        "selection_split": "validation.jsonl",
    }


def compute_risk_coverage(example_scores: list[dict]) -> dict:
    """
    Compute risk-coverage curve across operating thresholds.
    For each example, correctness = 1 if non-abstain & top-1 role matches (or abstains when expected).
    Risk on covered (non-abstained) examples = 1 - selective accuracy on covered examples.
    """
    n = len(example_scores)
    thresholds = [round(x / 100.0, 2) for x in range(0, 101, 10)]
    curve = []
    for t in thresholds:
        covered = [s for s in example_scores if s["sufficiency_score"] >= t]
        cov = safe_div(len(covered), n)
        if not covered:
            sel_acc = 1.0
            risk = 0.0
        else:
            correct = 0
            for s in covered:
                if not s["expected_abstain"] and s["role_top1"] == 1.0:
                    correct += 1
            sel_acc = safe_div(correct, len(covered))
            risk = 1.0 - sel_acc
        curve.append({
            "threshold": t,
            "coverage": round(cov, 4),
            "selective_accuracy": round(sel_acc, 4),
            "risk": round(risk, 4),
            "n_covered": len(covered),
        })

    # Calibration diagnostics (ECE & Brier) on binary "sufficient evidence" target (y = 1 - expected_abstain)
    # Explicitly caveat that score is a heuristic sufficiency index, not a calibrated posterior probability.
    bins = [[] for _ in range(5)]
    brier_terms = []
    for s in example_scores:
        score = max(0.0, min(1.0, float(s["sufficiency_score"])))
        y = 0.0 if s["expected_abstain"] else 1.0
        brier_terms.append((score - y) ** 2)
        b_idx = min(4, int(score * 5))
        bins[b_idx].append((score, y))

    reliability_bins = []
    ece = 0.0
    for i, bucket in enumerate(bins):
        lo, hi = round(i * 0.2, 1), round((i + 1) * 0.2, 1)
        if bucket:
            mean_conf = sum(x[0] for x in bucket) / len(bucket)
            emp_acc = sum(x[1] for x in bucket) / len(bucket)
            ece += (len(bucket) / max(1, n)) * abs(emp_acc - mean_conf)
            reliability_bins.append({
                "bin": f"[{lo:.1f}, {hi:.1f})",
                "count": len(bucket),
                "mean_sufficiency_score": round(mean_conf, 4),
                "empirical_sufficiency_rate": round(emp_acc, 4),
            })
        else:
            reliability_bins.append({
                "bin": f"[{lo:.1f}, {hi:.1f})",
                "count": 0,
                "mean_sufficiency_score": None,
                "empirical_sufficiency_rate": None,
            })

    return {
        "score_type": "evidence_sufficiency_score (heuristic composite in [0, 1], not a calibrated probability)",
        "ece": round(ece, 4),
        "brier_score": round(safe_div(sum(brier_terms), len(brier_terms)), 4),
        "risk_coverage_curve": curve,
        "reliability_bins": reliability_bins,
    }
