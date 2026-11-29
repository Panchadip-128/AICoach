"use client";

import React from "react";

export function ReadinessRing({ score, size = 88, strokeWidth = 7, label }: { score: number; size?: number; strokeWidth?: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor = clamped >= 75 ? "#059669" : clamped >= 45 ? "#2563EB" : "#D97706";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E7E5E0" strokeWidth={strokeWidth} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} style={{ transition: "stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono font-bold text-stone-900" style={{ fontSize: size * 0.25 }}>{clamped}%</span>
        {label && <span className="text-[10px] font-medium uppercase tracking-wider text-stone-500 leading-none mt-0.5">{label}</span>}
      </div>
    </div>
  );
}
