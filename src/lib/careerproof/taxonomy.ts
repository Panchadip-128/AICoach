export type SkillId =
  | "python_core"
  | "web_backend_api"
  | "sql_databases"
  | "automated_testing"
  | "deployment_ops"
  | "git_workflow"
  | "data_analysis"
  | "data_viz_bi"
  | "stats_ml"
  | "frontend_ui";

export type RoleId = "backend_engineer" | "data_analytics" | "fullstack_engineer";

export interface SkillDefinition {
  id: SkillId;
  label: string;
  shortLabel: string;
  nliHypothesis: string;
  /** Concrete deliverable if this skill is not demonstrated */
  deliverableTitle: string;
  deliverableDetail: string;
  estimatedHours: number;
  proofArtifact: string;
  doneCriterion: string;
  sampleEvidenceLine: string;
  /** Domain terms that must co-occur with an action for code-level misalignment guard */
  domainPatterns: RegExp[];
  /** Action verbs or concrete artifact signals showing the student actually did it */
  actionPatterns: RegExp[];
}

export interface RoleDefinition {
  id: RoleId;
  label: string;
  summary: string;
  /** Ordered by engineering dependency — earlier gaps become #1 priority first */
  requiredSkills: SkillId[];
  supportingSkills: SkillId[];
}

export const SKILL_TAXONOMY: Record<SkillId, SkillDefinition> = {
  python_core: {
    id: "python_core",
    label: "Python Programming & Scripting",
    shortLabel: "Python",
    nliHypothesis: "The student wrote or built working Python scripts or programs.",
    deliverableTitle: "Build a CLI utility in Python with structured error handling",
    deliverableDetail:
      "Write a modular Python script that reads a CSV/JSON input, validates malformed rows, and outputs a clean summary report.",
    estimatedHours: 6,
    proofArtifact: "GitHub repo with modular Python script, sample input/output, and zero unhandled exceptions.",
    doneCriterion: "Script handles both valid and malformed CSV/JSON rows cleanly with reproducible CLI output.",
    sampleEvidenceLine: "Built a Python CLI tool that validates CSV files and generates summary reports.",
    domainPatterns: [/\bpython\b/i, /\bpip\b/i, /\bvenv\b/i, /\bflask\b/i, /\bfastapi\b/i, /\bpandas\b/i, /\bpytest\b/i],
    actionPatterns: [/\b(built|wrote|created|implemented|developed|automated|scripted|parsed|processed|solved)\b/i],
  },
  web_backend_api: {
    id: "web_backend_api",
    label: "Backend APIs & Routing",
    shortLabel: "Backend APIs",
    nliHypothesis: "The student built or implemented a backend web API, server route, or HTTP endpoint.",
    deliverableTitle: "Build a validated REST API with 3 CRUD endpoints",
    deliverableDetail:
      "Implement POST, GET, and DELETE routes (Flask, FastAPI, or Express) with explicit status codes (200/201/400/404) and JSON schema validation.",
    estimatedHours: 8,
    proofArtifact: "Working API server with curl/HTTPie request examples showing valid and invalid responses.",
    doneCriterion: "POST, GET, and DELETE routes return 200/201 for valid payloads and 400/404 for malformed or missing records.",
    sampleEvidenceLine: "Built a Flask REST endpoint with POST and GET routes and 400/404 validation.",
    domainPatterns: [
      /\b(flask|fastapi|django|express|nest\.?js|spring\s*boot)\b/i,
      /\b(endpoint|endpoints|rest\s*api|graphql|http\s*route|api\s*route|backend\s*api|webhook|middleware|server)\b/i,
    ],
    actionPatterns: [/\b(built|wrote|created|implemented|designed|developed|exposed|added|shipped|served)\b/i],
  },
  sql_databases: {
    id: "sql_databases",
    label: "SQL & Relational Databases",
    shortLabel: "SQL & Databases",
    nliHypothesis: "The student wrote SQL queries, designed relational tables, or integrated a database.",
    deliverableTitle: "Design a 2-table relational schema and write a JOIN query",
    deliverableDetail:
      "Create normalized SQLite or PostgreSQL tables with a foreign key and write parameterized SELECT/JOIN/GROUP BY queries backed by real seed data.",
    estimatedHours: 6,
    proofArtifact: "SQL schema file + reproducible query script returning aggregated relational results.",
    doneCriterion: "Foreign-key schema loads cleanly and JOIN/GROUP BY query returns verified summary rows on seed data.",
    sampleEvidenceLine: "Designed a 2-table SQLite schema and wrote a JOIN query for order summaries.",
    domainPatterns: [
      /\b(sql|sqlite|postgres|postgresql|mysql|mariadb|database|relational|table|schema|foreign\s*key|join|group\s*by|prisma|drizzle|sqlalchemy)\b/i,
    ],
    actionPatterns: [/\b(wrote|designed|modeled|created|built|queried|integrated|migrated|indexed|optimized|ran)\b/i],
  },
  automated_testing: {
    id: "automated_testing",
    label: "Automated Testing",
    shortLabel: "Testing",
    nliHypothesis: "The student wrote or ran automated unit, integration, or API tests.",
    deliverableTitle: "Test one Flask/API endpoint with automated checks",
    deliverableDetail:
      "Add a pytest or Jest test file exercising a real endpoint against an isolated test database.",
    estimatedHours: 5,
    proofArtifact: "A committed pytest/Jest test file plus a passing test-run output or screenshot.",
    doneCriterion: "Cover 3 cases: valid success (200/201), malformed/invalid input (400), and a missing record (404).",
    sampleEvidenceLine: "I wrote automated checks that tried valid input, malformed input, and a missing record against the Flask endpoint.",
    domainPatterns: [
      /\b(pytest|unittest|jest|vitest|mocha|playwright|cypress|junit|test\s*suite|unit\s*test|integration\s*test|automated\s*test|automated\s*checks?|assertions?|tests?)\b/i,
      /\b(valid\s+input.*malformed\s+input|malformed\s+input.*missing\s+record)\b/i,
    ],
    actionPatterns: [/\b(wrote|added|built|implemented|created|ran|verified|covered|automated)\b/i],
  },
  deployment_ops: {
    id: "deployment_ops",
    label: "Deployment & Packaging",
    shortLabel: "Deployment",
    nliHypothesis: "The student deployed, containerized, or packaged a live application or CI pipeline.",
    deliverableTitle: "Containerize and deploy your service with a live /health endpoint",
    deliverableDetail:
      "Add a Dockerfile or cloud deploy config (Render, Railway, Fly.io, or Vercel), externalize env vars, and expose a `/health` check that returns 200 OK.",
    estimatedHours: 6,
    proofArtifact: "Public live URL returning 200 on `/health` + reproducible Dockerfile or deploy config in GitHub.",
    doneCriterion: "A fresh container or cloud deploy starts with env vars only and responds 200 OK on `/health` and one real endpoint.",
    sampleEvidenceLine: "Containerized the Flask app with Docker and deployed a live /health endpoint on Render.",
    domainPatterns: [
      /\b(docker|dockerfile|container|deploy|deployed|deployment|vercel|render|railway|fly\.io|heroku|aws|gcp|azure|ci\/cd|github\s*actions|nginx|linux|production)\b/i,
    ],
    actionPatterns: [/\b(deployed|containerized|shipped|hosted|published|configured|automated|launched|set\s*up)\b/i],
  },
  git_workflow: {
    id: "git_workflow",
    label: "Git & Version Control",
    shortLabel: "Git",
    nliHypothesis: "The student used Git branching, pull requests, or version control on a project.",
    deliverableTitle: "Publish a clean GitHub repository with feature branches and README",
    deliverableDetail:
      "Push your project using feature branches, meaningful commits, `.gitignore` excluding secrets, and reproducible setup commands.",
    estimatedHours: 3,
    proofArtifact: "Public GitHub repo link with clean commit history and verified `.env.example`.",
    doneCriterion: "Repo opens signed-out, excludes `.env` secrets, and runs from scratch via documented README commands.",
    sampleEvidenceLine: "Managed project code with Git feature branches and pull requests on GitHub.",
    domainPatterns: [/\b(git|github|gitlab|pull\s*request|pr|branch|branches|commit|merge)\b/i],
    actionPatterns: [/\b(used|managed|pushed|published|merged|reviewed|maintained|versioned|committed)\b/i],
  },
  data_analysis: {
    id: "data_analysis",
    label: "Data Analysis & Cleaning",
    shortLabel: "Data Analysis",
    nliHypothesis: "The student cleaned, transformed, or analyzed a dataset using tools like Pandas, NumPy, or Excel.",
    deliverableTitle: "Run an end-to-end data cleaning & EDA notebook on a messy dataset",
    deliverableDetail:
      "Load a real multi-column CSV, handle missing values and duplicates with Pandas, compute group metrics, and document 3 concrete findings.",
    estimatedHours: 7,
    proofArtifact: "Reproducible Jupyter notebook or script with before/after data quality summary and 3 takeaways.",
    doneCriterion: "Missing values and duplicates are quantified before/after cleaning and all 3 findings reproduce from raw CSV.",
    sampleEvidenceLine: "Cleaned a 50k-row sales CSV in Pandas, fixed missing timestamps, and computed cohort retention.",
    domainPatterns: [
      /\b(pandas|numpy|eda|exploratory|dataset|csv|data\s*cleaning|data\s*analysis|cohort|wrangling|excel|spreadsheet|pivot|aggregat)\b/i,
    ],
    actionPatterns: [/\b(cleaned|analyzed|analysed|explored|computed|aggregated|transformed|processed|wrangled|built|ran)\b/i],
  },
  data_viz_bi: {
    id: "data_viz_bi",
    label: "Data Visualization & Reporting",
    shortLabel: "Visualization",
    nliHypothesis: "The student created charts, visual reports, or interactive analytics dashboards.",
    deliverableTitle: "Build an interactive 4-chart KPI dashboard with executive takeaways",
    deliverableDetail:
      "Create a clear dashboard (Power BI, Tableau, Streamlit, or Matplotlib/Seaborn) showing trends, segment breakdowns, and 3 written business recommendations.",
    estimatedHours: 6,
    proofArtifact: "Shareable dashboard link or exported report with annotated charts and plain-English insights.",
    doneCriterion: "All 4 charts have clear axes, units, and 3 written business recommendations tied to observed numbers.",
    sampleEvidenceLine: "Built an interactive Power BI dashboard tracking monthly churn and regional revenue.",
    domainPatterns: [
      /\b(tableau|power\s*bi|matplotlib|seaborn|plotly|dashboard|chart|charts|visuali[sz]ation|report|kpi|looker|streamlit)\b/i,
    ],
    actionPatterns: [/\b(built|created|designed|plotted|visualized|visualised|published|presented|tracked)\b/i],
  },
  stats_ml: {
    id: "stats_ml",
    label: "Statistics & Predictive Modeling",
    shortLabel: "Stats & ML",
    nliHypothesis: "The student applied statistical tests or trained and evaluated a machine learning model.",
    deliverableTitle: "Train and evaluate a baseline predictive model with cross-validation",
    deliverableDetail:
      "Split data cleanly without leakage, train a baseline and improved scikit-learn model, and report precision/recall or RMSE with error analysis.",
    estimatedHours: 9,
    proofArtifact: "Notebook comparing baseline vs tuned model metrics with a short error-analysis table.",
    doneCriterion: "No train/test leakage, cross-validated metrics beat the naive baseline, and 3 concrete failure cases are documented.",
    sampleEvidenceLine: "Trained a scikit-learn logistic regression model with 5-fold cross-validation and ROC-AUC evaluation.",
    domainPatterns: [
      /\b(scikit-learn|sklearn|pytorch|tensorflow|xgboost|regression|classification|cross-validation|hypothesis\s*test|a\/b\s*test|p-value|statistics|machine\s*learning|ml\s*model|forecasting)\b/i,
    ],
    actionPatterns: [/\b(trained|evaluated|tested|modeled|built|tuned|validated|predicted|compared|ran)\b/i],
  },
  frontend_ui: {
    id: "frontend_ui",
    label: "Frontend & Interactive UI",
    shortLabel: "Frontend UI",
    nliHypothesis: "The student built interactive web pages or frontend UI components using HTML, CSS, JavaScript, or React.",
    deliverableTitle: "Build a responsive React/JS interface connected to a live API",
    deliverableDetail:
      "Create a responsive form + list view with loading, empty, and error states that calls a real backend endpoint and works cleanly at 390px and 1280px.",
    estimatedHours: 8,
    proofArtifact: "Working web UI with screenshots or live URL showing interactive state updates.",
    doneCriterion: "Form handles empty, loading, and error states cleanly with zero horizontal overflow at 390px and 1280px.",
    sampleEvidenceLine: "Built a responsive React form and filterable table consuming a JSON API.",
    domainPatterns: [
      /\b(react|next\.?js|vue|svelte|html|css|tailwind|javascript|typescript|frontend|ui\s*component|responsive\s*page|web\s*app)\b/i,
    ],
    actionPatterns: [/\b(built|created|designed|developed|implemented|styled|shipped|rendered)\b/i],
  },
};

export const ALLOWED_SKILL_IDS = Object.keys(SKILL_TAXONOMY) as SkillId[];

export const ROLE_DEFINITIONS: Record<RoleId, RoleDefinition> = {
  backend_engineer: {
    id: "backend_engineer",
    label: "Backend Engineer",
    summary: "Builds reliable APIs, relational data models, automated test suites, and deployed services.",
    requiredSkills: [
      "web_backend_api",
      "sql_databases",
      "automated_testing",
      "deployment_ops",
    ],
    supportingSkills: ["python_core", "git_workflow"],
  },
  data_analytics: {
    id: "data_analytics",
    label: "Data & Analytics Engineer",
    summary: "Turns raw datasets into verified SQL metrics, visual dashboards, and statistical insights.",
    requiredSkills: [
      "sql_databases",
      "data_analysis",
      "data_viz_bi",
      "stats_ml",
    ],
    supportingSkills: ["python_core", "git_workflow"],
  },
  fullstack_engineer: {
    id: "fullstack_engineer",
    label: "Full-Stack Developer",
    summary: "Owns responsive web interfaces, backend APIs, databases, testing, and production deployment.",
    requiredSkills: [
      "frontend_ui",
      "web_backend_api",
      "sql_databases",
      "automated_testing",
      "deployment_ops",
    ],
    supportingSkills: ["git_workflow"],
  },
};

export const ROLE_LIST = Object.values(ROLE_DEFINITIONS);
