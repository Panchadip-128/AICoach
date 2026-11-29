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
> **System Walkthrough & Demonstration Video:** https://drive.google.com/file/d/11rEq2tfeqYs8gAdRZ_tziwpcSrNm7H3n/view?usp=drive_link
> **System Walkthrough & Demonstration Video(Short Video):** 

---

## 1. Abstract & Research Motivation

Contemporary AI-assisted career platforms suffer from three structural failure modes:

1. **Epistemic Unverifiability (Hallucinated Competence):** Free-form LLM wrappers infer candidate skills from aspirational text, buzzwords, or self-reported checklists without grounding claims in verifiable, completed engineering artifacts.
2. **Opaque Scoring ("Black-Box Readiness"):** Learners receive arbitrary readiness percentages disconnected from transparent rubrics, making recommendations unactionable and untrustworthy.
3. **Static Advice Loops:** Generic roadmaps prescribe passive course consumption rather than identifying the single highest-leverage missing artifact and updating dynamically the moment real engineering proof is added.

**CareerProof** resolves these failure modes through a **hybrid neuro-symbolic verification architecture**. Neural models (`gemini-3.1-flash-lite` primary, automatic failover to `gemini-3.5-flash-lite`, and optional Hugging Face `Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` NLI) perform **semantic action extraction**—understanding plain-English engineering work without brittle keyword matching—while **five deterministic TypeScript verification gates** enforce verbatim citation integrity, negation immunity, and domain alignment before any claim can influence role recommendations, skill proficiency, or roadmap prioritization.

---

## 2. Diagram 1 — End-to-End System Architecture

![CareerProof Neuro-Symbolic Architecture](./docs/assets/architecture-diagram.svg)

*Detailed architectural & storage specification: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · Formal Verifier Spec: [`docs/VERIFIER_SPEC.md`](./docs/VERIFIER_SPEC.md)*

---

## 3. Diagram 2 — Live Verification, Guardrail Audit & Starter Kit Sequence Protocol

The end-to-end execution protocol separating neural extraction from deterministic verification, fault-tolerant model failover, and executable Starter Proof Kit synthesis:

```mermaid
sequenceDiagram
  autonumber
  actor User as "Student / Reviewer"
  participant UI as "Evidence Lab UI (/evidence)"
  participant API as "Next.js API (/api/evidence/*)"
  participant Router as "4-Tier AI Router (providers.ts)"
  participant Gates as "5-Gate Verifier (validator.ts)"
  participant Planner as "Proof Planner & Kit (planner.ts)"

  User->>UI: Submit numbered notes or public owner/repo
  UI->>API: POST /api/evidence/analyze (server-side keys only)
  API->>Router: Extract candidate claims (skillId, lineNumber, quote)
  alt Primary Live AI Available
    Router-->>API: Structured JSON (gemini-3.1-flash-lite, ~1.7-2.8s)
  else Transient 503/504/429 or HF 402
    Router-->>API: Automatic failover (gemini-3.5-flash-lite / local_fallback)
  end
  API->>Gates: Validate every claim against Gates G1..G5
  Gates-->>API: AcceptedClaims (5/5 + Depth Tier) & RejectedClaims (FailedGate)
  API->>Planner: Rank roles, check lowConfidence, order Proof Tasks
  Planner-->>UI: Analysis payload + exact model metadata
  UI->>UI: Compute same-role "What Changed" diff & render Guardrail Audit
  User->>UI: Click "Generate Tailored Starter Code"
  UI->>API: POST /api/evidence/proof-kit (skillId + notes)
  API-->>UI: Stack-matched Dockerfile/pytest + CLI VERIFY CMD
```

---

## 4. Diagram 3 — 5-Gate Neuro-Symbolic Verification Decision Tree

Let a student's submission be an ordered sequence of 1-indexed lines $L = \langle \ell_1, \ell_2, \dots, \ell_n \rangle$, and let $\mathcal{T}$ denote the canonical skill taxonomy ([`src/lib/careerproof/taxonomy.ts`](./src/lib/careerproof/taxonomy.ts)). For every model-proposed claim $c = (s, i, q)$, the symbolic verifier ([`src/lib/careerproof/validator.ts`](./src/lib/careerproof/validator.ts)) evaluates five short-circuiting predicates:

```mermaid
flowchart TD
  Claim["Candidate Claim c = (skillId, lineNumber, quote)"] --> G1{"G1: taxonomy_id\ns in Canonical Taxonomy?"}
  G1 -->|No| R1["Reject -> Guardrail Audit\nBLOCKED AT GATE TAXONOMY_ID"]
  G1 -->|Yes| G2{"G2: line_bounds\n1 <= lineNumber <= |L|?"}
  G2 -->|No| R2["Reject -> Guardrail Audit\nBLOCKED AT GATE LINE_BOUNDS"]
  G2 -->|Yes| G3{"G3: verbatim_substring\n|q| >= 8 AND q in L[i]?"}
  G3 -->|No| R3["Reject -> Guardrail Audit\nBLOCKED AT GATE VERBATIM_SUBSTRING"]
  G3 -->|Yes| G4{"G4: non_negated\nNo future plan or negation?"}
  G4 -->|No| R4["Reject -> Guardrail Audit\nBLOCKED AT GATE NON_NEGATED"]
  G4 -->|Yes| G5{"G5: action_aligned\nCompleted action + domain match?"}
  G5 -->|No| R5["Reject -> Guardrail Audit\nBLOCKED AT GATE ACTION_ALIGNED"]
  G5 -->|Yes| Accept["5/5 GATES PASSED\nAssign Depth Tier: Foundational / Applied / Production"]
  Accept --> Plan["Promote to Verified Evidence Map\nUpdate Role Score & Next Proof Task"]
```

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

## 5. Diagram 4 — Consequential Proof Loop & State Transitions

CareerProof models every skill and priority proof task as a deterministic state machine driven strictly by verified evidence deltas ($\Delta E = E(A_t) \setminus E(A_{t-1})$) for the **same target role**:

```mermaid
stateDiagram-v2
  [*] --> NotYetDemonstrated: Initial Gap Analysis
  NotYetDemonstrated --> GuardrailBlocked: Future plan / negated line submitted
  GuardrailBlocked --> NotYetDemonstrated: "What Changed: NO MATERIAL CHANGE"
  NotYetDemonstrated --> DemonstratedInProfile: Real completed work passes 5/5 Gates
  DemonstratedInProfile --> NextTaskPromoted: Old #1 Task struck through -> Next bottleneck promoted
  NextTaskPromoted --> StarterKitGenerated: Generate stack-matched Dockerfile / pytest + CLI verify cmd
  StarterKitGenerated --> SyncedToWorkspace: 1-Click Sync to Overview, Radar, Roadmap & PDF Resume
```

### Deterministic Platform Readiness Formula
Platform-wide readiness on Overview ([`src/lib/readiness.ts`](./src/lib/readiness.ts)) is computed deterministically—never fabricated by an LLM:

$$R = 0.50 \cdot S_{\text{skills}} + 0.25 \cdot M_{\text{roadmap}} + 0.15 \cdot P_{\text{projects}} + 0.10 \cdot I_{\text{interviews}}$$

---

## 6. Diagram 5 — Closed-Loop Workspace & Persistence Data Model

All 12 CareerProof modules share a strongly typed state graph hydrated via [`WorkspaceContext.tsx`](./src/context/WorkspaceContext.tsx) and persisted through Drizzle ORM + LibSQL ([`src/db/schema.ts`](./src/db/schema.ts)):

```mermaid
erDiagram
  WORKSPACE ||--o{ EVIDENCE_CLAIM : "verifies (5/5 gates)"
  WORKSPACE ||--o{ SKILL_DIAGNOSTIC : "calibrates (5-Q quiz)"
  WORKSPACE ||--o{ ROADMAP_TASK : "schedules & injects"
  WORKSPACE ||--o{ INTERVIEW_TURN : "grades (4-dim rubric)"
  WORKSPACE ||--o{ CAREER_PATH : "compares (pivot sim)"
  EVIDENCE_CLAIM }o--|| RESUME_EXPORT : "cites verbatim quotes"

  WORKSPACE {
    string id PK
    string persona_id
    string student_name
    string target_role
    json state_json
    string updated_at
  }
  EVIDENCE_CLAIM {
    string skill_id
    int line_number
    string verbatim_quote
    string depth_tier
    boolean passed_all_5_gates
  }
  SKILL_DIAGNOSTIC {
    string skill_name
    int self_level
    int verified_level
    int target_level
  }
  ROADMAP_TASK {
    string phase_id
    string deliverable_title
    string proof_artifact
    string done_criterion
    boolean completed
  }
  INTERVIEW_TURN {
    string mode
    int rubric_score
    string weak_topic_injected
  }
  CAREER_PATH {
    string role
    int match_score
    int estimated_weeks
  }
  RESUME_EXPORT {
    string format
    boolean ats_verified
  }
```

---

## 7. Multi-Provider AI Inference & Fault-Tolerant Failover

[`src/lib/careerproof/providers.ts`](./src/lib/careerproof/providers.ts) and [`src/lib/gemini.ts`](./src/lib/gemini.ts) implement a **4-tier resilient inference router**:

| Priority | Provider / Model | Role | Failover & Transparency Policy |
| :---: | :--- | :--- | :--- |
| **Tier 1** | **Hugging Face Inference** *(optional, when `HF_TOKEN` has active credits)*<br>`Qwen/Qwen2.5-72B-Instruct` + `facebook/bart-large-mnli` | Structured JSON claim extraction + zero-shot NLI entailment scoring | Auto-fails over to Tier 2 on HTTP `402 / 429 / 5xx` |
| **Tier 2** | **Google Gemini `gemini-3.1-flash-lite`** *(primary live production engine)* | Sub-3s semantic extraction, Starter Proof Kit synthesis, 5-Q diagnostics, rubric grading, Copilot | 20s per-request timeout; auto-fails over to Tier 3 on `503 / 504 / 429 / DEADLINE_EXCEEDED` |
| **Tier 3** | **Google Gemini `gemini-3.5-flash-lite`** | Seamless secondary live model during transient upstream load | Exact active model & latency surfaced in UI header badge |
| **Tier 4** | **Deterministic `local_fallback`** | Zero-network heuristic extractor & planner for offline environments | Explicitly labeled `LOCAL FALLBACK (NOT LIVE AI)` |

---

## 8. Diagram 6 — Empirical Latency & Verification Benchmarks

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
