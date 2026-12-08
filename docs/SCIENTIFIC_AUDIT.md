# Scientific Audit — CareerProof (PathForge)

**Audit Date:** 2026-12-08  
**Scope:** Complete pre-upgrade repository inspection covering `src/lib/careerproof/{providers,validator,planner,taxonomy}.ts`, `src/lib/jobmatch.ts`, `src/lib/readiness.ts`, `tests/careerproof.test.mjs`, `benchmarks/`, `README.md`, `docs/ARCHITECTURE.md`, and `docs/VERIFIER_SPEC.md`.

---

## 1. Executive Summary

Prior to this research upgrade, CareerProof was a well-engineered full-stack neuro-symbolic career application with deterministic citation verification, SSRF-hardened GitHub tree inspection, and multi-provider inference failover. However, **software engineering verification was conflated with scientific validation**: unit tests verified code invariants on a handful of illustrative fixtures, but the repository lacked a versioned evaluation dataset, comparative baselines (LLM-only, rule-only, partial-gate), leave-one-gate-out ablations, statistical uncertainty bounds (confidence intervals / paired tests), calibrated abstention evaluation, and counterfactual invariance audits.

This audit explicitly separates **implemented capabilities**, **experimentally verified results**, **synthetic test results**, and **planned experiments**, and reconciles all documentation-vs-code discrepancies discovered during inspection.

---

## 2. Inventory of Claims vs. Supporting Evidence

| Claim in Pre-Upgrade Docs | Supporting Code | Evidence Status Before Upgrade | Missing Scientific Evidence |
| :--- | :--- | :--- | :--- |
| **5-Gate Neuro-Symbolic Verifier eliminates fabricated quotes, negation leakage, and cross-domain misclassification** | `src/lib/careerproof/validator.ts` | **Implemented capability + unit-tested on 3 synthetic fixtures** (`tests/careerproof.test.mjs`) | Multi-example precision/recall/F1 vs. LLM-only & rule-only baselines; leave-one-gate-out ablations; adversarial & prompt-injection stress tests. |
| **Plain-English semantic proof unlocks skills without keyword matching** | `src/lib/careerproof/providers.ts` | **Single illustrative before/after fixture** | Recall on paraphrased, indirect-action, typo-containing, and non-native-English phrasing across a held-out test set. |
| **Low-confidence refusal guard avoids fabricated role rankings** | `src/lib/careerproof/planner.ts` | **Binary rule** (`distinctSkills < 2 \|\| reqCount < 1`) tested on 1 sparse fixture | Validation-selected abstention threshold, risk–coverage curves, selective accuracy, and abstention precision/recall. |
| **Depth tiers (`foundational`, `applied`, `production`) measure engineering depth** | `inferDepthTier()` in `validator.ts` | **Rule-based regex heuristic** (unvalidated) | Macro-F1, confusion matrix, ordinal MAE against gold depth labels; explicit disclosure that it is a heuristic, not a learned/calibrated classifier. |
| **Multi-provider failover (`HF` → `Gemini` → `local_fallback`)** | `src/lib/careerproof/providers.ts` | **Implemented + 1 failure propagation test** | Per-example provider/model/fallback telemetry, median/p95/p99 latency distributions, token & cost estimates across a benchmark batch. |
| **Section-aware ATS JD matcher separates Required vs. Preferred skills** | `src/lib/jobmatch.ts` | **Implemented + 1 synthetic JD test** | Precision/recall across diverse real-world JDs (currently dictionary-regex bound; misses synonyms outside `DICT`). |

---

## 3. Reconciled Documentation & Code Inconsistencies

Every discrepancy below was identified by directly reading source files against documentation:

1. **Readiness Formula Weights (`README.md` vs. `src/lib/readiness.ts`):**
   - `README.md` (Section 4.2) stated `0.50 * S_skills + 0.25 * M_roadmap + 0.15 * P_projects + 0.10 * I_interviews`.
   - Actual implementation in `src/lib/readiness.ts` (lines 44–49) computes `0.35 * skillsScore + 0.30 * roadmapScore + 0.20 * portfolioScore + 0.15 * interviewScore`.
   - **Resolution:** Reconcile `README.md` to match `src/lib/readiness.ts` verbatim.

2. **Gate 3 Minimum Quote Length (`README.md` & `docs/VERIFIER_SPEC.md` vs. `validator.ts`):**
   - `README.md` and `docs/VERIFIER_SPEC.md` stated `|q| >= 8`.
   - Actual implementation in `src/lib/careerproof/validator.ts` (line 174) enforces `quote.length < 6` (`|q| >= 6`).
   - **Resolution:** Align documentation to `|q| >= 6` (exact code predicate).

3. **Gate 4 Negation/Future-Intent Patterns (`docs/VERIFIER_SPEC.md` vs. `validator.ts`):**
   - `docs/VERIFIER_SPEC.md` listed `going to`, `will add`, and `todo` as rejected patterns, but `NEGATION_OR_ASPIRATION_PATTERNS` in `validator.ts` did not include them.
   - **Resolution:** Added `\bgoing\s+to\b`, `\bwill\s+(?:learn|build|write|add|deploy|train|implement|run|test)\b`, `\btodo\b`, `\byet\s+to\b`, `\bfailed\s+to\b`, `\bunable\s+to\b`, and `\bskipped\b` to Gate 4 in `validator.ts`, and tested them in the adversarial suite.

4. **Test Count Drift (`benchmarks/evaluation-results.json` & `docs/ARCHITECTURE.md` vs. `README.md`):**
   - `benchmarks/evaluation-results.json` (recorded `2026-11-29`) and `docs/ARCHITECTURE.md` reported `7/7` tests while `README.md` reported `10/10` tests.
   - **Resolution:** All benchmark metrics and counts going forward are generated automatically from `research/results/metrics.json` and `research/results/run_manifest.json` via `npm run eval:deterministic` and `npm run research:report`.

5. **Benchmark Script Skill ID Bug (`benchmarks/run-benchmark.mjs`):**
   - Lines 40 and 45 queried `e.skillId === "testing"`, which does not exist in `SKILL_TAXONOMY` (canonical ID is `"automated_testing"`), causing those fields to print `undefined`.
   - **Resolution:** Fixed to `"automated_testing"`.

6. **Taxonomy Constant Naming (`docs/VERIFIER_SPEC.md` vs. `taxonomy.ts`):**
   - `docs/VERIFIER_SPEC.md` referenced `CANONICAL_SKILLS`; `taxonomy.ts` exports `ALLOWED_SKILL_IDS` and `SKILL_TAXONOMY`.
   - **Resolution:** Document exact exported identifiers and add explicit `TAXONOMY_VERSION = "2.1.0"`.

---

## 4. Threats to Validity

- **Internal Validity:** Regex-based Gate 5 (`domainPatterns` + `actionPatterns`) can incur false negatives on valid indirect-action phrasing or typos, trading recall for precision. Evaluating on synthetic benchmarks created by the repository authors risks overfitting patterns to the benchmark; we mitigate this via strict persona-group train/validation/test splits, near-duplicate detection, and explicit provenance labeling (`synthetic/unreviewed`).
- **External Validity:** Self-reported project notes cannot verify code execution, authorship, or architectural quality without repository/runtime inspection. Synthetic English notes do not capture the full distribution of global candidate resumes.
- **Construct Validity:** `Not demonstrated` indicates absence of verified completed-action quotes in the submitted text, not absence of competence. The Evidence Sufficiency Score is a composite heuristic in `[0, 1]`, not a calibrated posterior probability of hireability.
- **Operational Validity:** Live LLM outputs vary across model snapshots and provider congestion. Therefore, live evaluation must never silently fall back to deterministic heuristics under a live model's label; every prediction logs actual provider, model, and fallback status.
