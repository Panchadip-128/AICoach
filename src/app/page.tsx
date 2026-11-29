"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Crosshair,
  FileCheck2,
  Map,
  Target,
} from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { ForecastCard } from "@/components/ForecastCard";
import { SkillRadarChart } from "@/components/SkillRadarChart";

export default function HomePage() {
  const { state, readiness } = useWorkspace();
  const isIllustrativeSample = Boolean(state.personaId) && !state.evidenceSync;
  const synced = state.evidenceSync;
  const skills = state.skillGap?.skills ?? [];
  const criticalGaps = skills.filter((s) => s.status === "gap");

  const nextTask =
    state.roadmap?.phases.flatMap((p) =>
      p.tasks.filter((t) => !t.completed).map((t) => ({ weekRange: p.weekRange, task: t }))
    )[0] ?? null;

  const progressRows = [
    {
      code: "EVD",
      title: "CareerProof Evidence Lab",
      sub: "Map project bullets to exact verbatim quotes and watch your next proof task shift live",
      meta: "SIGNATURE",
      href: "/evidence",
      highlight: true,
    },
    {
      code: "SKL",
      title: "Skill Diagnostics & Gap Matrix",
      sub: `${readiness.verifiedCount}/${readiness.totalSkills || 0} skills verified · ${criticalGaps.length} gaps identified for ${state.profile.careerGoal || "target role"}`,
      meta: `${readiness.skillsScore}%`,
      href: "/skills",
    },
    {
      code: "RMP",
      title: "Adaptive Learning Roadmap",
      sub: `${readiness.completedTasks}/${readiness.totalTasks} tasks completed · ${state.profile.hoursPerWeek}h/wk across ${state.profile.targetWeeks} weeks`,
      meta: `${readiness.roadmapScore}%`,
      href: "/roadmap",
    },
    {
      code: "PRJ",
      title: "Portfolio Project Studio",
      sub: `${readiness.completedProjectMilestones}/${readiness.totalProjectMilestones} build milestones shipped across ${state.projects.length} blueprint(s)`,
      meta: `${readiness.portfolioScore}%`,
      href: "/projects",
    },
    {
      code: "INT",
      title: "AI Mock Interview Coach",
      sub: state.interviews.length
        ? `${state.interviews.length} graded session(s) · push weak topics directly to roadmap`
        : "No graded sessions yet — run a technical or behavioral round",
      meta: state.interviews.length ? `${readiness.interviewScore}/100` : "OPEN",
      href: "/interview",
    },
    {
      code: "JOB",
      title: "Job Match & ATS Analyzer",
      sub: "Score real job descriptions against required vs preferred skills and inject gaps",
      meta: "ANALYZE",
      href: "/jobs",
    },
    {
      code: "RES",
      title: "Proof-Backed Resume Export",
      sub: "Print-ready resume composed from verified skills and shipped project bullets",
      meta: "EXPORT",
      href: "/resume",
    },
  ];

  return (
    <div className="space-y-7 max-w-4xl">
      {/* Bold Sans Editorial Header + Thick Ink Rule */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A6158]">
              {synced
                ? `EVIDENCE-SYNCED WORKSPACE · ${synced.roleLabel} (${synced.quotes.length} VERBATIM PROOFS)`
                : isIllustrativeSample
                ? `ILLUSTRATIVE SAMPLE PROFILE · ${state.profile.careerGoal}`
                : `ACTIVE WORKSPACE · ${state.profile.careerGoal || "UNDECIDED"}`}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0D241C] mt-1">
              <span className="bg-[#C6F832] px-1.5 py-0.5">
                {state.profile.name || "Student"}
              </span>
            </h1>
          </div>
          <div className="font-mono text-xs text-[#4A6158] text-right">
            <div>
              SAMPLE READINESS:{" "}
              <strong className="text-[#0D241C]">{readiness.overall}%</strong>
            </div>
            <div>
              {state.profile.hoursPerWeek}H/WK · {state.profile.targetWeeks}W TRACK
            </div>
          </div>
        </div>
        <hr className="border-t-[1.5px] border-[#0D241C]" />
      </section>

      {/* Full-Width Dark Forest-Ink Feature Band: "Next proof to build" */}
      <section className="rounded-[3px] bg-[#0A221A] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block px-2 py-0.5 rounded-[2px] bg-[#C6F832] text-[#0D241C] font-mono text-[10px] font-bold uppercase tracking-wider">
              NEXT PROOF TO BUILD
            </span>
            <span className="font-mono text-[11px] text-[#9EB5AC]">
              {synced?.nextProofTask
                ? `SYNCED FROM EVIDENCE LAB · EST ~${synced.nextProofTask.estimatedHours}H`
                : nextTask
                ? `${nextTask.weekRange} · EST ${nextTask.task.estimatedHours}H`
                : "START IN EVIDENCE LAB"}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            {synced?.nextProofTask
              ? synced.nextProofTask.title
              : nextTask
              ? nextTask.task.title
              : "Verify your project notes to surface your #1 portfolio proof task"}
          </h2>
          <p className="text-xs sm:text-sm text-[#B8CBC3] leading-relaxed">
            {synced?.nextProofTask
              ? `Artifact: ${synced.nextProofTask.artifact} · Done when: ${synced.nextProofTask.doneCriterion}`
              : nextTask
              ? `${nextTask.task.description} — Or open Evidence Lab to prove completed work with verbatim quotes.`
              : "Paste real project bullets in CareerProof Evidence Lab to see what you can already demonstrate and what to build next."}
          </p>
        </div>

        <Link
          href="/evidence"
          className="btn-lime px-4 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 shrink-0"
        >
          Open Evidence Lab
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Hard-Edged 4-Action Segmented Strip (Reference Screenshot 1 Pattern) */}
      <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-4 border border-[#0D241C] rounded-[3px] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#0D241C]">
        <Link href="/evidence" className="p-3.5 flex items-center gap-2.5 hover:bg-[#EFF5EE] transition-colors">
          <span className="h-8 w-8 rounded-[2px] border border-[#0D241C] bg-[#C6F832] flex items-center justify-center shrink-0">
            <FileCheck2 className="h-4 w-4 text-[#0D241C]" />
          </span>
          <span className="text-xs font-bold text-[#0D241C]">Evidence Lab</span>
        </Link>
        <Link href="/skills" className="p-3.5 flex items-center gap-2.5 hover:bg-[#EFF5EE] transition-colors">
          <span className="h-8 w-8 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] flex items-center justify-center shrink-0">
            <Target className="h-4 w-4 text-[#0D241C]" />
          </span>
          <span className="text-xs font-semibold text-[#0D241C]">Verify Skills</span>
        </Link>
        <Link href="/roadmap" className="p-3.5 flex items-center gap-2.5 hover:bg-[#EFF5EE] transition-colors">
          <span className="h-8 w-8 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] flex items-center justify-center shrink-0">
            <Map className="h-4 w-4 text-[#0D241C]" />
          </span>
          <span className="text-xs font-semibold text-[#0D241C]">Roadmap</span>
        </Link>
        <Link href="/jobs" className="p-3.5 flex items-center gap-2.5 hover:bg-[#EFF5EE] transition-colors">
          <span className="h-8 w-8 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] flex items-center justify-center shrink-0">
            <Crosshair className="h-4 w-4 text-[#0D241C]" />
          </span>
          <span className="text-xs font-semibold text-[#0D241C]">Job Match</span>
        </Link>
      </section>

      {/* Tight Ruled Progress Rows (Reference Screenshot 2 Pattern) */}
      <section aria-labelledby="progress-heading" className="space-y-2">
        <div className="flex items-center justify-between">
          <h2
            id="progress-heading"
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A6158]"
          >
            CAREER WORKSPACE &amp; PROGRESS {isIllustrativeSample ? "(ILLUSTRATIVE SAMPLE METRICS)" : ""}
          </h2>
          <Link href="/onboarding" className="font-mono text-[11px] text-[#0D241C] underline">
            Edit Profile
          </Link>
        </div>

        <div className="border-t border-b border-[#0D241C] divide-y divide-[#CBD7D0] bg-white/85">
          {progressRows.map((row) => (
            <Link
              key={row.code}
              href={row.href}
              className="flex items-center justify-between gap-4 py-3.5 px-3 hover:bg-[#EFF5EE] transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className={`h-8 w-8 rounded-[2px] border border-[#0D241C] font-mono text-[10px] font-bold flex items-center justify-center shrink-0 ${
                    row.highlight ? "bg-[#C6F832] text-[#0D241C]" : "bg-[#FAFBF8] text-[#0D241C]"
                  }`}
                >
                  {row.code}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0D241C] truncate">{row.title}</div>
                  <div className="text-xs text-[#4A6158] truncate">{row.sub}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-[2px] ${
                    row.highlight
                      ? "bg-[#0D241C] text-[#C6F832]"
                      : "text-[#0D241C]"
                  }`}
                >
                  {row.meta}
                </span>
                <ChevronRight className="h-4 w-4 text-[#4A6158]" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Secondary Visual Analytics (Below the fold, clearly labeled illustrative when sample) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-bold text-[#0D241C]">Skill Radar</h2>
            {isIllustrativeSample && (
              <span className="font-mono text-[10px] text-[#4A6158]">SAMPLE DATA</span>
            )}
          </div>
          <SkillRadarChart skills={skills} />
        </div>
        <ForecastCard />
      </section>
    </div>
  );
}
