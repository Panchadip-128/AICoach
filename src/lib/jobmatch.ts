export interface UserSkillInput {
  name: string;
  level: number;
  verified: boolean;
}

export interface ProjectInput {
  title: string;
  techStack: string[];
  resumeBullets: string[];
}

export interface JobSkillResult {
  name: string;
  importance: "required" | "preferred";
  mentions: number;
  status: "strong" | "partial" | "missing";
  userLevel: number;
  verified: boolean;
  estHours: number;
}

export interface JobMatchResult {
  matchPercent: number;
  requiredCoverage: number;
  skills: JobSkillResult[];
  matched: string[];
  partial: string[];
  missing: string[];
  highlightProjects: { title: string; bullet: string; overlap: string[] }[];
  weeksToClose: number;
  totalHoursToClose: number;
  detectedSkillCount: number;
}

const DICT: { name: string; aliases: string[] }[] = [
  { name: "Python", aliases: ["python"] },
  { name: "JavaScript", aliases: ["javascript"] },
  { name: "TypeScript", aliases: ["typescript"] },
  { name: "Java", aliases: ["java"] },
  { name: "C++", aliases: ["c++"] },
  { name: "SQL", aliases: ["sql", "mysql"] },
  { name: "HTML/CSS", aliases: ["html", "css", "html5", "css3"] },
  { name: "React", aliases: ["react", "react.js", "reactjs"] },
  { name: "Next.js", aliases: ["next.js", "nextjs"] },
  { name: "Node.js", aliases: ["node.js", "nodejs", "node"] },
  { name: "REST APIs", aliases: ["rest", "restful", "api", "apis"] },
  { name: "FastAPI", aliases: ["fastapi"] },
  { name: "Flask", aliases: ["flask"] },
  { name: "PostgreSQL", aliases: ["postgres", "postgresql"] },
  { name: "Docker", aliases: ["docker", "containers"] },
  { name: "Git", aliases: ["git", "github", "version control"] },
  { name: "AWS", aliases: ["aws", "amazon web services"] },
  { name: "CI/CD", aliases: ["ci/cd", "github actions"] },
  { name: "Machine Learning", aliases: ["machine learning", "ml", "supervised learning"] },
  { name: "Deep Learning", aliases: ["deep learning", "neural network", "transformers"] },
  { name: "PyTorch", aliases: ["pytorch"] },
  { name: "scikit-learn", aliases: ["scikit-learn", "sklearn"] },
  { name: "Pandas", aliases: ["pandas"] },
  { name: "NumPy", aliases: ["numpy"] },
  { name: "Statistics", aliases: ["statistics", "probability", "hypothesis testing", "a/b testing"] },
  { name: "Data Visualization", aliases: ["tableau", "power bi", "matplotlib", "seaborn", "dashboards"] },
  { name: "LLMs & RAG", aliases: ["llm", "llms", "rag", "retrieval-augmented", "prompt engineering", "generative ai", "genai", "foundation models"] },
  { name: "Fine-Tuning & Alignment", aliases: ["fine-tuning", "finetuning", "lora", "qlora", "peft", "rlhf", "dpo", "sft", "post-training", "alignment"] },
  { name: "LLM Evals & Guardrails", aliases: ["evals", "evaluation harness", "hallucination", "faithfulness", "groundedness", "llm-as-a-judge", "guardrails", "recall@k", "ndcg"] },
  { name: "Agentic AI & Tool Use", aliases: ["agentic", "ai agents", "tool calling", "function calling", "langgraph", "mcp"] },
  { name: "Vector Search & IR", aliases: ["faiss", "opensearch", "vector database", "vector search", "information retrieval", "bm25", "reranking", "embeddings"] },
  { name: "vLLM & Low-Latency Serving", aliases: ["vllm", "tensorrt", "triton", "onnx", "inference optimization", "kv-cache", "quantization", "p99 latency"] },
  { name: "AWS Bedrock & SageMaker", aliases: ["bedrock", "sagemaker", "aws bedrock", "amazon sagemaker"] },
  { name: "Distributed Training", aliases: ["fsdp", "deepspeed", "distributed training", "multi-gpu", "ddp"] },
  { name: "Algorithms & DSA", aliases: ["algorithms", "data structures", "dsa", "complexity analysis", "coding", "problem solving"] },
  { name: "Research & Publications", aliases: ["neurips", "icml", "acl", "emnlp", "cvpr", "kdd", "peer-reviewed", "publications", "ablation"] },
  { name: "MLOps", aliases: ["mlops", "mlflow", "model deployment", "model serving"] },
  { name: "Testing", aliases: ["pytest", "jest", "unit testing", "unit tests", "testing"] },
];

const ESCAPE = /[.*+?^${}()|[\]\\]/g;
const aliasRegex = (a: string) => new RegExp(`(^|[^a-z0-9+#])${a.replace(ESCAPE, "\\$&")}($|[^a-z0-9+#])`, "gi");
const REGEXES = DICT.map((d) => ({ skill: d, regexes: d.aliases.map(aliasRegex) }));
const PREFERRED_HINT = /(preferred|nice to have|bonus|plus|good to have|desirable|familiarity|exposure)/i;

function countMatches(text: string, regexes: RegExp[]): number {
  let total = 0;
  for (const r of regexes) {
    r.lastIndex = 0;
    const m = text.match(r);
    if (m) total += m.length;
  }
  return total;
}

export function analyzeJob(
  jd: string,
  userSkills: UserSkillInput[],
  projects: ProjectInput[],
  hoursPerWeek: number
): JobMatchResult {
  const lines = jd.split(/\r?\n/);
  const preferredLine: boolean[] = [];
  let inPreferred = false;
  for (const raw of lines) {
    const line = raw.trim();
    const isBullet = /^[-*•\d]/.test(line);
    const isHeader = line.length > 0 && !isBullet && (line.endsWith(":") || line.length < 40);
    if (isHeader) inPreferred = PREFERRED_HINT.test(line);
    preferredLine.push(inPreferred || PREFERRED_HINT.test(line));
  }

  const detected: { skill: (typeof DICT)[number]; mentions: number; required: boolean }[] = [];
  for (const { skill, regexes } of REGEXES) {
    const mentions = countMatches(jd, regexes);
    if (mentions === 0) continue;
    let required = false;
    for (let i = 0; i < lines.length; i++) {
      if (countMatches(lines[i], regexes) > 0 && !preferredLine[i]) {
        required = true;
        break;
      }
    }
    detected.push({ skill, mentions, required });
  }

  const userLevels = new Map<string, { level: number; verified: boolean }>();
  for (const us of userSkills) {
    const lower = us.name.toLowerCase();
    for (const { skill, regexes } of REGEXES) {
      if (countMatches(lower, regexes) > 0) {
        const prev = userLevels.get(skill.name);
        if (!prev || us.level > prev.level) userLevels.set(skill.name, { level: us.level, verified: us.verified });
      }
    }
  }

  const skills: JobSkillResult[] = detected
    .map(({ skill, mentions, required }) => {
      const u = userLevels.get(skill.name);
      const level = u?.level ?? 0;
      const status: JobSkillResult["status"] = level >= 3 ? "strong" : level >= 1 ? "partial" : "missing";
      return {
        name: skill.name,
        importance: required ? ("required" as const) : ("preferred" as const),
        mentions,
        status,
        userLevel: level,
        verified: u?.verified ?? false,
        estHours: status === "missing" ? 14 : status === "partial" ? 7 : 0,
      };
    })
    .sort((a, b) => (a.importance !== b.importance ? (a.importance === "required" ? -1 : 1) : b.mentions - a.mentions));

  let weighted = 0, totalWeight = 0, reqWeighted = 0, reqTotal = 0;
  for (const s of skills) {
    const w = s.importance === "required" ? 2 : 1;
    const score = s.status === "strong" ? 1 : s.status === "partial" ? 0.5 : 0;
    weighted += w * score;
    totalWeight += w;
    if (s.importance === "required") {
      reqWeighted += score;
      reqTotal += 1;
    }
  }

  const matchPercent = totalWeight ? Math.round((weighted / totalWeight) * 100) : 0;
  const requiredCoverage = reqTotal ? Math.round((reqWeighted / reqTotal) * 100) : matchPercent;
  const matched = skills.filter((s) => s.status === "strong").map((s) => s.name);
  const matchedSet = new Set(matched.map((n) => n.toLowerCase()));

  const highlightProjects = projects
    .map((p) => {
      const stack = p.techStack.join(" ").toLowerCase();
      const overlap = Array.from(matchedSet).filter((n) => {
        const entry = DICT.find((d) => d.name.toLowerCase() === n);
        return entry ? entry.aliases.some((a) => aliasRegex(a).test(stack)) : false;
      });
      return {
        title: p.title,
        bullet: p.resumeBullets[0] ?? "",
        overlap: overlap.map((o) => DICT.find((d) => d.name.toLowerCase() === o)?.name ?? o),
      };
    })
    .filter((p) => p.overlap.length > 0 && p.bullet)
    .sort((a, b) => b.overlap.length - a.overlap.length)
    .slice(0, 3);

  const totalHoursToClose = skills.reduce((s, k) => s + k.estHours, 0);
  return {
    matchPercent,
    requiredCoverage,
    skills,
    matched,
    partial: skills.filter((s) => s.status === "partial").map((s) => s.name),
    missing: skills.filter((s) => s.status === "missing").map((s) => s.name),
    highlightProjects,
    weeksToClose: Math.ceil(totalHoursToClose / Math.max(1, hoursPerWeek)),
    totalHoursToClose,
    detectedSkillCount: skills.length,
  };
}
