export interface GithubRepoInspection {
  repoSlug: string;
  description: string | null;
  primaryLanguage: string | null;
  stars: number;
  hasTestsInTree: boolean;
  hasDeployConfigInTree: boolean;
  treeSignals: string[];
  readmeBullets: string[];
  composedNotes: string;
}

const SLUG_RE = /^([a-zA-Z0-9_.-]{1,60})\/([a-zA-Z0-9_.-]{1,100})$/;

export function parseGithubRepoSlug(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, "").replace(/\.git$/i, "");
  if (!trimmed) return null;

  const urlMatch = trimmed.match(
    /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]{1,60})\/([a-zA-Z0-9_.-]{1,100})(?:\/.*)?$/i
  );
  if (urlMatch) {
    return `${urlMatch[1]}/${urlMatch[2]}`;
  }
  const direct = trimmed.match(SLUG_RE);
  if (direct) {
    return `${direct[1]}/${direct[2]}`;
  }
  return null;
}

export function composeNotesFromRepoFacts(params: {
  repoSlug: string;
  description: string | null;
  primaryLanguage: string | null;
  fileNames: string[];
  readmeRaw: string;
}): Omit<GithubRepoInspection, "stars"> {
  const lowerFiles = params.fileNames.map((f) => f.toLowerCase());
  const treeSignals: string[] = [];

  const hasTestsInTree = lowerFiles.some((f) =>
    /^(tests?|__tests__|spec|pytest\.ini|vitest\.config|jest\.config|conftest\.py)/.test(f)
  );
  const hasDocker = lowerFiles.some((f) => /^(dockerfile|docker-compose)/.test(f));
  const hasCi = lowerFiles.includes(".github");
  const hasDeployPlatform = lowerFiles.some((f) =>
    /^(vercel\.json|render\.yaml|railway\.json|fly\.toml|procfile)/.test(f)
  );
  const hasSqlOrOrm = lowerFiles.some((f) =>
    /(schema\.sql|\.db$|\.sqlite$|prisma|drizzle|migrations|alembic)/.test(f)
  );
  const hasPython =
    params.primaryLanguage?.toLowerCase() === "python" ||
    lowerFiles.some((f) => /^(requirements\.txt|pyproject\.toml|app\.py|main\.py|manage\.py)$/.test(f));
  const hasFrontend = lowerFiles.some((f) =>
    /^(next\.config|vite\.config|tailwind\.config|index\.html)/.test(f)
  );
  const hasEvalsOrBenchmarks = lowerFiles.some((f) =>
    /^(evals?|benchmarks?|evaluation|eval_.*\.py)/.test(f)
  );
  const hasMlResearch = lowerFiles.some((f) =>
    /^(notebooks?|experiments?|models?|train\.py|finetune\.py|ablation|rag|prompts?)/.test(f) ||
    f.endsWith(".ipynb")
  );

  const hasDeployConfigInTree = hasDocker || hasDeployPlatform || hasCi;

  treeSignals.push(`Published public GitHub repository ${params.repoSlug} managed with Git commits.`);
  if (hasPython) {
    treeSignals.push(`Implemented Python project modules in ${params.repoSlug}.`);
  }
  if (hasFrontend) {
    treeSignals.push(`Built frontend web app configuration and UI components in ${params.repoSlug}.`);
  }
  if (hasSqlOrOrm) {
    treeSignals.push(`Created relational database schema or ORM migration files in ${params.repoSlug}.`);
  }
  if (hasTestsInTree) {
    treeSignals.push(`Added automated test suite directory/configuration in ${params.repoSlug}.`);
  }
  if (hasEvalsOrBenchmarks) {
    treeSignals.push(`Built an automated benchmark and evaluation harness directory in ${params.repoSlug}.`);
  }
  if (hasMlResearch) {
    treeSignals.push(`Implemented deep learning and ML experiment modules in ${params.repoSlug}.`);
  }
  if (hasDocker) {
    treeSignals.push(`Containerized ${params.repoSlug} with a Dockerfile in the repository root.`);
  } else if (hasDeployPlatform || hasCi) {
    treeSignals.push(`Configured CI/CD or cloud deployment manifest in ${params.repoSlug}.`);
  }

  // Extract up to 5 concrete non-heading lines from README
  const readmeBullets: string[] = [];
  if (params.readmeRaw) {
    const cleanLines = params.readmeRaw
      .replace(/```[\s\S]*?```/g, "")
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•>\s]+/, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim())
      .filter(
        (l) =>
          l.length >= 24 &&
          l.length <= 160 &&
          !l.startsWith("#") &&
          !l.startsWith("!") &&
          !l.startsWith("|") &&
          !/^https?:\/\//i.test(l)
      );
    for (const line of cleanLines) {
      if (readmeBullets.length >= 4) break;
      readmeBullets.push(line);
    }
  }

  const lines: string[] = [
    `GitHub Repo Inspection: ${params.repoSlug}${params.description ? ` — ${params.description}` : ""}`,
    ...treeSignals,
    ...readmeBullets,
  ];

  return {
    repoSlug: params.repoSlug,
    description: params.description,
    primaryLanguage: params.primaryLanguage,
    hasTestsInTree,
    hasDeployConfigInTree,
    treeSignals,
    readmeBullets,
    composedNotes: lines.join("\n"),
  };
}

export async function inspectPublicGithubRepo(rawRepoInput: string): Promise<GithubRepoInspection> {
  const slug = parseGithubRepoSlug(rawRepoInput);
  if (!slug) {
    throw new Error("Enter a valid public GitHub repository such as owner/repo or https://github.com/owner/repo.");
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "CareerProof-Evidence-Inspector",
  };

  const metaRes = await fetch(`https://api.github.com/repos/${slug}`, {
    headers,
    signal: AbortSignal.timeout(10000),
  });
  if (metaRes.status === 404) {
    throw new Error(`Repository "${slug}" not found or is private.`);
  }
  if (!metaRes.ok) {
    throw new Error(`GitHub API returned status ${metaRes.status}.`);
  }
  const metaJson = (await metaRes.json()) as {
    description?: string | null;
    language?: string | null;
    stargazers_count?: number;
  };

  const [contentsRes, readmeRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${slug}/contents`, {
      headers,
      signal: AbortSignal.timeout(10000),
    }).catch(() => null),
    fetch(`https://api.github.com/repos/${slug}/readme`, {
      headers: { ...headers, Accept: "application/vnd.github.raw+json" },
      signal: AbortSignal.timeout(10000),
    }).catch(() => null),
  ]);

  let fileNames: string[] = [];
  if (contentsRes?.ok) {
    const arr = (await contentsRes.json()) as { name?: string }[];
    if (Array.isArray(arr)) {
      fileNames = arr.map((item) => String(item.name || "")).filter(Boolean);
    }
  }

  let readmeRaw = "";
  if (readmeRes?.ok) {
    readmeRaw = (await readmeRes.text()).slice(0, 5000);
  }

  const composed = composeNotesFromRepoFacts({
    repoSlug: slug,
    description: metaJson.description ?? null,
    primaryLanguage: metaJson.language ?? null,
    fileNames,
    readmeRaw,
  });

  return {
    ...composed,
    stars: metaJson.stargazers_count ?? 0,
  };
}
