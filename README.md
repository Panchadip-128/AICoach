# PathForge 

**Neuro-Symbolic Skill Verification, Consequential Proof-of-Work Planning, and Full-Stack Career Readiness Operating System**

[![Live Production](https://img.shields.io/badge/Live%20App-careerproof--pathforge.vercel.app-0D241C?style=flat-square&logo=vercel&logoColor=C6F832)](https://careerproof-pathforge.vercel.app)
[![Evidence Lab](https://img.shields.io/badge/Signature%20Module-Evidence%20Lab-C6F832?style=flat-square&logoColor=0D241C)](https://careerproof-pathforge.vercel.app/evidence)
[![Next.js 15](https://img.shields.io/badge/Next.js-15.5%20App%20Router-0D241C?style=flat-square)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict%200%20Errors-0D241C?style=flat-square)](https://www.typescriptlang.org)
[![Tests](https://img.shields.io/badge/Test%20Suite-7%2F7%20Passing-15803D?style=flat-square)](./tests/careerproof.test.mjs)

> **"Don't collect courses. Build proof."**  
> **Live Production Deployment:** https://careerproof-pathforge.vercel.app  
> **Direct Neuro-Symbolic Evidence Lab:** https://careerproof-pathforge.vercel.app/evidence  
> **System Walkthrough & Demonstration Video:** https://drive.google.com/file/d/11rEq2tfeqYs8gAdRZ_tziwpcSrNm7H3n/view?usp=drive_link

---

## 1. Abstract & Motivation

Contemporary AI-assisted career platforms suffer from three structural failure modes:

1. **Epistemic Unverifiability (Hallucinated Competence):** Free-form LLM wrappers infer candidate skills from aspirational text, buzzwords, or self-reported checklists without grounding claims in verifiable, completed engineering artifacts.
2. **Opaque Scoring ("Black-Box Readiness"):** Users receive arbitrary readiness percentages disconnected from transparent rubrics, making recommendations unactionable and untrustworthy.
3. **Static Advice Loops:** Generic roadmaps prescribe passive course consumption rather than identifying the single highest-leverage missing artifact and updating dynamically the moment real engineering proof is added.

**PathForge × CareerProof** addresses these failure modes via a **hybrid neuro-symbolic architecture**. Large Language Models (`gemini-3.1-flash-lite` primary, with multi-tier failover and optional Hugging Face NLI entailment) perform **semantic extraction** of completed actions—understanding plain-English engineering work without brittle keyword matching—while **five deterministic TypeScript verification gates** enforce strict citation integrity, negation immunity, and domain alignment before any claim can influence role recommendations, skill proficiency, or roadmap prioritization.

---

## 2. System Architecture

![PathForge x CareerProof Architecture](./docs/assets/architecture-diagram.svg)

*Full technical specification: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · Formal Verifier Spec: [`docs/VERIFIER_SPEC.md`](./docs/VERIFIER_SPEC.md)*

```mermaid
flowchart LR
  subgraph S1["1. Signal Ingestion Layer"]
    Notes["Numbered Project Notes"]
    GH["SSRF-Hardened GitHub Repo Tree Inspector"]
    Role["Zero-Friction Role-Based Entry (Student / Reviewer)"]
  end

  subgraph S2["2. Neuro-Symbolic Verification Core (/api/evidence/*)"]
    Router["4-Tier AI Router (HF -> Gemini 3.1 -> Gemini 3.5 -> Local)"]
    Gates["5-Gate Deterministic Verifier (validator.ts)"]
    Audit["Guardrail Audit Log (Blocked Gate Trace)"]
    Planner["Dependency-Ordered Proof Planner (planner.ts)"]
    Kit["Tailored Starter Proof Kit Generator (proof-kit.ts)"]
  end

  subgraph S3["3. Unified 12-Module Career OS (Next.js 15 + LibSQL)"]
    Lab["Evidence Lab (/evidence): What Changed Diff"]
    Home["Overview (/): Formula-Backed Readiness & Proof Trail"]
    Skills["Skill Diagnostics (/skills): 5-Q Live Quizzes & Radar"]
    Map["Adaptive Roadmap (/roadmap): Phase 1 Proof + Timer"]
    Exec["Projects · Mock Interviews · Job ATS · Pivot Explorer · Copilot"]
    Resume["Proof-Backed Resume Export (/resume): PDF & Markdown"]
  end

  Role --> Notes
  GH --> Notes
  Notes --> Router
  Router --> Gates
  Gates -->|"5/5 Gates Passed"| Planner
  Gates -->|"Failed Gate [1..5]"| Audit
  Planner --> Lab
  Audit --> Lab
  Planner --> Kit
  Kit --> Lab
  Lab -->|"1-Click Workspace Sync"| Home
  Home --> Skills
  Home --> Map
  Home --> Exec
  Home --> Resume
```

---

## 3. Formal Specification: 5-Gate Neuro-Symbolic Verifier

Let a student's submission be an ordered sequence of 1-indexed lines $L = \langle \ell_1, \ell_2, \dots, \ell_n \rangle$, and let $\mathcal{T}$ denote the canonical skill taxonomy ([`src/lib/careerproof/taxonomy.ts`](./src/lib/careerproof/taxonomy.ts)). For every candidate claim $c = (s, i, q)$ proposed by the neural extractor—where $s$ is a skill identifier, $i \in \mathbb{Z}^+$ is a line index, and $q$ is a supporting quote—the symbolic verifier ([`src/lib/careerproof/validator.ts`](./src/lib/careerproof/validator.ts)) evaluates five ordered predicates:

| Gate | Identifier | Formal Condition | Failure Mode Prevented |
| :---: | :--- | :--- | :--- |
| **G1** | `taxonomy_id` | $s \in \mathcal{T}$ | Prevents out-of-schema or invented skill labels |
| **G2** | `line_bounds` | $1 \le i \le |L|$ | Prevents invalid or fabricated line citations |
| **G3** | `verbatim_substring` | $|q| \ge 8 \;\land\; q \subseteq \ell_i$ (exact character substring) | **Eliminates paraphrased or hallucinated quotes** |
| **G4** | `non_negated` | $\neg \text{IsFutureOrNegated}(\ell_i, q)$ | **Blocks future-intent gaming** (e.g., *"I plan to add tests next weekend"*, *"haven't deployed yet"*) |
| **G5** | `action_aligned` | $\text{HasCompletedAction}(\ell_i) \;\land\; \text{DomainAligned}(s, \ell_i)$ | Prevents authentic quotes from being misclassified onto unrelated skills |

A claim $c$ is promoted to **Demonstrated in Profile** if and only if:

$$\text{Accepted}(c) \iff G_1(c) \land G_2(c) \land G_3(c) \land G_4(c) \land G_5(c)$$

### Depth Tier Classification & Guardrail Audit
- **Depth Tier Assignment:** Accepted claims are automatically classified into **`FOUNDATIONAL`**, **`APPLIED`**, or **`PRODUCTION`** tiers based on engineering specificity (e.g., schema joins, edge-case testing, containerized health checks, CI/CD).
- **Guardrail Audit Transparency:** Any claim failing Gate $k \in \{1..5\}$ is excluded from role scoring and roadmap ordering, and logged with its exact failing gate (`BLOCKED AT GATE [NON_NEGATED] · Line 4`) inside the UI's expandable Guardrail Audit drawer.

---

## 4. Consequential Proof Loop & Transparent Readiness Model

### 4.1 Same-Role Differential Analysis (`What Changed`)
Given two consecutive verified analyses $A_{t-1}$ and $A_t$ for the **same target role** $r$, the Evidence Lab computes an exact state transition:
- **Newly Evidenced Set:** $\Delta E = E(A_t) \setminus E(A_{t-1})$, highlighting newly verified skills with their exact line citation and verbatim quote.
- **Priority Shift:** Compares the highest-priority unproved bottleneck $\text{Task}_1(A_{t-1})$ against $\text{Task}_1(A_t)$. Adding plain-language completed testing evidence (without even requiring the keyword `"pytest"`) flips Automated Testing to demonstrated and automatically promotes **Deployment & Packaging** to the `#1 Next Proof Task`.
- **No-Op Verification:** If an update contains only future plans or unsupported claims ($\Delta E = \emptyset$), the UI explicitly reports **`NO MATERIAL CHANGE`**.

### 4.2 Low-Confidence Epistemic Guard
When total verified evidence across all canonical skills falls below the minimum signal threshold (e.g., sparse or purely aspirational notes), the planner ([`src/lib/careerproof/planner.ts`](./src/lib/careerproof/planner.ts)) sets `lowConfidence = true`, refusing to emit a fabricated role ranking and instead guiding the user toward concrete project documentation.

### 4.3 Deterministic Readiness Formula
Platform-wide readiness on the Overview dashboard ([`src/lib/readiness.ts`](./src/lib/readiness.ts)) is computed deterministically—never hallucinated by an LLM:

$$R = 0.50 \cdot S_{\text{skills}} + 0.25 \cdot M_{\text{roadmap}} + 0.15 \cdot P_{\text{projects}} + 0.10 \cdot I_{\text{interviews}}$$

Every component is directly inspectable by the user and updates automatically upon **1-Click Workspace Sync** from `/evidence`.

---

## 5. Multi-Provider AI Inference & Fault-Tolerant Failover

To guarantee low latency, high availability, and zero vendor lock-in, [`src/lib/careerproof/providers.ts`](./src/lib/careerproof/providers.ts) and [`src/lib/gemini.ts`](./src/lib/gemini.ts) implement a **4-tier inference router**:

| Priority | Provider / Model | Purpose | Timeout / Failover Behavior |
| :---: | :--- | :--- | :--- |
| **Tier 1** | **Hugging Face Inference** *(optional, when `HF_TOKEN` has active credits)*<br>`Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` | Structured JSON claim extraction + zero-shot NLI entailment verification | Automatically fails over to Tier 2 on HTTP `402 / 429 / 5xx` |
| **Tier 2** | **Google Gemini `gemini-3.1-flash-lite`** *(primary production live engine)* | Sub-3s semantic extraction, Starter Proof Kit generation, 5-Q diagnostics, interview rubric grading, roadmap recalibration, Copilot | 20s per-request timeout; fails over to Tier 3 on `503 / 504 / 429 / DEADLINE_EXCEEDED` |
| **Tier 3** | **Google Gemini `gemini-3.5-flash-lite`** | Seamless live secondary model during transient upstream congestion | Automatically surfaced in UI model badge |
| **Tier 4** | **Deterministic `local_fallback`** | Zero-network heuristic extractor & planner for offline/unkeyed environments | Explicitly labeled `LOCAL FALLBACK (NOT LIVE AI)` in UI |

**Radical UI Transparency:** Every API response carries metadata (`isLiveAi`, `extractionModel`, `latencyMs`, `failoverNotice`). The UI never masks local fallback as live AI and always preserves the last verified analysis on transient network errors.

---

## 6. Security, Privacy & Reliability Engineering

- **SSRF-Hardened GitHub Repo Inspector ([`github-inspector.ts`](./src/lib/careerproof/github-inspector.ts)):** Accepts `owner/repo` or GitHub URLs, enforces strict slug validation (`^[A-Za-z0-9_.-]{1,100}$`), hardcodes `https://api.github.com` as the sole outbound host, and separates structural **repository file-tree signals** (`tests/`, `Dockerfile`, `.github`, SQL schemas) from self-reported README text.
- **Zero-Leak Secret Hygiene:** All credentials (`GEMINI_API_KEY`, `HF_TOKEN`, `DATABASE_URL`) are strictly server-side environment variables, never exposed in client bundles or stdout logs. `.env` and `.env*.local` are gitignored; `.env.example` contains blank placeholders verified by automated tests.
- **Privacy-Preserving Execution:** Student project notes are never written to server logs.
- **Role-Based Studio Access ([`RoleEntryGate.tsx`](./src/components/RoleEntryGate.tsx)):** Provides zero-friction entry for **Student Workspace** (custom profile or 1-click sample tracks) and **Mentor / Reviewer Audit Mode** (direct jump to `/evidence`), while keeping direct URLs unblocked.

---

## 7. Complete Platform Modules & API Surface

### 7.1 Interactive Application Routes (12 Modules)

| Route | Module | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Overview Command Center** | Role-based entry, deterministic readiness ring & formula breakdown, **Verified Proof Trail** synced from Evidence Lab |
| `/evidence` | **CareerProof Evidence Lab** | Split-screen verifier, 5-gate trace, `What Changed` diff, Guardrail Audit, GitHub Repo Tree Inspector, **Tailored Starter Proof Kit**, 1-click Workspace Sync |
| `/skills` | **Skill Diagnostics & Radar** | Interactive SVG Skill Radar vs. role benchmarks + live 5-question AI micro-assessments |
| `/roadmap` | **Adaptive Learning Roadmap** | Phased milestones with `#1 Proof Task` injection, 25-min Focus Timer, AI Study Guide drawer, weekly-hours recalibrator |
| `/projects` | **Portfolio Project Builder** | Architecture specs, milestone tracking, and quantified STAR resume bullet generation |
| `/interview` | **Mock Interview Simulator** | Role-specific technical & behavioral Q&A, 4-dimension rubric grading, 1-click **Push Gap to Roadmap** |
| `/jobs` | **Job Match & ATS Analyzer** | Section-aware JD parser separating **Required vs. Preferred** skills + 1-click missing-skill injection into `/roadmap` |
| `/explore` | **Career Explorer & Pivot Sim** | Side-by-side role matching + **What-If Role Pivot Simulator** showing transferable skills & delta hours |
| `/onboarding` | **Profile Setup** | Structured student goal & background configuration |
| `/copilot` | **Context-Aware AI Copilot** | Career mentor grounded in verified evidence, active roadmap phase, and interview history |
| `/achievements` | **XP & Milestone Engine** | Streak tracking and 11 proof-driven engineering badges |
| `/resume` | **Proof-Backed Resume Export** | ATS-clean live preview with **Verified Technical Evidence** quotes, 1-click **Print / Save PDF**, and Markdown export |

### 7.2 Serverless API Endpoints (18 Next.js App Router Handlers)
- **Neuro-Symbolic Verification & Proof Engine:** `POST /api/evidence/analyze`, `GET /api/evidence/status`, `POST /api/evidence/github`, `POST /api/evidence/proof-kit`
- **Adaptive Career Intelligence:** `POST /api/ai/analyze-career`, `POST /api/ai/assessment`, `POST /api/ai/roadmap`, `POST /api/ai/study-guide`, `POST /api/ai/projects`, `POST /api/ai/interview`, `POST /api/ai/job-match`, `POST /api/ai/parse-profile`, `POST /api/ai/copilot`
- **System & Persistence:** `GET /api/status`, `GET/POST /api/workspace` (Drizzle ORM + LibSQL, with automatic Vercel `/tmp` + optional Turso `DATABASE_URL` support)

---

## 8. Verification, Empirical Benchmarks & Reproducible Setup

![Empirical Latency and Verification Benchmark Chart](./docs/assets/latency-and-gates-chart.svg)

*Raw telemetry JSON: [`benchmarks/evaluation-results.json`](./benchmarks/evaluation-results.json) · Reproducible CLI benchmark: `node benchmarks/run-benchmark.mjs`*

### 8.1 Automated Test Suite (`npm test` — 7/7 Passing)
Implemented in [`tests/careerproof.test.mjs`](./tests/careerproof.test.mjs):
1. **Live Semantic Proof Loop (Non-Keyword):** Verifies plain-language testing evidence (*"wrote automated checks that tried valid input, malformed input, and a missing record"*) unlocks `testing` and shifts `#1 Next Proof Task` to `deployment_ops`, while `"I plan to add tests next weekend."` is rejected.
2. **5-Gate Trace & Depth-Tier Validation:** Verifies verbatim substring matching, line bounds, negation blocking, and skill-action alignment.
3. **Low-Confidence Guardrail:** Confirms sparse/aspirational input triggers `lowConfidence` without fabricating role rankings.
4. **SSRF-Safe GitHub Slug Parser:** Validates strict `owner/repo` acceptance and malicious URL rejection.
5. **Tailored Starter Proof Kit:** Verifies stack-matched starter scaffold and CLI verification command generation.
6. **Provider Failure Resilience:** Confirms graceful error handling and fallback behavior.
7. **Secret Hygiene Audit:** Verifies `.env.example` contains zero real API tokens.

### 8.2 Local Development & Deployment

```bash
# 1. Install dependencies
npm install

# 2. Configure server-side environment variables (never commit .env.local)
cp .env.example .env.local
# Set GEMINI_API_KEY (recommended) and/or HF_TOKEN in .env.local

# 3. Run automated verification suite & typecheck
npm test
npm run typecheck

# 4. Run locally
npm run dev
# Open http://localhost:3000 (or http://localhost:3000/evidence)

# 5. Production build
npm run build && npm start
```

### 8.3 Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | Recommended | — | Google Gemini API key for live AI extraction, starter kits, and career modules |
| `GEMINI_MODEL` | No | `gemini-3.1-flash-lite` | Primary Gemini model (auto-failover to `gemini-3.5-flash-lite`) |
| `HF_TOKEN` | Optional | — | Hugging Face Inference token enabling `Qwen2.5-72B` + `bart-large-mnli` NLI |
| `DATABASE_URL` | Optional | Local SQLite / `/tmp/pathforge.db` | Optional Turso/LibSQL URL for multi-device cloud persistence |
| `DATABASE_AUTH_TOKEN` | Optional | — | Auth token when using hosted Turso/LibSQL |

---

## 9. Epistemic Boundaries & Honest Limitations

- **`Not yet demonstrated` $\neq$ `No skill`:** Indicates solely that no completed-action quote passing all 5 gates appeared in the submitted notes.
- **Self-Reported Text Boundary:** While the 5-gate verifier enforces verbatim quotes, non-negation, and action alignment, pasted notes remain self-reported unless corroborated by a public GitHub repository inspection or live code execution.
- **Canonical Taxonomy Scope:** The Evidence Lab currently models canonical software engineering & analytics skills across Backend, Data/Analytics, and Full-Stack tracks, extensible via [`src/lib/careerproof/taxonomy.ts`](./src/lib/careerproof/taxonomy.ts).

---

## 10. Technology Stack & Model Disclosure

- **Framework & Runtime:** Next.js 15.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Lucide Icons
- **AI / ML Providers:** Google Gemini API (`@google/genai` — `gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`), Hugging Face Inference Router (`Qwen/Qwen2.5-72B-Instruct`, `facebook/bart-large-mnli`), `zod` schema validation
- **Persistence & Hosting:** Drizzle ORM, `@libsql/client`, Vercel Serverless Functions
