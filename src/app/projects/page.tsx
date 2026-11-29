"use client";

import React, { useState } from "react";
import { Check, Clock, Copy, GitBranch, Layers, Loader2, Plus, Sparkles, Target, Wand2 } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { ProjectBlueprint } from "@/types/career";
import { cn } from "@/lib/cn";

const THEME_CHIPS = ["FinTech", "Healthcare AI", "Developer Tools", "EdTech", "Climate Tech"];

export default function ProjectsPage() {
  const { state, readiness, aiFetch, setProjects, toggleProjectMilestone, updateProjectGithub, toast } = useWorkspace();
  const [customTheme, setCustomTheme] = useState("");
  const [generating, setGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await aiFetch<{ projects: ProjectBlueprint[] }>("/api/ai/projects", { profile: state.profile, skillGap: state.skillGap, customDomain: customTheme.trim() || undefined, count: 1 });
      setProjects(res.projects, true);
      setCustomTheme("");
      toast(`Added project: ${res.projects[0]?.title}`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 5 · Proof-of-Work &amp; Portfolio Engineering</span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Portfolio Project Studio</h1>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 font-mono text-sm font-bold">{readiness.completedProjectMilestones}/{readiness.totalProjectMilestones} milestones ({readiness.portfolioScore}%)</div>
      </div>

      <section className="card-surface rounded-2xl p-5 bg-[#FAF9F6] space-y-3">
        <div className="flex items-center gap-2"><Wand2 className="h-4 w-4 text-indigo-600" /><h2 className="text-sm font-bold">AI Custom Portfolio Architect</h2></div>
        <div className="flex flex-wrap gap-1.5">{THEME_CHIPS.map((c) => <button key={c} type="button" onClick={() => setCustomTheme(c)} className={cn("px-2.5 py-1 rounded-full text-[11px] border", customTheme === c ? "bg-stone-900 text-white" : "bg-white border-stone-200")}>{c}</button>)}</div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input value={customTheme} onChange={(e) => setCustomTheme(e.target.value)} placeholder="Domain theme..." className="flex-1 px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm" />
          <button type="button" disabled={generating} onClick={handleGenerate} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold">{generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Generate Blueprint</button>
        </div>
      </section>

      <div className="space-y-6">
        {state.projects.map((proj) => (
          <article key={proj.id} className="card-surface rounded-2xl p-6 space-y-4">
            <div className="flex flex-col lg:flex-row justify-between gap-4">
              <div>
                <div className="flex items-center gap-2"><span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">{proj.level}</span><span className="text-xs font-mono text-stone-500 inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{proj.estimatedHours}h</span></div>
                <h2 className="text-xl font-bold text-stone-900 mt-1">{proj.title}</h2>
                <p className="text-sm text-stone-600">{proj.tagline}</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 shrink-0">
                <div className="text-[10px] font-bold uppercase text-amber-800 flex items-center gap-1"><Target className="h-3 w-3" /> Gaps Closed</div>
                <div className="flex flex-wrap gap-1 mt-1">{proj.gapSkillsClosed.map((g) => <span key={g} className="px-2 py-0.5 rounded bg-white border border-amber-200 text-[11px] font-semibold">{g}</span>)}</div>
              </div>
            </div>

            <div className="rounded-xl bg-stone-900 text-stone-100 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] font-bold uppercase text-blue-300 flex items-center gap-1"><Layers className="h-3.5 w-3.5" /> Architecture</span><div className="flex flex-wrap gap-1">{proj.techStack.map((t) => <span key={t} className="px-2 py-0.5 rounded bg-white/10 font-mono text-[10px]">{t}</span>)}</div></div>
              <p className="font-mono text-xs text-stone-200">{proj.architectureNotes}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-stone-600">Build Milestones</div>
                {proj.milestones.map((m) => (
                  <label key={m.id} className={cn("flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs", m.done ? "bg-emerald-50/40 border-emerald-200 line-through text-stone-500" : "bg-white border-stone-200")}>
                    <input type="checkbox" checked={m.done} onChange={() => toggleProjectMilestone(proj.id, m.id)} className="mt-0.5 h-4 w-4 rounded text-emerald-600" />
                    <span>{m.title}</span>
                  </label>
                ))}
                <div className="pt-1 flex items-center gap-1.5 text-[11px] text-stone-500"><GitBranch className="h-3 w-3" /> <input value={proj.githubUrl || ""} onChange={(e) => updateProjectGithub(proj.id, e.target.value)} placeholder="https://github.com/..." className="flex-1 px-2.5 py-1.5 rounded-lg border border-stone-200 font-mono text-xs" /></div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-stone-600 flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-blue-600" /> Copy-Ready STAR Resume Bullets</div>
                {proj.resumeBullets.map((b, i) => {
                  const key = `${proj.id}-${i}`;
                  return (
                    <div key={key} className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-3 flex items-start justify-between gap-2 text-xs">
                      <p>• {b}</p>
                      <button type="button" onClick={() => { navigator.clipboard.writeText(b); setCopiedKey(key); setTimeout(() => setCopiedKey(null), 1500); }} className="p-1.5 rounded-lg bg-white border border-stone-200 shrink-0">{copiedKey === key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
