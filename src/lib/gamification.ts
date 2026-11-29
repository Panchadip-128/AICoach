import type { ReadinessBreakdown, WorkspaceState } from "@/types/career";

export interface BadgeInfo {
  id: string;
  title: string;
  description: string;
  icon: "shield" | "map" | "code" | "mic" | "flame" | "target" | "rocket" | "zap" | "award";
  earned: boolean;
  progress: string;
}

export interface XpSummary {
  xp: number;
  level: number;
  levelTitle: string;
  levelStartXp: number;
  nextLevelXp: number;
  pct: number;
  streakDays: number;
  focusMinutes: number;
  breakdown: { label: string; xp: number }[];
  badges: BadgeInfo[];
}

const LEVEL_TITLES = [
  "Explorer",
  "Apprentice",
  "Builder",
  "Practitioner",
  "Specialist",
  "Interview Contender",
  "Industry Ready",
  "Mentor-Grade",
];

function computeStreak(state: WorkspaceState): number {
  const days = new Set<string>();
  for (const ev of state.activityLog) days.add(ev.timestamp.slice(0, 10));
  for (const f of state.focusSessions ?? []) days.add(f.at.slice(0, 10));
  if (days.size === 0) return 0;
  const sorted = Array.from(days).sort().reverse();
  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]).getTime();
    const cur = new Date(sorted[i]).getTime();
    if (Math.round((prev - cur) / 86400000) === 1) streak += 1;
    else break;
  }
  return streak;
}

export function computeXp(state: WorkspaceState, readiness: ReadinessBreakdown): XpSummary {
  const tasks = state.roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const doneTaskHours = tasks.filter((t) => t.completed).reduce((s, t) => s + t.estimatedHours, 0);
  const focusMinutes = (state.focusSessions ?? []).reduce((s, f) => s + f.minutes, 0);
  const interviewXp = state.interviews.reduce(
    (s, i) => s + 30 + Math.round(i.scores.overall / 4),
    0
  );

  const breakdown = [
    { label: "Roadmap hours completed", xp: Math.round(doneTaskHours * 8) },
    { label: "Verified skills", xp: readiness.verifiedCount * 60 },
    { label: "Project milestones shipped", xp: readiness.completedProjectMilestones * 40 },
    { label: "Mock interviews graded", xp: interviewXp },
    { label: "Deep-focus minutes", xp: focusMinutes },
  ];
  const xp = breakdown.reduce((s, b) => s + b.xp, 0);

  const level = Math.floor(Math.sqrt(xp / 60)) + 1;
  const levelStartXp = 60 * (level - 1) ** 2;
  const nextLevelXp = 60 * level ** 2;
  const pct = Math.round(((xp - levelStartXp) / Math.max(1, nextLevelXp - levelStartXp)) * 100);
  const streakDays = computeStreak(state);

  const bestInterview = state.interviews.reduce((m, i) => Math.max(m, i.scores.overall), 0);
  const anyProjectDone = state.projects.some((p) => p.status === "completed");

  const badges: BadgeInfo[] = [
    { id: "first-verify", title: "First Verification", description: "Verify your first skill with an AI diagnostic.", icon: "shield", earned: readiness.verifiedCount >= 1, progress: `${Math.min(readiness.verifiedCount, 1)}/1` },
    { id: "skill-verifier", title: "Skill Verifier", description: "Verify 3 skills — proof beats self-ratings.", icon: "target", earned: readiness.verifiedCount >= 3, progress: `${Math.min(readiness.verifiedCount, 3)}/3` },
    { id: "roadmap-rookie", title: "Roadmap Rookie", description: "Complete your first roadmap task.", icon: "map", earned: readiness.completedTasks >= 1, progress: `${Math.min(readiness.completedTasks, 1)}/1` },
    { id: "halfway", title: "Halfway There", description: "Reach 50% roadmap execution.", icon: "rocket", earned: readiness.roadmapScore >= 50, progress: `${readiness.roadmapScore}/50%` },
    { id: "builder", title: "Builder", description: "Complete a portfolio project milestone.", icon: "code", earned: readiness.completedProjectMilestones >= 1, progress: `${Math.min(readiness.completedProjectMilestones, 1)}/1` },
    { id: "shipper", title: "Shipper", description: "Finish every milestone of a portfolio project.", icon: "award", earned: anyProjectDone, progress: anyProjectDone ? "1/1" : "0/1" },
    { id: "interview-ready", title: "Interview Ready", description: "Complete a graded mock interview.", icon: "mic", earned: state.interviews.length >= 1, progress: `${Math.min(state.interviews.length, 1)}/1` },
    { id: "interview-ace", title: "Interview Ace", description: "Score 85+ on a mock interview answer.", icon: "award", earned: bestInterview >= 85, progress: `${bestInterview}/85` },
    { id: "deep-focus", title: "Deep Focus", description: "Log 60 minutes of focused study.", icon: "zap", earned: focusMinutes >= 60, progress: `${Math.min(focusMinutes, 60)}/60 min` },
    { id: "streak", title: "On a Roll", description: "Be active 3 days in a row.", icon: "flame", earned: streakDays >= 3, progress: `${Math.min(streakDays, 3)}/3 days` },
    { id: "industry-ready", title: "Industry Ready", description: "Hit a Readiness Index of 78% or more.", icon: "rocket", earned: readiness.overall >= 78, progress: `${readiness.overall}/78%` },
  ];

  return {
    xp,
    level,
    levelTitle: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    levelStartXp,
    nextLevelXp,
    pct: Math.max(0, Math.min(100, pct)),
    streakDays,
    focusMinutes,
    breakdown,
    badges,
  };
}
