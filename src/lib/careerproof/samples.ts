import type { RoleId } from "./taxonomy";

export interface SampleProfile {
  id: string;
  label: string;
  badge: string;
  description: string;
  text: string;
  expectedRoleHint?: RoleId;
  /** Plain-language achievement without the keyword "pytest" to show what live AI adds */
  beforeAfterAddition?: string;
  /** Negative control: future intention that must NOT count as evidence */
  negativeControlLine?: string;
}

export const SAMPLE_PROFILES: SampleProfile[] = [
  {
    id: "backend-before",
    label: "Backend Student",
    badge: "Proof Loop Demo",
    description: "Built Flask API + SQLite JOIN; testing & deployment not yet demonstrated.",
    expectedRoleHint: "backend_engineer",
    text: `B.Tech CS 3rd Year — Campus Task Tracker project
Built a Flask REST endpoint for creating and fetching student tasks with JSON validation.
Wrote a SQLite JOIN query combining tasks and courses tables for overdue summaries.
I haven't written automated tests or deployed the service yet.`,
    beforeAfterAddition:
      "I wrote automated checks that tried valid input, malformed input, and a missing record against the Flask endpoint.",
    negativeControlLine: "I plan to add tests next weekend.",
  },
  {
    id: "analytics-student",
    label: "Analytics Student",
    badge: "Contrasting Profile",
    description: "Cleaned CSV sales data in Pandas, wrote SQL rollups, built Seaborn report.",
    expectedRoleHint: "data_analytics",
    text: `B.Tech IT 3rd Year — Retail Churn & Revenue Study
Wrote SQL GROUP BY queries on a 40k-row orders database to calculate monthly cohort retention.
Cleaned missing timestamps and duplicate SKUs in Pandas and computed category margin metrics.
Built a Matplotlib and Seaborn visualization dashboard highlighting top churn segments.`,
  },
  {
    id: "sparse-ambiguous",
    label: "Sparse / Ambiguous",
    badge: "Low-Confidence Guard",
    description: "Short aspiration-only notes — must NOT receive a confident recommendation.",
    text: `2nd year computer science student.
Interested in technology and problem solving.
Want to learn AI and cloud someday, no projects built yet.`,
  },
];
