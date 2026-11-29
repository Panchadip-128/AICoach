"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ArrowRight, CheckCircle2, Clock, Loader2, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { CareerPathOption, LearningRoadmap, ProjectBlueprint, SkillGapReport } from "@/types/career";
import { cn } from "@/lib/cn";

const DEFAULT_PIVOT_PATHS: CareerPathOption[] = [
  {
    id: "fallback-aiml",
    role: "AI/ML Engineer",
    tagline: "Production machine learning systems, model serving, and inference pipelines.",
    matchScore: 89,
    demandSignal: "High Growth",
    avgEntryRange: "₹10–18 LPA",
    whyItFits: "High transferability from Python, math, and software engineering.",
    dayInLife: "Train, evaluate, containerize, and deploy ML APIs.",
    transferableSkills: ["Python", "Basic Mathematics", "Git"],
    skillsToDevelop: ["Machine Learning", "Deep Learning (PyTorch)", "ML Deployment & APIs", "Docker"],
    coreCompetencies: [{ name: "Machine Learning", targetLevel: 4 }, { name: "ML Deployment & APIs", targetLevel: 4 }],
    firstAction: "Verify Python & build a containerized inference endpoint.",
    starterProjectIdea: "FastAPI + Docker Model Serving Service",
    estimatedWeeks: 12,
  },
  {
    id: "fallback-backend",
    role: "Backend Engineer",
    tagline: "Resilient APIs, relational databases, automated testing, and cloud ops.",
    matchScore: 85,
    demandSignal: "Very High",
    avgEntryRange: "₹8–16 LPA",
    whyItFits: "Strong engineering fundamentals with immediate hiring demand.",
    dayInLife: "Design REST APIs, optimize SQL queries, and ship tested containers.",
    transferableSkills: ["Python", "SQL", "Git"],
    skillsToDevelop: ["REST API Architecture", "SQL & Indexing", "Automated Testing", "Docker & Healthchecks"],
    coreCompetencies: [{ name: "REST API Architecture", targetLevel: 4 }, { name: "Automated Testing", targetLevel: 4 }],
    firstAction: "Ship a tested REST API with a /health endpoint.",
    starterProjectIdea: "Tested & Containerized Task Service",
    estimatedWeeks: 10,
  },
  {
    id: "fallback-fullstack",
    role: "Full Stack Developer",
    tagline: "End-to-end product engineering across React, TypeScript, APIs, and SQL.",
    matchScore: 83,
    demandSignal: "Very High",
    avgEntryRange: "₹8–15 LPA",
    whyItFits: "Combines UI craft with backend API and database ownership.",
    dayInLife: "Build interactive web apps backed by typed APIs and databases.",
    transferableSkills: ["JavaScript", "Git", "SQL"],
    skillsToDevelop: ["React & Next.js", "TypeScript", "Backend APIs", "Databases & SQL"],
    coreCompetencies: [{ name: "React & Next.js", targetLevel: 4 }, { name: "TypeScript", targetLevel: 4 }],
    firstAction: "Build a typed full-stack CRUD workspace.",
    starterProjectIdea: "Full-Stack Career Proof Studio",
    estimatedWeeks: 11,
  },
];

export default function ExplorePage() {
  const router = useRouter();
  const { state, aiFetch, selectTargetRole, setCareerAndSkillGap, setRoadmap, setProjects, toast } = useWorkspace();

  // Deduplicate roles by normalized name and guarantee at least 3 distinct tracks for comparison
  const paths = useMemo(() => {
    const seen = new Set<string>();
    const unique: CareerPathOption[] = [];
    for (const p of state.careerPaths) {
      const key = p.role.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      unique.push(p);
    }
    for (const fallbackPath of DEFAULT_PIVOT_PATHS) {
      if (unique.length >= 3) break;
      const key = fallbackPath.role.trim().toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(fallbackPath);
      }
    }
    return unique;
  }, [state.careerPaths]);

  const [compareA, setCompareA] = useState(paths[0]?.id || "");
  const [compareB, setCompareB] = useState(paths[1]?.id || paths[0]?.id || "");
  const [refreshing, setRefreshing] = useState(false);
  const [lockingRole, setLockingRole] = useState<string | null>(null);

  useEffect(() => {
    if (!paths.length) return;
    if (!paths.some((p) => p.id === compareA)) {
      setCompareA(paths[0].id);
    }
    if (!paths.some((p) => p.id === compareB) || (paths.length >= 2 && compareA === compareB)) {
      const other = paths.find((p) => p.id !== (paths.some((x) => x.id === compareA) ? compareA : paths[0].id));
      setCompareB(other ? other.id : paths[0].id);
    }
  }, [paths, compareA, compareB]);

  const pathA = paths.find((p) => p.id === compareA) || paths[0];
  const pathB = paths.find((p) => p.id === compareB && p.id !== pathA?.id) || paths.find((p) => p.id !== pathA?.id) || paths[0];

  const comparison = useMemo(() => {
    if (!pathA || !pathB) return null;
    const allA = [...pathA.transferableSkills, ...pathA.skillsToDevelop];
    const allB = [...pathB.transferableSkills, ...pathB.skillsToDevelop];
    const setA = new Set(allA.map((s) => s.toLowerCase()));
    const setB = new Set(allB.map((s) => s.toLowerCase()));
    const shared = Array.from(new Set(allA.filter((s) => setB.has(s.toLowerCase()))));
    const onlyA = Array.from(new Set(allA.filter((s) => !setB.has(s.toLowerCase()))));
    const onlyB = Array.from(new Set(allB.filter((s) => !setA.has(s.toLowerCase()))));
    const union = new Set([...setA, ...setB]).size;
    return { shared, onlyA, onlyB, overlapPct: union ? Math.round((shared.length / union) * 100) : 0, weekDelta: pathB.estimatedWeeks - pathA.estimatedWeeks };
  }, [pathA, pathB]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await aiFetch<{ careerPaths: CareerPathOption[]; skillGap: SkillGapReport }>("/api/ai/analyze-career", { profile: state.profile, existingVerified: {} });
      setCareerAndSkillGap(res.careerPaths, res.skillGap, "Refreshed AI career paths");
      toast("Career paths refreshed!", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLock = async (role: string) => {
    setLockingRole(role);
    try {
      selectTargetRole(role);
      const updated = { ...state.profile, careerGoal: role, isUndecided: false };
      const analysis = await aiFetch<{ careerPaths: CareerPathOption[]; skillGap: SkillGapReport }>("/api/ai/analyze-career", { profile: updated, existingVerified: {} });
      setCareerAndSkillGap(analysis.careerPaths, analysis.skillGap, `Pivoted to ${role}`);
      const rm = await aiFetch<{ roadmap: LearningRoadmap }>("/api/ai/roadmap", { profile: updated, skillGap: analysis.skillGap, hoursPerWeek: updated.hoursPerWeek, targetWeeks: updated.targetWeeks });
      setRoadmap(rm.roadmap);
      const pr = await aiFetch<{ projects: ProjectBlueprint[] }>("/api/ai/projects", { profile: updated, skillGap: analysis.skillGap, count: 2 });
      setProjects(pr.projects, false);
      toast(`Locked "${role}"!`, "success");
      router.push("/skills");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setLockingRole(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 2 · Career Discovery &amp; Pivot Intelligence</span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Career Path Explorer</h1>
        </div>
        <button type="button" disabled={refreshing} onClick={handleRefresh} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-semibold text-stone-800">
          {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 text-blue-600" />} Re-Analyze with AI
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {paths.map((path) => {
          const isTarget = !state.profile.isUndecided && path.role.toLowerCase() === state.profile.careerGoal.toLowerCase();
          return (
            <div key={path.id} className={cn("card-interactive rounded-2xl p-5 flex flex-col justify-between", isTarget && "ring-2 ring-blue-600/20 border-blue-400")}>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">{path.matchScore}% Match</span>
                  {isTarget && <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700"><CheckCircle2 className="h-3.5 w-3.5" /> Active</span>}
                </div>
                <h2 className="text-lg font-bold text-stone-900">{path.role}</h2>
                <p className="text-xs text-stone-600">{path.tagline}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-stone-50 border border-stone-200 p-2.5"><div className="text-[10px] text-stone-400 uppercase">Entry</div><div className="font-semibold">{path.avgEntryRange}</div></div>
                  <div className="rounded-xl bg-stone-50 border border-stone-200 p-2.5"><div className="text-[10px] text-stone-400 uppercase">Pace</div><div className="font-semibold flex items-center gap-1"><Clock className="h-3 w-3 text-blue-600" /> ~{path.estimatedWeeks}w</div></div>
                </div>
                <p className="text-xs text-stone-700">{path.whyItFits}</p>
                <div className="flex flex-wrap gap-1">{path.skillsToDevelop.map((s) => <span key={s} className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[11px]">{s}</span>)}</div>
              </div>
              <button type="button" disabled={Boolean(lockingRole)} onClick={() => handleLock(path.role)} className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 disabled:opacity-60">
                {lockingRole === path.role ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />} {isTarget ? "Refresh Track" : "Lock In Target Role"}
              </button>
            </div>
          );
        })}
      </div>

      {paths.length >= 2 && pathA && pathB && comparison && (
        <section className="card-surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center"><ArrowLeftRight className="h-4 w-4" /></div>
              <div><h2 className="text-base font-bold text-stone-900">What-If Career Pivot Simulator</h2><p className="text-xs text-stone-500">Compare skill transferability overlap &amp; timeline delta.</p></div>
            </div>
            <div className="flex items-center gap-2">
              <select value={pathA.id} onChange={(e) => setCompareA(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold">{paths.map((p) => <option key={p.id} value={p.id}>{p.role}</option>)}</select>
              <span className="text-xs font-bold text-stone-400">vs</span>
              <select value={pathB.id} onChange={(e) => setCompareB(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold">{paths.map((p) => <option key={p.id} value={p.id}>{p.role}</option>)}</select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#F8F8F5] border border-stone-200 p-4"><div className="text-xs text-stone-500">Skill Overlap</div><div className="font-mono text-2xl font-bold text-indigo-700 mt-1">{comparison.overlapPct}%</div></div>
            <div className="rounded-xl bg-[#F8F8F5] border border-stone-200 p-4"><div className="text-xs text-stone-500">Timeline Delta</div><div className="font-mono text-2xl font-bold text-stone-900 mt-1">{comparison.weekDelta === 0 ? "Same" : `${comparison.weekDelta > 0 ? "+" : ""}${comparison.weekDelta} wks`}</div></div>
            <div className="rounded-xl bg-[#F8F8F5] border border-stone-200 p-4"><div className="text-xs text-stone-500">Demand</div><div className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 mt-2"><TrendingUp className="h-4 w-4" /> {pathA.demandSignal} vs {pathB.demandSignal}</div></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-stone-200 p-4 space-y-2"><div className="text-xs font-bold">Unique to {pathA.role}</div><div className="flex flex-wrap gap-1.5">{comparison.onlyA.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-xs">{s}</span>)}</div></div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2"><div className="text-xs font-bold text-emerald-900 flex items-center gap-1"><Sparkles className="h-3.5 w-3.5" /> Shared Foundation</div><div className="flex flex-wrap gap-1.5">{comparison.shared.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-emerald-900 text-xs">{s}</span>)}</div></div>
            <div className="rounded-xl border border-stone-200 p-4 space-y-2"><div className="text-xs font-bold">Unique to {pathB.role}</div><div className="flex flex-wrap gap-1.5">{comparison.onlyB.map((s) => <span key={s} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 text-xs">{s}</span>)}</div></div>
          </div>
        </section>
      )}
    </div>
  );
}
