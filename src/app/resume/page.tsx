"use client";

import React, { useMemo } from "react";
import { Copy, Printer } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";

export default function ResumePage() {
  const { state, readiness, toast } = useWorkspace();
  const p = state.profile;
  const role = state.evidenceSync?.roleLabel || state.skillGap?.targetRole || p.careerGoal || "Software Engineer";
  const verified = (state.skillGap?.skills ?? [])
    .filter((s) => s.verifiedLevel !== null && s.verifiedLevel >= 3)
    .map((s) => `${s.name} (verified ${s.verifiedLevel}/5)`);
  const syncedQuotes = state.evidenceSync?.quotes ?? [];

  const summary = `${p.experienceLevel} ${role} candidate (${p.education}, ${p.yearOfStudy}) with ${readiness.completedTasks} roadmap milestones, ${readiness.completedProjectMilestones} shipped portfolio milestones${syncedQuotes.length ? `, and ${syncedQuotes.length} verbatim-verified skill proof(s)` : ""}.`;

  const md = useMemo(
    () =>
      [
        `# ${p.name || "Student"}`,
        `${role} · ${p.education}`,
        "",
        "## Summary",
        summary,
        "",
        "## Verified Skills",
        verified.join(", ") || p.currentSkills.map((s) => s.name).join(", "),
        ...(syncedQuotes.length
          ? [
              "",
              "## Line-Verified Project Evidence (CareerProof)",
              ...syncedQuotes.map(
                (q) => `- **${q.skillLabel}** (${q.depthTier}, Line ${q.lineNumber}): "${q.quote}"`
              ),
            ]
          : []),
        "",
        "## Projects",
        ...state.projects.flatMap((pr) => [
          `### ${pr.title}`,
          ...pr.resumeBullets.map((b) => `- ${b}`),
          "",
        ]),
      ].join("\n"),
    [p, role, summary, verified, syncedQuotes, state.projects]
  );

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-end justify-between print:hidden">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#4A6158]">
            PROOF-BACKED EXPORT
          </span>
          <h1 className="text-2xl font-extrabold text-[#0D241C] mt-0.5">Resume Builder</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(md);
              toast("Copied Markdown!", "success");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[3px] bg-white border border-[#0D241C] text-xs font-semibold"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-lime inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      <article className="card-surface p-8 space-y-5">
        <header className="border-b border-[#0D241C] pb-3">
          <h2 className="text-2xl font-extrabold text-[#0D241C]">{p.name || "Your Name"}</h2>
          <p className="text-sm text-[#4A6158]">
            {role} · {p.education} · {p.yearOfStudy}
          </p>
        </header>

        <section>
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A6158] mb-1">
            Summary
          </h3>
          <p className="text-sm text-[#0D241C] leading-relaxed">{summary}</p>
        </section>

        <section>
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A6158] mb-1">
            Verified Skills
          </h3>
          <p className="text-sm text-[#0D241C]">
            {verified.length ? verified.join(", ") : p.currentSkills.map((s) => s.name).join(", ")}
          </p>
        </section>

        {syncedQuotes.length > 0 && (
          <section className="space-y-2">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A6158]">
              Line-Verified Evidence Trail (Synced from Evidence Lab)
            </h3>
            <ul className="space-y-1.5 text-xs">
              {syncedQuotes.map((q, idx) => (
                <li
                  key={`${q.skillLabel}-${idx}`}
                  className="p-2.5 rounded-[2px] bg-[#FAFBF8] border border-[#CBD7D0]"
                >
                  <span className="font-bold text-[#0D241C]">{q.skillLabel}</span>{" "}
                  <span className="font-mono text-[10px] text-[#4A6158]">
                    ({q.depthTier.toUpperCase()} · LINE {q.lineNumber})
                  </span>
                  <div className="font-mono text-[#0D241C] mt-0.5">&ldquo;{q.quote}&rdquo;</div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-3">
          <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4A6158]">
            Projects
          </h3>
          {state.projects.map((pr) => (
            <div key={pr.id}>
              <div className="font-bold text-sm text-[#0D241C]">{pr.title}</div>
              <ul className="list-disc pl-5 text-sm space-y-1 mt-1 text-[#0D241C]">
                {pr.resumeBullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      </article>
    </div>
  );
}
