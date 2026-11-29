# System Architecture — PathForge × CareerProof

![Architecture Diagram](./assets/architecture-diagram.svg)

## 1. Architectural Principles

1. **Unified Full-Stack Next.js 15 App Router:** All 12 interactive views and 18 serverless API route handlers deploy together on Vercel with zero CORS overhead and strict end-to-end TypeScript contracts.
2. **Neuro-Symbolic Separation:** Neural models (`gemini-3.1-flash-lite` / `gemini-3.5-flash-lite` / optional HF `Qwen2.5-72B` + `bart-large-mnli`) perform unstructured semantic extraction; deterministic TypeScript validators enforce citation, negation, and domain invariants.
3. **Closed-Loop State Synchronization:** Verified evidence from `/evidence` propagates via `WorkspaceContext.tsx` and Drizzle/LibSQL persistence (`src/db/index.ts`) into Overview (`/`), Skill Diagnostics (`/skills`), Adaptive Roadmap (`/roadmap`), and Resume Export (`/resume`).

---

## 2. Directory & Module Topology

```text
├── benchmarks/                     # Reproducible evaluation metrics & benchmark runner
│   ├── evaluation-results.json     # Verified test & live latency telemetry
│   └── run-benchmark.mjs           # CLI benchmark runner against local/remote API
├── docs/                           # Architecture, formal specs, and SVG diagrams
│   ├── ARCHITECTURE.md             # System & data architecture specification
│   ├── VERIFIER_SPEC.md            # Formal 5-Gate Neuro-Symbolic Verifier spec
│   └── assets/                     # Publication-grade vector visualizations
│       ├── architecture-diagram.svg
│       └── latency-and-gates-chart.svg
├── src/
│   ├── app/                        # 12 UI pages + 18 serverless API route handlers
│   │   ├── evidence/               # Signature split-screen CareerProof Evidence Lab
│   │   ├── api/evidence/           # analyze, status, github, proof-kit
│   │   ├── api/ai/                 # assessment, roadmap, interview, job-match, etc.
│   │   └── ...                     # /, skills, roadmap, projects, interview, jobs, resume
│   ├── components/                 # AppShell, RoleEntryGate, SkillRadarChart, FocusTimer
│   ├── context/                    # WorkspaceContext (global state + 1-click evidence sync)
│   ├── db/                         # Drizzle ORM schema & LibSQL/SQLite persistence
│   └── lib/
│       ├── careerproof/            # taxonomy, providers, validator, planner, github-inspector, proof-kit
│       └── ...                     # gemini, readiness, forecast, gamification, jobmatch
└── tests/
    └── careerproof.test.mjs        # 7-test automated verification & secret hygiene suite
```

---

## 3. Persistence & Storage Layer (`src/db/index.ts`)

- **Local Development:** Automatically initializes a local SQLite/LibSQL file at `data/pathforge.db`.
- **Serverless Production (Vercel):** Automatically falls back to `/tmp/pathforge.db` alongside browser `localStorage` hydration, or connects to hosted **Turso / LibSQL** when `DATABASE_URL` and `DATABASE_AUTH_TOKEN` are configured.
- **Schema (`src/db/schema.ts`):** `workspaces(id, persona_id, student_name, target_role, state_json, updated_at)` with idempotent upsert semantics.
