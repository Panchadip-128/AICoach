"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Flame, Trophy } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { computeXp } from "@/lib/gamification";

export function XpCard() {
  const { state, readiness } = useWorkspace();
  const xp = useMemo(() => computeXp(state, readiness), [state, readiness]);
  const earned = xp.badges.filter((b) => b.earned);
  const nextBadge = xp.badges.find((b) => !b.earned);

  return (
    <div className="rounded-2xl p-6 bg-stone-900 text-white flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">Level {xp.level}</div>
            <div className="text-2xl font-bold">{xp.levelTitle}</div>
            <div className="text-[11px] font-mono text-stone-400 mt-0.5">{xp.xp} XP · {xp.nextLevelXp - xp.xp} to next</div>
          </div>
          <div className="h-11 w-11 rounded-xl bg-white/10 flex items-center justify-center"><Trophy className="h-5 w-5 text-amber-300" /></div>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-emerald-400" style={{ width: `${xp.pct}%` }} />
        </div>
        <div className="flex items-center gap-4 text-xs text-stone-300">
          <span className="inline-flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-orange-400" /> {xp.streakDays}d streak</span>
          <span>{earned.length}/{xp.badges.length} badges</span>
          <span>{xp.focusMinutes}m focus</span>
        </div>
      </div>
      {nextBadge && (
        <div className="rounded-xl bg-white/5 border border-white/10 p-3">
          <div className="text-[10px] uppercase tracking-wider text-stone-400">Next badge</div>
          <div className="text-sm font-semibold mt-0.5">{nextBadge.title}</div>
          <div className="text-[11px] text-stone-400">{nextBadge.description} ({nextBadge.progress})</div>
        </div>
      )}
      <Link href="/achievements" className="text-xs font-semibold text-blue-300 hover:text-blue-200">View all achievements →</Link>
    </div>
  );
}
