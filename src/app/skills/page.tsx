"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Award, CheckCircle2, Loader2, PlayCircle, ShieldCheck, Sparkles, X, XCircle } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { SkillRadarChart } from "@/components/SkillRadarChart";
import type { AssessmentQuestion, AssessmentResult } from "@/types/career";
import { cn } from "@/lib/cn";

export default function SkillsPage() {
  const { state, aiFetch, recordAssessment, toast } = useWorkspace();
  const skillGap = state.skillGap;
  const skills = skillGap?.skills ?? [];

  const [loadingSkill, setLoadingSkill] = useState<string | null>(null);
  const [activeSkillName, setActiveSkillName] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedResult, setSubmittedResult] = useState<AssessmentResult | null>(null);

  const startDiagnostic = async (skillName: string, declaredLevel: number) => {
    setLoadingSkill(skillName);
    setSubmittedResult(null);
    setAnswers({});
    try {
      const res = await aiFetch<{ skillFocus: string; questions: AssessmentQuestion[] }>("/api/ai/assessment", { skillName, targetRole: skillGap?.targetRole || state.profile.careerGoal, declaredLevel });
      setActiveSkillName(res.skillFocus);
      setQuestions(res.questions);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Quiz failed", "warning");
    } finally {
      setLoadingSkill(null);
    }
  };

  const handleSubmitQuiz = () => {
    if (!activeSkillName || !questions.length) return;
    let correctCount = 0;
    const weakConcepts: string[] = [];
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) correctCount += 1;
      else weakConcepts.push(`${q.difficulty}: ${q.question.slice(0, 60)}…`);
    }
    const scorePercent = Math.round((correctCount / questions.length) * 100);
    const calibratedLevel = scorePercent >= 95 ? 5 : scorePercent >= 75 ? 4 : scorePercent >= 55 ? 3 : scorePercent >= 35 ? 2 : 1;
    const result: AssessmentResult = {
      id: `asmt-${Date.now()}`,
      skillFocus: activeSkillName,
      scorePercent,
      calibratedLevel,
      correctCount,
      totalCount: questions.length,
      weakConcepts,
      summary: calibratedLevel >= 4 ? "Strong mastery verified." : "Targeted review recommended.",
      completedAt: new Date().toISOString(),
    };
    recordAssessment(result);
    setSubmittedResult(result);
    toast(`Verified ${activeSkillName}: ${scorePercent}% (Lvl ${calibratedLevel}/5)`, "success");
  };

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 3 · Verified Proficiency &amp; Gap Diagnosis</span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">AI Skill Diagnostics &amp; Gap Matrix</h1>
        </div>
        <Link href="/roadmap" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold">Recalibrate Roadmap <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>

      {activeSkillName && questions.length > 0 && (
        <section className="card-surface rounded-2xl border-blue-300 ring-2 ring-blue-600/10 p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full"><Sparkles className="h-3.5 w-3.5" /> 5-Question AI Diagnostic</span>
              <h2 className="text-xl font-bold text-stone-900 mt-2">{activeSkillName}</h2>
            </div>
            <button type="button" onClick={() => { setActiveSkillName(null); setQuestions([]); }} className="p-2 rounded-lg text-stone-400 hover:bg-stone-100"><X className="h-4 w-4" /></button>
          </div>

          {submittedResult && (
            <div className="rounded-2xl bg-stone-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2"><Award className="h-5 w-5 text-emerald-400" /><span className="font-bold">Score: {submittedResult.scorePercent}% · Verified Level {submittedResult.calibratedLevel}/5</span></div>
              <Link href="/roadmap" className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-xs font-semibold">Adapt Roadmap →</Link>
            </div>
          )}

          <div className="space-y-4">
            {questions.map((q, idx) => {
              const isGraded = Boolean(submittedResult);
              return (
                <div key={q.id} className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4 space-y-3">
                  <div className="flex justify-between text-xs"><span className="font-mono font-bold text-stone-500">Q{idx + 1}/5</span><span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-[10px] font-semibold">{q.difficulty}</span></div>
                  <p className="text-sm font-semibold text-stone-900">{q.question}</p>
                  {q.codeSnippet && <pre className="rounded-xl bg-stone-900 text-stone-100 p-3 text-xs font-mono overflow-x-auto"><code>{q.codeSnippet}</code></pre>}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oi) => {
                      const picked = answers[q.id] === oi;
                      const correct = q.correctIndex === oi;
                      return (
                        <button key={oi} type="button" disabled={isGraded} onClick={() => setAnswers((p) => ({ ...p, [q.id]: oi }))} className={cn("text-left px-3 py-2 rounded-xl border text-xs flex items-start gap-2", isGraded ? (correct ? "bg-emerald-50 border-emerald-400" : picked ? "bg-rose-50 border-rose-300" : "bg-white/60 border-stone-200") : picked ? "bg-blue-50 border-blue-500 font-medium" : "bg-white border-stone-200 hover:border-blue-300")}>
                          <span className="font-mono font-bold">{String.fromCharCode(65 + oi)}.</span>
                          <span className="flex-1">{opt}</span>
                          {isGraded && correct && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                          {isGraded && picked && !correct && <XCircle className="h-4 w-4 text-rose-600 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {isGraded && <div className="rounded-lg bg-white border border-stone-200 p-2.5 text-xs text-stone-700"><span className="font-semibold">Why: </span>{q.explanation}</div>}
                </div>
              );
            })}
          </div>

          {!submittedResult && (
            <div className="flex justify-end">
              <button type="button" disabled={!allAnswered} onClick={handleSubmitQuiz} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-40">Submit &amp; Verify Proficiency</button>
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-surface rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-stone-900">Competency Radar</h2>
          <SkillRadarChart skills={skills} />
        </div>
        <div className="lg:col-span-7 card-surface rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-stone-900">Granular Skill Gap Matrix</h2>
          {skills.map((skill) => {
            const eff = skill.verifiedLevel ?? skill.selfLevel;
            return (
              <div key={skill.name} className="rounded-xl border border-stone-200 p-4 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-stone-900">{skill.name}</span>
                      {skill.verifiedLevel !== null ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"><ShieldCheck className="h-3 w-3" /> Verified {skill.verifiedLevel}/5</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200"><AlertTriangle className="h-3 w-3" /> Unverified ({skill.selfLevel}/5)</span>
                      )}
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5">{skill.rationale}</p>
                  </div>
                  <button type="button" disabled={Boolean(loadingSkill)} onClick={() => startDiagnostic(skill.name, skill.selfLevel || 2)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold shrink-0 disabled:opacity-60">
                    {loadingSkill === skill.name ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlayCircle className="h-3.5 w-3.5 text-blue-300" />} Verify Skill
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-stone-100 overflow-hidden"><div className={cn("h-full rounded-full", skill.status === "strong" ? "bg-emerald-500" : "bg-amber-500")} style={{ width: `${(eff / 5) * 100}%` }} /></div>
                  <span className="font-mono text-[11px] text-stone-600">{eff}/5 vs {skill.targetLevel}/5</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
