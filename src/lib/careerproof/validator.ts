import {
  ALLOWED_SKILL_IDS,
  SKILL_TAXONOMY,
  type SkillId,
} from "./taxonomy";

export type DepthTier = "foundational" | "applied" | "production";

export interface RawCandidateClaim {
  skillId: string;
  lineNumber: number;
  quote: string;
  actionSummary?: string;
  depthTier?: string;
  depthNote?: string;
}

export type VerificationGateId =
  | "taxonomy_id"
  | "line_bounds"
  | "verbatim_substring"
  | "non_negated"
  | "action_aligned";

export interface VerifiedEvidence {
  skillId: SkillId;
  lineNumber: number;
  quote: string;
  actionSummary: string;
  depthTier: DepthTier;
  depthNote: string;
  verificationMethod: string;
  gatesPassed: VerificationGateId[];
  nliScore?: number;
}

export interface RejectedClaim {
  skillId: string;
  lineNumber: number;
  quote: string;
  failedGate: VerificationGateId | "nli_entailment";
  reason:
    | "invalid_skill_id"
    | "invalid_line_number"
    | "quote_not_verbatim"
    | "negated_or_aspiration_claim"
    | "misaligned_skill_quote"
    | "failed_nli_entailment";
  detail: string;
}

export interface ValidationResult {
  verified: VerifiedEvidence[];
  rejected: RejectedClaim[];
}

const NEGATION_OR_ASPIRATION_PATTERNS: RegExp[] = [
  /\b(haven'?t|have\s+not|hasn'?t|has\s+not|didn'?t|did\s+not|don'?t|do\s+not|never|not\s+yet|yet\s+to|no\s+experience|zero\s+experience|without\s+any|lack\s+experience|struggle\s+with|failed\s+to|unable\s+to|skipped)\b/i,
  /\b(want\s+to\s+(?:learn|build|write|add|deploy|try)|hope\s+to\s+(?:learn|build|write|add|deploy)|plan(?:ning)?\s+to\s+(?:learn|build|write|add|deploy|train|implement|run)|going\s+to\s+(?:learn|build|write|add|deploy|train|implement|run)|will\s+(?:learn|build|write|add|deploy|train|implement|run|test)|aim(?:ing)?\s+to\s+(?:learn|build|write|add|deploy)|intend(?:ing)?\s+to\s+(?:learn|build|write|add|deploy)|would\s+like\s+to|interested\s+in\s+learning|someday|still\s+need\s+to|need\s+to\s+(?:learn|build|write|add|deploy)|todo\b)\b/i,
];

export interface GateToggles {
  taxonomy?: boolean;
  lineBounds?: boolean;
  verbatim?: boolean;
  nonNegated?: boolean;
  actionAligned?: boolean;
  nli?: boolean;
}

/**
 * Checks whether the quote itself or the immediately surrounding clause on the same line
 * negates or turns the claim into an unfulfilled aspiration.
 */
export function isNegatedOrAspiration(quote: string, sourceLine: string): boolean {
  if (NEGATION_OR_ASPIRATION_PATTERNS.some((re) => re.test(quote))) {
    return true;
  }
  const idx = sourceLine.indexOf(quote);
  if (idx === -1) return false;
  // Inspect the clause containing the quote (split on sentence/clause boundaries)
  const before = sourceLine.slice(Math.max(0, idx - 45), idx);
  const clausePrefix = before.split(/[.;!?]/).pop() ?? "";
  const windowText = `${clausePrefix}${quote}`;
  return NEGATION_OR_ASPIRATION_PATTERNS.some((re) => re.test(windowText));
}

/**
 * Verifies that an authentic verbatim quote actually supports the assigned skillId
 * (guards against valid quotes misclassified onto a different skill).
 */
export function quoteSupportsSkill(skillId: SkillId, quote: string, sourceLine: string): boolean {
  const def = SKILL_TAXONOMY[skillId];
  const hasDomainInQuote = def.domainPatterns.some((re) => re.test(quote));
  if (!hasDomainInQuote) return false;

  const hasActionInQuote = def.actionPatterns.some((re) => re.test(quote));
  if (hasActionInQuote) return true;

  // Allow action verb right before the quote in the same clause on the source line
  const idx = sourceLine.indexOf(quote);
  if (idx > 0) {
    const prefix = (sourceLine.slice(Math.max(0, idx - 40), idx).split(/[.;!?]/).pop() ?? "");
    if (def.actionPatterns.some((re) => re.test(`${prefix}${quote}`))) {
      return true;
    }
  }
  return false;
}

export function inferDepthTier(quote: string): DepthTier {
  if (
    /\b(invalid\s+input|missing\s+record|edge\s+case|validation|cross-validation|docker|deploy|ci\/cd|cohort|retention|schema|join|group\s+by|three\s+pytest|integration|ablation|dpo|rlhf|qlora|lora|recall@\d+|ndcg|mrr|p95|p99|vllm|sagemaker|bedrock|a\/b\s*test|cuped|bootstrap|eval(?:uation)?\s*harness|faithfulness|groundedness|hallucination|fsdp|deepspeed|o\([^)]+\)|latency|throughput)\b/i.test(
      quote
    )
  ) {
    return "production";
  }
  if (/\b(built|wrote|implemented|cleaned|trained|fine[- ]tuned|designed|created|developed|benchmarked|evaluated|served)\b/i.test(quote)) {
    return "applied";
  }
  return "foundational";
}

export function splitInputLines(rawInput: string): string[] {
  return rawInput.replace(/\r\n/g, "\n").split("\n");
}

/**
 * Strict deterministic code validation gate for candidate model claims.
 * Guarantees:
 * - 100% of accepted claims have allowed skillId, valid 1-based lineNumber, exact verbatim substring quote
 * - Negated/aspiration claims are rejected
 * - Authentic quotes misclassified onto an unrelated skill are rejected
 * - Optional NLI entailment scores (e.g. from Hugging Face BART-MNLI) reject low-entailment claims
 */
export function validateEvidenceClaims(
  rawInput: string,
  candidates: RawCandidateClaim[],
  options?: {
    nliScores?: Map<number, number>;
    nliThreshold?: number;
    verificationLabel?: string;
    gates?: GateToggles;
  }
): ValidationResult {
  const lines = splitInputLines(rawInput);
  const allowedSet = new Set<string>(ALLOWED_SKILL_IDS);
  const verified: VerifiedEvidence[] = [];
  const rejected: RejectedClaim[] = [];
  const seenSkillQuote = new Set<string>();
  const nliThreshold = options?.nliThreshold ?? 0.52;
  const g = {
    taxonomy: options?.gates?.taxonomy ?? true,
    lineBounds: options?.gates?.lineBounds ?? true,
    verbatim: options?.gates?.verbatim ?? true,
    nonNegated: options?.gates?.nonNegated ?? true,
    actionAligned: options?.gates?.actionAligned ?? true,
    nli: options?.gates?.nli ?? true,
  };

  candidates.forEach((cand, idx) => {
    const skillId = String(cand.skillId || "").trim();
    const lineNumber = Number(cand.lineNumber);
    const quote = String(cand.quote || "").trim();
    const gatesPassed: VerificationGateId[] = [];

    if (g.taxonomy) {
      if (!allowedSet.has(skillId)) {
        rejected.push({
          skillId,
          lineNumber,
          quote,
          failedGate: "taxonomy_id",
          reason: "invalid_skill_id",
          detail: `Skill ID "${skillId}" is not in the canonical taxonomy.`,
        });
        return;
      }
      gatesPassed.push("taxonomy_id");
    }

    const lineValid = Number.isInteger(lineNumber) && lineNumber >= 1 && lineNumber <= lines.length;
    if (g.lineBounds) {
      if (!lineValid) {
        rejected.push({
          skillId,
          lineNumber,
          quote,
          failedGate: "line_bounds",
          reason: "invalid_line_number",
          detail: `Line ${lineNumber} is outside input bounds (1..${lines.length}).`,
        });
        return;
      }
      gatesPassed.push("line_bounds");
    }

    const sourceLine = lineValid ? lines[lineNumber - 1] : "";
    if (g.verbatim) {
      if (quote.length < 6 || !sourceLine.includes(quote)) {
        rejected.push({
          skillId,
          lineNumber,
          quote,
          failedGate: "verbatim_substring",
          reason: "quote_not_verbatim",
          detail: `Quote is not an exact substring of line ${lineNumber}.`,
        });
        return;
      }
      gatesPassed.push("verbatim_substring");
    }

    if (g.nonNegated) {
      if (isNegatedOrAspiration(quote, sourceLine || quote)) {
        rejected.push({
          skillId,
          lineNumber,
          quote,
          failedGate: "non_negated",
          reason: "negated_or_aspiration_claim",
          detail: `Line ${lineNumber} expresses a negated or future/aspiration claim, not completed work.`,
        });
        return;
      }
      gatesPassed.push("non_negated");
    }

    const isKnownSkill = allowedSet.has(skillId);
    const typedSkill = (isKnownSkill ? skillId : "python_core") as SkillId;
    if (g.actionAligned && isKnownSkill) {
      if (!quoteSupportsSkill(typedSkill, quote, sourceLine || quote)) {
        rejected.push({
          skillId,
          lineNumber,
          quote,
          failedGate: "action_aligned",
          reason: "misaligned_skill_quote",
          detail: `Authentic quote on line ${lineNumber} does not demonstrate concrete action evidence for "${SKILL_TAXONOMY[typedSkill].label}".`,
        });
        return;
      }
      gatesPassed.push("action_aligned");
    }

    const nliScore = options?.nliScores?.get(idx);
    if (g.nli && typeof nliScore === "number" && nliScore < nliThreshold) {
      rejected.push({
        skillId,
        lineNumber,
        quote,
        failedGate: "nli_entailment",
        reason: "failed_nli_entailment",
        detail: `HF NLI entailment score (${(nliScore * 100).toFixed(0)}%) fell below verification threshold.`,
      });
      return;
    }

    const dedupeKey = `${skillId}::${lineNumber}::${quote}`;
    if (seenSkillQuote.has(dedupeKey)) return;
    seenSkillQuote.add(dedupeKey);

    const rawTier = String(cand.depthTier || "").toLowerCase().trim();
    const depthTier: DepthTier =
      rawTier === "production" || rawTier === "applied" || rawTier === "foundational"
        ? (rawTier as DepthTier)
        : inferDepthTier(quote);
    const depthNote =
      cand.depthNote?.trim() ||
      (depthTier === "production"
        ? "Shows edge-case handling, multi-case verification, or live deployment proof."
        : depthTier === "applied"
        ? "Demonstrates hands-on implementation on a concrete project artifact."
        : "Shows initial practical usage; deepen with edge cases or measurable outcomes.");

    verified.push({
      skillId: (isKnownSkill ? skillId : skillId) as SkillId,
      lineNumber,
      quote,
      actionSummary:
        cand.actionSummary?.trim() ||
        `Demonstrated ${isKnownSkill ? SKILL_TAXONOMY[typedSkill].shortLabel : skillId} on line ${lineNumber}.`,
      depthTier,
      depthNote,
      verificationMethod:
        typeof nliScore === "number"
          ? `Exact substring + HF NLI (${Math.round(nliScore * 100)}% entailment)`
          : options?.verificationLabel || "Exact substring + action-skill validator",
      gatesPassed,
      nliScore,
    });
  });

  return { verified, rejected };
}
