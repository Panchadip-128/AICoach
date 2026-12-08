import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type {
  AssessmentQuestion,
  CareerPathOption,
  InterviewMode,
  InterviewTurn,
  LearningRoadmap,
  ProjectBlueprint,
  SkillGapReport,
  StudentProfile,
  StudyGuideResponse,
} from "@/types/career";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const MODEL_CHAIN = Array.from(
  new Set([DEFAULT_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"])
);

export interface AiExecutionMeta {
  provider: "gemini" | "fallback";
  model: string;
  note?: string;
}

export function resolveApiKey(headerKey?: string | null): string | null {
  const candidate = (headerKey || process.env.GEMINI_API_KEY || "").trim();
  return candidate.length > 10 ? candidate : null;
}

function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Could not parse valid JSON from Gemini output");
  }
}

export async function generateStructured<T>(params: {
  apiKey: string | null;
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  fallback: () => T;
}): Promise<{ data: T; meta: AiExecutionMeta }> {
  if (!params.apiKey) {
    return {
      data: params.fallback(),
      meta: { provider: "fallback", model: "deterministic-career-engine" },
    };
  }

  const ai = new GoogleGenAI({ apiKey: params.apiKey, httpOptions: { timeout: 20000 } });
  for (const model of MODEL_CHAIN) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.userPrompt,
        config: {
          systemInstruction: `${params.systemPrompt}\n\nCRITICAL: Return ONLY valid JSON matching the exact requested keys and types.`,
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });
      const text = response.text;
      if (!text) throw new Error("Empty Gemini response");
      const validated = params.schema.parse(extractJsonObject(text));
      return { data: validated, meta: { provider: "gemini", model } };
    } catch (err) {
      const msg = String((err as Error)?.message ?? err);
      if (!/404|NOT_FOUND|503|504|UNAVAILABLE|DEADLINE_EXCEEDED|overloaded|high demand|429|timeout|abort/i.test(msg)) {
        break;
      }
    }
  }
  return {
    data: params.fallback(),
    meta: { provider: "fallback", model: "deterministic-career-engine" },
  };
}

const ExtractedProfileSchema = z.object({
  name: z.string().optional(),
  education: z.string(),
  yearOfStudy: z.string(),
  experienceLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),
  interests: z.array(z.string()).min(1).max(6),
  currentSkills: z.array(z.object({ name: z.string(), level: z.number().min(1).max(5) })).min(1).max(10),
  suggestedGoal: z.string(),
  summary: z.string(),
});

export async function parseResumeOrBio(rawText: string, apiKey: string | null) {
  return generateStructured({
    apiKey,
    schema: ExtractedProfileSchema,
    systemPrompt: "You extract structured student profiles from resumes or GitHub bios.",
    userPrompt: `Extract JSON {name?, education, yearOfStudy, experienceLevel, interests, currentSkills:[{name,level}], suggestedGoal, summary} from:\n"""\n${rawText.slice(0, 4000)}\n"""`,
    fallback: () => {
      const lower = rawText.toLowerCase();
      const skills: { name: string; level: number }[] = [];
      for (const [k, label, lvl] of [
        ["python", "Python", 3],
        ["pytorch", "PyTorch", 4],
        ["llm", "LLMs & RAG", 4],
        ["rag", "LLMs & RAG", 4],
        ["lora", "Fine-Tuning & Alignment", 3],
        ["dpo", "Fine-Tuning & Alignment", 3],
        ["bedrock", "AWS Bedrock & SageMaker", 3],
        ["sagemaker", "AWS Bedrock & SageMaker", 3],
        ["javascript", "JavaScript", 3],
        ["react", "React", 3],
        ["html", "HTML", 4],
        ["css", "CSS", 4],
        ["sql", "SQL", 3],
        ["math", "Basic Mathematics", 3],
        ["git", "Git", 3],
      ] as [string, string, number][]) {
        if (lower.includes(k) && !skills.some((s) => s.name === label)) skills.push({ name: label, level: lvl });
      }
      if (!skills.length) skills.push({ name: "Python", level: 2 }, { name: "Problem Solving", level: 3 });
      const isGenAiAs = /\b(applied scientist|research scientist|llm|rag|lora|dpo|rlhf|genai|generative ai|transformer|bedrock|sagemaker|vllm)\b/i.test(lower);
      const isAi = isGenAiAs || /\b(ai|ml|data)\b|artificial|intelligence|python/i.test(lower);
      return {
        education: isGenAiAs ? "M.Tech / MS Computer Science" : "B.Tech Computer Science",
        yearOfStudy: isGenAiAs ? "Final Year" : "3rd Year",
        experienceLevel: skills.length >= 4 ? "Intermediate" : "Beginner",
        interests: isGenAiAs
          ? ["Generative AI & LLMs", "Applied Science & Research", "ML Systems & Scale"]
          : isAi
          ? ["Artificial Intelligence", "Problem Solving"]
          : ["Web Products", "Software Engineering"],
        currentSkills: skills,
        suggestedGoal: isGenAiAs ? "Applied Scientist (GenAI & ML Research)" : isAi ? "AI/ML Engineer" : "Full Stack Developer",
        summary: `Extracted ${skills.length} technical skills from your background.`,
      };
    },
  });
}

const CareerDiscoverySchema = z.object({
  careerPaths: z.array(
    z.object({
      id: z.string(),
      role: z.string(),
      tagline: z.string(),
      matchScore: z.number().min(50).max(99),
      demandSignal: z.enum(["High Growth", "Very High", "Steady"]),
      avgEntryRange: z.string(),
      whyItFits: z.string(),
      dayInLife: z.string(),
      transferableSkills: z.array(z.string()),
      skillsToDevelop: z.array(z.string()),
      coreCompetencies: z.array(z.object({ name: z.string(), targetLevel: z.number().min(1).max(5) })),
      firstAction: z.string(),
      starterProjectIdea: z.string(),
      estimatedWeeks: z.number().min(4).max(36),
    })
  ).min(2).max(4),
  skillGap: z.object({
    targetRole: z.string(),
    summary: z.string(),
    existingStrengths: z.array(z.string()),
    criticalGaps: z.array(z.string()),
    recommendedNextStep: z.string(),
    skills: z.array(
      z.object({
        name: z.string(),
        category: z.string(),
        selfLevel: z.number().min(0).max(5),
        verifiedLevel: z.number().min(0).max(5).nullable(),
        targetLevel: z.number().min(1).max(5),
        status: z.enum(["strong", "needs_verification", "gap"]),
        priority: z.enum(["high", "medium", "low"]),
        rationale: z.string(),
      })
    ),
  }),
});

export async function generateCareerAnalysis(
  profile: StudentProfile,
  existingVerified: Record<string, number>,
  apiKey: string | null
) {
  const targetRoleText = profile.isUndecided ? "Undecided (recommend top 3 paths)" : profile.careerGoal;
  const result = await generateStructured({
    apiKey,
    schema: CareerDiscoverySchema,
    systemPrompt: "You are PathForge AI, an elite tech career architect for college students.",
    userPrompt: `Produce JSON {careerPaths (3 options), skillGap (6 skills for primary role)} for:
Education: ${profile.education} (${profile.yearOfStudy}), Level: ${profile.experienceLevel}
Interests: ${profile.interests.join(", ")}
Skills: ${profile.currentSkills.map((s) => `${s.name} (${s.level}/5)`).join(", ")}
Verified: ${JSON.stringify(existingVerified)}
Goal: ${targetRoleText}, Budget: ${profile.hoursPerWeek}h/wk x ${profile.targetWeeks}w.`,
    fallback: () => {
      const isGenAiAs = /\b(applied scientist|research scientist|genai|generative ai|llm|rag)\b/i.test(
        profile.isUndecided ? profile.interests.join(" ") : profile.careerGoal
      );
      const isMl =
        isGenAiAs ||
        (profile.isUndecided
          ? profile.interests.some((i) => /\b(ai|ml|data|math)\b|artificial|intelligence/i.test(i))
          : /\b(ai|ml|data)\b|artificial|machine/i.test(profile.careerGoal));
      const role = profile.isUndecided
        ? isGenAiAs
          ? "Applied Scientist (GenAI & ML Research)"
          : isMl
          ? "AI/ML Engineer"
          : "Full Stack Developer"
        : profile.careerGoal || "Full Stack Developer";
      const skills = isGenAiAs
        ? [
            { name: "PyTorch & DL Research", category: "Science Core", selfLevel: 3, verifiedLevel: existingVerified["PyTorch & DL Research"] ?? null, targetLevel: 5, status: "needs_verification" as const, priority: "high" as const, rationale: "Transformer architectures, loss design, and controlled ablations." },
            { name: "LLMs, RAG & Agentic Systems", category: "GenAI Core", selfLevel: 3, verifiedLevel: null, targetLevel: 5, status: "gap" as const, priority: "high" as const, rationale: "Hybrid retrieval, reranking, and citation-grounded generation." },
            { name: "Fine-Tuning & Alignment (LoRA/DPO)", category: "GenAI Core", selfLevel: 2, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "QLoRA SFT, DPO/RLHF preference alignment, and quantization." },
            { name: "Offline Evals & A/B Science", category: "Evaluation", selfLevel: 1, verifiedLevel: null, targetLevel: 5, status: "gap" as const, priority: "high" as const, rationale: "Golden eval harnesses, faithfulness metrics, and online A/B statistics." },
            { name: "ML Systems & Low-Latency Serving", category: "ML Systems", selfLevel: 1, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "vLLM, cloud inference serving, and p95/p99 latency SLOs." },
            { name: "Algorithms & DSA (Production Bar)", category: "Coding Bar", selfLevel: 2, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Applied Scientists must clear a production-grade algorithmic coding round." },
          ]
        : isMl
        ? [
            { name: "Python", category: "Programming", selfLevel: 3, verifiedLevel: existingVerified["Python"] ?? null, targetLevel: 5, status: "needs_verification" as const, priority: "medium" as const, rationale: "Core ML language." },
            { name: "Math & Statistics", category: "Foundations", selfLevel: 2, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Loss functions & metrics." },
            { name: "Data Analysis (Pandas)", category: "Data", selfLevel: 1, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Cleaning & EDA." },
            { name: "Machine Learning", category: "Core ML", selfLevel: 1, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Cross-validation & models." },
            { name: "Deep Learning (PyTorch)", category: "Core ML", selfLevel: 1, verifiedLevel: null, targetLevel: 3, status: "gap" as const, priority: "medium" as const, rationale: "Neural architectures." },
            { name: "ML Deployment & APIs", category: "Engineering", selfLevel: 1, verifiedLevel: null, targetLevel: 3, status: "gap" as const, priority: "high" as const, rationale: "FastAPI & Docker serving." },
          ]
        : [
            { name: "HTML/CSS/JS", category: "Frontend", selfLevel: 3, verifiedLevel: null, targetLevel: 4, status: "needs_verification" as const, priority: "medium" as const, rationale: "Web fundamentals." },
            { name: "React", category: "Frontend", selfLevel: 1, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Modern UI architecture." },
            { name: "TypeScript", category: "Language", selfLevel: 1, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "medium" as const, rationale: "Type-safe full-stack code." },
            { name: "Backend APIs", category: "Backend", selfLevel: 0, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "REST & auth." },
            { name: "Databases & SQL", category: "Data", selfLevel: 0, verifiedLevel: null, targetLevel: 4, status: "gap" as const, priority: "high" as const, rationale: "Schema & joins." },
            { name: "Git & Deployment", category: "Workflow", selfLevel: 1, verifiedLevel: null, targetLevel: 3, status: "gap" as const, priority: "medium" as const, rationale: "PRs & Vercel hosting." },
          ];
      const adjacentCatalog = [
        {
          role: "Applied Scientist (GenAI & ML Research)",
          tagline: "Deep learning research, LLM post-training, eval science, and production ML systems.",
          matchScore: 93,
          demandSignal: "High Growth" as const,
          avgEntryRange: "₹35–65 LPA / $175–260k",
          whyItFits: "Combines rigorous research ablations, GenAI/RAG depth, and production engineering.",
          dayInLife: "Align LLMs with QLoRA/DPO, run faithfulness & A/B experiments, and ship low-latency vLLM/cloud inference services.",
          skillsToDevelop: ["Offline Evals & A/B Science", "Fine-Tuning (LoRA/DPO)", "vLLM & Low-Latency Serving", "Algorithms & DSA"],
          starterProjectIdea: "GroundEval — Production RAG + Automated Hallucination Eval Harness",
          estimatedWeeks: 12,
        },
        {
          role: "GenAI & LLM Engineer",
          tagline: "Production RAG pipelines, agentic tool-calling workflows, guardrails, and fast inference.",
          matchScore: 91,
          demandSignal: "High Growth" as const,
          avgEntryRange: "₹24–45 LPA / $155–220k",
          whyItFits: "High leverage turning foundation models into citation-grounded, evaluated production systems.",
          dayInLife: "Build hybrid BM25+vector retrievers, structured agents, CI eval harnesses, and FastAPI/vLLM servers.",
          skillsToDevelop: ["LLMs & Hybrid RAG", "Automated LLM Evals", "Agentic Tool Calling", "vLLM & Docker Serving"],
          starterProjectIdea: "Citation-Verified Multi-Tool RAG Copilot with Recall@5 CI Evals",
          estimatedWeeks: 10,
        },
        {
          role: "AI/ML Engineer",
          tagline: "Production machine learning systems, model serving, and inference pipelines.",
          matchScore: 89,
          demandSignal: "High Growth" as const,
          avgEntryRange: "₹10–18 LPA",
          whyItFits: "Strong Python, math, and model-engineering overlap.",
          dayInLife: "Train, evaluate, containerize, and monitor ML services in production.",
          skillsToDevelop: ["Deep Learning (PyTorch)", "ML Deployment & APIs", "Docker & CI/CD", "Model Evaluation"],
          starterProjectIdea: "Containerized FastAPI ML Inference Service",
          estimatedWeeks: 12,
        },
        {
          role: "Data Scientist",
          tagline: "Statistical modeling, experimentation, and decision analytics.",
          matchScore: 87,
          demandSignal: "Very High" as const,
          avgEntryRange: "₹9–16 LPA",
          whyItFits: "75%+ transferable Python and analytical foundation.",
          dayInLife: "Design experiments, build predictive models, and communicate insights.",
          skillsToDevelop: ["SQL & Window Functions", "Applied Statistics", "A/B Experimentation", "Data Storytelling"],
          starterProjectIdea: "End-to-End Churn & Experimentation Notebook",
          estimatedWeeks: 10,
        },
        {
          role: "Backend Engineer",
          tagline: "Resilient APIs, relational data modeling, automated testing, and cloud ops.",
          matchScore: 84,
          demandSignal: "Very High" as const,
          avgEntryRange: "₹8–16 LPA",
          whyItFits: "Transfers directly into scalable service architecture and databases.",
          dayInLife: "Design REST APIs, optimize SQL queries, write tests, and ship containers.",
          skillsToDevelop: ["REST API Architecture", "SQL & Indexing", "Automated Testing", "Docker & Cloud Ops"],
          starterProjectIdea: "Tested & Containerized REST Service with /health",
          estimatedWeeks: 10,
        },
        {
          role: "Full Stack Developer",
          tagline: "End-to-end product engineering across React, TypeScript, APIs, and databases.",
          matchScore: 85,
          demandSignal: "Very High" as const,
          avgEntryRange: "₹8–15 LPA",
          whyItFits: "High product leverage combining UI craft with backend ownership.",
          dayInLife: "Ship full-stack features from UI components to database migrations.",
          skillsToDevelop: ["React & Next.js", "TypeScript", "Backend APIs", "Databases & SQL"],
          starterProjectIdea: "Full-Stack SaaS Workspace with Auth & Persistence",
          estimatedWeeks: 11,
        },
        {
          role: "Frontend Engineer",
          tagline: "High-craft interactive interfaces, accessibility, and web performance.",
          matchScore: 82,
          demandSignal: "High Growth" as const,
          avgEntryRange: "₹7–14 LPA",
          whyItFits: "Direct path for visual product builders focused on UX speed.",
          dayInLife: "Architect reusable design systems, state flows, and fast web apps.",
          skillsToDevelop: ["React & State Architecture", "TypeScript", "Accessibility & Testing", "Web Performance"],
          starterProjectIdea: "Accessible Design System & Interactive Analytics UI",
          estimatedWeeks: 9,
        },
      ];

      const primaryLower = role.trim().toLowerCase();
      const orderedAdjacent = (isMl
        ? adjacentCatalog
        : [...adjacentCatalog.slice(2), ...adjacentCatalog.slice(0, 2)]
      )
        .filter((item) => item.role.toLowerCase() !== primaryLower)
        .slice(0, 2);

      return {
        careerPaths: [
          {
            id: "p1",
            role,
            tagline: `High-impact ${role} track.`,
            matchScore: 94,
            demandSignal: "High Growth" as const,
            avgEntryRange: "₹10–18 LPA",
            whyItFits: "Aligned with your skills and interests.",
            dayInLife: "Build, test, and ship production software.",
            transferableSkills: profile.currentSkills.map((s) => s.name).slice(0, 3),
            skillsToDevelop: skills.filter((s) => s.status === "gap").map((s) => s.name),
            coreCompetencies: skills.map((s) => ({ name: s.name, targetLevel: s.targetLevel })),
            firstAction: "Verify your strongest skill and launch Week 1.",
            starterProjectIdea: `${role} Portfolio Capstone`,
            estimatedWeeks: profile.targetWeeks || 12,
          },
          ...orderedAdjacent.map((adj, idx) => ({
            id: `p${idx + 2}`,
            role: adj.role,
            tagline: adj.tagline,
            matchScore: adj.matchScore,
            demandSignal: adj.demandSignal,
            avgEntryRange: adj.avgEntryRange,
            whyItFits: adj.whyItFits,
            dayInLife: adj.dayInLife,
            transferableSkills: profile.currentSkills.map((s) => s.name).slice(0, 2),
            skillsToDevelop: adj.skillsToDevelop,
            coreCompetencies: adj.skillsToDevelop.map((name) => ({ name, targetLevel: 4 })),
            firstAction: "Compare side-by-side before locking in.",
            starterProjectIdea: adj.starterProjectIdea,
            estimatedWeeks: adj.estimatedWeeks,
          })),
        ],
        skillGap: {
          targetRole: role,
          summary: `Tailored diagnosis for ${role} based on your current profile.`,
          existingStrengths: skills.filter((s) => s.status !== "gap").map((s) => s.name),
          criticalGaps: skills.filter((s) => s.status === "gap").map((s) => s.name),
          recommendedNextStep: "Verify your skills with a 5-question diagnostic, then execute your roadmap.",
          skills,
        },
      };
    },
  });
  return {
    careerPaths: result.data.careerPaths as CareerPathOption[],
    skillGap: { ...result.data.skillGap, generatedAt: new Date().toISOString() } as SkillGapReport,
    meta: result.meta,
  };
}

const QuizSchema = z.object({
  skillFocus: z.string(),
  questions: z.array(
    z.object({
      id: z.string(),
      skill: z.string(),
      difficulty: z.enum(["Foundational", "Applied", "Advanced"]),
      question: z.string(),
      codeSnippet: z.string().optional(),
      options: z.array(z.string()).length(4),
      correctIndex: z.number().int().min(0).max(3),
      explanation: z.string(),
    })
  ).length(5),
});

export async function generateSkillAssessment(params: { skillName: string; targetRole: string; declaredLevel: number; apiKey: string | null }) {
  const result = await generateStructured({
    apiKey: params.apiKey,
    schema: QuizSchema,
    systemPrompt: "You design crisp 5-question technical diagnostic quizzes (2 Foundational, 2 Applied, 1 Advanced).",
    userPrompt: `Return JSON {skillFocus:"${params.skillName}", questions:[5 items with id, skill, difficulty, question, codeSnippet?, options:[4], correctIndex, explanation]} for ${params.skillName} (${params.targetRole}, self level ${params.declaredLevel}/5).`,
    fallback: () => ({
      skillFocus: params.skillName,
      questions: [
        { id: "q1", skill: params.skillName, difficulty: "Foundational", question: `What distinguishes production ${params.skillName} code from tutorial scripts?`, options: ["Validation, edge-case handling, and clear tests", "Putting all code in one file", "Skipping version control", "Hardcoding secrets"], correctIndex: 0, explanation: "Production engineering prioritizes edge cases, validation, and reproducibility." },
        { id: "q2", skill: params.skillName, difficulty: "Foundational", question: `Why modularize a ${params.skillName} pipeline?`, options: ["More lines of code", "Isolate bugs and test pieces independently", "Compilers require it", "Avoid naming variables"], correctIndex: 1, explanation: "Modularity lowers complexity and makes testing straightforward." },
        { id: "q3", skill: params.skillName, difficulty: "Applied", question: `A ${params.skillName} feature fails intermittently on real inputs. First step?`, options: ["Swallow the error", "Capture a minimal failing case and write a regression test", "Rewrite in another language", "Turn off logs"], correctIndex: 1, explanation: "Deterministic reproduction + regression test fixes root causes." },
        { id: "q4", skill: params.skillName, difficulty: "Applied", question: `How should you choose between two ${params.skillName} architectures?`, options: ["Pick the newest logo", "Compare measurable trade-offs against actual constraints", "Pick the longest snippet", "Skip benchmarking"], correctIndex: 1, explanation: "Constraint-driven trade-off analysis is industry standard." },
        { id: "q5", skill: params.skillName, difficulty: "Advanced", question: `Best proof of ${params.skillName} mastery in an interview?`, options: ["Listing the keyword only", "Walking through a shipped project's architecture, failure modes, and metrics", "Memorizing syntax only", "Claiming zero bugs"], correctIndex: 1, explanation: "Interviewers value concrete trade-offs and measurable outcomes." },
      ],
    }),
  });
  return { skillFocus: result.data.skillFocus, questions: result.data.questions as AssessmentQuestion[], meta: result.meta };
}

const RoadmapSchema = z.object({
  targetRole: z.string(),
  hoursPerWeek: z.number(),
  targetWeeks: z.number(),
  adaptationNote: z.string(),
  phases: z.array(
    z.object({
      id: z.string(),
      weekRange: z.string(),
      title: z.string(),
      learningFocus: z.string(),
      suggestedActivity: z.string(),
      milestoneDeliverable: z.string(),
      tasks: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          estimatedHours: z.number().min(1).max(40),
          skillTag: z.string(),
          completed: z.boolean().default(false),
          resourceTitle: z.string().optional(),
          resourceUrl: z.string().optional(),
        })
      ).min(2).max(4),
    })
  ).min(3).max(5),
});

export async function generateAdaptiveRoadmap(params: {
  profile: StudentProfile;
  skillGap: SkillGapReport | null;
  hoursPerWeek: number;
  targetWeeks: number;
  completedTaskTitles: string[];
  weakTopics: string[];
  adjustmentNote?: string;
  apiKey: string | null;
}) {
  const targetRole = params.skillGap?.targetRole || params.profile.careerGoal || "Full Stack Developer";
  const result = await generateStructured({
    apiKey: params.apiKey,
    schema: RoadmapSchema,
    systemPrompt: "You build realistic, time-budgeted, personalized 4-phase learning roadmaps with authoritative free docs.",
    userPrompt: `Return JSON {targetRole, hoursPerWeek, targetWeeks, adaptationNote, phases:[4 phases with id, weekRange, title, learningFocus, suggestedActivity, milestoneDeliverable, tasks:[2-3 items]]} for ${targetRole}, ${params.hoursPerWeek}h/wk, ${params.targetWeeks}w. Gaps: ${(params.skillGap?.criticalGaps ?? []).join(", ")}. Completed: ${params.completedTaskTitles.join(" | ")}. Weak topics: ${params.weakTopics.join(", ")}. Note: ${params.adjustmentNote || "Optimal"}.`,
    fallback: () => {
      const q = Math.max(1, Math.floor(params.targetWeeks / 4));
      const gaps = params.skillGap?.criticalGaps ?? ["Foundations", "Applied Frameworks", "Integration", "Deployment"];
      return {
        targetRole,
        hoursPerWeek: params.hoursPerWeek,
        targetWeeks: params.targetWeeks,
        adaptationNote: params.adjustmentNote || `Adapted to ${params.hoursPerWeek}h/wk across ${params.targetWeeks} weeks.`,
        phases: [0, 1, 2, 3].map((i) => ({
          id: `ph-${i + 1}`,
          weekRange: `Weeks ${i * q + 1}–${i === 3 ? params.targetWeeks : (i + 1) * q}`,
          title: `Phase ${i + 1}: ${gaps[i] || targetRole}`,
          learningFocus: gaps[i] || targetRole,
          suggestedActivity: `Hands-on implementation and verification in ${gaps[i] || targetRole}.`,
          milestoneDeliverable: `Verified project milestone for ${gaps[i] || targetRole}.`,
          tasks: [
            { id: `t-${i}-1`, title: `Core practice in ${gaps[i] || targetRole}`, description: "Work through official docs and build 5 exercises.", estimatedHours: Math.max(4, Math.round((params.hoursPerWeek * q) / 2)), skillTag: gaps[i] || targetRole, completed: false, resourceTitle: "roadmap.sh", resourceUrl: "https://roadmap.sh/" },
            { id: `t-${i}-2`, title: `Ship scoped deliverable for ${gaps[i] || targetRole}`, description: "Commit working code with tests and README.", estimatedHours: Math.max(4, Math.round((params.hoursPerWeek * q) / 2)), skillTag: gaps[i] || targetRole, completed: false, resourceTitle: "GitHub Skills", resourceUrl: "https://skills.github.com/" },
          ],
        })),
      };
    },
  });
  const roadmap: LearningRoadmap = {
    id: `rm-${Date.now()}`,
    ...result.data,
    phases: result.data.phases.map((p) => ({
      ...p,
      tasks: p.tasks.map((t) => ({ ...t, completed: Boolean(t.completed) })),
    })),
    generatedAt: new Date().toISOString(),
  };
  return { roadmap, meta: result.meta };
}

const StudyGuideSchema = z.object({
  taskTitle: z.string(),
  mentalModel: z.string(),
  keyConcepts: z.array(z.string()).min(3).max(5),
  commonPitfalls: z.array(z.string()).min(2).max(4),
  fifteenMinDrill: z.string(),
  interviewTip: z.string(),
});

export async function generateTaskStudyGuide(params: { taskTitle: string; skillTag: string; targetRole: string; apiKey: string | null }) {
  return generateStructured<StudyGuideResponse>({
    apiKey: params.apiKey,
    schema: StudyGuideSchema,
    systemPrompt: "You are a senior engineer creating sharp, zero-fluff mini study guides.",
    userPrompt: `Return JSON {taskTitle, mentalModel, keyConcepts:[3-4], commonPitfalls:[2-3], fifteenMinDrill, interviewTip} for task "${params.taskTitle}" (${params.skillTag}, ${params.targetRole}).`,
    fallback: () => ({
      taskTitle: params.taskTitle,
      mentalModel: `Master the core invariants behind ${params.skillTag} before memorizing syntax.`,
      keyConcepts: [`Core abstraction of ${params.skillTag}`, "Input validation & edge cases", "Repeatable verification tests"],
      commonPitfalls: ["Skipping edge-case tests", "Copy-pasting without understanding trade-offs"],
      fifteenMinDrill: `Build a minimal working example of "${params.taskTitle}" in 10 minutes, then break and fix 2 edge cases in 5 minutes.`,
      interviewTip: `Explain one real trade-off you made using ${params.skillTag} and how you verified it.`,
    }),
  });
}

const ProjectsSchema = z.object({
  projects: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      level: z.enum(["Beginner", "Intermediate", "Capstone"]),
      tagline: z.string(),
      problemSolved: z.string(),
      recruiterValue: z.string(),
      targetRole: z.string(),
      gapSkillsClosed: z.array(z.string()).min(1),
      techStack: z.array(z.string()).min(2),
      architectureNotes: z.string(),
      estimatedHours: z.number().min(6).max(60),
      milestones: z.array(z.object({ id: z.string(), title: z.string(), done: z.boolean().default(false) })).min(3).max(5),
      resumeBullets: z.array(z.string()).min(2).max(3),
    })
  ).min(1).max(3),
});

export async function generatePortfolioProjects(params: { profile: StudentProfile; skillGap: SkillGapReport | null; customDomain?: string; count?: number; apiKey: string | null }) {
  const targetRole = params.skillGap?.targetRole || params.profile.careerGoal || "Full Stack Developer";
  const gaps = params.skillGap?.criticalGaps ?? [];
  const result = await generateStructured({
    apiKey: params.apiKey,
    schema: ProjectsSchema,
    systemPrompt: "You design recruiter-impressing portfolio projects tailored to close a student's exact skill gaps.",
    userPrompt: `Return JSON {projects:[${params.count ?? 2} blueprints]} for ${targetRole}, gaps: ${gaps.join(", ")}, theme: ${params.customDomain || params.profile.interests.join(", ")}.`,
    fallback: () => {
      const theme = params.customDomain?.trim() || params.profile.interests[0] || "Applied Engineering";
      const isMl = /\b(ai|ml|data)\b|artificial|machine/i.test(targetRole);
      return {
        projects: [
          {
            id: `proj-${Date.now()}`,
            title: isMl ? `${theme} Signal Engine — Explainable ML Service` : `${theme} Hub — Full-Stack Workspace`,
            level: params.profile.experienceLevel === "Beginner" ? ("Beginner" as const) : ("Intermediate" as const),
            tagline: `Portfolio-grade ${targetRole} build targeting ${theme}.`,
            problemSolved: `Solves a concrete workflow problem in ${theme}.`,
            recruiterValue: `Proves end-to-end execution across ${gaps.slice(0, 3).join(", ") || targetRole}.`,
            targetRole,
            gapSkillsClosed: gaps.slice(0, 3).length ? gaps.slice(0, 3) : [targetRole],
            techStack: isMl ? ["Python", "Pandas", "Scikit-learn", "FastAPI"] : ["Next.js", "TypeScript", "PostgreSQL", "Drizzle"],
            architectureNotes: isMl ? "Data -> Feature Pipeline -> Model -> SHAP -> FastAPI -> UI" : "Next.js UI -> Zod API -> Drizzle ORM -> Postgres -> Vercel",
            estimatedHours: 20,
            milestones: [
              { id: `m-${Date.now()}-1`, title: "Define schema & architecture", done: false },
              { id: `m-${Date.now()}-2`, title: "Implement core engine with validation", done: false },
              { id: `m-${Date.now()}-3`, title: "Add UI & automated tests", done: false },
              { id: `m-${Date.now()}-4`, title: "Deploy live & document README", done: false },
            ],
            resumeBullets: [
              `Built and deployed a ${theme}-focused ${targetRole} application closing ${gaps[0] || "core industry"} gaps.`,
              "Documented architecture trade-offs, automated tests, and live deployment metrics on GitHub.",
            ],
          },
        ],
      };
    },
  });
  return {
    projects: result.data.projects.map((p) => ({
      ...p,
      milestones: p.milestones.map((m) => ({ ...m, done: Boolean(m.done) })),
      status: "not_started" as const,
    })) as ProjectBlueprint[],
    meta: result.meta,
  };
}

const InterviewQuestionSchema = z.object({ question: z.string(), skillTested: z.string(), hint: z.string() });
const InterviewEvaluationSchema = z.object({
  scores: z.object({ technical: z.number().min(1).max(10), clarity: z.number().min(1).max(10), depth: z.number().min(1).max(10), overall: z.number().min(10).max(100) }),
  whatWorked: z.string(),
  whatWasMissing: z.string(),
  modelAnswer: z.string(),
  weakTopics: z.array(z.string()).max(3),
});

export async function generateInterviewQuestion(params: {
  targetRole: string;
  mode: InterviewMode;
  leadershipPrinciple?: string;
  gapSkills: string[];
  previousQuestions: string[];
  apiKey: string | null;
}) {
  const lpNote =
    params.mode === "Leadership & Research Impact (STAR)" && params.leadershipPrinciple
      ? ` Focus specifically on the Applied Scientist leadership & research dimension: "${params.leadershipPrinciple}".`
      : "";
  const modeGuidance =
    params.mode === "ML Science & GenAI"
      ? "Ask a deep Applied Scientist / GenAI question covering LLM post-training (LoRA/DPO/RLHF), RAG retrieval/reranking, hallucination mitigation, offline-to-online A/B evaluation, or transformer math."
      : params.mode === "Coding & Algorithms"
      ? "Ask a production-bar Applied Scientist coding & algorithms question (data structures, complexity optimization, or implementing an ML/retrieval algorithm like top-k heap, scaled dot-product attention, beam search, or LRU cache)."
      : params.mode === "System Design"
      ? "Ask a large-scale ML or GenAI system design question (e.g., grounded retrieval assistant, low-latency vLLM/cloud inference serving, hybrid search ranking, guardrails, p99 latency & online A/B experimentation)."
      : params.mode === "Leadership & Research Impact (STAR)" || params.mode === "Behavioral"
      ? `Ask a rigorous behavioral / research-leadership question requiring a concrete STAR story with measurable scientific and engineering impact.${lpNote}`
      : "Ask a rigorous ML breadth, math, or engineering debugging question tailored to the role.";

  return generateStructured({
    apiKey: params.apiKey,
    schema: InterviewQuestionSchema,
    systemPrompt: `You are a calibrated Senior Applied Scientist & hiring-bar technical interviewer. ${modeGuidance}`,
    userPrompt: `Return JSON {question, skillTested, hint} for a ${params.mode} interview (${params.targetRole}, focus gaps: ${params.gapSkills.join(", ") || "core competencies"}).${lpNote} Avoid repeating: ${params.previousQuestions.slice(-4).join(" | ")}.`,
    fallback: () => {
      if (params.mode === "Leadership & Research Impact (STAR)" || params.mode === "Behavioral") {
        const lp = params.leadershipPrinciple || "Scientific Rigor & Dive Deep";
        return {
          question: `(${lp}) Tell me about a time your offline ML/LLM metrics looked strong, but real users or downstream systems experienced failures. How did you dive deep to diagnose the root cause and what measurable outcome did you deliver?`,
          skillTested: `Research Impact · ${lp}`,
          hint: "Structure strictly with STAR (Situation, Task, Action, Result): quantify the defect, show your personal scientific investigation, and state the final metric delta.",
        };
      }
      if (params.mode === "ML Science & GenAI") {
        return {
          question: "Your grounded RAG assistant achieves 92% Recall@5 offline, yet online users report 14% hallucinated factual claims. How do you decompose the failure modes, build an automated faithfulness eval harness, and decide between reranking vs. DPO alignment?",
          skillTested: "GenAI Evals & Hallucination Science",
          hint: "Separate retrieval recall vs. context utilization vs. unsupported generation; specify LLM-as-a-Judge calibration, abstention thresholds, and paired online A/B guardrails.",
        };
      }
      if (params.mode === "Coding & Algorithms") {
        return {
          question: "Design and analyze an algorithm to maintain the top-k highest-scoring candidate documents from a distributed stream of N embeddings in O(N log k) time and O(k) memory, while deduplicating near-identical items. What edge cases break naive sorting?",
          skillTested: "Algorithms & DSA (Production Bar)",
          hint: "Use a size-k min-heap for streaming top-k, analyze time/space complexity explicitly, and address ties, empty streams, and hash/cosine deduplication.",
        };
      }
      if (params.mode === "System Design") {
        return {
          question: "Design a production-scale grounded GenAI Q&A service serving 5,000 QPS under a strict 350ms p99 latency SLO. Walk through hybrid retrieval (BM25 + ANN), reranking, vLLM serving, semantic caching, guardrails, and online A/B experimentation.",
          skillTested: "ML / GenAI System Design",
          hint: "Budget latency across every hop (retrieval, rerank, TTFT, decode), specify KV-cache/continuous batching, fallback tiers, and guardrail metrics.",
        };
      }
      return {
        question: `Design and debug a production bottleneck in ${params.gapSkills[0] || params.targetRole}. What metrics do you inspect first and what mathematical or architectural trade-offs do you weigh?`,
        skillTested: params.gapSkills[0] || params.targetRole,
        hint: "Clarify constraints first, then structure diagnosis, trade-offs, and verification.",
      };
    },
  });
}

export async function evaluateInterviewAnswer(params: {
  targetRole: string;
  mode: InterviewMode;
  leadershipPrinciple?: string;
  question: string;
  skillTested: string;
  userAnswer: string;
  apiKey: string | null;
}) {
  const rubricHint =
    params.mode === "Leadership & Research Impact (STAR)" || params.mode === "Behavioral"
      ? `Grade strictly on Applied Scientist STAR criteria (${params.leadershipPrinciple || "Research Ownership & Impact"}): clear Situation/Task, personal Action ('I' not just 'we'), scientific/technical Dive Deep, and quantified Result.`
      : params.mode === "Coding & Algorithms"
      ? "Grade on production coding criteria: algorithmic correctness, explicit Time/Space Big-O complexity, edge cases, and clean implementation."
      : "Grade on Applied Scientist / GenAI bar: scientific & mathematical rigor, explicit offline/online evaluation metrics, failure-mode decomposition, and latency/cost/quality trade-offs.";

  const result = await generateStructured({
    apiKey: params.apiKey,
    schema: InterviewEvaluationSchema,
    systemPrompt: `You are an honest Senior Applied Scientist interviewer grading a mock interview answer. ${rubricHint}`,
    userPrompt: `Grade this ${params.mode} answer for ${params.targetRole}.\nQuestion: ${params.question}\nAnswer: ${params.userAnswer.slice(0, 3000)}\nReturn JSON {scores:{technical,clarity,depth,overall}, whatWorked, whatWasMissing, modelAnswer, weakTopics}.`,
    fallback: () => {
      const words = params.userAnswer.trim().split(/\s+/).filter(Boolean).length;
      const technical = words >= 45 ? 8 : 6;
      const clarity = words >= 30 ? 8 : 6;
      const depth = words >= 55 ? 7 : 5;
      const overall = Math.round(((technical + clarity + depth) / 30) * 100);
      return {
        scores: { technical, clarity, depth, overall },
        whatWorked: "Addressed the core scenario directly with structured reasoning.",
        whatWasMissing:
          params.mode === "Leadership & Research Impact (STAR)" || params.mode === "Behavioral"
            ? "Quantify the customer/business impact in the Result and isolate your personal ownership ('I') in the Action."
            : "Add explicit offline/online metrics (e.g., Recall@k, faithfulness, p95 latency, or Big-O), failure modes, and a quantitative trade-off comparison.",
        modelAnswer: `Clarify constraints for ${params.skillTested}, decompose the bottleneck quantitatively, compare two concrete modeling/system trade-offs, and define the exact offline eval + online A/B verification bar.`,
        weakTopics: overall < 85 ? [`${params.skillTested}: Trade-offs & Verification Metrics`] : [],
      };
    },
  });
  const turn: InterviewTurn = {
    id: `int-${Date.now()}`,
    mode: params.mode,
    question: params.question,
    skillTested: params.skillTested,
    userAnswer: params.userAnswer,
    ...result.data,
    pushedToRoadmap: false,
    createdAt: new Date().toISOString(),
  };
  return { turn, meta: result.meta };
}
