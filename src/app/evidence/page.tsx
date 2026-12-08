"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  Circle,
  Code2,
  Copy,
  GitBranch,
  Loader2,
  Plus,
  Share2,
} from "lucide-react";
import { SAMPLE_PROFILES, type SampleProfile } from "@/lib/careerproof/samples";
import type { CareerProofAnalysis } from "@/lib/careerproof/planner";
import type { RoleId } from "@/lib/careerproof/taxonomy";
import type { StarterProofKit } from "@/lib/careerproof/proof-kit";
import { useWorkspace } from "@/context/WorkspaceContext";
import { cn } from "@/lib/cn";

interface ProviderStatus {
  mode: "live_hf" | "live_gemini" | "local_fallback";
  isLiveAi: boolean;
  extractionModel: string;
  verifierModel: string;
}

type ModeOption = "auto" | "local_fallback";

interface WhatChanged {
  roleLabel: string;
  newlyDemonstratedIds: Set<string>;
  newlyDemonstrated: { skillId: string; label: string; quote: string; lineNumber: number }[];
  previousFirstTask: string | null;
  currentFirstTask: string | null;
  taskChanged: boolean;
}

const WEEKLY_HOURS = [5, 10, 15, 20];

export default function EvidenceLabPage() {
  const router = useRouter();
  const { syncEvidenceToWorkspace } = useWorkspace();

  const [input, setInput] = useState("");
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);
  const [modeChoice, setModeChoice] = useState<ModeOption>("auto");
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [selectedRoleId, setSelectedRoleId] = useState<RoleId | undefined>(undefined);

  // Live GitHub Repo Inspector state
  const [repoInput, setRepoInput] = useState("");
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoBadge, setRepoBadge] = useState<{
    slug: string;
    hasTests: boolean;
    hasDeploy: boolean;
  } | null>(null);

  // Starter Proof Kit state
  const [kitLoading, setKitLoading] = useState(false);
  const [proofKit, setProofKit] = useState<StarterProofKit | null>(null);
  const [copiedKit, setCopiedKit] = useState(false);

  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; retryable?: boolean } | null>(null);

  const [analysis, setAnalysis] = useState<CareerProofAnalysis | null>(null);
  const [previousAnalysis, setPreviousAnalysis] = useState<CareerProofAnalysis | null>(null);
  const [showAudit, setShowAudit] = useState(false);
  const [copiedTask, setCopiedTask] = useState(false);
  const [syncedDone, setSyncedDone] = useState(false);

  useEffect(() => {
    fetch("/api/evidence/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStatus(data as ProviderStatus);
      })
      .catch(() => {});
  }, []);

  const activeSample: SampleProfile | undefined = useMemo(
    () => SAMPLE_PROFILES.find((s) => s.id === activeSampleId),
    [activeSampleId]
  );

  // Compare ONLY two real successful analyses for the same target role
  const whatChanged: WhatChanged | null = useMemo(() => {
    if (!previousAnalysis || !analysis) return null;
    if (previousAnalysis.activeRoleId !== analysis.activeRoleId) return null;

    const prevIds = new Set(
      previousAnalysis.evidenceMap
        .filter((r) => r.status === "evidenced")
        .map((r) => r.skillId)
    );
    const newlyDemonstrated = analysis.evidenceMap
      .filter((r) => r.status === "evidenced" && !prevIds.has(r.skillId))
      .map((r) => ({
        skillId: r.skillId,
        label: r.label,
        quote: r.evidence[0]?.quote ?? "",
        lineNumber: r.evidence[0]?.lineNumber ?? 0,
      }));

    const prevFirst = previousAnalysis.roadmap[0]?.skillLabel ?? null;
    const currFirst = analysis.roadmap[0]?.skillLabel ?? null;
    const roleLabel =
      analysis.roles.find((r) => r.roleId === analysis.activeRoleId)?.label ??
      analysis.activeRoleId;

    return {
      roleLabel,
      newlyDemonstratedIds: new Set(newlyDemonstrated.map((d) => d.skillId)),
      newlyDemonstrated,
      previousFirstTask: prevFirst,
      currentFirstTask: currFirst,
      taskChanged: Boolean(prevFirst && currFirst && prevFirst !== currFirst),
    };
  }, [previousAnalysis, analysis]);

  const runAnalysis = async (opts?: {
    overrideInput?: string;
    overrideRoleId?: RoleId;
    preservePrevious?: boolean;
  }) => {
    const text = opts?.overrideInput ?? input;
    if (!text.trim()) {
      setError({
        message: "Enter project notes, import a public GitHub repo, or load a sample on the left.",
        retryable: false,
      });
      return;
    }

    setLoading(true);
    setError(null);
    setSyncedDone(false);
    setProofKit(null);
    const prevSnapshot = opts?.preservePrevious ? analysis : null;

    try {
      const res = await fetch("/api/evidence/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: text,
          roleId: opts?.overrideRoleId,
          weeklyHours,
          provider: modeChoice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({
          message: data?.error || "Analysis failed. Previous result preserved—please retry.",
          retryable: Boolean(data?.retryable || res.status >= 500),
        });
        return;
      }
      const next = data as CareerProofAnalysis;
      setPreviousAnalysis(prevSnapshot);
      setAnalysis(next);
      setSelectedRoleId(next.activeRoleId);
    } catch {
      setError({
        message: "Network error reaching the analysis API. Previous result preserved—please retry.",
        retryable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadSample = (sample: SampleProfile) => {
    setActiveSampleId(sample.id);
    setRepoBadge(null);
    setInput(sample.text);
    setError(null);
    setPreviousAnalysis(null);
    setAnalysis(null);
    setProofKit(null);
    setSyncedDone(false);
    setSelectedRoleId(undefined);
  };

  const handleInspectGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoInput.trim()) return;
    setRepoLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/evidence/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo: repoInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError({ message: data?.error || "Could not inspect GitHub repository.", retryable: false });
        return;
      }
      setActiveSampleId(null);
      setInput(data.composedNotes);
      setRepoBadge({
        slug: data.repoSlug,
        hasTests: Boolean(data.hasTestsInTree),
        hasDeploy: Boolean(data.hasDeployConfigInTree),
      });
      setPreviousAnalysis(null);
      setAnalysis(null);
      setProofKit(null);
    } catch {
      setError({ message: "Network error inspecting GitHub API.", retryable: false });
    } finally {
      setRepoLoading(false);
    }
  };

  const handleAppendLineAndRerun = async (line: string) => {
    const nextText = `${input.trimEnd()}\n${line}`;
    setInput(nextText);
    await runAnalysis({
      overrideInput: nextText,
      overrideRoleId: analysis?.activeRoleId,
      preservePrevious: true,
    });
  };

  const handleRoleSwitch = async (roleId: RoleId) => {
    setSelectedRoleId(roleId);
    if (!analysis) return;
    await runAnalysis({ overrideRoleId: roleId, preservePrevious: false });
  };

  const handleHoursChange = (hrs: number) => {
    setWeeklyHours(hrs);
    if (!analysis) return;
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            weeklyHours: hrs,
            roadmap: prev.roadmap.map((item) => ({
              ...item,
              pacedWeeks: Math.max(1, Math.ceil(item.estimatedHours / hrs)),
            })),
          }
        : prev
    );
  };

  const firstTask = analysis?.roadmap[0] ?? null;
  const laterTasks = analysis?.roadmap.slice(1) ?? [];
  const activeRole = analysis?.roles.find((r) => r.roleId === analysis.activeRoleId);
  const otherRoles = analysis?.roles.filter((r) => r.roleId !== analysis.activeRoleId) ?? [];

  const canAddIntention = Boolean(
    analysis &&
      activeSample?.negativeControlLine &&
      !input.includes(activeSample.negativeControlLine)
  );
  const canAddCompletedTesting = Boolean(
    analysis &&
      activeSample?.beforeAfterAddition &&
      !input.includes(activeSample.beforeAfterAddition)
  );

  const handleGenerateProofKit = async () => {
    if (!firstTask) return;
    setKitLoading(true);
    try {
      const res = await fetch("/api/evidence/proof-kit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skillId: firstTask.skillId,
          projectNotes: input,
        }),
      });
      if (res.ok) {
        setProofKit((await res.json()) as StarterProofKit);
      }
    } finally {
      setKitLoading(false);
    }
  };

  const handleCopyTask = async () => {
    if (!firstTask) return;
    const text = [
      `Next Proof Task (${firstTask.skillLabel}) — Est. ~${firstTask.estimatedHours}h`,
      `Build: ${firstTask.deliverableTitle} — ${firstTask.deliverableDetail}`,
      `Artifact: ${firstTask.proofArtifact}`,
      `Done when: ${firstTask.doneCriterion}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTask(true);
      setTimeout(() => setCopiedTask(false), 1600);
    } catch {
      // ignore
    }
  };

  const modelStatusLabel = analysis
    ? analysis.meta.isLiveAi
      ? `LIVE MODEL: ${analysis.meta.extractionModel} · ${(analysis.meta.latencyMs / 1000).toFixed(1)}s`
      : "LOCAL FALLBACK (NOT LIVE AI)"
    : modeChoice === "local_fallback"
    ? "MODE: LOCAL DEMO"
    : status?.isLiveAi
    ? `READY: ${status.extractionModel}`
    : "LOCAL DEMO ONLY";

  return (
    <div className="space-y-4">
      {/* Compact Header + Thick Rule */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4A6158]">
              CAREERPROOF EVIDENCE LAB · 5-GATE NEURO-SYMBOLIC VERIFIER
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D241C] mt-0.5">
              What can your projects prove?
            </h1>
          </div>
          <span
            className={cn(
              "font-mono text-[11px] font-bold px-2.5 py-1 rounded-[2px] border border-[#0D241C]",
              analysis && !analysis.meta.isLiveAi
                ? "bg-[#FEF3C7] text-[#78350F]"
                : "bg-white text-[#0D241C]"
            )}
          >
            {modelStatusLabel}
          </span>
        </div>
        <hr className="border-t-[1.5px] border-[#0D241C]" />
      </div>

      {/* SPLIT WORKSPACE (16:9 Desktop Split | Stacked Mobile, Zero Horizontal Scroll) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#0D241C] rounded-[3px] bg-white">
        {/* LEFT COLUMN: Samples, Live GitHub Repo Inspector, Notes, Mode, Analyze CTA */}
        <section
          aria-label="Project notes input"
          className="lg:col-span-5 p-4 sm:p-5 flex flex-col gap-3.5 border-b lg:border-b-0 lg:border-r border-[#0D241C]"
        >
          {/* Fictional Sample Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                1 · FICTIONAL SAMPLES
              </span>
              <span className="font-mono text-[10px] text-[#4A6158]">ILLUSTRATIVE</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SAMPLE_PROFILES.map((s) => {
                const active = activeSampleId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleLoadSample(s)}
                    className={cn(
                      "px-2 py-2 rounded-[2px] border text-left text-xs font-semibold transition-colors cursor-pointer",
                      active
                        ? "bg-[#0D241C] text-[#C6F832] border-[#0D241C]"
                        : "bg-[#FAFBF8] text-[#0D241C] border-[#CBD7D0] hover:border-[#0D241C]"
                    )}
                  >
                    <div className="truncate">{s.label.replace(" Student", "")}</div>
                    <div
                      className={cn(
                        "text-[9px] font-mono uppercase truncate mt-0.5",
                        active ? "text-[#C6F832]/80" : "text-[#4A6158]"
                      )}
                    >
                      {s.badge}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Public GitHub Repo Tree Inspector */}
          <form onSubmit={handleInspectGithub} className="space-y-1.5">
            <label
              htmlFor="github-repo-input"
              className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158] flex items-center gap-1"
            >
              <GitBranch className="h-3 w-3" /> OR INSPECT A LIVE PUBLIC GITHUB REPO
            </label>
            <div className="flex gap-1.5">
              <input
                id="github-repo-input"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="owner/repo (e.g. pallets/flask)"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-[2px] border border-[#CBD7D0] focus:border-[#0D241C] bg-white text-xs font-mono"
              />
              <button
                type="submit"
                disabled={repoLoading || !repoInput.trim()}
                className="px-2.5 py-1.5 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] hover:bg-[#EFF5EE] text-xs font-bold text-[#0D241C] disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {repoLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Fetch"}
              </button>
            </div>
            {repoBadge && (
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#0D241C]">
                <span className="px-1.5 py-0.5 bg-[#E2FA9B] border border-[#0D241C] font-bold">
                  REPO TREE: {repoBadge.slug}
                </span>
                <span>TESTS: {repoBadge.hasTests ? "YES" : "NO"}</span>
                <span>·</span>
                <span>DEPLOY: {repoBadge.hasDeploy ? "YES" : "NO"}</span>
              </div>
            )}
          </form>

          {/* Notes Textarea (Clean white reading/editing surface, no dot grid) */}
          <div className="space-y-1.5 flex-1 flex flex-col">
            <label
              htmlFor="evidence-lab-input"
              className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]"
            >
              2 · PROJECT NOTES (1 ITEM PER LINE)
            </label>
            <textarea
              id="evidence-lab-input"
              rows={7}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Built a Flask REST endpoint with JSON validation.\nWrote a SQLite JOIN query across two tables.\nI wrote automated checks that tried valid input, malformed input, and a missing record against the Flask endpoint.`}
              className="w-full flex-1 min-h-[156px] rounded-[2px] border border-[#0D241C] bg-white p-3 text-xs sm:text-[13px] font-mono text-[#0D241C] leading-relaxed"
            />
            <p className="text-[11px] text-[#4A6158]">
              Each cited quote is checked against your notes via 5 deterministic code gates.
              Quotes are self-reported unless backed by a public repo tree inspection.
            </p>
          </div>

          {/* Controls: Mode Toggle + Weekly Pace */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E4EBE6]">
            <div className="inline-flex rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] p-0.5">
              <button
                type="button"
                onClick={() => setModeChoice("auto")}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-mono font-bold rounded-[1px]",
                  modeChoice === "auto" ? "bg-[#0D241C] text-[#C6F832]" : "text-[#4A6158]"
                )}
              >
                Live AI
              </button>
              <button
                type="button"
                onClick={() => setModeChoice("local_fallback")}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-mono font-bold rounded-[1px]",
                  modeChoice === "local_fallback" ? "bg-[#0D241C] text-[#C6F832]" : "text-[#4A6158]"
                )}
              >
                Local
              </button>
            </div>

            <div className="inline-flex items-center gap-1 font-mono text-[11px] text-[#4A6158]">
              <span>PACE:</span>
              {WEEKLY_HOURS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => handleHoursChange(h)}
                  className={cn(
                    "px-1.5 py-0.5 rounded-[2px] border",
                    weeklyHours === h
                      ? "bg-[#0D241C] text-white border-[#0D241C] font-bold"
                      : "border-[#CBD7D0] bg-white text-[#4A6158]"
                  )}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="rounded-[2px] border border-[#B91C1C] bg-[#FEF2F2] p-3 flex items-start justify-between gap-2 text-xs text-[#7F1D1D]"
            >
              <span className="flex items-start gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                {error.message}
              </span>
              {error.retryable && (
                <button
                  type="button"
                  onClick={() => runAnalysis({ preservePrevious: Boolean(analysis) })}
                  className="px-2.5 py-1 bg-[#0D241C] text-white font-semibold rounded-[2px] shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {/* ONE Prominent Acid-Lime Analyze Action */}
          <button
            type="button"
            disabled={loading}
            onClick={() =>
              runAnalysis({
                overrideRoleId: selectedRoleId,
                preservePrevious: Boolean(analysis),
              })
            }
            className="btn-lime w-full py-2.5 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Evidence…
              </>
            ) : (
              <>
                Analyze Evidence
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          {/* Controlled Follow-up Proof Loop Actions */}
          {(canAddIntention || canAddCompletedTesting) && (
            <div className="pt-3 border-t border-[#CBD7D0] space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                TEST THE PROOF LOOP (SAME ROLE)
              </div>
              <div className="flex flex-col gap-1.5">
                {canAddIntention && activeSample?.negativeControlLine && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleAppendLineAndRerun(activeSample.negativeControlLine!)}
                    className="w-full text-left px-3 py-2 rounded-[2px] border border-[#CBD7D0] bg-[#FAFBF8] hover:border-[#0D241C] text-xs font-medium text-[#0D241C] disabled:opacity-50 cursor-pointer"
                  >
                    + Add future plan: &ldquo;{activeSample.negativeControlLine}&rdquo;
                  </button>
                )}
                {canAddCompletedTesting && activeSample?.beforeAfterAddition && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleAppendLineAndRerun(activeSample.beforeAfterAddition!)}
                    className="w-full text-left px-3 py-2 rounded-[2px] border border-[#0D241C] bg-[#E2FA9B] hover:bg-[#C6F832] text-xs font-bold text-[#0D241C] disabled:opacity-50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {activeSample.id === "applied-scientist-before"
                          ? "Add completed eval harness proof & re-run"
                          : "Add completed testing evidence & re-run"}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: What Changed → Verbatim Quotes & 5-Gate Trace → Next Proof Task + Starter Kit */}
        <section
          aria-label="Evidence analysis output"
          className="lg:col-span-7 p-4 sm:p-5 space-y-4 bg-white min-w-0"
        >
          {!analysis ? (
            <div className="h-full min-h-[320px] flex flex-col justify-center items-start gap-3 p-5 border border-dashed border-[#CBD7D0] rounded-[2px] bg-[#FAFBF8]">
              <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 bg-[#0D241C] text-[#C6F832]">
                2 CLICKS TO FIRST RESULT
              </span>
              <h2 className="text-lg font-bold text-[#0D241C]">
                Load the Applied Scientist (GenAI), GenAI Engineer, or Backend sample on the left
                (or fetch a public GitHub repo), then click Analyze Evidence.
              </h2>
              <p className="text-xs text-[#4A6158] leading-relaxed max-w-md">
                Every model claim must pass 5 deterministic code gates (Taxonomy ID, Line Bounds,
                Exact Substring, Non-Negated, Action-Domain Alignment) before it can mark a skill
                demonstrated or change your next proof task.
              </p>
            </div>
          ) : (
            <>
              {loading && (
                <div className="px-3 py-1.5 rounded-[2px] bg-[#EFF5EE] border border-[#0D241C] font-mono text-[11px] text-[#0D241C] flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Re-analyzing updated notes (preserving previous verified result)…
                </div>
              )}

              {!analysis.meta.isLiveAi && (
                <div className="px-3 py-2 rounded-[2px] border border-[#92400E] bg-[#FEF3C7] text-xs text-[#78350F] flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>Local demo, model unavailable.</strong> Deterministic fallback active.
                  </span>
                </div>
              )}

              {analysis.meta.failoverNotice && (
                <div className="px-3 py-1.5 rounded-[2px] border border-[#CBD7D0] bg-[#FAFBF8] text-[11px] text-[#4A6158]">
                  {analysis.meta.failoverNotice}
                </div>
              )}

              {/* WHAT CHANGED STRIP */}
              {whatChanged && (
                <div
                  aria-live="polite"
                  className={cn(
                    "rounded-[3px] border-2 border-[#0D241C] p-3.5 space-y-2.5",
                    whatChanged.newlyDemonstrated.length > 0
                      ? "evidence-newly-added"
                      : "bg-[#FAFBF8]"
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#C6F832] text-[#0D241C] border border-[#0D241C]">
                      {whatChanged.newlyDemonstrated.length > 0
                        ? "WHAT CHANGED · NEW EVIDENCE"
                        : "WHAT CHANGED · NO MATERIAL CHANGE"}
                    </span>
                    <span className="font-mono text-[10px] text-[#4A6158]">
                      SAME ROLE: {whatChanged.roleLabel.toUpperCase()}
                    </span>
                  </div>

                  {whatChanged.newlyDemonstrated.length > 0 ? (
                    <div className="space-y-2">
                      {whatChanged.newlyDemonstrated.map((d) => (
                        <div key={d.skillId} className="text-xs text-[#0D241C] space-y-0.5">
                          <div className="font-bold">
                            {d.label}: Not yet demonstrated → Demonstrated in profile (Line{" "}
                            {d.lineNumber})
                          </div>
                          <div className="font-mono text-[11px] bg-white border border-[#0D241C] px-2 py-1 rounded-[2px] break-words">
                            &ldquo;{d.quote}&rdquo;
                          </div>
                        </div>
                      ))}

                      {whatChanged.taskChanged && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <div className="rounded-[2px] border border-[#CBD7D0] bg-white px-2.5 py-1.5">
                            <div className="font-mono text-[9px] uppercase text-[#4A6158]">
                              OLD NEXT TASK
                            </div>
                            <div className="text-xs font-semibold text-[#4A6158] line-through">
                              {whatChanged.previousFirstTask}
                            </div>
                          </div>
                          <div className="rounded-[2px] border-[1.5px] border-[#0D241C] bg-white px-2.5 py-1.5">
                            <div className="font-mono text-[9px] uppercase text-[#0D241C] font-bold">
                              NEW NEXT TASK
                            </div>
                            <div className="text-xs font-bold text-[#0D241C]">
                              {whatChanged.currentFirstTask}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#0D241C]">
                      No material change for <strong>{whatChanged.roleLabel}</strong> — future
                      plans or unsupported lines do not pass the non-negated action gate. Next task
                      remains <strong>{whatChanged.currentFirstTask}</strong>.
                    </p>
                  )}
                </div>
              )}

              {/* Role Context Row + 1-Click Workspace Sync */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#0D241C]">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                    {analysis.lowConfidence
                      ? "INSUFFICIENT EVIDENCE · LOW CONFIDENCE"
                      : "EVIDENCE-BACKED ROLE SUGGESTION"}
                  </div>
                  <h2 className="text-lg font-extrabold text-[#0D241C]">
                    {analysis.lowConfidence
                      ? "Add concrete project actions first"
                      : activeRole?.label}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!analysis.lowConfidence && (
                    <button
                      type="button"
                      onClick={() => {
                        syncEvidenceToWorkspace(analysis);
                        setSyncedDone(true);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-[2px] border border-[#0D241C] text-[11px] font-bold cursor-pointer",
                        syncedDone
                          ? "bg-[#E2FA9B] text-[#0D241C]"
                          : "bg-[#0D241C] text-[#C6F832] hover:bg-[#193A2E]"
                      )}
                    >
                      {syncedDone ? (
                        <>
                          <Check className="h-3 w-3" /> Synced to Workspace
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3 w-3" /> Sync Proof to Workspace
                        </>
                      )}
                    </button>
                  )}
                  {!analysis.lowConfidence && syncedDone && (
                    <button
                      type="button"
                      onClick={() => router.push("/")}
                      className="px-2 py-1 rounded-[2px] border border-[#0D241C] bg-white text-[11px] font-bold text-[#0D241C] cursor-pointer"
                    >
                      View Overview →
                    </button>
                  )}
                  {!analysis.lowConfidence &&
                    otherRoles.map((r) => (
                      <button
                        key={r.roleId}
                        type="button"
                        onClick={() => handleRoleSwitch(r.roleId)}
                        className="px-2 py-1 rounded-[2px] border border-[#CBD7D0] hover:border-[#0D241C] text-[11px] font-medium text-[#4A6158] hover:text-[#0D241C] cursor-pointer"
                      >
                        {r.label}
                      </button>
                    ))}
                </div>
              </div>

              {/* SKILL DECISIONS + VERBATIM QUOTES + 5-GATE TRACE */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                  <span>SKILL DECISIONS &amp; VERBATIM QUOTES</span>
                  <span>
                    {analysis.evidenceMap.filter((r) => r.status === "evidenced").length}/
                    {analysis.evidenceMap.length} DEMONSTRATED
                  </span>
                </div>

                <div className="border-t border-b border-[#0D241C] divide-y divide-[#CBD7D0]">
                  {analysis.evidenceMap.map((row) => {
                    const evidenced = row.status === "evidenced";
                    const isNew = whatChanged?.newlyDemonstratedIds.has(row.skillId) ?? false;
                    return (
                      <div
                        key={row.skillId}
                        className={cn(
                          "py-2.5 px-2 grid grid-cols-1 sm:grid-cols-12 gap-2 items-start",
                          isNew && "evidence-newly-added"
                        )}
                      >
                        <div className="sm:col-span-5 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-[#0D241C]">{row.label}</span>
                            {isNew && (
                              <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-[2px] bg-[#C6F832] border border-[#0D241C] text-[#0D241C]">
                                NEW
                              </span>
                            )}
                          </div>
                          <div>
                            {evidenced ? (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#0D241C] bg-[#EFF5EE] border border-[#0D241C] px-1.5 py-0.5 rounded-[2px]">
                                <Check className="h-3 w-3" /> Demonstrated in profile
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#4A6158] border border-dashed border-[#9BB0A7] px-1.5 py-0.5 rounded-[2px]">
                                <Circle className="h-2.5 w-2.5" /> Not yet demonstrated
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="sm:col-span-7">
                          {evidenced ? (
                            row.evidence.map((ev, idx) => (
                              <div key={`${ev.lineNumber}-${idx}`} className="space-y-1">
                                <p className="font-mono text-[11px] text-[#0D241C] break-words leading-snug">
                                  &ldquo;{ev.quote}&rdquo;
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[9px] text-[#4A6158]">
                                  <span className="font-bold text-[#0D241C]">
                                    LINE {ev.lineNumber}
                                  </span>
                                  <span>·</span>
                                  <span>{ev.depthTier.toUpperCase()}</span>
                                  <span>·</span>
                                  <span className="px-1 py-0.5 bg-[#EFF5EE] border border-[#CBD7D0] text-[#0D241C]">
                                    5/5 GATES PASSED
                                  </span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-[11px] text-[#4A6158]">
                              No completed-action quote in current notes.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {analysis.rejectedClaims.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAudit((v) => !v)}
                      className="font-mono text-[10px] text-[#0D241C] font-semibold underline cursor-pointer"
                    >
                      {showAudit ? "HIDE" : "INSPECT"} GUARDRAIL AUDIT (
                      {analysis.rejectedClaims.length} UNVERIFIED CLAIM
                      {analysis.rejectedClaims.length === 1 ? "" : "S"} BLOCKED)
                    </button>
                    {showAudit && (
                      <ul className="mt-1.5 space-y-1 text-[11px] text-[#0D241C]">
                        {analysis.rejectedClaims.map((rc, i) => (
                          <li
                            key={i}
                            className="font-mono bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5 rounded-[2px]"
                          >
                            <span className="font-bold text-[#991B1B]">
                              BLOCKED AT GATE [{rc.failedGate.toUpperCase()}]
                            </span>{" "}
                            · Line {rc.lineNumber} · {rc.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* NEXT PROOF TASK (Dark Forest-Ink Feature Band + Starter Proof Kit Generator) */}
              {analysis.lowConfidence ? (
                <div className="rounded-[3px] border border-[#0D241C] bg-[#FAFBF8] p-4 text-xs text-[#0D241C]">
                  {analysis.confidenceNote}
                </div>
              ) : (
                firstTask && (
                  <div className="rounded-[3px] bg-[#0A221A] text-white p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-[2px] bg-[#C6F832] text-[#0D241C]">
                        NEXT PROOF TASK · {firstTask.skillLabel}
                      </span>
                      <span className="font-mono text-[10px] text-[#B8CBC3]">
                        EST ~{firstTask.estimatedHours}H ({firstTask.pacedWeeks}W @{" "}
                        {analysis.weeklyHours}H/WK)
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                      {firstTask.deliverableTitle}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-[2px] bg-white/10 border border-white/15 p-2.5">
                        <div className="font-mono text-[9px] uppercase tracking-wider text-[#C6F832]">
                          ARTIFACT TO PRODUCE
                        </div>
                        <p className="text-[#E6EFEA] mt-0.5 leading-snug">
                          {firstTask.proofArtifact}
                        </p>
                      </div>
                      <div className="rounded-[2px] bg-white/10 border border-white/15 p-2.5">
                        <div className="font-mono text-[9px] uppercase tracking-wider text-[#C6F832]">
                          DONE CRITERION
                        </div>
                        <p className="text-[#E6EFEA] mt-0.5 leading-snug">
                          {firstTask.doneCriterion}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={kitLoading}
                        onClick={handleGenerateProofKit}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] bg-[#C6F832] text-[#0D241C] font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-60"
                      >
                        {kitLoading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Code2 className="h-3.5 w-3.5" />
                        )}
                        {proofKit
                          ? "Regenerate Starter Proof Kit"
                          : "Generate Tailored Starter Code"}
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyTask}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[2px] bg-white/15 hover:bg-white/25 text-white font-mono text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        {copiedTask ? (
                          <Check className="h-3 w-3 text-[#C6F832]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedTask ? "COPIED" : "COPY TASK"}
                      </button>
                    </div>

                    {/* Tailored Starter Proof Kit Scaffold */}
                    {proofKit && (
                      <div className="mt-2 pt-3 border-t border-white/15 space-y-2">
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[#C6F832] font-bold">
                            STARTER SCAFFOLD: {proofKit.filename} ({proofKit.model})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(proofKit.starterCode);
                              setCopiedKit(true);
                              setTimeout(() => setCopiedKit(false), 1500);
                            }}
                            className="text-white underline cursor-pointer"
                          >
                            {copiedKit ? "COPIED CODE" : "COPY CODE"}
                          </button>
                        </div>
                        <pre className="p-3 rounded-[2px] bg-black/45 border border-white/15 text-[11px] font-mono text-[#E6EFEA] overflow-x-auto leading-relaxed">
                          <code>{proofKit.starterCode}</code>
                        </pre>
                        <div className="font-mono text-[10px] text-[#B8CBC3]">
                          VERIFY CMD:{" "}
                          <span className="text-white">{proofKit.verifyCommand}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* Later Tasks */}
              {!analysis.lowConfidence && laterTasks.length > 0 && (
                <div className="pt-1 space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]">
                    SUBSEQUENT PROOF TASKS
                  </div>
                  <div className="divide-y divide-[#E4EBE6] border-t border-[#CBD7D0]">
                    {laterTasks.map((t) => (
                      <div
                        key={t.skillId}
                        className="py-2 flex items-baseline justify-between gap-3 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#4A6158] mr-2">
                            0{t.rank}
                          </span>
                          <span className="font-semibold text-[#0D241C]">
                            {t.deliverableTitle}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-[#4A6158] shrink-0">
                          ~{t.estimatedHours}h
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
