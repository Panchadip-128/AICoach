"use client";

import React, { useMemo } from "react";
import { Award, Code2, Flame, Lock, Map, Mic, Rocket, ShieldCheck, Target, Trophy, Zap } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { computeXp, type BadgeInfo } from "@/lib/gamification";
import { cn } from "@/lib/cn";

const ICONS: Record<BadgeInfo["icon"], React.ComponentType<{ className?: string }>> = { shield: ShieldCheck, map: Map, code: Code2, mic: Mic, flame: Flame, target: Target, rocket: Rocket, zap: Zap, award: Award };

export default function AchievementsPage() {
  const { state, readiness } = useWorkspace();
  const xp = useMemo(() => computeXp(state, readiness), [state, readiness]);
  const earned = xp.badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Momentum Engine</span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Progress, XP &amp; Achievements</h1>
      </div>
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl p-6 bg-stone-900 text-white space-y-4">
          <div className="flex justify-between"><div><div className="text-xs text-blue-300 uppercase font-semibold">Level {xp.level}</div><div className="text-3xl font-bold">{xp.levelTitle}</div><div className="text-xs font-mono text-stone-400">{xp.xp} XP</div></div><Trophy className="h-8 w-8 text-amber-300" /></div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full bg-gradient-to-r from-blue-400 to-emerald-400" style={{ width: `${xp.pct}%` }} /></div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white/5 p-3"><div className="text-stone-400">Badges</div><div className="font-mono text-lg font-bold">{earned}/{xp.badges.length}</div></div>
            <div className="rounded-xl bg-white/5 p-3"><div className="text-stone-400">Streak</div><div className="font-mono text-lg font-bold">{xp.streakDays}d</div></div>
            <div className="rounded-xl bg-white/5 p-3"><div className="text-stone-400">Focus</div><div className="font-mono text-lg font-bold">{xp.focusMinutes}m</div></div>
          </div>
        </div>
        <div className="lg:col-span-5 card-surface rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold">XP Breakdown</h2>
          {xp.breakdown.map((b) => <div key={b.label} className="flex justify-between text-xs"><span>{b.label}</span><span className="font-mono font-bold">+{b.xp}</span></div>)}
        </div>
      </section>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {xp.badges.map((b) => {
          const Icon = ICONS[b.icon];
          return (
            <div key={b.id} className={cn("rounded-2xl border p-4 space-y-1.5", b.earned ? "bg-white border-amber-200" : "bg-stone-50 border-stone-200 opacity-75")}>
              <div className={cn("h-9 w-9 rounded-xl flex items-center justify-center", b.earned ? "bg-amber-50 text-amber-600" : "bg-stone-200 text-stone-400")}>{b.earned ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}</div>
              <div className="text-sm font-bold">{b.title}</div>
              <p className="text-[11px] text-stone-500">{b.description}</p>
              <div className="text-[10px] font-mono font-semibold text-emerald-700">{b.earned ? "EARNED" : b.progress}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
