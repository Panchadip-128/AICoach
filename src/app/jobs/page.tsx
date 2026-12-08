"use client";

import React, { useState } from "react";
import { CheckCircle2, CircleDashed, Crosshair, Loader2, PlusCircle, Quote, XCircle } from "lucide-react";
import { useWorkspace } from "@/context/WorkspaceContext";
import type { JobMatchResult } from "@/lib/jobmatch";
import { cn } from "@/lib/cn";

const SAMPLES = [
  {
    label: "Applied Scientist (GenAI & ML Research)",
    role: "Applied Scientist (GenAI & ML Research)",
    text: "Applied Scientist — Generative AI & Foundation Models\nBasic Qualifications:\n- Strong Python, PyTorch, Deep Learning, and Transformers\n- Experience building LLMs, RAG, Vector Search (FAISS/OpenSearch), and Information Retrieval\n- Fine-tuning & post-training (LoRA, QLoRA, SFT, DPO, RLHF)\n- Rigorous LLM evaluation harness, hallucination/faithfulness metrics, and A/B Testing & Statistics\n- Strong Algorithms & Data Structures (production coding bar) and Git\nPreferred Qualifications:\n- Distributed Training (FSDP/DeepSpeed), vLLM or TensorRT inference optimization\n- Managed cloud ML serving (AWS Bedrock / SageMaker)\n- Peer-reviewed publications (NeurIPS, ICML, ACL, EMNLP, KDD)",
  },
  {
    label: "GenAI / LLM Engineer",
    role: "GenAI & LLM Engineer",
    text: "Generative AI / LLM Engineer\nRequirements:\n- Python, FastAPI REST APIs, and Docker\n- LLMs, RAG, Agentic AI & Tool Calling, and Vector Search (FAISS)\n- Automated LLM Evals, Guardrails, and pytest unit testing\n- Git and CI/CD\nNice to have:\n- Fine-tuning (LoRA/DPO), vLLM serving, AWS Bedrock",
  },
  { label: "ML Engineer Intern", role: "AI/ML Engineer", text: "Machine Learning Engineer Intern\nRequirements:\n- Strong Python, Pandas, NumPy\n- Machine learning fundamentals and statistics\n- scikit-learn and PyTorch\n- SQL and Git\n- Deploy with FastAPI and Docker\nNice to have:\n- MLflow, LLMs and RAG, AWS" },
  { label: "Full Stack Intern", role: "Full Stack Developer", text: "Full Stack Developer Intern\nRequirements:\n- JavaScript, TypeScript, HTML and CSS\n- React and Next.js\n- Node.js REST APIs\n- PostgreSQL and SQL\n- Git and Jest unit testing\nPreferred:\n- Docker and CI/CD, AWS" },
];

export default function JobsPage() {
  const { state, aiFetch, addSkillGapsToRoadmap, toast } = useWorkspace();
  const [jd, setJd] = useState("");
  const [role, setRole] = useState(state.skillGap?.targetRole || state.profile.careerGoal || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ analysis: JobMatchResult; narrative: { verdict: string; pitch: string; interviewQuestions: string[] } } | null>(null);
  const [injected, setInjected] = useState(false);

  const analyze = async () => {
    setLoading(true);
    setInjected(false);
    try {
      const merged = new Map<string, { name: string; level: number; verified: boolean }>();
      for (const s of state.profile.currentSkills) merged.set(s.name.toLowerCase(), { name: s.name, level: s.level, verified: false });
      for (const s of state.skillGap?.skills ?? []) merged.set(s.name.toLowerCase(), { name: s.name, level: s.verifiedLevel ?? s.selfLevel, verified: s.verifiedLevel !== null });
      const res = await aiFetch<{ analysis: JobMatchResult; narrative: { verdict: string; pitch: string; interviewQuestions: string[] } }>("/api/ai/job-match", { jd, role: role || "Software Engineer", skills: Array.from(merged.values()), projects: state.projects.map((p) => ({ title: p.title, techStack: p.techStack, resumeBullets: p.resumeBullets })), hoursPerWeek: state.profile.hoursPerWeek });
      setResult(res);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed", "warning");
    } finally {
      setLoading(false);
    }
  };

  const a = result?.analysis;
  const gapNames = a ? [...a.missing, ...a.partial] : [];

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">Real-World Targeting</span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 mt-1">Job Match &amp; ATS Analyzer</h1>
      </div>

      <section className="card-surface rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-semibold text-stone-500">Samples:</span>
          {SAMPLES.map((s) => <button key={s.label} type="button" onClick={() => { setJd(s.text); setRole(s.role); setResult(null); }} className="px-3 py-1 rounded-full border border-stone-200 bg-white text-xs font-medium hover:border-blue-300">{s.label}</button>)}
        </div>
        <textarea rows={7} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste a real job description..." className="w-full rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-xs font-mono" />
        <div className="flex flex-col sm:flex-row justify-between gap-2">
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role title..." className="px-3 py-2 rounded-xl border border-stone-200 text-sm sm:w-64" />
          <button type="button" disabled={loading || jd.trim().length < 40} onClick={analyze} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold disabled:opacity-50">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />} Analyze My Fit
          </button>
        </div>
      </section>

      {a && result && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 card-surface rounded-2xl p-6 text-center space-y-1">
              <div className="text-xs font-semibold uppercase text-stone-500">Overall Fit</div>
              <div className="font-mono text-5xl font-bold text-blue-600">{a.matchPercent}%</div>
              <div className="text-xs text-stone-500">Required coverage: {a.requiredCoverage}% · ~{a.weeksToClose} wk to close</div>
            </div>
            <div className="lg:col-span-8 card-surface rounded-2xl p-6 space-y-3">
              <p className="text-sm text-stone-800">{result.narrative.verdict}</p>
              <div className="rounded-xl bg-[#F8F8F5] border border-stone-200 p-3 text-xs"><Quote className="h-3 w-3 inline mr-1" /> {result.narrative.pitch}</div>
            </div>
          </section>

          <section className="card-surface rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold">Skill Breakdown</h2>
              <button type="button" disabled={injected || !gapNames.length} onClick={() => { addSkillGapsToRoadmap(gapNames, role); setInjected(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-50">
                <PlusCircle className="h-3.5 w-3.5" /> {injected ? "Added to Roadmap" : `Inject ${gapNames.length} Gaps into Roadmap`}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {a.skills.map((s) => (
                <div key={s.name} className={cn("flex items-center justify-between rounded-xl border px-3 py-2 text-xs", s.status === "strong" ? "bg-emerald-50/50 border-emerald-200" : s.status === "partial" ? "bg-amber-50/50 border-amber-200" : "bg-rose-50/40 border-rose-200")}>
                  <span className="flex items-center gap-2 font-semibold">{s.status === "strong" ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : s.status === "partial" ? <CircleDashed className="h-4 w-4 text-amber-600" /> : <XCircle className="h-4 w-4 text-rose-600" />} {s.name} <span className="font-normal text-stone-500">({s.importance})</span></span>
                  <span className="font-mono text-stone-600">{s.status === "missing" ? "Missing" : `Lvl ${s.userLevel}/5`}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
