"use client";

import React, { useState } from "react";
import { BookOpen, CheckCircle2, Clock, ExternalLink, Flag, Lightbulb, Loader2, RefreshCw, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { FocusTimer } from "@/components/FocusTimer";
import type { LearningRoadmap, StudyGuideResponse } from "@/types/career";
import { cn } from "@/lib/cn";

export default function RoadmapPage() {
  const { state, readiness, aiFetch, setRoadmap, toggleRoadmapTask, toast } = useWorkspace();
  const roadmap = state.roadmap;
  const [hoursPerWeek, setHoursPerWeek] = useState(roadmap?.hoursPerWeek ?? state.profile.hoursPerWeek ?? 10);
  const [targetWeeks, setTargetWeeks] = useState(roadmap?.targetWeeks ?? state.profile.targetWeeks ?? 12);
  const [adjustmentNote, setAdjustmentNote] = useState("");
  const [recalibrating, setRecalibrating] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideLoading, setGuideLoading] = useState(false);
  const [activeGuide, setActiveGuide] = useState<StudyGuideResponse | null>(null);

  const handleRecalibrate = async () => {
    setRecalibrating(true);
    try {
      const completedTaskTitles = roadmap?.phases.flatMap((p) => p.tasks.filter((t) => t.completed).map((t) => t.title)) ?? [];
      const weakTopics = [...state.assessments.flatMap((a) => a.weakConcepts), ...state.interviews.flatMap((i) => i.weakTopics)].slice(0, 5);
      const res = await aiFetch<{ roadmap: LearningRoadmap }>("/api/ai/roadmap", { profile: state.profile, skillGap: state.skillGap, hoursPerWeek, targetWeeks, completedTaskTitles, weakTopics, adjustmentNote: adjustmentNote || undefined });
      setRoadmap(res.roadmap, `Recalibrated ${targetWeeks}w roadmap (${hoursPerWeek}h/wk)`);
      setAdjustmentNote("");
      toast("Adaptive roadmap recalibrated!", "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setRecalibrating(false);
    }
  };

  const openStudyGuide = async (taskTitle: string, skillTag: string) => {
    setGuideOpen(true);
    setGuideLoading(true);
    setActiveGuide(null);
    try {
      const res = await aiFetch<{ data: StudyGuideResponse }>("/api/ai/study-guide", { taskTitle, skillTag, targetRole: roadmap?.targetRole || state.profile.careerGoal });
      setActiveGuide(res.data);
    } catch {
      setGuideOpen(false);
    } finally {
      setGuideLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 4 · Living Adaptive Curriculum</span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Personalised Learning Roadmap</h1>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 flex items-center gap-2.5">
          <div className="text-right"><div className="text-[10px] uppercase font-semibold text-stone-400">Progress</div><div className="font-mono text-sm font-bold">{readiness.completedTasks}/{readiness.totalTasks} ({readiness.roadmapScore}%)</div></div>
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        </div>
      </div>

      <FocusTimer />

      <section className="card-surface rounded-2xl p-5 space-y-4 bg-[#FAF9F6]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><SlidersHorizontal className="h-4 w-4" /></div>
            <div><h2 className="text-sm font-bold text-stone-900">Live AI Schedule &amp; Gap Recalibrator</h2><p className="text-xs text-stone-500">{roadmap?.adaptationNote}</p></div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => { setHoursPerWeek(5); setAdjustmentNote("Exam week light mode"); }} className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-medium">Exam Week (5h)</button>
            <button type="button" onClick={() => { setHoursPerWeek(10); setTargetWeeks(12); setAdjustmentNote("Balanced 12w"); }} className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-medium">Balanced (10h · 12w)</button>
            <button type="button" onClick={() => { setHoursPerWeek(20); setTargetWeeks(8); setAdjustmentNote("Break intensive sprint"); }} className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-medium">Break Sprint (20h · 8w)</button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-3"><label className="block text-[11px] font-semibold mb-1">Hours/Wk: {hoursPerWeek}h</label><input type="range" min={4} max={30} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} className="w-full accent-blue-600" /></div>
          <div className="sm:col-span-3"><label className="block text-[11px] font-semibold mb-1">Timeline: {targetWeeks}w</label><input type="range" min={4} max={24} step={2} value={targetWeeks} onChange={(e) => setTargetWeeks(Number(e.target.value))} className="w-full accent-blue-600" /></div>
          <div className="sm:col-span-4"><input value={adjustmentNote} onChange={(e) => setAdjustmentNote(e.target.value)} placeholder="Custom focus note..." className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs" /></div>
          <div className="sm:col-span-2"><button type="button" disabled={recalibrating} onClick={handleRecalibrate} className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold">{recalibrating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Recalibrate</button></div>
        </div>
      </section>

      {roadmap?.phases.map((phase, pIdx) => (
        <section key={phase.id} className="card-surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-stone-900 text-white">Phase {pIdx + 1} · {phase.weekRange}</span>
              <h3 className="text-lg font-bold text-stone-900 mt-1.5">{phase.title}</h3>
              <p className="text-xs text-stone-600">{phase.suggestedActivity}</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-stone-50 border border-stone-200 px-3 py-2 text-[11px]"><Flag className="h-3.5 w-3.5 text-emerald-600 shrink-0" /><span>{phase.milestoneDeliverable}</span></div>
          </div>
          <div className="space-y-2.5">
            {phase.tasks.map((task) => (
              <div key={task.id} className={cn("rounded-xl border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3", task.completed ? "bg-emerald-50/35 border-emerald-200" : "bg-white border-stone-200")}>
                <label className="flex items-start gap-3 cursor-pointer flex-1">
                  <input type="checkbox" checked={task.completed} onChange={() => toggleRoadmapTask(phase.id, task.id)} className="mt-1 h-4 w-4 rounded border-stone-300 text-emerald-600" />
                  <div>
                    <div className={cn("text-sm font-semibold", task.completed && "line-through text-stone-500")}>{task.title}</div>
                    <p className="text-xs text-stone-600 mt-0.5">{task.description}</p>
                    <div className="flex flex-wrap items-center gap-2.5 mt-2 text-[11px] text-stone-500">
                      <span className="font-mono inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {task.estimatedHours}h</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">{task.skillTag}</span>
                      {task.resourceUrl && <a href={task.resourceUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 underline text-stone-700"><BookOpen className="h-3 w-3" /> {task.resourceTitle || "Docs"} <ExternalLink className="h-3 w-3" /></a>}
                    </div>
                  </div>
                </label>
                <button type="button" onClick={() => openStudyGuide(task.title, task.skillTag)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:border-blue-300 text-xs font-semibold shrink-0"><Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Study Guide</button>
              </div>
            ))}
          </div>
        </section>
      ))}

      {guideOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-stone-900/40">
          <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between"><span className="font-bold text-sm flex items-center gap-2"><Sparkles className="h-4 w-4 text-blue-600" /> AI Study Guide</span><button type="button" onClick={() => setGuideOpen(false)}><X className="h-4 w-4" /></button></div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {guideLoading || !activeGuide ? <div className="h-48 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div> : (
                <>
                  <h3 className="text-lg font-bold">{activeGuide.taskTitle}</h3>
                  <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 text-xs sm:text-sm">{activeGuide.mentalModel}</div>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">{activeGuide.keyConcepts.map((c, i) => <li key={i}>{c}</li>)}</ul>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs sm:text-sm"><strong>15-Min Drill:</strong> {activeGuide.fifteenMinDrill}</div>
                  <div className="rounded-xl bg-stone-900 text-stone-100 p-4 text-xs"><strong>Interview Tip:</strong> {activeGuide.interviewTip}</div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
