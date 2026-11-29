# CareerProof *(powered by PathForge)*

**A Neuro-Symbolic Evidence Verification Engine & Full-Stack Career Readiness Operating System**

[![Live Production](https://img.shields.io/badge/Live%20App-careerproof--pathforge.vercel.app-0D241C?style=flat-square&logo=vercel&logoColor=C6F832)](https://careerproof-pathforge.vercel.app)
[![Evidence Lab](https://img.shields.io/badge/Signature%20Engine-Evidence%20Lab-C6F832?style=flat-square&logoColor=0D241C)](https://careerproof-pathforge.vercel.app/evidence)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5%20App%20Router-0D241C?style=flat-square)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%200%20Errors-0D241C?style=flat-square)](https://www.typescriptlang.org)
[![Tests](https://img.shields.io/badge/Verification%20Suite-7%2F7%20Passing-15803D?style=flat-square)](./tests/careerproof.test.mjs)

> **"Don't collect courses. Build proof."**  
> **Live Production Deployment:** https://careerproof-pathforge.vercel.app  
> **Direct Neuro-Symbolic Evidence Lab:** https://careerproof-pathforge.vercel.app/evidence  
> **System Walkthrough & Demonstration Video (Full):** https://drive.google.com/file/d/11rEq2tfeqYs8gAdRZ_tziwpcSrNm7H3n/view?usp=drive_link  
> **System Walkthrough & Demonstration Video (Short Cut):** https://drive.google.com/file/d/1c74t1VtKnGRtoCBBKXqzoH_h5Hg1Zd1V/view?usp=sharing

---

## 1. Abstract & Research Motivation

Contemporary AI-assisted career platforms suffer from three structural failure modes:

1. **Epistemic Unverifiability (Hallucinated Competence):** Free-form LLM wrappers infer candidate skills from aspirational text, buzzwords, or self-reported checklists without grounding claims in verifiable, completed engineering artifacts.
2. **Opaque Scoring ("Black-Box Readiness"):** Learners receive arbitrary readiness percentages disconnected from transparent rubrics, making recommendations unactionable and untrustworthy.
3. **Static Advice Loops:** Generic roadmaps prescribe passive course consumption rather than identifying the single highest-leverage missing artifact and updating dynamically the moment real engineering proof is added.

**CareerProof** resolves these failure modes through a **hybrid neuro-symbolic verification architecture**. Neural models (`gemini-3.1-flash-lite` primary, automatic failover to `gemini-3.5-flash-lite`, and optional Hugging Face `Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` NLI) perform **semantic action extraction**—understanding plain-English engineering work without brittle keyword matching—while **five deterministic TypeScript verification gates** enforce verbatim citation integrity, negation immunity, and domain alignment before any claim can influence role recommendations, skill proficiency, or roadmap prioritization.

---

## Visual Product Showcase (Live Production App)

### 1. CareerProof Evidence Lab — Split-Screen Studio
> *"An app that understands your real projects — not resume buzzwords."*

![CareerProof Evidence Lab Studio](./docs/screenshots/01-evidence-lab-studio.jpg)

### 2. 5-Gate Neuro-Symbolic Verification (Live Gemini in 0.9s)
> *"An engine that cites exact verbatim lines and verifies every claim through 5 deterministic gates in under a second."*

![5-Gate Verified Evidence Map](./docs/screenshots/02-evidence-lab-5gate-verified.jpg)

### 3. Tailored Starter Proof Kit Generator
> *"A mentor that doesn't stop at advice — it writes your stack-matched starter code and exact CLI verify command."*

![Tailored Starter Proof Kit](./docs/screenshots/03-starter-proof-kit.jpg)

### 4. AI Skill Diagnostics & Competency Radar
> *"A diagnostic radar that maps verified proof against target role benchmarks with zero guesswork."*

![Skill Diagnostics and Competency Radar](./docs/screenshots/04-skill-diagnostics-radar.jpg)

### 5. Living Adaptive Roadmap & Deep Focus Timer
> *"A living roadmap that injects your #1 unproved gap into Phase 1 and adapts to your weekly study pace."*

![Personalised Adaptive Roadmap](./docs/screenshots/05-adaptive-roadmap.jpg)

### 6. Portfolio Project Studio & Copy-Ready STAR Bullets
> *"A portfolio architect that turns missing skills into system diagrams, build milestones, and copy-ready STAR resume bullets."*

![Portfolio Project Studio](./docs/screenshots/06-portfolio-project-studio.jpg)

### 7. AI Mock Interview Coach (4-Dimension Rubric Grading)
> *"An interview coach that grades your engineering trade-offs, surfaces what's missing, and shows the production-grade model answer."*

![AI Mock Interview Coach](./docs/screenshots/07-mock-interview-coach.jpg)

### 8. Closed-Loop Interview Gap Injection
> *"A closed-loop feedback engine where every missed interview concept flows straight back into your active roadmap in one click."*

![Closed-Loop Gap Injection](./docs/screenshots/08-interview-gap-injection.jpg)

### 9. Real-World Job Match & ATS Analyzer
> *"An honest ATS analyzer that separates required vs. preferred JD skills and turns missing requirements into build tasks."*

![Job Match and ATS Analyzer](./docs/screenshots/09-job-match-ats.jpg)

### 10. Career Path Explorer & What-If Pivot Simulator
> *"A What-If Career Pivot Simulator that calculates real skill overlap and timeline deltas before you switch tracks."*

![Career Path Explorer and Pivot Simulator](./docs/screenshots/10-career-explorer-pivot.jpg)

### 11. Grounded AI Career Copilot
> *"A grounded AI Career Copilot that already knows your live readiness score, verified quotes, and open gaps."*

![AI Career Copilot](./docs/screenshots/11-ai-career-copilot.jpg)

### 12. Actionable Deep-Linked Next Steps
> *"A coach that never leaves you wondering what to do next — deep-linking every answer straight into Evidence Lab or your Roadmap."*

![AI Career Copilot Actionable Deep Links](./docs/screenshots/12-copilot-actionable-next-step.jpg)

### 13. Momentum Engine — Progress, XP & Proof Achievements
> *"A momentum engine that rewards shipping real proof and passing diagnostics — not passively watching tutorials."*

![Progress XP and Achievements](./docs/screenshots/13-xp-achievements-momentum.jpg)

### 14. Proof-Backed Resume Builder (Print / PDF & Markdown)
> *"A resume builder that backs every single skill with a line-verified evidence trail — ready for Print / PDF and Markdown export."*

![Proof-Backed Resume Builder](./docs/screenshots/14-proof-backed-resume-export.jpg)

---

## 2. Diagram 1 — End-to-End System Architecture

![CareerProof Neuro-Symbolic Architecture](./docs/assets/architecture-diagram.svg)

*Detailed architectural & storage specification: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · Formal Verifier Spec: [`docs/VERIFIER_SPEC.md`](./docs/VERIFIER_SPEC.md)*

---

## 3. Diagram 2 — 5-Gate Neuro-Symbolic Verification Pipeline

![5-Gate Neuro-Symbolic Verification Pipeline](./docs/assets/five-gate-verifier.svg)

Let a student's submission be an ordered sequence of 1-indexed lines $L = \langle \ell_1, \ell_2, \dots, \ell_n \rangle$, and let $\mathcal{T}$ denote the canonical skill taxonomy ([`src/lib/careerproof/taxonomy.ts`](./src/lib/careerproof/taxonomy.ts)). For every model-proposed claim $c = (s, i, q)$, the symbolic verifier ([`src/lib/careerproof/validator.ts`](./src/lib/careerproof/validator.ts)) evaluates five short-circuiting predicates:

### Formal Predicate Specification

| Gate | Identifier | Formal Condition | Failure Mode Eliminated |
| :---: | :--- | :--- | :--- |
| **G1** | `taxonomy_id` | $s \in \mathcal{T}$ | Out-of-schema or invented skill labels |
| **G2** | `line_bounds` | $1 \le i \le |L|$ | Invalid or out-of-range line references |
| **G3** | `verbatim_substring` | $|q| \ge 8 \;\land\; q \subseteq \ell_i$ (exact character substring) | **Hallucinated or paraphrased quotes** |
| **G4** | `non_negated` | $\neg \text{IsFutureOrNegated}(\ell_i, q)$ | **Future-intent gaming** (*"I plan to add tests"*) |
| **G5** | `action_aligned` | $\text{HasCompletedAction}(\ell_i) \;\land\; \text{DomainAligned}(s, \ell_i)$ | Cross-domain misclassification of valid quotes |

$$\text{Accepted}(c) \iff G_1(c) \land G_2(c) \land G_3(c) \land G_4(c) \land G_5(c)$$

---

## 4. Diagram 3 — Consequential Proof Loop & State Transitions

![Consequential Proof Loop State Transitions](./docs/assets/proof-loop-state-machine.svg)

CareerProof models every skill and priority proof task as a deterministic state machine driven strictly by verified evidence deltas ($\Delta E = E(A_t) \setminus E(A_{t-1})$) for the **same target role**.

### Deterministic Platform Readiness Formula
Platform-wide readiness on Overview ([`src/lib/readiness.ts`](./src/lib/readiness.ts)) is computed deterministically—never fabricated by an LLM:

$$R = 0.50 \cdot S_{\text{skills}} + 0.25 \cdot M_{\text{roadmap}} + 0.15 \cdot P_{\text{projects}} + 0.10 \cdot I_{\text{interviews}}$$

---

## 5. Diagram 4 — Closed-Loop 12-Module Workspace & Data Architecture

![Unified 12-Module Workspace and Readiness Data Model](./docs/assets/workspace-data-model.svg)

All 12 CareerProof modules share a strongly typed state graph hydrated via [`WorkspaceContext.tsx`](./src/context/WorkspaceContext.tsx) and persisted through Drizzle ORM + LibSQL ([`src/db/schema.ts`](./src/db/schema.ts)).

---

## 6. Multi-Provider AI Inference & Fault-Tolerant Failover

[`src/lib/careerproof/providers.ts`](./src/lib/careerproof/providers.ts) and [`src/lib/gemini.ts`](./src/lib/gemini.ts) implement a **4-tier resilient inference router**:

| Priority | Provider / Model | Role | Failover & Transparency Policy |
| :---: | :--- | :--- | :--- |
| **Tier 1** | **Hugging Face Inference** *(optional, when `HF_TOKEN` has active credits)*<br>`Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` | Structured JSON claim extraction + zero-shot NLI entailment scoring | Auto-fails over to Tier 2 on HTTP `402 / 429 / 5xx` |
| **Tier 2** | **Google Gemini `gemini-3.1-flash-lite`** *(primary live production engine)* | Sub-3s semantic extraction, Starter Proof Kit synthesis, 5-Q diagnostics, rubric grading, Copilot | 20s per-request timeout; auto-fails over to Tier 3 on `503 / 504 / 429 / DEADLINE_EXCEEDED` |
| **Tier 3** | **Google Gemini `gemini-3.5-flash-lite`** | Seamless secondary live model during transient upstream load | Exact active model & latency surfaced in UI header badge |
| **Tier 4** | **Deterministic `local_fallback`** | Zero-network heuristic extractor & planner for offline environments | Explicitly labeled `LOCAL FALLBACK (NOT LIVE AI)` |

---

## 7. Diagram 5 — Empirical Latency & Verification Benchmarks

![Empirical Latency and Verification Benchmark Chart](./docs/assets/latency-and-gates-chart.svg)

*Raw telemetry JSON: [`benchmarks/evaluation-results.json`](./benchmarks/evaluation-results.json) · Reproducible live benchmark runner: `node benchmarks/run-benchmark.mjs`*

### Automated Verification Suite (`npm test` — 7/7 Passing)
Implemented in [`tests/careerproof.test.mjs`](./tests/careerproof.test.mjs):
1. **Live Semantic Proof Loop (Non-Keyword):** Verifies plain-language testing evidence (*"wrote automated checks that tried valid input, malformed input, and a missing record"*) unlocks `testing` and shifts `#1 Next Proof Task` to `deployment_ops`, while `"I plan to add tests next weekend."` is blocked.
2. **5-Gate Trace & Depth-Tier Validation:** Verifies verbatim substring matching, line bounds, negation blocking, and skill-action alignment.
3. **Low-Confidence Guardrail:** Confirms sparse/aspirational input triggers `lowConfidence` without fabricating role rankings.
4. **SSRF-Safe GitHub Slug Parser:** Validates strict `^[A-Za-z0-9_.-]{1,100}$` slug parsing and rejects arbitrary URLs.
5. **Tailored Starter Proof Kit:** Verifies stack-matched starter scaffold and CLI verification command generation.
6. **Provider Failure Resilience:** Confirms graceful error handling and previous-result preservation.
7. **Secret Hygiene Audit:** Verifies `.env.example` contains zero real credentials.

---

## 9. Security, Privacy & Complete Platform Surface

### 9.1 Security & Epistemic Safeguards
- **SSRF-Hardened GitHub Repo Inspector ([`github-inspector.ts`](./src/lib/careerproof/github-inspector.ts)):** Hardcodes `https://api.github.com` as the sole outbound host and separates structural **repository file-tree signals** (`tests/`, `Dockerfile`, `.github`, SQL schemas) from self-reported README bullets.
- **Zero-Leak Secret Hygiene:** Credentials reside strictly in server-side environment variables; student project notes are never written to server stdout logs.
- **Zero-Friction Role-Based Studio Entry ([`RoleEntryGate.tsx`](./src/components/RoleEntryGate.tsx)):** Supports **Student Workspace** (custom name + track or 1-click sample tracks) and **Mentor / Reviewer Audit Mode** (direct jump to `/evidence`), while keeping direct URLs unblocked.

### 9.2 Complete 12-Module Platform & 18 Serverless API Routes

| Route | Module | Core Capability |
| :--- | :--- | :--- |
| `/` | **Overview Command Center** | Role-based entry, deterministic readiness ring & formula breakdown, **Verified Proof Trail** |
| `/evidence` | **CareerProof Evidence Lab** | 5-gate verifier, `What Changed` diff, Guardrail Audit, GitHub Repo Tree Inspector, **Starter Proof Kit**, 1-click Workspace Sync |
| `/skills` | **Skill Diagnostics & Radar** | Interactive SVG Skill Radar vs. target benchmarks + live 5-question AI micro-assessments |
| `/roadmap` | **Adaptive Learning Roadmap** | Phased milestones with `#1 Proof Task` injection, 25-min Focus Timer, AI Study Guide drawer, hours recalibrator |
| `/projects` | **Portfolio Project Builder** | System architecture outlines, milestones, and quantified STAR resume bullets |
| `/interview` | **Mock Interview Simulator** | Role-specific technical & behavioral Q&A, 4-dimension rubric grading, 1-click **Push Gap to Roadmap** |
| `/jobs` | **Job Match & ATS Analyzer** | Section-aware JD parser separating **Required vs. Preferred** skills + 1-click gap injection |
| `/explore` | **Career Explorer & Pivot Sim** | Deduplicated 3-track comparison + **What-If Career Pivot Simulator** (overlap %, delta weeks) |
| `/onboarding` | **Profile Setup** | Structured student profile & goal initialization |
| `/copilot` | **Context-Aware AI Copilot** | Career mentor grounded in verified evidence, active roadmap phase, and interview history |
| `/achievements` | **XP & Milestone Engine** | Streak tracking and 11 proof-driven engineering badges |
| `/resume` | **Proof-Backed Resume Export** | ATS-clean live preview with **Verified Technical Evidence** verbatim quotes, **Print / Save PDF**, and Markdown export |

- **Serverless API Handlers (18 Routes):**
  - Evidence Core: `POST /api/evidence/analyze`, `GET /api/evidence/status`, `POST /api/evidence/github`, `POST /api/evidence/proof-kit`
  - Career Intelligence: `POST /api/ai/analyze-career`, `POST /api/ai/assessment`, `POST /api/ai/roadmap`, `POST /api/ai/study-guide`, `POST /api/ai/projects`, `POST /api/ai/interview`, `POST /api/ai/job-match`, `POST /api/ai/parse-profile`, `POST /api/ai/copilot`
  - Persistence & Telemetry: `GET /api/status`, `GET/POST /api/workspace`

---

## 10. Reproducible Local Setup & Deployment

```bash
# 1. Clone and install dependencies
git clone https://github.com/Panchadip-128/AICoach.git
cd AICoach
npm install

# 2. Configure server-side environment variables (never commit .env.local)
cp .env.example .env.local
# Add GEMINI_API_KEY (recommended) and/or HF_TOKEN in .env.local

# 3. Run automated test suite & strict typecheck
npm test
npm run typecheck

# 4. Run locally or build for production
npm run dev
# Production: npm run build && npm start
```

| Environment Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | Recommended | — | Google Gemini API key for live AI extraction, starter kits, and career modules |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite` | Primary Gemini model (auto-failover to `gemini-3.5-flash-lite`) |
| `HF_TOKEN` | Optional | — | Hugging Face Inference token enabling `Qwen2.5-72B` + `bart-large-mnli` NLI |
| `DATABASE_URL` | Optional | Local SQLite / `/tmp/pathforge.db` | Optional Turso/LibSQL URL for multi-device cloud persistence |
| `DATABASE_AUTH_TOKEN` | Optional | — | Auth token when using hosted Turso/LibSQL |

---

## 11. Epistemic Boundaries & Technology Disclosure

- **`Not yet demonstrated` $\neq$ `No skill`:** Indicates solely that no completed-action quote passing all 5 gates appeared in the submitted notes.
- **Self-Reported Text Boundary:** Pasted notes are self-reported unless corroborated by a public GitHub repository tree inspection or runtime execution.
- **Stack & Models:** Next.js 15.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Drizzle ORM + `@libsql/client`, `zod`, Google Gemini API (`@google/genai`: `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`), optional Hugging Face Inference (`Qwen/Qwen2.5-72B-Instruct`, `facebook/bart-large-mnli`), deployed on Vercel.
