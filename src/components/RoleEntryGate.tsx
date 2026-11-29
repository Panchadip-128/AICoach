"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GraduationCap, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import { DEMO_PERSONA_LIST } from "@/lib/demo-personas";

export interface RoleSession {
  role: "student" | "reviewer";
  displayName: string;
}

export const ROLE_SESSION_STORAGE = "pathforge_role_session_v1";

const TRACK_OPTIONS = [
  "Backend Engineer",
  "AI/ML Engineer",
  "Full-Stack Developer",
  "Data Analyst",
];

interface RoleEntryGateProps {
  onSelectSession: (session: RoleSession) => void;
}

export function RoleEntryGate({ onSelectSession }: RoleEntryGateProps) {
  const router = useRouter();
  const { switchDemoPersona, startFreshStudent, updateProfile, state } = useWorkspace();

  const [studentName, setStudentName] = useState("");
  const [targetTrack, setTargetTrack] = useState("Backend Engineer");

  const handleCustomStudentEnter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = studentName.trim() || "Student";
    startFreshStudent();
    updateProfile({
      ...state.profile,
      name: cleanName,
      careerGoal: targetTrack,
    });
    onSelectSession({ role: "student", displayName: cleanName });
  };

  const handleSampleEnter = (personaId: string, label: string) => {
    switchDemoPersona(personaId);
    onSelectSession({ role: "student", displayName: label });
  };

  const handleReviewerEnter = () => {
    onSelectSession({ role: "reviewer", displayName: "Mentor / Judge" });
    router.push("/evidence");
  };

  return (
    <div className="min-h-screen bg-dot-grid text-[#0D241C] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-4xl space-y-6">
        {/* Compact Brand Masthead */}
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b-[1.5px] border-[#0D241C]">
          <div>
            <div className="inline-flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight text-[#0D241C]">
                PathForge
              </span>
              <span className="inline-flex gap-0.5 items-end h-4" aria-hidden="true">
                <span className="w-1 h-1.5 bg-[#84CC16]" />
                <span className="w-1 h-2.5 bg-[#84CC16]" />
                <span className="w-1 h-4 bg-[#0D241C]" />
              </span>
              <span className="font-mono text-xs font-bold text-[#4A6158] ml-1">
                × CAREERPROOF
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D241C] mt-1">
              Don&rsquo;t collect courses. Build proof.
            </h1>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-[2px] border border-[#0D241C] bg-white text-[#0D241C]">
            ROLE-BASED STUDIO ACCESS · ZERO FRICTION
          </span>
        </div>

        {/* Two-Column Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* ROLE 1: STUDENT WORKSPACE */}
          <section className="md:col-span-7 bg-white border-[1.5px] border-[#0D241C] rounded-[3px] shadow-[3px_4px_0_#0D241C] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#E2FA9B] border border-[#0D241C] text-[#0D241C]">
                  <GraduationCap className="h-3.5 w-3.5" />
                  ROLE 01 · STUDENT WORKSPACE
                </span>
                <span className="font-mono text-[10px] text-[#4A6158]">12 MODULES</span>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#0D241C]">
                  Sign in as a Student
                </h2>
                <p className="text-xs text-[#4A6158] mt-1 leading-relaxed">
                  Map your project notes into 5-gate verified skills, close your #1 gap with starter
                  code, practice rubric-graded interviews, and export a proof-backed PDF resume.
                </p>
              </div>

              <form onSubmit={handleCustomStudentEnter} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="role-student-name"
                      className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]"
                    >
                      YOUR NAME
                    </label>
                    <input
                      id="role-student-name"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full px-3 py-2 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] text-xs font-medium text-[#0D241C]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="role-student-track"
                      className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158]"
                    >
                      TARGET ROLE
                    </label>
                    <select
                      id="role-student-track"
                      value={targetTrack}
                      onChange={(e) => setTargetTrack(e.target.value)}
                      className="w-full px-3 py-2 rounded-[2px] border border-[#0D241C] bg-[#FAFBF8] text-xs font-medium text-[#0D241C]"
                    >
                      {TRACK_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-lime w-full py-2.5 px-4 text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  Enter Student Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* 1-Click Illustrative Sample Workspaces */}
            <div className="pt-4 border-t border-[#CBD7D0] space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#4A6158] flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> OR LAUNCH 1-CLICK ILLUSTRATIVE SAMPLE TRACK
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DEMO_PERSONA_LIST.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSampleEnter(p.id, p.label)}
                    className="text-left p-2.5 rounded-[2px] border border-[#CBD7D0] hover:border-[#0D241C] hover:bg-[#EFF5EE] transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-[#0D241C] truncate">{p.label}</div>
                    <div className="font-mono text-[9px] text-[#4A6158] mt-0.5">{p.badge}</div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ROLE 2: MENTOR / RECRUITER / JUDGE REVIEWER */}
          <section className="md:col-span-5 bg-[#0A221A] text-white border-[1.5px] border-[#0D241C] rounded-[3px] shadow-[3px_4px_0_#0D241C] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-[#C6F832] text-[#0D241C]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  ROLE 02 · REVIEWER / JUDGE
                </span>
                <span className="font-mono text-[10px] text-[#B8CBC3]">AUDIT MODE</span>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Sign in as Mentor / Judge
                </h2>
                <p className="text-xs text-[#D4E2DC] mt-1.5 leading-relaxed">
                  Jump directly into the <strong>CareerProof Evidence Lab</strong> to verify
                  candidate project notes or inspect any live public GitHub repository through our
                  5-Gate Neuro-Symbolic Verifier.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#E6EFEA] pt-1">
                <li className="flex items-start gap-2">
                  <UserCheck className="h-3.5 w-3.5 text-[#C6F832] shrink-0 mt-0.5" />
                  <span>Test negative controls (&ldquo;plan to add tests&rdquo;) &amp; Guardrail Audit</span>
                </li>
                <li className="flex items-start gap-2">
                  <UserCheck className="h-3.5 w-3.5 text-[#C6F832] shrink-0 mt-0.5" />
                  <span>Watch live before/after Proof Loop &amp; starter code generation</span>
                </li>
                <li className="flex items-start gap-2">
                  <UserCheck className="h-3.5 w-3.5 text-[#C6F832] shrink-0 mt-0.5" />
                  <span>Switch back to Student Workspace anytime from the left rail</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleReviewerEnter}
              className="w-full py-2.5 px-4 rounded-[2px] bg-[#C6F832] hover:bg-[#D5FB61] text-[#0D241C] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              Enter Evidence Lab (Reviewer)
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>
        </div>

        <p className="text-center font-mono text-[10px] text-[#4A6158]">
          NO PASSWORD REQUIRED FOR EVALUATION · SESSION STORED LOCALLY · SWITCH ROLES ANYTIME
        </p>
      </div>
    </div>
  );
}
