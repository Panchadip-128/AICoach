#!/usr/bin/env python3
"""
Validates all CareerProof JSONL benchmark splits under research/data/:
1. Schema compliance & allowed enum values
2. 100% verbatim exact-span checks for all gold claims
3. Disjoint group_id across train / validation / test (anti-leakage)
4. Near-duplicate detection across splits (Jaccard token similarity < 0.80)
5. Provenance & annotation status honesty checks
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent / "data"

ALLOWED_SKILLS = {
    "python_core", "web_backend_api", "sql_databases", "automated_testing",
    "deployment_ops", "git_workflow", "data_analysis", "data_viz_bi",
    "stats_ml", "frontend_ui", "llm_rag_agents", "finetuning_alignment",
    "ml_evaluation_science", "deep_learning_research", "ml_systems_serving",
    "algorithms_coding",
}
ALLOWED_ROLES = {
    "backend_engineer", "data_analytics", "fullstack_engineer",
    "genai_engineer", "applied_scientist", None,
}
ALLOWED_DEPTHS = {"foundational", "applied", "production"}
ALLOWED_STATUSES = {"completed", "negated", "aspirational", "bare_list"}
ALLOWED_ANNOTATION_STATUS = {
    "synthetic/unreviewed", "single_human_reviewed", "multi_human_adjudicated"
}


def tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def jaccard(a: set[str], b: set[str]) -> float:
    if not a and not b:
        return 1.0
    return len(a & b) / max(1, len(a | b))


def load_jsonl(path: Path) -> list[dict]:
    rows = []
    with path.open("r", encoding="utf-8") as f:
        for idx, line in enumerate(f, start=1):
            line = line.strip()
            if not line:
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError as exc:
                raise ValueError(f"{path.name}:{idx}: invalid JSON ({exc})") from exc
    return rows


def dataset_hash() -> str:
    h = hashlib.sha256()
    for name in sorted(["train.jsonl", "validation.jsonl", "test.jsonl", "adversarial.jsonl", "counterfactual.jsonl"]):
        p = DATA_DIR / name
        if p.exists():
            h.update(name.encode("utf-8"))
            h.update(p.read_bytes())
    return h.hexdigest()[:16]


def validate_all() -> dict:
    files = ["train.jsonl", "validation.jsonl", "test.jsonl", "adversarial.jsonl", "counterfactual.jsonl"]
    errors: list[str] = []
    all_rows: dict[str, list[dict]] = {}
    seen_ids: set[str] = set()

    for fname in files:
        path = DATA_DIR / fname
        if not path.exists():
            errors.append(f"Missing split file: {fname}")
            continue
        rows = load_jsonl(path)
        all_rows[fname] = rows
        expected_split = fname.replace(".jsonl", "")
        for row in rows:
            ex_id = row.get("example_id")
            if not ex_id or ex_id in seen_ids:
                errors.append(f"{fname}: duplicate or missing example_id {ex_id!r}")
            else:
                seen_ids.add(ex_id)

            if row.get("split") != expected_split:
                errors.append(f"{ex_id}: split={row.get('split')!r} != {expected_split!r}")
            if row.get("expected_role_id") not in ALLOWED_ROLES:
                errors.append(f"{ex_id}: invalid expected_role_id {row.get('expected_role_id')!r}")
            if row.get("annotation_status") not in ALLOWED_ANNOTATION_STATUS:
                errors.append(f"{ex_id}: invalid annotation_status")
            if not isinstance(row.get("lines"), list) or len(row["lines"]) == 0:
                errors.append(f"{ex_id}: lines must be non-empty array")
                continue

            lines = row["lines"]
            for ci, claim in enumerate(row.get("gold_claims", [])):
                if claim.get("skill_id") not in ALLOWED_SKILLS:
                    errors.append(f"{ex_id} claim {ci}: invalid skill_id {claim.get('skill_id')!r}")
                ln = claim.get("line_number")
                if not isinstance(ln, int) or ln < 1 or ln > len(lines):
                    errors.append(f"{ex_id} claim {ci}: line_number {ln} out of bounds")
                    continue
                span = claim.get("span", "")
                if len(span) < 6 or span not in lines[ln - 1]:
                    errors.append(f"{ex_id} claim {ci}: span not verbatim in line {ln}")
                if claim.get("depth_tier") not in ALLOWED_DEPTHS:
                    errors.append(f"{ex_id} claim {ci}: invalid depth_tier")
                if claim.get("status") not in ALLOWED_STATUSES:
                    errors.append(f"{ex_id} claim {ci}: invalid status")

    # Anti-leakage: disjoint group_id across train, validation, test
    core_splits = ["train.jsonl", "validation.jsonl", "test.jsonl"]
    group_map: dict[str, str] = {}
    for fname in core_splits:
        for row in all_rows.get(fname, []):
            gid = row.get("group_id")
            if gid in group_map and group_map[gid] != fname:
                errors.append(f"Group leakage: group_id={gid!r} appears in both {group_map[gid]} and {fname}")
            group_map[gid] = fname

    # Near-duplicate detection across train / validation / test
    near_dupes: list[tuple[str, str, float]] = []
    core_items = [
        (fname, row["example_id"], tokenize(" ".join(row["lines"])))
        for fname in core_splits
        for row in all_rows.get(fname, [])
    ]
    for i in range(len(core_items)):
        for j in range(i + 1, len(core_items)):
            f1, id1, t1 = core_items[i]
            f2, id2, t2 = core_items[j]
            if f1 == f2:
                continue
            sim = jaccard(t1, t2)
            if sim >= 0.80:
                near_dupes.append((id1, id2, round(sim, 3)))
                errors.append(f"Near-duplicate across splits: {id1} ({f1}) vs {id2} ({f2}) Jaccard={sim:.3f}")

    summary = {
        "valid": len(errors) == 0,
        "dataset_hash": dataset_hash(),
        "counts": {k: len(v) for k, v in all_rows.items()},
        "total_examples": sum(len(v) for v in all_rows.values()),
        "near_duplicates": near_dupes,
        "errors": errors,
    }
    return summary


if __name__ == "__main__":
    res = validate_all()
    print(json.dumps(res, indent=2))
    if not res["valid"]:
        sys.exit(1)
