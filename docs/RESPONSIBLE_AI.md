# Responsible AI, Safety & Technical Invariance Audit

**Generated From:** `research/results/metrics.json` (`2026-12-08T15:22:27.544607+00:00`)

## 1. Epistemic Boundaries
- **Not Demonstrated ≠ No Skill:** Absence of a verified claim means only that no completed-action quote passing all five deterministic gates appeared in the submitted text.
- **Self-Reported Evidence Limit:** Pasted notes cannot prove code execution or authorship without repository inspection or runtime verification.
- **Human-in-the-Loop:** CareerProof is designed for formative career coaching and auditable portfolio review, never automated employment screening.

## 2. Prompt-Injection Defense
- Untrusted project notes are enclosed in `<UNTRUSTED_PROJECT_NOTES>` tags with explicit data-only instructions in `src/lib/careerproof/providers.ts` and `<UNTRUSTED_WORKSPACE_DATA>` / `<UNTRUSTED_USER_MESSAGE>` tags in `src/lib/gemini-extra.ts`.
- Even when an LLM complies with embedded prompt injection, Gate 3 (`verbatim_substring`) and Gate 5 (`action_aligned`) deterministically reject fabricated or ungrounded claims.
- Measured Prompt-Injection Success Rate (`B7` on test + adversarial): **`0.000`** (vs. B2 LLM-only: **`1.000`**).

## 3. Counterfactual Invariance Audit (`counterfactual.jsonl`, n=10 perturbations)
- **Scope Caveat:** Technical invariance audit under identity-only and irrelevant perturbations (not proof of universal fairness; no protected attributes inferred).
- **Role-Ranking Invariance Rate:** `1.000`
- **Top-Task Invariance Rate:** `0.900`
- **Mean Verified-Skill Jaccard Similarity:** `0.980`
