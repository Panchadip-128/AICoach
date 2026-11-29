"use client";

import React, { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Gauge } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { READY_THRESHOLD, buildForecast } from "@/lib/forecast";

export function ForecastCard() {
  const { state, readiness } = useWorkspace();
  const [boost, setBoost] = useState(5);
  const f = useMemo(() => buildForecast(state, readiness, boost), [state, readiness, boost]);
  const data = f.points.filter((p) => p.week <= 20);

  return (
    <div className="card-surface rounded-2xl p-6 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-1">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-stone-900">Readiness Forecast</h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">What-If</span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">Projected path to Industry Ready ({READY_THRESHOLD}%) from {f.remainingHours}h remaining.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-stone-600 shrink-0">
          <Gauge className="h-4 w-4 text-blue-600" />
          <span className="font-medium">+<span className="font-mono text-blue-700">{boost}</span> h/wk</span>
          <input type="range" min={0} max={15} value={boost} onChange={(e) => setBoost(Number(e.target.value))} className="w-24 accent-blue-600" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <div className="rounded-xl bg-[#F8F8F5] border border-stone-200/80 p-3">
          <div className="text-[10px] font-semibold uppercase text-stone-400">Current pace ({f.hoursPerWeek}h/wk)</div>
          <div className="text-sm font-bold text-stone-900 mt-0.5">{f.weeksCurrent === null ? "26+ weeks" : `~${f.weeksCurrent} weeks`}</div>
        </div>
        <div className="rounded-xl bg-blue-50/60 border border-blue-200/80 p-3">
          <div className="text-[10px] font-semibold uppercase text-blue-600">With +{boost}h/wk ({f.hoursPerWeek + boost}h/wk)</div>
          <div className="text-sm font-bold text-blue-900 mt-0.5">
            {f.weeksBoosted === null ? "26+ weeks" : `~${f.weeksBoosted} weeks`}
            {f.weeksCurrent !== null && f.weeksBoosted !== null && f.weeksCurrent > f.weeksBoosted && (
              <span className="ml-1.5 text-emerald-700 text-xs font-semibold">({f.weeksCurrent - f.weeksBoosted} wk sooner)</span>
            )}
          </div>
        </div>
      </div>

      <div className="h-[200px] mt-3">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="#EEEDE8" vertical={false} />
            <XAxis dataKey="week" tick={{ fontSize: 10, fill: "#9CA3AF" }} tickFormatter={(v) => `W${v}`} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#9CA3AF" }} />
            <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB", fontSize: 12 }} labelFormatter={(v) => `Week ${v}`} formatter={(v: unknown, n: unknown) => [`${v}%`, String(n)]} />
            <ReferenceLine y={READY_THRESHOLD} stroke="#059669" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="current" name="Current pace" stroke="#94A3B8" strokeWidth={2.2} dot={false} />
            <Line type="monotone" dataKey="boosted" name={`+${boost} h/wk`} stroke="#2563EB" strokeWidth={2.6} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
