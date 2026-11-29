import type { ReadinessBreakdown, WorkspaceState } from "@/types/career";

export const READY_THRESHOLD = 78;
const MAX_WEEKS = 26;

export interface ForecastPoint {
  week: number;
  current: number;
  boosted: number;
}

export interface ForecastResult {
  points: ForecastPoint[];
  weeksCurrent: number | null;
  weeksBoosted: number | null;
  remainingHours: number;
  hoursPerWeek: number;
  boostHours: number;
}

function project(r: ReadinessBreakdown, remainingHours: number, hoursPerWeek: number, week: number): number {
  const consumed = Math.min(remainingHours, hoursPerWeek * week);
  const frac = remainingHours <= 0 ? 1 : consumed / remainingHours;
  const roadmap = r.roadmapScore + (100 - r.roadmapScore) * frac;
  const skills = r.skillsScore + (100 - r.skillsScore) * 0.7 * frac;
  const portfolio = r.portfolioScore + (100 - r.portfolioScore) * 0.6 * frac;
  const interview = r.interviewScore + Math.max(0, 92 - r.interviewScore) * 0.5 * frac;
  return Math.round(skills * 0.35 + roadmap * 0.3 + portfolio * 0.2 + interview * 0.15);
}

export function buildForecast(state: WorkspaceState, readiness: ReadinessBreakdown, boostHours = 5): ForecastResult {
  const tasks = state.roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const remainingHours = tasks.filter((t) => !t.completed).reduce((s, t) => s + t.estimatedHours, 0);
  const hoursPerWeek = Math.max(1, state.roadmap?.hoursPerWeek ?? state.profile.hoursPerWeek ?? 10);

  const points: ForecastPoint[] = [];
  let weeksCurrent: number | null = null;
  let weeksBoosted: number | null = null;

  for (let w = 0; w <= MAX_WEEKS; w++) {
    const current = project(readiness, remainingHours, hoursPerWeek, w);
    const boosted = project(readiness, remainingHours, hoursPerWeek + boostHours, w);
    points.push({ week: w, current, boosted });
    if (weeksCurrent === null && current >= READY_THRESHOLD) weeksCurrent = w;
    if (weeksBoosted === null && boosted >= READY_THRESHOLD) weeksBoosted = w;
  }

  return { points, weeksCurrent, weeksBoosted, remainingHours, hoursPerWeek, boostHours };
}
