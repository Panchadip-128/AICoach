# Formal Specification: 5-Gate Neuro-Symbolic Evidence Verifier

**Implementation:** [`src/lib/careerproof/validator.ts`](../src/lib/careerproof/validator.ts) · [`src/lib/careerproof/taxonomy.ts`](../src/lib/careerproof/taxonomy.ts) · [`src/lib/careerproof/github-inspector.ts`](../src/lib/careerproof/github-inspector.ts)

---

## 1. Problem Formulation

Given a student's numbered project notes $L = \langle \ell_1, \dots, \ell_n \rangle$ and a set of model-proposed skill claims $C = \{c_1, \dots, c_m\}$ where $c_j = (s_j, i_j, q_j)$, the verifier partitions $C$ into:
- **Verified Evidence Set $E \subseteq C$**, which may update skill statuses, role rankings, and next-build roadmaps; and
- **Rejected Audit Set $R = C \setminus E$**, where every rejected claim records its exact failing gate $g \in \{G_1..G_5\}$ and human-readable rationale.

---

## 2. Gate Definitions

1. **Gate 1 (`taxonomy_id`):** Rejects any claim whose `skillId` is not present in `ALLOWED_SKILL_IDS` (`SKILL_TAXONOMY`, `TAXONOMY_VERSION = "2.1.0"`).
2. **Gate 2 (`line_bounds`):** Rejects any claim with `lineNumber < 1` or `lineNumber > lines.length`.
3. **Gate 3 (`verbatim_substring`):** Checks `lines[lineNumber - 1].includes(quote)` with `quote.length >= 6`. Guarantees **zero fabricated or paraphrased citations**.
4. **Gate 4 (`non_negated`):** Evaluates negation and future-intent patterns (e.g., `plan to`, `going to`, `will add/build/write/deploy`, `haven't`, `not yet`, `yet to`, `want to learn`, `failed to`, `unable to`, `skipped`, `todo`). Rejects aspirational or negated statements so users cannot game skill verification.
5. **Gate 5 (`action_aligned`):** Confirms a completed engineering verb/action in the source line and domain-signal alignment with the claimed skill, assigning a deterministic heuristic **Depth Tier** (`inferDepthTier` — not a learned calibrated classifier):
   - `foundational`: basic implementation or setup
   - `applied`: multi-component integration, relational joins, structured edge-case tests
   - `production`: containerization, health checks, CI/CD, observability, or performance tuning

---

## 3. Threat Model & SSRF Hardening (`github-inspector.ts`)

| Threat Vector | Mitigation Implemented |
| :--- | :--- |
| **SSRF / Internal Network Probing** | Strict slug regex `^[A-Za-z0-9_.-]{1,100}$` for both owner and repo; outbound host hardcoded exclusively to `https://api.github.com`. |
| **Prompt Injection via Project Notes** | Even if adversarial text instructs the LLM to mark every skill evidenced, Gate 3 (`verbatim_substring`) and Gate 5 (`action_aligned`) deterministically reject fabricated claims. |
| **Self-Reported vs. Repo Confusion** | GitHub tree inspection explicitly separates `REPO TREE` structural signals (`hasTestsInTree`, `hasDeployConfigInTree`) from README bullets. |
| **Secret Leakage** | Server-side env vars only; automated test #7 fails CI if `.env.example` ever contains a non-empty token. |
