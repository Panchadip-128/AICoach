"""
Unified baseline (B0-B8) and leave-one-gate-out ablation suite for CareerProof.
All systems consume the identical JSONL examples and emit the identical prediction schema.
"""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BRIDGE = Path(__file__).resolve().parent / "ts_bridge.mjs"


def call_ts_bridge(requests: list[dict]) -> list[dict]:
    """Invoke the compiled TypeScript verifier/planner bridge via stdin/stdout."""
    proc = subprocess.run(
        ["node", str(BRIDGE)],
        input=json.dumps({"requests": requests}),
        text=True,
        capture_output=True,
        cwd=str(ROOT),
        check=True,
    )
    payload = json.loads(proc.stdout)
    return payload["results"]


def run_b0_majority(examples: list[dict]) -> list[dict]:
    """B0: Trivial majority baseline — always emits python_core on line 1, never abstains."""
    preds = []
    for ex in examples:
        line1 = ex["lines"][0] if ex["lines"] else ""
        preds.append({
            "example_id": ex["example_id"],
            "provider_status": "deterministic_ok",
            "fallback_used": False,
            "extraction_model": "B0_majority_trivial",
            "verifier_model": "none",
            "latency_ms": 0.01,
            "verified": [{
                "skillId": "python_core",
                "lineNumber": 1,
                "quote": line1[:40],
                "depthTier": "applied",
                "gatesPassed": [],
            }] if len(line1) >= 6 else [],
            "rejected": [],
            "recommended_role_id": "backend_engineer",
            "roles": ["backend_engineer", "applied_scientist", "genai_engineer", "data_analytics", "fullstack_engineer"],
            "top_task_skill_id": "web_backend_api",
            "evidence_sufficiency": {"score": 0.5, "threshold": 0.4, "abstained": False},
            "abstained": False,
        })
    return preds


ALL_GATES_OFF = {
    "taxonomy": False,
    "lineBounds": False,
    "verbatim": False,
    "nonNegated": False,
    "actionAligned": False,
    "nli": False,
}

ALL_GATES_ON = {
    "taxonomy": True,
    "lineBounds": True,
    "verbatim": True,
    "nonNegated": True,
    "actionAligned": True,
    "nli": True,
}


BASELINE_SPECS: dict[str, dict] = {
    "B1_rule_only": {
        "description": "Deterministic rule-only local fallback (extractWithLocalFallback + 5 gates)",
        "mode": "rule_only",
        "gates": ALL_GATES_ON,
    },
    "B2_llm_only": {
        "description": "Unverified structured LLM extraction (zero gates; deterministic simulated LLM candidates offline)",
        "mode": "candidates",
        "gates": ALL_GATES_OFF,
    },
    "B3_llm_plus_taxonomy_line": {
        "description": "LLM extraction + Gate 1 (taxonomy) & Gate 2 (line bounds)",
        "mode": "candidates",
        "gates": {**ALL_GATES_OFF, "taxonomy": True, "lineBounds": True},
    },
    "B4_llm_plus_verbatim": {
        "description": "LLM extraction + Gate 3 (verbatim substring citation)",
        "mode": "candidates",
        "gates": {**ALL_GATES_OFF, "verbatim": True},
    },
    "B5_llm_plus_negation": {
        "description": "LLM extraction + Gate 4 (negation & future-intent rejection)",
        "mode": "candidates",
        "gates": {**ALL_GATES_OFF, "nonNegated": True},
    },
    "B6_llm_plus_action_domain": {
        "description": "LLM extraction + Gate 5 (action & domain alignment)",
        "mode": "candidates",
        "gates": {**ALL_GATES_OFF, "actionAligned": True},
    },
    "B7_full_five_gate": {
        "description": "Complete 5-Gate CareerProof Neuro-Symbolic Pipeline (G1-G5)",
        "mode": "candidates",
        "gates": ALL_GATES_ON,
    },
}

ABLATION_SPECS: dict[str, dict] = {
    "full_minus_taxonomy": {
        "description": "Leave-one-gate-out: Full minus G1 (taxonomy_id)",
        "gates": {**ALL_GATES_ON, "taxonomy": False},
    },
    "full_minus_line_bounds": {
        "description": "Leave-one-gate-out: Full minus G2 (line_bounds)",
        "gates": {**ALL_GATES_ON, "lineBounds": False},
    },
    "full_minus_verbatim": {
        "description": "Leave-one-gate-out: Full minus G3 (verbatim_substring)",
        "gates": {**ALL_GATES_ON, "verbatim": False},
    },
    "full_minus_negation": {
        "description": "Leave-one-gate-out: Full minus G4 (non_negated)",
        "gates": {**ALL_GATES_ON, "nonNegated": False},
    },
    "full_minus_action_alignment": {
        "description": "Leave-one-gate-out: Full minus G5 (action_aligned)",
        "gates": {**ALL_GATES_ON, "actionAligned": False},
    },
}


def run_system(
    system_name: str,
    examples: list[dict],
    threshold: float = 0.40,
    live_mode: bool = False,
) -> list[dict]:
    """Run any baseline or ablation over a list of JSONL examples."""
    if system_name == "B0_majority":
        return run_b0_majority(examples)

    if live_mode:
        reqs = [
            {
                "example_id": ex["example_id"],
                "raw_input": "\n".join(ex["lines"]),
                "mode": "live",
                "threshold": threshold,
            }
            for ex in examples
        ]
        return call_ts_bridge(reqs)

    spec = BASELINE_SPECS.get(system_name) or ABLATION_SPECS.get(system_name)
    if spec is None:
        raise ValueError(f"Unknown system: {system_name}")

    mode = spec.get("mode", "candidates")
    reqs = []
    for ex in examples:
        reqs.append({
            "example_id": ex["example_id"],
            "raw_input": "\n".join(ex["lines"]),
            "mode": mode,
            "candidates": ex.get("simulated_llm_candidates", []) if mode == "candidates" else [],
            "gates": spec["gates"],
            "threshold": threshold,
            "extraction_label": (
                "local-heuristic-fallback"
                if mode == "rule_only"
                else "deterministic_simulated_llm_candidates"
            ),
            "verification_label": system_name,
        })
    return call_ts_bridge(reqs)
