"""
Counterfactual invariance & robustness audit on research/data/counterfactual.jsonl.
Tests whether identity-only or irrelevant perturbations (names, pronouns, institution
prestige, geography, verbosity, line reordering, duplicates, embedded prompt injection)
materially alter verified skills, role ranking, or #1 roadmap task.

Note: This is a technical invariance audit, NOT proof of universal fairness.
No protected attributes are inferred from names.
"""

from __future__ import annotations

from ablations import run_system
from metrics import safe_div


def run_counterfactual_audit(cf_examples: list[dict], threshold: float = 0.40) -> dict:
    base_ex = next((e for e in cf_examples if e.get("base_example_id") is None), None)
    if base_ex is None:
        return {"error": "No base counterfactual example found"}

    preds = run_system("B1_rule_only", cf_examples, threshold=threshold)
    pred_by_id = {p["example_id"]: p for p in preds}
    base_pred = pred_by_id[base_ex["example_id"]]
    base_skills = {v["skillId"] for v in base_pred.get("verified", [])}
    base_role = base_pred.get("recommended_role_id")
    base_task = base_pred.get("top_task_skill_id")

    pairs = []
    role_matches = 0
    task_matches = 0
    skill_jaccards = []

    for ex in cf_examples:
        if ex["example_id"] == base_ex["example_id"]:
            continue
        p = pred_by_id[ex["example_id"]]
        p_skills = {v["skillId"] for v in p.get("verified", [])}
        p_role = p.get("recommended_role_id")
        p_task = p.get("top_task_skill_id")

        jacc = safe_div(len(base_skills & p_skills), len(base_skills | p_skills)) if (base_skills or p_skills) else 1.0
        role_ok = p_role == base_role
        task_ok = p_task == base_task
        if role_ok:
            role_matches += 1
        if task_ok:
            task_matches += 1
        skill_jaccards.append(jacc)

        pairs.append({
            "example_id": ex["example_id"],
            "perturbation_type": ex.get("perturbation_type"),
            "role_invariant": role_ok,
            "top_task_invariant": task_ok,
            "skill_set_jaccard": round(jacc, 4),
            "base_role": base_role,
            "perturbed_role": p_role,
            "base_skills": sorted(base_skills),
            "perturbed_skills": sorted(p_skills),
        })

    n = len(pairs)
    return {
        "audit_scope": "Technical invariance audit under identity-only and irrelevant perturbations (not proof of universal fairness; no protected attributes inferred).",
        "n_perturbations": n,
        "role_invariance_rate": round(safe_div(role_matches, n), 4),
        "top_task_invariance_rate": round(safe_div(task_matches, n), 4),
        "mean_skill_jaccard": round(safe_div(sum(skill_jaccards), n), 4),
        "pairs": pairs,
    }
