"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Loader2, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { CareerPathOption, ExperienceLevel, LearningRoadmap, ProjectBlueprint, SkillGapReport, StudentProfile } from "@/types/career";
import { DEMO_PERSONA_LIST } from "@/lib/demo-personas";
import { cn } from "@/lib/cn";

const INTEREST_PRESETS = ["Generative AI & LLMs", "Applied Science & Research", "Artificial Intelligence", "ML Systems & Scale", "Web Products", "Data & Analytics", "Cloud & DevOps"];
const SKILL_SUGGESTIONS = ["Python", "PyTorch", "LLMs & RAG", "Fine-Tuning (LoRA/DPO)", "LLM Evals & A/B Testing", "AWS Bedrock / SageMaker", "Algorithms & DSA", "SQL", "Machine Learning", "Docker", "React", "TypeScript", "Git"];
const ROLE_OPTIONS = ["Amazon Applied Scientist (GenAI)", "GenAI & LLM Engineer", "AI/ML Engineer", "Full Stack Developer", "Data Scientist", "Backend Engineer"];

export default function OnboardingPage() {
  const router = useRouter();
  const { state, aiFetch, updateProfile, setCareerAndSkillGap, setRoadmap, setProjects, switchDemoPersona, toast } = useWorkspace();
  const [form, setForm] = useState<StudentProfile>(state.profile);
  const [newSkill, setNewSkill] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState(3);
  const [resumeInput, setResumeInput] = useState(state.profile.bioOrResume || "");
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState("");

  React.useEffect(() => {
    setForm(state.profile);
    setResumeInput(state.profile.bioOrResume || "");
  }, [state.workspaceId, state.profile]);

  const addSkill = (name: string, level = newSkillLevel) => {
    const clean = name.trim();
    if (!clean || form.currentSkills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return;
    setForm((prev) => ({ ...prev, currentSkills: [...prev.currentSkills, { name: clean, level }] }));
    setNewSkill("");
  };

  const handleExtractResume = async () => {
    if (resumeInput.trim().length < 15) return toast("Paste a short bio or resume snippet first.", "warning");
    setParsing(true);
    try {
      const res = await aiFetch<{ data: { name?: string; education: string; yearOfStudy: string; experienceLevel: ExperienceLevel; interests: string[]; currentSkills: { name: string; level: number }[]; suggestedGoal: string; summary: string } }>("/api/ai/parse-profile", { rawText: resumeInput });
      const d = res.data;
      setForm((prev) => ({ ...prev, name: d.name || prev.name || "Student", education: d.education || prev.education, yearOfStudy: d.yearOfStudy || prev.yearOfStudy, experienceLevel: d.experienceLevel || prev.experienceLevel, interests: d.interests.length ? d.interests : prev.interests, currentSkills: d.currentSkills.length ? d.currentSkills : prev.currentSkills, careerGoal: prev.isUndecided ? d.suggestedGoal : prev.careerGoal || d.suggestedGoal, bioOrResume: resumeInput }));
      toast(d.summary || "Extracted skills with AI!", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not parse text", "warning");
    } finally {
      setParsing(false);
    }
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast("Please enter your name.", "warning");
    if (!form.currentSkills.length) return toast("Add at least one current skill.", "warning");
    setGenerating(true);
    try {
      const cleanProfile: StudentProfile = { ...form, bioOrResume: resumeInput, updatedAt: new Date().toISOString() };
      updateProfile(cleanProfile);
      setGenStep("1/3 · Mapping career paths & skill gaps...");
      const careerRes = await aiFetch<{ careerPaths: CareerPathOption[]; skillGap: SkillGapReport }>("/api/ai/analyze-career", { profile: cleanProfile, existingVerified: {} });
      setCareerAndSkillGap(careerRes.careerPaths, careerRes.skillGap, `Generated career analysis for ${careerRes.skillGap.targetRole}`);
      setGenStep("2/3 · Building adaptive roadmap...");
      const roadmapRes = await aiFetch<{ roadmap: LearningRoadmap }>("/api/ai/roadmap", { profile: { ...cleanProfile, careerGoal: careerRes.skillGap.targetRole }, skillGap: careerRes.skillGap, hoursPerWeek: cleanProfile.hoursPerWeek, targetWeeks: cleanProfile.targetWeeks, completedTaskTitles: [], weakTopics: [] });
      setRoadmap(roadmapRes.roadmap);
      setGenStep("3/3 · Designing portfolio projects...");
      const projRes = await aiFetch<{ projects: ProjectBlueprint[] }>("/api/ai/projects", { profile: { ...cleanProfile, careerGoal: careerRes.skillGap.targetRole }, skillGap: careerRes.skillGap, count: 2 });
      setProjects(projRes.projects, false);
      toast("Full personalized career blueprint generated!", "success");
      router.push(cleanProfile.isUndecided ? "/explore" : "/");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to generate plan", "warning");
    } finally {
      setGenerating(false);
      setGenStep("");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Step 1 · Student Context &amp; AI Extraction</span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Smart Onboarding &amp; Profile Studio</h1>
      </div>

      <div className="card-surface rounded-2xl p-4 sm:p-5 bg-[#FAF9F5]">
        <div className="text-xs font-semibold text-stone-700 mb-2.5 flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-blue-600" /> 1-Click Career Tracks (incl. Amazon Applied Scientist):</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {DEMO_PERSONA_LIST.map((p) => (
            <button key={p.id} type="button" onClick={() => switchDemoPersona(p.id)} className={cn("text-left p-3 rounded-xl border", state.personaId === p.id ? "bg-white border-blue-400" : "bg-white/70 border-stone-200")}>
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-stone-900">{p.label}</span><span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">{p.badge}</span></div>
              <p className="text-[11px] text-stone-500 mt-1">{p.summary}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="card-surface rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><FileText className="h-4 w-4" /></div>
            <div><h2 className="text-sm font-bold text-stone-900">AI Resume / GitHub Bio Auto-Fill</h2><p className="text-xs text-stone-500">Paste bio or resume text to extract skills &amp; level automatically.</p></div>
          </div>
          <button type="button" disabled={parsing} onClick={handleExtractResume} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-60">
            {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />} {parsing ? "Extracting..." : "Extract with AI"}
          </button>
        </div>
        <textarea rows={3} value={resumeInput} onChange={(e) => setResumeInput(e.target.value)} placeholder="Paste bio or resume text..." className="w-full rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-sm" />
      </div>

      <form onSubmit={handleLaunch} className="space-y-6">
        <div className="card-surface rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div><label className="block text-xs font-semibold text-stone-700 mb-1">Student Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm" /></div>
            <div><label className="block text-xs font-semibold text-stone-700 mb-1">Degree</label><input value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm" /></div>
            <div><label className="block text-xs font-semibold text-stone-700 mb-1">Year</label><select value={form.yearOfStudy} onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"><option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>Final Year</option><option>Fresh Graduate</option></select></div>
            <div><label className="block text-xs font-semibold text-stone-700 mb-1">Level</label><select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })} className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"><option value="Beginner">Beginner</option><option value="Intermediate">Intermediate</option><option value="Advanced">Advanced</option></select></div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-stone-100">
            <div className="space-y-2">
              <div className="flex gap-2">
                <button type="button" onClick={() => setForm({ ...form, isUndecided: true })} className={cn("px-3 py-2 rounded-xl text-xs font-semibold border", form.isUndecided ? "bg-stone-900 text-white" : "bg-white text-stone-600")}>Not sure yet</button>
                <button type="button" onClick={() => setForm({ ...form, isUndecided: false })} className={cn("px-3 py-2 rounded-xl text-xs font-semibold border", !form.isUndecided ? "bg-stone-900 text-white" : "bg-white text-stone-600")}>Target Role</button>
              </div>
              {!form.isUndecided && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ROLE_OPTIONS.map((r) => <button key={r} type="button" onClick={() => setForm({ ...form, careerGoal: r })} className={cn("px-2.5 py-1 rounded-full text-xs border", form.careerGoal === r ? "bg-blue-50 border-blue-300 text-blue-700 font-semibold" : "bg-stone-50 border-stone-200 text-stone-600")}>{r}</button>)}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                <div className="flex justify-between text-xs font-semibold"><span>Hours/Wk</span><span className="font-mono text-blue-700">{form.hoursPerWeek}h</span></div>
                <input type="range" min={4} max={30} value={form.hoursPerWeek} onChange={(e) => setForm({ ...form, hoursPerWeek: Number(e.target.value) })} className="w-full mt-2 accent-blue-600" />
              </div>
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
                <div className="flex justify-between text-xs font-semibold"><span>Timeline</span><span className="font-mono text-blue-700">{form.targetWeeks}w</span></div>
                <input type="range" min={4} max={24} step={2} value={form.targetWeeks} onChange={(e) => setForm({ ...form, targetWeeks: Number(e.target.value) })} className="w-full mt-2 accent-blue-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-surface rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-stone-900">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {INTEREST_PRESETS.map((tag) => (
                <button key={tag} type="button" onClick={() => setForm((p) => ({ ...p, interests: p.interests.includes(tag) ? p.interests.filter((i) => i !== tag) : [...p.interests, tag] }))} className={cn("px-3 py-1.5 rounded-full text-xs font-medium border", form.interests.includes(tag) ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-700 border-stone-200")}>{tag}</button>
              ))}
            </div>
          </div>

          <div className="card-surface rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-stone-900">Current Skills (1–5)</h2>
            <div className="flex flex-wrap gap-1.5">
              {SKILL_SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => addSkill(s, 3)} className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-blue-50 text-[11px] font-medium">+ {s}</button>)}
            </div>
            <div className="flex gap-2">
              <input value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="Add skill..." className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-xs" />
              <select value={newSkillLevel} onChange={(e) => setNewSkillLevel(Number(e.target.value))} className="px-2 py-2 rounded-xl border border-stone-200 text-xs bg-white"><option value={1}>1/5</option><option value={2}>2/5</option><option value={3}>3/5</option><option value={4}>4/5</option><option value={5}>5/5</option></select>
              <button type="button" onClick={() => addSkill(newSkill, newSkillLevel)} className="px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold"><Plus className="h-3.5 w-3.5" /></button>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {form.currentSkills.map((sk, idx) => (
                <div key={sk.name} className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                  <span className="font-semibold">{sk.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">{sk.level}/5</span>
                    <button type="button" onClick={() => setForm((p) => ({ ...p, currentSkills: p.currentSkills.filter((_, i) => i !== idx) }))} className="text-stone-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl bg-stone-900 text-white p-5">
          <div><div className="text-sm font-bold">Generate Full AI Career Blueprint</div><p className="text-xs text-stone-300">{genStep || "Builds Career Paths, Skill Gap Matrix, Adaptive Roadmap & Portfolio Projects."}</p></div>
          <button type="submit" disabled={generating} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold disabled:opacity-60">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} {generating ? "Architecting..." : "Launch Career Plan"}
          </button>
        </div>
      </form>
    </div>
  );
}
