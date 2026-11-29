import type { ReadinessBreakdown, WorkspaceState } from "@/types/career";

export function computeReadiness(state: WorkspaceState): ReadinessBreakdown {
  const skills = state.skillGap?.skills ?? [];
  const totalSkills = skills.length;

  let skillsScore = 0;
  let verifiedCount = 0;

  if (totalSkills > 0) {
    let ratioSum = 0;
    for (const s of skills) {
      const effectiveLevel = s.verifiedLevel !== null ? s.verifiedLevel : s.selfLevel * 0.72;
      if (s.verifiedLevel !== null) verifiedCount += 1;
      const ratio = Math.min(1, effectiveLevel / Math.max(1, s.targetLevel));
      ratioSum += ratio;
    }
    skillsScore = Math.round((ratioSum / totalSkills) * 100);
  } else if (state.profile.currentSkills.length > 0) {
    skillsScore = Math.min(45, state.profile.currentSkills.length * 9);
  }

  const allTasks = state.roadmap?.phases.flatMap((p) => p.tasks) ?? [];
  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapScore = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const allMilestones = state.projects.flatMap((p) => p.milestones);
  const totalProjectMilestones = allMilestones.length;
  const completedProjectMilestones = allMilestones.filter((m) => m.done).length;
  const portfolioScore =
    totalProjectMilestones > 0
      ? Math.round((completedProjectMilestones / totalProjectMilestones) * 100)
      : 0;

  const interviewScore =
    state.interviews.length > 0
      ? Math.round(
          state.interviews.reduce((sum, turn) => sum + turn.scores.overall, 0) /
            state.interviews.length
        )
      : 0;

  const overall = Math.round(
    skillsScore * 0.35 +
      roadmapScore * 0.3 +
      portfolioScore * 0.2 +
      interviewScore * 0.15
  );

  let label: ReadinessBreakdown["label"] = "Early Exploration";
  if (overall >= 78) label = "Industry Ready";
  else if (overall >= 55) label = "Interview Contender";
  else if (overall >= 30) label = "Building Foundations";

  return {
    overall,
    skillsScore,
    roadmapScore,
    portfolioScore,
    interviewScore,
    verifiedCount,
    totalSkills,
    completedTasks,
    totalTasks,
    completedProjectMilestones,
    totalProjectMilestones,
    label,
  };
}

