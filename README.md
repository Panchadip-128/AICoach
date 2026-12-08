# CareerProof *(powered by PathForge)*

**A Neuro-Symbolic Evidence Verification Engine & Full-Stack Career Readiness Platform**

[![Live Production](https://img.shields.io/badge/Live%20App-careerproof--pathforge.vercel.app-0D241C?style=flat-square&logo=vercel&logoColor=C6F832)](https://careerproof-pathforge.vercel.app)
[![Evidence Lab](https://img.shields.io/badge/Signature%20Engine-Evidence%20Lab-C6F832?style=flat-square&logoColor=0D241C)](https://careerproof-pathforge.vercel.app/evidence)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5%20App%20Router-0D241C?style=flat-square)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%200%20Errors-0D241C?style=flat-square)](https://www.typescriptlang.org)
[![Verification Suite](https://img.shields.io/badge/Verification%20Suite-10%2F10%20Passing-15803D?style=flat-square)](./tests/careerproof.test.mjs)
[![Amazon Applied Scientist & GenAI Ready](https://img.shields.io/badge/Track-GenAI%20%26%20Amazon%20Applied%20Scientist-0D241C?style=flat-square&logoColor=C6F832)](https://careerproof-pathforge.vercel.app/evidence)

> **"Don't collect courses. Build proof."**

| Resource | Link |
| :--- | :--- |
| **Live Production Deployment** | https://careerproof-pathforge.vercel.app |
| **Direct Neuro-Symbolic Evidence Lab** | https://careerproof-pathforge.vercel.app/evidence |
| **System Walkthrough & Demonstration Video (Full)** | https://drive.google.com/file/d/11rEq2tfeqYs8gAdRZ_tziwpcSrNm7H3n/view?usp=drive_link |
| **System Walkthrough & Demonstration Video (Short Video)** | https://drive.google.com/file/d/1c74t1VtKnGRtoCBBKXqzoH_h5Hg1Zd1V/view?usp=sharing |
| **Technical Specifications & Benchmarks** | [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/VERIFIER_SPEC.md`](./docs/VERIFIER_SPEC.md) · [`benchmarks/`](./benchmarks/evaluation-results.json) |

---

## Table of Contents

1. [Abstract & Problem Formulation](#1-abstract--problem-formulation)
2. [System Architecture](#2-system-architecture)
3. [Formal Specification: 5-Gate Neuro-Symbolic Verifier](#3-formal-specification-5-gate-neuro-symbolic-verifier)
4. [Consequential Proof Loop & Deterministic Readiness Model](#4-consequential-proof-loop--deterministic-readiness-model)
5. [Closed-Loop 12-Module Workspace & Data Architecture](#5-closed-loop-12-module-workspace--data-architecture)
6. [Multi-Provider Inference & Fault-Tolerant Failover](#6-multi-provider-inference--fault-tolerant-failover)
7. [Empirical Benchmarks & Automated Verification](#7-empirical-benchmarks--automated-verification)
8. [Platform Modules & Serverless API Reference](#8-platform-modules--serverless-api-reference)
9. [Visual Product Walkthrough (Live Production App)](#9-visual-product-walkthrough-live-production-app)
10. [Security, Privacy & Epistemic Boundaries](#10-security-privacy--epistemic-boundaries)
11. [Reproducible Local Setup & Deployment](#11-reproducible-local-setup--deployment)
12. [Technology Disclosure & Citation](#12-technology-disclosure--citation)

---

## 1. Abstract & Problem Formulation

Contemporary LLM-based career guidance tools suffer from three structural failure modes:

1. **Epistemic Unverifiability (Hallucinated Competence):** Free-form generative wrappers infer candidate proficiency from aspirational text, buzzwords, or self-reported checkboxes without grounding claims in verifiable, completed engineering artifacts.
2. **Opaque Scoring ("Black-Box Readiness"):** Learners receive arbitrary readiness percentages disconnected from inspectable rubrics, limiting trust and actionability.
3. **Static Advice Loops:** Generic roadmaps prescribe passive course playlists rather than isolating the single highest-leverage missing artifact and recalculating priorities the moment concrete proof is added.

**CareerProof** addresses these limitations through a **hybrid neuro-symbolic verification architecture**. Large Language Models (`gemini-3.1-flash-lite` primary, automatic failover to `gemini-3.5-flash-lite`, and optional Hugging Face `Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` NLI) perform **semantic action extraction**—recognizing plain-English engineering accomplishments without brittle keyword matching—while **five deterministic TypeScript verification gates** enforce verbatim citation integrity, negation immunity, and domain alignment before any claim can influence role recommendations, skill proficiency, or roadmap prioritization.

---

## 2. System Architecture

![CareerProof End-to-End Neuro-Symbolic Architecture](./docs/assets/architecture-diagram.svg)

*Full architectural layout, directory topology, and LibSQL schema: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)*

---

## 3. Formal Specification: 5-Gate Neuro-Symbolic Verifier

![5-Gate Neuro-Symbolic Verification Pipeline](./docs/assets/five-gate-verifier.svg)

Let a candidate submission be an ordered sequence of 1-indexed lines $L = \langle \ell_1, \ell_2, \dots, \ell_n \rangle$, and let $\mathcal{T}$ denote the canonical skill taxonomy ([`src/lib/careerproof/taxonomy.ts`](./src/lib/careerproof/taxonomy.ts)). For each model-extracted claim $c = (s, i, q)$, the deterministic verifier ([`src/lib/careerproof/validator.ts`](./src/lib/careerproof/validator.ts)) evaluates five ordered predicates:

| Gate | Identifier | Formal Condition | Failure Mode Eliminated |
| :---: | :--- | :--- | :--- |
| **G1** | `taxonomy_id` | $s \in \mathcal{T}$ | Out-of-schema or invented skill identifiers |
| **G2** | `line_bounds` | $1 \le i \le |L|$ | Invalid or fabricated source line indices |
| **G3** | `verbatim_substring` | $|q| \ge 8 \;\land\; q \subseteq \ell_i$ (exact character substring) | **Hallucinated or paraphrased citations** |
| **G4** | `non_negated` | $\neg \text{IsFutureOrNegated}(\ell_i, q)$ | **Future-intent gaming** (*"I plan to add tests next weekend"*) |
| **G5** | `action_aligned` | $\text{HasCompletedAction}(\ell_i) \;\land\; \text{DomainAligned}(s, \ell_i)$ | Cross-domain misclassification of authentic quotes |

A claim $c$ is promoted to **Demonstrated in Profile** if and only if:

$$\text{Accepted}(c) \iff G_1(c) \land G_2(c) \land G_3(c) \land G_4(c) \land G_5(c)$$

Accepted claims are assigned a **Depth Tier** (`FOUNDATIONAL`, `APPLIED`, or `PRODUCTION`). Any claim failing Gate $k \in \{1..5\}$ is excluded from role scoring and roadmap ordering, and surfaced transparently in the UI's **Guardrail Audit** (`BLOCKED AT GATE [NON_NEGATED] · Line 4`). See [`docs/VERIFIER_SPEC.md`](./docs/VERIFIER_SPEC.md) for the complete specification and threat model.

---

## 4. Consequential Proof Loop & Deterministic Readiness Model

![Consequential Proof Loop State Transitions](./docs/assets/proof-loop-state-machine.svg)

### 4.1 Same-Role Differential Analysis (`What Changed`)
Given two consecutive verified analyses $A_{t-1}$ and $A_t$ for the **same target role** $r$, the Evidence Lab computes the newly verified skill set $\Delta E = E(A_t) \setminus E(A_{t-1})$ and compares the priority bottleneck $\text{Task}_1(A_{t-1})$ against $\text{Task}_1(A_t)$:
- **Negative Control Immunity:** Adding aspirational statements leaves $\Delta E = \emptyset$ and reports `WHAT CHANGED · NO MATERIAL CHANGE`.
- **Semantic Proof Promotion:** Adding plain-language completed testing work (without requiring the keyword `"pytest"`) flips Automated Testing to `Demonstrated in profile`, advances `#1 Next Proof Task` to **Deployment & Packaging**, and enables 1-click **Starter Proof Kit** synthesis (`app.py` / `Dockerfile` / `tests/test_tasks.py` + CLI `VERIFY CMD`).
- **Low-Confidence Guard:** Sparse or purely aspirational inputs trigger `lowConfidence = true`, refusing to emit a fabricated role ranking.

### 4.2 Deterministic Platform Readiness Formula
Platform-wide readiness ([`src/lib/readiness.ts`](./src/lib/readiness.ts)) is computed deterministically rather than generated by an LLM:

$$R = 0.50 \cdot S_{\text{skills}} + 0.25 \cdot M_{\text{roadmap}} + 0.15 \cdot P_{\text{projects}} + 0.10 \cdot I_{\text{interviews}}$$

---

## 5. Closed-Loop 12-Module Workspace & Data Architecture

![Unified 12-Module Workspace and Readiness Data Model](./docs/assets/workspace-data-model.svg)

All 12 modules synchronize over a unified state graph ([`src/context/WorkspaceContext.tsx`](./src/context/WorkspaceContext.tsx)) persisted via Drizzle ORM + LibSQL ([`src/db/index.ts`](./src/db/index.ts), [`src/db/schema.ts`](./src/db/schema.ts)).

---

## 6. Multi-Provider Inference & Fault-Tolerant Failover

[`src/lib/careerproof/providers.ts`](./src/lib/careerproof/providers.ts) and [`src/lib/gemini.ts`](./src/lib/gemini.ts) implement a **4-tier inference router** with transparent UI telemetry:

| Tier | Provider / Model | Function | Timeout & Failover Policy |
| :---: | :--- | :--- | :--- |
| **1** | **Hugging Face Inference** *(optional, when `HF_TOKEN` has active credits)*<br>`Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` | Structured JSON claim extraction + zero-shot NLI entailment scoring | Auto-fails over to Tier 2 on HTTP `402 / 429 / 5xx` |
| **2** | **Google Gemini `gemini-3.1-flash-lite`** *(primary production live engine)* | Sub-3s semantic extraction, Starter Proof Kits, 5-Q diagnostics, rubric grading, Copilot | 20s timeout; auto-fails over to Tier 3 on `503 / 504 / 429 / DEADLINE_EXCEEDED` |
| **3** | **Google Gemini `gemini-3.5-flash-lite`** | Seamless secondary live model during transient upstream congestion | Exact active model & latency surfaced in UI header badge |
| **4** | **Deterministic `local_fallback`** | Zero-network heuristic extractor & planner for offline environments | Explicitly labeled `LOCAL FALLBACK (NOT LIVE AI)` |

---

## 7. Empirical Benchmarks & Automated Verification

![Empirical Latency and Verification Benchmark Chart](./docs/assets/latency-and-gates-chart.svg)

*Raw telemetry JSON: [`benchmarks/evaluation-results.json`](./benchmarks/evaluation-results.json) · Reproducible CLI benchmark: `node benchmarks/run-benchmark.mjs`*

### Automated Verification Suite (`npm test` — 10/10 Passing)
Implemented in [`tests/careerproof.test.mjs`](./tests/careerproof.test.mjs):
1. **Live Semantic Proof Loop (Non-Keyword):** Verifies plain-English testing evidence unlocks `testing` and shifts `#1 Next Proof Task` to `deployment_ops`, while `"I plan to add tests next weekend."` is rejected.
2. **5-Gate Trace & Depth-Tier Validation:** Verifies exact substring matching, line bounds, negation blocking, and domain alignment across all 16 skills (including GenAI & Applied Scientist tracks).
3. **Low-Confidence Refusal Guard:** Confirms sparse/aspirational input triggers `lowConfidence` without fabricating rankings.
4. **SSRF-Safe GitHub Slug Parser:** Validates `^[A-Za-z0-9_.-]{1,100}$` slug parsing and rejects arbitrary URLs.
5. **Tailored Starter Proof Kit:** Verifies stack-matched starter scaffold and CLI verification command generation (including `evals/run_rag_eval.py`, `src/rag_pipeline.py`, `scripts/train_lora_sft.py`, `experiments/ablation_runner.py`, `serving/benchmark_inference.py`, and `src/top_k_retriever.py`).
6. **Provider Failure Resilience:** Confirms graceful error handling and previous-result preservation.
7. **Secret Hygiene Audit:** Verifies `.env.example` contains zero real credentials.
8. **Amazon Applied Scientist (GenAI) Proof Loop & Negative Control:** Verifies PyTorch/RAG/QLoRA proof recommends `amazon_applied_scientist`, blocks `"I plan to build an LLM evaluation harness next month."`, and promotes completed eval harness proof at `production` depth while advancing `#1 Next Proof Task` to `ml_systems_serving`.
9. **GenAI & Applied Scientist Starter Proof Kits + ML Repo Tree Signals:** Verifies deterministic runnable GenAI/DSA starter kits and ML repo tree detection (`evals/`, `train.py`).
10. **Amazon Applied Scientist (GenAI) Job Match & ATS Separation:** Verifies Required vs. Preferred qualification parsing across PyTorch, LLMs & RAG, Fine-Tuning/DPO, LLM Evals, Algorithms & DSA, Distributed Training, vLLM, and AWS Bedrock/SageMaker.

---

## 8. Platform Modules & Serverless API Reference

### 8.1 Application Routes (12 Modules)

| Route | Module | Core Capability |
| :--- | :--- | :--- |
| `/` | **Overview Command Center** | Zero-friction role-based entry, deterministic readiness ring & formula breakdown, **Verified Proof Trail** |
| `/evidence` | **CareerProof Evidence Lab** | 5-gate verifier, `What Changed` diff, Guardrail Audit, GitHub Repo Tree Inspector, **Starter Proof Kit**, 1-click Workspace Sync |
| `/skills` | **Skill Diagnostics & Radar** | Interactive SVG Competency Radar vs. role benchmarks + live 5-question AI micro-assessments |
| `/roadmap` | **Adaptive Learning Roadmap** | Phased milestones with `#1 Proof Task` injection, 25-min Focus Timer, AI Study Guide drawer, schedule recalibrator |
| `/projects` | **Portfolio Project Studio** | System architecture outlines, milestones, and copy-ready STAR resume bullets |
| `/interview` | **AI Mock Interview Coach** | 5-round **Amazon Applied Scientist & GenAI Loop** (`ML Science & GenAI`, `System Design`, `Coding & Algorithms`, `Amazon LP (STAR)` with LP selector, `Technical`), 4-dimension Bar-Raiser rubric grading, 1-click **Push Gap to Roadmap** |
| `/jobs` | **Job Match & ATS Analyzer** | Section-aware JD parser (incl. **Amazon Applied Scientist (GenAI)** & **GenAI Engineer** templates) separating **Required vs. Preferred** skills + 1-click gap injection |
| `/explore` | **Career Path Explorer** | Deduplicated 3-track comparison + **What-If Career Pivot Simulator** (overlap %, timeline delta) |
| `/onboarding` | **Profile Setup** | Structured student profile & goal configuration |
| `/copilot` | **AI Career Copilot** | Grounded career coach aware of live readiness score, verified quotes, and open gaps |
| `/achievements` | **Momentum & XP Engine** | Streak tracking, XP ledger, and 11 proof-driven engineering badges |
| `/resume` | **Proof-Backed Resume Builder** | ATS-clean preview citing line-verified quotes from Evidence Lab + **Print / PDF** & Markdown export |

### 8.2 Serverless API Surface (18 Next.js App Router Handlers)
- **Neuro-Symbolic Verification Core:** `POST /api/evidence/analyze`, `GET /api/evidence/status`, `POST /api/evidence/github`, `POST /api/evidence/proof-kit`
- **Adaptive Career Intelligence:** `POST /api/ai/analyze-career`, `POST /api/ai/assessment`, `POST /api/ai/roadmap`, `POST /api/ai/study-guide`, `POST /api/ai/projects`, `POST /api/ai/interview`, `POST /api/ai/job-match`, `POST /api/ai/parse-profile`, `POST /api/ai/copilot`
- **Persistence & System Status:** `GET /api/status`, `GET/POST /api/workspace`

---

## 9. Visual Product Walkthrough (Live Production App)

### 9.1 CareerProof Evidence Lab — Split-Screen Studio
> *"An app that understands your real projects — not resume buzzwords."*

![CareerProof Evidence Lab Studio](./docs/screenshots/01-evidence-lab-studio.jpg)

### 9.2 5-Gate Neuro-Symbolic Verification (Live Gemini in 0.9s)
> *"An engine that cites exact verbatim lines and verifies every claim through 5 deterministic gates in under a second."*

![5-Gate Verified Evidence Map](./docs/screenshots/02-evidence-lab-5gate-verified.jpg)

### 9.3 Tailored Starter Proof Kit Generator
> *"A mentor that doesn't stop at advice — it writes your stack-matched starter code and exact CLI verify command."*

![Tailored Starter Proof Kit](./docs/screenshots/03-starter-proof-kit.jpg)

### 9.4 AI Skill Diagnostics & Competency Radar
> *"A diagnostic radar that maps verified proof against target role benchmarks with zero guesswork."*

![Skill Diagnostics and Competency Radar](./docs/screenshots/04-skill-diagnostics-radar.jpg)

### 9.5 Living Adaptive Roadmap & Deep Focus Timer
> *"A living roadmap that injects your #1 unproved gap into Phase 1 and adapts to your weekly study pace."*

![Personalised Adaptive Roadmap](./docs/screenshots/05-adaptive-roadmap.jpg)

### 9.6 Portfolio Project Studio & Copy-Ready STAR Bullets
> *"A portfolio architect that turns missing skills into system diagrams, build milestones, and copy-ready STAR resume bullets."*

![Portfolio Project Studio](./docs/screenshots/06-portfolio-project-studio.jpg)

### 9.7 AI Mock Interview Coach (Rubric Grading & Model Answer)
> *"An interview coach that grades your engineering trade-offs, surfaces what's missing, and shows the production-grade model answer."*

![AI Mock Interview Coach](./docs/screenshots/07-mock-interview-coach.jpg)

### 9.8 Closed-Loop Interview Gap Injection
> *"A closed-loop feedback engine where every missed interview concept flows straight back into your active roadmap in one click."*

![Closed-Loop Gap Injection](./docs/screenshots/08-interview-gap-injection.jpg)

### 9.9 Real-World Job Match & ATS Analyzer
> *"An honest ATS analyzer that separates required vs. preferred JD skills and turns missing requirements into build tasks."*

![Job Match and ATS Analyzer](./docs/screenshots/09-job-match-ats.jpg)

### 9.10 Career Path Explorer & What-If Pivot Simulator
> *"A What-If Career Pivot Simulator that calculates real skill overlap and timeline deltas before you switch tracks."*

![Career Path Explorer and Pivot Simulator](./docs/screenshots/10-career-explorer-pivot.jpg)

### 9.11 Grounded AI Career Copilot
> *"A grounded AI Career Copilot that already knows your live readiness score, verified quotes, and open gaps."*

![AI Career Copilot](./docs/screenshots/11-ai-career-copilot.jpg)

### 9.12 Actionable Deep-Linked Next Steps
> *"A coach that never leaves you wondering what to do next — deep-linking every answer straight into Evidence Lab or your Roadmap."*

![AI Career Copilot Actionable Deep Links](./docs/screenshots/12-copilot-actionable-next-step.jpg)

### 9.13 Momentum Engine — Progress, XP & Proof Achievements
> *"A momentum engine that rewards shipping real proof and passing diagnostics — not passively watching tutorials."*

![Progress XP and Achievements](./docs/screenshots/13-xp-achievements-momentum.jpg)

### 9.14 Proof-Backed Resume Builder (Print / PDF & Markdown)
> *"A resume builder that backs every single skill with a line-verified evidence trail — ready for Print / PDF and Markdown export."*

![Proof-Backed Resume Builder](./docs/screenshots/14-proof-backed-resume-export.jpg)

---

## 10. Security, Privacy & Epistemic Boundaries

- **SSRF-Hardened GitHub Repo Inspector ([`github-inspector.ts`](./src/lib/careerproof/github-inspector.ts)):** Enforces strict slug validation (`^[A-Za-z0-9_.-]{1,100}$`), hardcodes `https://api.github.com` as the sole outbound host, and separates structural **repository file-tree signals** (`tests/`, `Dockerfile`, `.github`, SQL schemas) from self-reported README bullets.
- **Zero-Leak Secret Hygiene:** Credentials reside exclusively in server-side environment variables; student project notes are never written to server logs.
- **Role-Based Studio Access ([`RoleEntryGate.tsx`](./src/components/RoleEntryGate.tsx)):** Zero-friction entry for **Student Workspace** and **Mentor / Reviewer Audit Mode**, while keeping direct links unblocked.
- **Epistemic Honesty:** `Not yet demonstrated` $\neq$ `No skill` — it denotes only that no completed-action quote passing all 5 gates appeared in the submitted text. Pasted notes remain self-reported unless corroborated by public repository inspection or runtime execution.

---

## 11. Reproducible Local Setup & Deployment

```bash
# 1. Clone repository and install dependencies
git clone https://github.com/Panchadip-128/AICoach.git
cd AICoach
npm install

# 2. Configure server-side environment variables (never commit .env.local)
cp .env.example .env.local
# Set GEMINI_API_KEY (recommended) and/or HF_TOKEN in .env.local

# 3. Run automated verification suite & strict TypeScript check
npm test
npm run typecheck

# 4. Run locally or build for production
npm run dev
# Production: npm run build && npm start

# 5. Optional: Run live reproducible benchmark
node benchmarks/run-benchmark.mjs https://careerproof-pathforge.vercel.app
```

| Environment Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | Recommended | — | Google Gemini API key for live extraction, Starter Proof Kits, and career modules |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite` | Primary Gemini model (auto-failover to `gemini-3.5-flash-lite`) |
| `HF_TOKEN` | Optional | — | Hugging Face Inference token enabling `Qwen2.5-72B` + `bart-large-mnli` NLI |
| `DATABASE_URL` | Optional | Local SQLite / `/tmp/pathforge.db` | Optional Turso/LibSQL URL for multi-device cloud persistence |
| `DATABASE_AUTH_TOKEN` | Optional | — | Auth token when using hosted Turso/LibSQL |

---

## 12. Technology Disclosure & Citation

- **Core Stack:** Next.js 15.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Drizzle ORM, `@libsql/client`, `zod`, Lucide Icons, Vercel Serverless Functions
- **AI / ML Models:** Google Gemini API (`@google/genai`: `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`); optional Hugging Face Inference (`Qwen/Qwen2.5-72B-Instruct`, `facebook/bart-large-mnli`)

```bibtex
@software{bhattacharjee2026careerproof,
  author  = {Bhattacharjee, Panchadip},
  title   = {CareerProof (PathForge): Neuro-Symbolic Skill Verification and Career Readiness Platform},
  year    = {2026},
  url     = {https://github.com/Panchadip-128/AICoach}
}
```
