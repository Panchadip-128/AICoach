"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Square, Timer } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/cn";

const PRESETS = [15, 25, 50];
const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

export function FocusTimer() {
  const { state, logFocus } = useWorkspace();
  const openTasks = state.roadmap?.phases.flatMap((p) => p.tasks.filter((t) => !t.completed).map((t) => t.title)) ?? [];
  const [minutes, setMinutes] = useState(25);
  const [task, setTask] = useState("");
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(25 * 60);
  const endRef = useRef(0);
  const totalRef = useRef(25 * 60);
  const finishRef = useRef<(c: boolean) => void>(() => {});

  const finish = (completed: boolean) => {
    const elapsedSec = completed ? totalRef.current : totalRef.current - Math.max(0, (endRef.current - Date.now()) / 1000);
    const mins = completed ? Math.round(totalRef.current / 60) : Math.floor(elapsedSec / 60);
    setRunning(false);
    setRemaining(minutes * 60);
    if (mins >= 1) logFocus(mins, task || undefined);
  };
  finishRef.current = finish;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) { clearInterval(id); finishRef.current(true); }
    }, 400);
    return () => clearInterval(id);
  }, [running]);

  const totalMin = (state.focusSessions ?? []).reduce((s, f) => s + f.minutes, 0);

  return (
    <section className="card-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center gap-5">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Timer className="h-6 w-6" /></div>
        <div>
          <div className="font-mono text-3xl font-bold text-stone-900 leading-none">{fmt(remaining)}</div>
          <div className="text-[11px] text-stone-500 mt-1">Deep Focus · {totalMin}m logged</div>
        </div>
      </div>
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex gap-1.5 items-center">
          {PRESETS.map((m) => (
            <button key={m} type="button" disabled={running} onClick={() => { setMinutes(m); setRemaining(m * 60); }} className={cn("px-3 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-50", minutes === m ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-700 border-stone-200")}>{m}m</button>
          ))}
        </div>
        <select value={task} disabled={running} onChange={(e) => setTask(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-200 text-xs bg-white">
          <option value="">Focus on: any task</option>
          {openTasks.map((t) => <option key={t} value={t}>{t.slice(0, 56)}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {!running ? (
          <button type="button" onClick={() => { totalRef.current = remaining; endRef.current = Date.now() + remaining * 1000; setRunning(true); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"><Play className="h-3.5 w-3.5" /> Start Focus</button>
        ) : (
          <button type="button" onClick={() => { setRunning(false); setRemaining(Math.max(0, Math.round((endRef.current - Date.now()) / 1000))); }} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-semibold"><Pause className="h-3.5 w-3.5" /> Pause</button>
        )}
        <button type="button" disabled={remaining === minutes * 60 && !running} onClick={() => finish(false)} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 disabled:opacity-40"><Square className="h-3.5 w-3.5" /> Log</button>
        <button type="button" disabled={running} onClick={() => setRemaining(minutes * 60)} className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-600 disabled:opacity-40"><RotateCcw className="h-3.5 w-3.5" /></button>
      </div>
    </section>
  );
}
