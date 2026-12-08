"use client";

import React, { useState } from "react";
import { ArrowUpRight, Award, CheckCircle2, HelpCircle, Loader2, MessageSquareCode, PlusCircle, Send, Sparkles } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { InterviewMode, InterviewTurn } from "@/types/career";
import { cn } from "@/lib/cn";

const MODES: { id: InterviewMode; desc: string }[] = [
  { id: "ML Science & GenAI", desc: "LLMs, RAG, DPO & Evals" },
  { id: "System Design", desc: "Large-scale ML & GenAI" },
  { id: "Coding & Algorithms", desc: "Production DSA & Big-O" },
  { id: "Leadership & Research Impact (STAR)", desc: "Research ownership & STAR" },
  { id: "Technical", desc: "ML Breadth & Math" },
];

const LEADERSHIP_PRINCIPLES = [
  "Scientific Rigor & Dive Deep",
  "Customer & Impact Focus",
  "Invent & Simplify",
  "Deliver Measurable Results",
  "Insist on the Highest Standards",
  "Have Backbone; Disagree & Commit",
];

export default function InterviewPage() {
  const { state, readiness, aiFetch, addInterviewTurn, pushWeakTopicToRoadmap, toast } = useWorkspace();
  const targetRole = state.skillGap?.targetRole || state.profile.careerGoal || "Applied Scientist (GenAI & ML Research)";
  const [mode, setMode] = useState<InterviewMode>("ML Science & GenAI");
  const [leadershipPrinciple, setLeadershipPrinciple] = useState<string>("Scientific Rigor & Dive Deep");
  const [loadingQ, setLoadingQ] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [activeQ, setActiveQ] = useState<{ question: string; skillTested: string; hint: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [answer, setAnswer] = useState("");

  const startQ = async () => {
    setLoadingQ(true);
    setShowHint(false);
    setAnswer("");
    try {
      const res = await aiFetch<{ data: { question: string; skillTested: string; hint: string } }>("/api/ai/interview", {
        action: "question",
        targetRole,
        mode,
        leadershipPrinciple: mode === "Leadership & Research Impact (STAR)" ? leadershipPrinciple : undefined,
        gapSkills: state.skillGap?.criticalGaps ?? [],
        previousQuestions: state.interviews.map((i) => i.question),
      });
      setActiveQ(res.data);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setLoadingQ(false);
    }
  };

  const submitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQ || answer.trim().length < 15) return toast("Write at least 2 sentences.", "warning");
    setEvaluating(true);
    try {
      const res = await aiFetch<{ turn: InterviewTurn }>("/api/ai/interview", {
        action: "evaluate",
        targetRole,
        mode,
        leadershipPrinciple: mode === "Leadership & Research Impact (STAR)" ? leadershipPrinciple : undefined,
        question: activeQ.question,
        skillTested: activeQ.skillTested,
        userAnswer: answer,
      });
      addInterviewTurn(res.turn);
      setActiveQ(null);
      setAnswer("");
      toast(`Graded: ${res.turn.scores.overall}/100!`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 6 · Applied Scientist &amp; GenAI Interview Loop</span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">AI Mock Interview Coach</h1>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl px-4 py-2.5 flex items-center gap-2"><Award className="h-4 w-4 text-amber-600" /><span className="font-mono text-sm font-bold">{state.interviews.length ? `${readiness.interviewScore}/100 avg` : "Ready"}</span></div>
      </div>

      <section className="card-surface rounded-2xl p-6 space-y-5">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => setMode(m.id)} className={cn("text-left px-3 py-2.5 rounded-xl border transition-colors cursor-pointer", mode === m.id ? "bg-stone-900 text-white border-stone-900" : "bg-stone-50 border-stone-200 hover:border-stone-400")}>
                <div className="text-xs font-bold">{m.id}</div>
                <div className="text-[10px] opacity-75 mt-0.5">{m.desc}</div>
              </button>
            ))}
          </div>

          {mode === "Leadership & Research Impact (STAR)" && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-stone-500 mr-1">Evaluation Dimension:</span>
              {LEADERSHIP_PRINCIPLES.map((lp) => (
                <button
                  key={lp}
                  type="button"
                  onClick={() => setLeadershipPrinciple(lp)}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer",
                    leadershipPrinciple === lp
                      ? "bg-amber-100 border-amber-400 text-amber-950"
                      : "bg-white border-stone-200 text-stone-600 hover:border-stone-400"
                  )}
                >
                  {lp}
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button type="button" disabled={loadingQ} onClick={startQ} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
              {loadingQ ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Start {mode} Round
            </button>
          </div>
        </div>

        {activeQ ? (
          <form onSubmit={submitAnswer} className="space-y-4 pt-2 border-t border-stone-100">
            <div className="rounded-2xl bg-[#F8F8F5] border border-stone-200 p-5 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold uppercase text-blue-700">{mode} · {activeQ.skillTested}</span>
                <button type="button" onClick={() => setShowHint((v) => !v)} className="inline-flex items-center gap-1 text-stone-500"><HelpCircle className="h-3.5 w-3.5" /> Hint</button>
              </div>
              <p className="text-base font-bold text-stone-900">&ldquo;{activeQ.question}&rdquo;</p>
              {showHint && <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950">{activeQ.hint}</div>}
            </div>
            <textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer..." className="w-full rounded-xl border border-stone-200 p-3 text-sm" />
            <div className="flex justify-end">
              <button type="submit" disabled={evaluating} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold">
                {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Submit &amp; Grade
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-200 bg-[#FAF9F7] p-8 text-center text-xs text-stone-500">
            <MessageSquareCode className="h-6 w-6 mx-auto mb-2 text-stone-400" />
            Pick a mode and click &ldquo;Start {mode} Question&rdquo; to practice for {targetRole}.
          </div>
        )}
      </section>

      <div className="space-y-4">
        {state.interviews.map((turn) => (
          <article key={turn.id} className="card-surface rounded-2xl p-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div><span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-100">{turn.mode} · {turn.skillTested}</span><h3 className="text-base font-bold text-stone-900 mt-1">{turn.question}</h3></div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <span className="px-2 py-1 rounded-lg font-mono text-[11px] bg-stone-100 text-stone-700">Tech {turn.scores.technical}/10</span>
                <span className="px-2 py-1 rounded-lg font-mono text-[11px] bg-stone-100 text-stone-700">Clarity {turn.scores.clarity}/10</span>
                <span className="px-2 py-1 rounded-lg font-mono text-[11px] bg-stone-100 text-stone-700">Depth {turn.scores.depth}/10</span>
                <span className="px-3 py-1 rounded-xl font-mono text-sm font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">{turn.scores.overall}/100</span>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3"><strong>What worked:</strong> {turn.whatWorked}</div>
              <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3"><strong>Missing:</strong> {turn.whatWasMissing}</div>
            </div>
            <div className="rounded-xl bg-stone-900 text-stone-100 p-3.5 text-xs"><strong className="text-blue-300">Model Answer:</strong> {turn.modelAnswer}</div>
            {turn.weakTopics.length > 0 && (
              <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-1"><ArrowUpRight className="h-3.5 w-3.5 text-blue-700" /> Weak topic: <strong>{turn.weakTopics[0]}</strong></span>
                {turn.pushedToRoadmap ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" /> Added to Roadmap</span>
                ) : (
                  <button type="button" onClick={() => pushWeakTopicToRoadmap(turn.weakTopics[0], turn.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold"><PlusCircle className="h-3.5 w-3.5" /> Push Gap to Roadmap</button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
