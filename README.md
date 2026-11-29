# CareerProof × PathForge — Don’t Collect Courses. Build Proof.

> **UnsaidTalks AI-Powered Career Development Hackathon Submission**  
> Turning student project notes into a verbatim-quoted evidence trail, honest skill gaps, and a concrete next-build **Proof Task** — paired with a full 12-module Career Readiness OS.

---

## Working Demonstration Video (Mandatory)

- **Google Drive Demo Recording:** `https://drive.google.com/file/d/11rEq2tfeqYs8gAdRZ_tziwpcSrNm7H3n/view?usp=drive_link`
- **Hosted Live URL:** https://careerproof-pathforge.vercel.app (Signature Evidence Lab: https://careerproof-pathforge.vercel.app/evidence)

---

## Solution Overview & Product Thesis

Generic career tools hand out static roadmaps or trust self-reported checkboxes. **CareerProof** treats career readiness as **verifiable proof-of-work**:

1. **Action Extraction (Not Keyword Matching):** Given a student's project notes, the AI extracts only concrete, completed actions and links every skill to a **1-based source line** and an **exact verbatim quote**.
2. **Depth-Wise Validation Gate (Code + Optional HF NLI):** Every model output passes a strict deterministic gate in code before it can touch recommendations:
   - Allowed canonical skill ID only
   - Valid source line bounds
   - **100% exact verbatim substring match** against the student's input line
   - **Negation & aspiration guard** (rejects *"haven't written tests yet"*, *"want to learn Docker"*)
   - **Skill-action alignment guard** (rejects authentic quotes misclassified onto an unrelated skill)
   - **Optional Hugging Face NLI depth-wise entailment** (`facebook/bart-large-mnli`) when `HF_TOKEN` is configured
   - Rejected claims are excluded from role ranking and roadmap ordering, and visible in a collapsible audit log.
3. **Honest Evidence Map (Color-Independent):** Skills are labeled **`Evidenced`** (with line # and verbatim quote) or **`Not demonstrated`** (never *"No skill"*). Sparse or aspiration-only notes trigger a **Low Confidence** warning instead of a fabricated role recommendation.
4. **Consequential Before/After Roadmap:** Shows the top 1–3 un-evidenced gaps with a concrete deliverable, realistic hour estimate (paced by an optional weekly-hours toggle), and what the student can show when done. When the student adds real evidence (for example, plain-language automated checks without even using the keyword `"pytest"`), the skill flips to **Demonstrated in profile** and the #1 next action visibly shifts to **Deployment & Packaging**.
5. **Live Public GitHub Repo Tree Inspector (`/api/evidence/github`):** Enter any public `owner/repo` to inspect real repository file-tree signals (`tests/`, `Dockerfile`, `.github`, SQL schemas, and README accomplishments) via an SSRF-guarded GitHub API adapter before running the 5-gate verifier.
6. **Tailored Starter Proof Kit (`/api/evidence/proof-kit`):** Generates a runnable starter scaffold (e.g., tailored `Dockerfile` with `HEALTHCHECK` or 3-case `pytest` file) + exact CLI verification command right inside the #1 Next Proof Task.
7. **End-to-End Workspace Sync:** One click in `/evidence` syncs line-verified quotes, calibrated skill levels, and priority proof tasks directly into the **Overview (`/`)**, **Skill Radar (`/skills`)**, **Adaptive Roadmap (`/roadmap`)**, and **Proof-Backed Resume Export (`/resume`)**.

---

## Architecture

```
Student Notes (numbered lines)
   │
   ▼
POST /api/evidence/analyze  (server-side credentials only; input never logged)
   ├── Stage 1: AI Action Extractor
   │     • Primary (when HF_TOKEN set): Hugging Face Inference Router (Qwen/Qwen2.5-72B-Instruct)
   │     • Live Fallback (when GEMINI_API_KEY set): Google Gemini (gemini-3.1-flash-lite)
   │     • Offline Fallback (no keys): Clearly labeled Local Heuristic Fallback (Not Live AI)
   ├── Stage 2: Depth-Wise Verification Gate (src/lib/careerproof/validator.ts)
   │     • Optional HF NLI entailment scorer (facebook/bart-large-mnli) when HF_TOKEN is set
   │     • Strict code checks: allowed skillId, line bounds, exact substring, negation guard, skill-action alignment
   └── Stage 3: Role Ranker & Dependency-Ordered Roadmap (src/lib/careerproof/planner.ts)
         • Low-confidence guard for sparse/ambiguous input
         • Top 1–3 gaps with deliverable, realistic hours/weeks pacing, and proof artifact
```

---

## AI Tools, APIs, Models & Third-Party Services Disclosure

| Component | Service / Model | Role |
| :--- | :--- | :--- |
| **Hugging Face Inference Router** *(when `HF_TOKEN` set)* | `Qwen/Qwen2.5-72B-Instruct` | Structured JSON extraction of completed student actions with source line numbers & verbatim quotes |
| **Hugging Face Inference API (NLI)** *(when `HF_TOKEN` set)* | `facebook/bart-large-mnli` | Depth-wise zero-shot NLI entailment verification between extracted quote and canonical skill hypothesis |
| **Google Gemini API** *(when `GEMINI_API_KEY` set)* | `gemini-3.1-flash-lite` via `@google/genai` | Live structured JSON action extraction with automatic fallback chain (`gemini-3.5-flash-lite`, `gemini-3.8-flash`) |
| **Validation & Planning** | TypeScript + `zod` | Strict verbatim substring, negation, and skill-alignment validation gate |
| **Frontend & Server** | Next.js 15 (App Router), React 19, Tailwind CSS v4, Lucide Icons | Single judge-facing responsive web app (390px mobile & 1280px desktop) |

---

## Setup & Run Commands

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Server-Side Only)
Copy `.env.example` to `.env.local` and set **either** Hugging Face or Gemini credentials (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Supported environment variables (names only):
- `HF_TOKEN` — Hugging Face Inference token (enables `HF_EXTRACTION_MODEL` + `HF_NLI_MODEL`)
- `HF_EXTRACTION_MODEL` — defaults to `Qwen/Qwen2.5-72B-Instruct`
- `HF_NLI_MODEL` — defaults to `facebook/bart-large-mnli`
- `GEMINI_API_KEY` — Google Gemini API key (used when `HF_TOKEN` is unset)
- `GEMINI_MODEL` — defaults to `gemini-3.1-flash-lite`

### 3. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 4. Run Tests, Typecheck & Production Build
```bash
npm test
npm run typecheck
npm run build
npm start
```

---

## Limitations (Honest Scope)

- **`Not demonstrated` ≠ `No skill`:** A skill marked *Not demonstrated* simply had no verifiable completed-action quote in the submitted notes.
- **Self-reported text boundary:** CareerProof validates line numbers, exact verbatim quotes, negation, and skill-action alignment — it cannot verify code quality, runtime correctness, or authorship without inspecting the actual code repository.
- **Taxonomy scope:** Currently covers 10 canonical engineering/analytics skills across 3 target tracks (*Backend Engineer*, *Data & Analytics Engineer*, *Full-Stack Developer*).

---

## 90-Second Demo Recording Script (Target Length)

- **0:00–0:10 · Problem (10s):** *"Students get generic roadmaps that ignore what they actually built. CareerProof turns real project notes into a verified evidence map and a next-build task that updates live."*
- **0:10–0:35 · First Profile & Evidence Map (25s):** Click **Backend Student** sample → click **Analyze Evidence** (2 actions). Point to the **Live AI** badge, the `#1 Next Action` (**Automated Testing**), and the **Verified Evidence Map**: Flask API (`Line 2`) and SQLite JOIN (`Line 3`) are **`Evidenced`** with exact quotes; **Automated Testing** is **`Not demonstrated`** even though Line 4 mentioned tests in a negated sentence (show audit guard rejecting the negated claim).
- **0:35–1:10 · Before/After Moment (35s):** Click **Add Real Testing Evidence & Watch Roadmap Shift** (appends `"Wrote three pytest tests for success, invalid input and a missing record."`). Pause on the blue **Evidence Updated — Roadmap Changed Live** banner so it is unmistakable even on mute: **Automated Testing** flips to **`Evidenced`** with the verbatim quote on Line 5, and the **#1 Next Action shifts from Automated Testing → Deployment & Packaging**.
- **1:10–1:30 · Roadmap & Close (20s):** Toggle weekly pace (`5h` → `15h`) to show realistic pacing adjust, quickly show **Analytics Student** or **Sparse / Ambiguous** (low-confidence guard), and scroll briefly to the honest **What CareerProof Validates / Cannot Infer** box.
