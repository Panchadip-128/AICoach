"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { CopilotContext, CopilotReply } from "@/lib/gemini-extra";
import { cn } from "@/lib/cn";

interface Msg { id: string; role: "user" | "assistant"; text: string; followUps?: string[]; actions?: { label: string; href: string }[] }

export default function CopilotPage() {
  const { state, readiness, aiFetch, toast } = useWorkspace();
  const context: CopilotContext = useMemo(() => {
    const skills = state.skillGap?.skills ?? [];
    return {
      name: state.profile.name,
      targetRole: state.skillGap?.targetRole || state.profile.careerGoal || "Software Engineer",
      hoursPerWeek: state.profile.hoursPerWeek,
      targetWeeks: state.profile.targetWeeks,
      readiness: readiness.overall,
      readinessLabel: readiness.label,
      skillsScore: readiness.skillsScore,
      roadmapScore: readiness.roadmapScore,
      portfolioScore: readiness.portfolioScore,
      interviewScore: readiness.interviewScore,
      verified: skills.filter((s) => s.verifiedLevel !== null).map((s) => s.name),
      gaps: skills.filter((s) => s.status === "gap").map((s) => s.name),
      unverified: skills.filter((s) => s.verifiedLevel === null).map((s) => s.name),
      openTasks: (state.roadmap?.phases.flatMap((p) => p.tasks.filter((t) => !t.completed).map((t) => ({ title: t.title, weekRange: p.weekRange, hours: t.estimatedHours, skill: t.skillTag }))) ?? []).slice(0, 6),
      weakTopics: state.interviews.flatMap((i) => i.weakTopics).slice(0, 4),
      projects: state.projects.map((p) => ({ title: p.title, done: p.milestones.filter((m) => m.done).length, total: p.milestones.length })),
      interviewCount: state.interviews.length,
    };
  }, [state, readiness]);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMessages([{ id: "init", role: "assistant", text: `Hi ${state.profile.name || "there"} — I can see your live workspace (${readiness.overall}% ready for ${context.targetRole}, ${context.gaps.length} open gaps). Ask me anything!`, followUps: ["What should I do next?", "How do I close my biggest gap fast?", "I have exams next week — adjust my plan"] }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.workspaceId]);

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    const next = [...messages, { id: `u-${Date.now()}`, role: "user" as const, text: clean }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await aiFetch<{ data: CopilotReply }>("/api/ai/copilot", { message: clean, history: next.map((m) => ({ role: m.role, text: m.text })), context });
      setMessages((p) => [...p, { id: `a-${Date.now()}`, role: "assistant", text: res.data.reply, followUps: res.data.followUps, actions: res.data.actions }]);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setLoading(false);
    }
  };

  const lastA = [...messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Grounded Career Coach</span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">AI Career Copilot</h1>
      </div>
      <section className="card-surface rounded-2xl overflow-hidden flex flex-col h-[calc(100vh-280px)] min-h-[420px]">
        <div className="px-5 py-3 border-b border-stone-100 bg-[#FAF9F6] text-xs font-semibold text-stone-700 flex items-center gap-2"><Sparkles className="h-4 w-4 text-blue-600" /> Live Context: {context.targetRole} · {readiness.overall}% ready</div>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
              <div className={cn("h-8 w-8 rounded-xl flex items-center justify-center shrink-0", m.role === "user" ? "bg-stone-900 text-white" : "bg-blue-50 text-blue-700")}>{m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
              <div className="max-w-[82%] space-y-2">
                <div className={cn("rounded-2xl px-4 py-3 text-sm", m.role === "user" ? "bg-stone-900 text-white" : "bg-[#F6F5F1] border border-stone-200")}>{m.text}</div>
                {m.actions?.length ? <div className="flex flex-wrap gap-2">{m.actions.map((a) => <Link key={a.href} href={a.href} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">{a.label} <ArrowRight className="h-3 w-3" /></Link>)}</div> : null}
              </div>
            </div>
          ))}
          {loading && <div className="flex items-center gap-2 text-xs text-stone-500 pl-11"><Loader2 className="h-4 w-4 animate-spin text-blue-600" /> Thinking...</div>}
        </div>
        {lastA?.followUps && !loading && <div className="px-5 pb-2 flex flex-wrap gap-2">{lastA.followUps.map((f) => <button key={f} type="button" onClick={() => send(f)} className="px-3 py-1 rounded-full border border-stone-200 bg-white text-xs hover:border-blue-300">{f}</button>)}</div>}
        <form onSubmit={(e) => { e.preventDefault(); void send(input); }} className="p-4 border-t border-stone-100 flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything about your career plan..." className="flex-1 px-4 py-2.5 rounded-xl border border-stone-200 text-sm" />
          <button type="submit" disabled={loading || !input.trim()} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold">Send <Send className="h-3.5 w-3.5" /></button>
        </form>
      </section>
    </div>
  );
}
