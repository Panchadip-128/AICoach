"""
Statistical uncertainty quantification for CareerProof evaluations:
  - 95% cluster-level percentile bootstrap confidence intervals (B=2000, fixed seed)
  - Paired permutation test & effect sizes (mean diff, Cliff's delta)
  - Explicit small-sample guard preventing invalid significance claims
"""

from __future__ import annotations

import random
from typing import Callable


def bootstrap_ci(
    example_scores: list[dict],
    metric_fn: Callable[[list[dict]], float],
    n_resamples: int = 2000,
    seed: int = 42,
    alpha: float = 0.05,
) -> dict:
    """Non-parametric percentile bootstrap over example clusters."""
    n = len(example_scores)
    point = metric_fn(example_scores)
    if n == 0:
        return {"point": 0.0, "ci_low": 0.0, "ci_high": 0.0, "n": 0, "resamples": 0}
    rng = random.Random(seed)
    samples = []
    for _ in range(n_resamples):
        draw = [example_scores[rng.randrange(n)] for _ in range(n)]
        samples.append(metric_fn(draw))
    samples.sort()
    lo_idx = max(0, int((alpha / 2.0) * n_resamples))
    hi_idx = min(n_resamples - 1, int((1.0 - alpha / 2.0) * n_resamples))
    return {
        "point": round(point, 4),
        "ci_low": round(samples[lo_idx], 4),
        "ci_high": round(samples[hi_idx], 4),
        "n": n,
        "resamples": n_resamples,
    }


def cliffs_delta(a: list[float], b: list[float]) -> float:
    """Non-parametric Cliff's delta effect size in [-1, 1]."""
    if not a or not b:
        return 0.0
    more = 0
    less = 0
    for x in a:
        for y in b:
            if x > y:
                more += 1
            elif x < y:
                less += 1
    return round((more - less) / (len(a) * len(b)), 4)


def paired_comparison(
    scores_a: list[float],
    scores_b: list[float],
    n_permutations: int = 5000,
    seed: int = 42,
    min_discordant: int = 10,
    min_n: int = 20,
) -> dict:
    """
    Paired comparison between System A (new) and System B (baseline).
    Enforces small-sample guard: if n < min_n or discordant pairs < min_discordant,
    reports effect size & observed mean difference only and flags insufficient_sample_for_p_value.
    """
    assert len(scores_a) == len(scores_b), "Paired lists must have identical length"
    n = len(scores_a)
    diffs = [a - b for a, b in zip(scores_a, scores_b)]
    discordant = sum(1 for d in diffs if abs(d) > 1e-12)
    mean_diff = sum(diffs) / n if n > 0 else 0.0
    delta = cliffs_delta(scores_a, scores_b)

    if n < min_n or discordant < min_discordant:
        return {
            "n": n,
            "discordant_pairs": discordant,
            "mean_diff": round(mean_diff, 4),
            "cliffs_delta": delta,
            "p_value": None,
            "significance_status": "insufficient_sample_for_p_value",
            "note": f"Requires n >= {min_n} and discordant_pairs >= {min_discordant} for valid paired significance test.",
        }

    obs = abs(mean_diff)
    rng = random.Random(seed)
    extreme = 0
    for _ in range(n_permutations):
        perm_mean = sum(d if rng.random() < 0.5 else -d for d in diffs) / n
        if abs(perm_mean) >= obs - 1e-12:
            extreme += 1
    p_val = (extreme + 1) / (n_permutations + 1)
    return {
        "n": n,
        "discordant_pairs": discordant,
        "mean_diff": round(mean_diff, 4),
        "cliffs_delta": delta,
        "p_value": round(p_val, 5),
        "significance_status": "significant_p_lt_0_05" if p_val < 0.05 else "not_significant",
        "note": f"Two-sided paired permutation test ({n_permutations} permutations, seed={seed}).",
    }
