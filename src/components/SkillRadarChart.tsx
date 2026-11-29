"use client";

import React from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import type { SkillEntry } from "@/types/career";

export function SkillRadarChart({ skills }: { skills: SkillEntry[] }) {
  if (!skills.length) {
    return <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-stone-200 text-sm text-stone-500">Run Career Analysis to visualize your competency radar.</div>;
  }
  const data = skills.slice(0, 6).map((s) => ({
    skill: s.name.length > 18 ? `${s.name.slice(0, 16)}…` : s.name,
    current: s.verifiedLevel ?? s.selfLevel,
    target: s.targetLevel,
  }));
  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="#E7E5E0" />
          <PolarAngleAxis dataKey="skill" tick={{ fill: "#374151", fontSize: 11, fontWeight: 500 }} />
          <PolarRadiusAxis angle={30} domain={[0, 5]} tickCount={6} tick={{ fill: "#9CA3AF", fontSize: 10 }} />
          <Radar name="Industry Target" dataKey="target" stroke="#94A3B8" fill="#CBD5E1" fillOpacity={0.22} strokeDasharray="4 4" strokeWidth={1.5} />
          <Radar name="Your Level" dataKey="current" stroke="#2563EB" fill="#2563EB" fillOpacity={0.28} strokeWidth={2.2} />
          <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", border: "1px solid #E5E7EB", borderRadius: "10px", fontSize: "12px" }} formatter={(v: unknown, n: unknown) => [`${v}/5`, String(n)]} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
