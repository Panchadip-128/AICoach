import {
  ROLE_DEFINITIONS,
  ROLE_LIST,
  SKILL_TAXONOMY,
  TAXONOMY_VERSION,
  type RoleId,
  type SkillId,
} from "./taxonomy";
import type { RejectedClaim, VerifiedEvidence } from "./validator";
import type { ProviderMeta } from "./providers";

export interface SkillEvidenceRow {
  skillId: SkillId;
  label: string;
  shortLabel: string;
  status: "evidenced" | "not_demonstrated";
  importance: "required" | "supporting";
  evidence: VerifiedEvidence[];
}

export interface RoadmapTaskItem {
  rank: number;
  skillId: SkillId;
  skillLabel: string;
  deliverableTitle: string;
  deliverableDetail: string;
  estimatedHours: number;
  pacedWeeks: number;
  proofArtifact: string;
  doneCriterion: string;
  sampleEvidenceLine: string;
  whyNow: string;
}

export interface RoleFitSummary {
  roleId: RoleId;
  label: string;
  summary: string;
  evidencedRequiredCount: number;
  totalRequiredCount: number;
  evidencedSupportingCount: number;
  evidencedSkillIds: SkillId[];
  topGapIds: SkillId[];
}

export interface EvidenceSufficiencyComponents {
  distinctSkillsScore: number;
  requiredCoverageScore: number;
  depthQualityScore: number;
  gateAcceptanceRatio: number;
  nliMeanScore: number | null;
}

export interface EvidenceSufficiency {
  /** Inspectable composite sufficiency score in [0, 1] (not a calibrated probability) */
  score: number;
  /** Validation-selected threshold below which the system abstains from confident role ranking */
  threshold: number;
  abstained: boolean;
  components: EvidenceSufficiencyComponents;
  calibrationNote: string;
}

export interface RecommendationAuditRecord {
  taxonomyVersion: string;
  timestamp: string;
  providerMode: ProviderMeta["mode"];
  isLiveAi: boolean;
  extractionModel: string;
  verifierModel: string;
  latencyMs: number;
  acceptedEvidence: VerifiedEvidence[];
  rejectedEvidence: RejectedClaim[];
  evidenceSufficiency: EvidenceSufficiency;
}

export interface CareerProofAnalysis {
  lowConfidence: boolean;
  confidenceNote: string;
  evidenceSufficiency: EvidenceSufficiency;
  auditRecord: RecommendationAuditRecord;
  recommendedRoleId: RoleId;
  activeRoleId: RoleId;
  weeklyHours: number;
  roles: RoleFitSummary[];
  evidenceMap: SkillEvidenceRow[];
  roadmap: RoadmapTaskItem[];
  verifiedEvidence: VerifiedEvidence[];
  rejectedClaims: RejectedClaim[];
  meta: ProviderMeta;
  limitations: {
    validates: string[];
    cannotInfer: string[];
  };
}

export const DEFAULT_ABSTENTION_THRESHOLD = 0.40;

const DEPTH_WEIGHT: Record<VerifiedEvidence["depthTier"], number> = {
  foundational: 0.45,
  applied: 0.78,
  production: 1.0,
};

export function computeEvidenceSufficiency(params: {
  verified: VerifiedEvidence[];
  rejected: RejectedClaim[];
  bestRole: RoleFitSummary;
  distinctSkillCount: number;
  threshold?: number;
}): EvidenceSufficiency {
  const threshold = params.threshold ?? DEFAULT_ABSTENTION_THRESHOLD;
  const distinctSkillsScore = Math.min(1, params.distinctSkillCount / 3);
  const requiredCoverageScore =
    params.bestRole.totalRequiredCount > 0
      ? params.bestRole.evidencedRequiredCount / params.bestRole.totalRequiredCount
      : 0;
  const depthQualityScore =
    params.verified.length > 0
      ? params.verified.reduce((sum, v) => sum + DEPTH_WEIGHT[v.depthTier], 0) /
        params.verified.length
      : 0;
  const totalCandidates = params.verified.length + params.rejected.length;
  const gateAcceptanceRatio =
    totalCandidates > 0 ? params.verified.length / totalCandidates : 0;

  const nliValues = params.verified
    .map((v) => v.nliScore)
    .filter((s): s is number => typeof s === "number");
  const nliMeanScore =
    nliValues.length > 0
      ? Number((nliValues.reduce((a, b) => a + b, 0) / nliValues.length).toFixed(4))
      : null;

  const baseScore =
    0.35 * distinctSkillsScore +
    0.35 * requiredCoverageScore +
    0.20 * depthQualityScore +
    0.10 * gateAcceptanceRatio;

  const score =
    nliMeanScore !== null
      ? Number((0.85 * baseScore + 0.15 * nliMeanScore).toFixed(4))
      : Number(baseScore.toFixed(4));

  // Abstain if either composite sufficiency falls below threshold OR fewer than 1 required skill is evidenced
  const abstained =
    score < threshold ||
    params.distinctSkillCount < 2 ||
    params.bestRole.evidencedRequiredCount < 1;

  return {
    score,
    threshold,
    abstained,
    components: {
      distinctSkillsScore: Number(distinctSkillsScore.toFixed(4)),
      requiredCoverageScore: Number(requiredCoverageScore.toFixed(4)),
      depthQualityScore: Number(depthQualityScore.toFixed(4)),
      gateAcceptanceRatio: Number(gateAcceptanceRatio.toFixed(4)),
      nliMeanScore,
    },
    calibrationNote:
      "Evidence sufficiency score in [0, 1] derived from verified skill count, required-skill coverage, depth tier, and gate acceptance ratio (not a probabilistic posterior). Threshold selected on validation split.",
  };
}

export function buildCareerProofPlan(params: {
  verified: VerifiedEvidence[];
  rejected: RejectedClaim[];
  meta: ProviderMeta;
  requestedRoleId?: RoleId;
  weeklyHours?: number;
}): CareerProofAnalysis {
  const weeklyHours = Math.max(2, Math.min(40, params.weeklyHours ?? 10));
  const evidencedBySkill = new Map<SkillId, VerifiedEvidence[]>();
  for (const item of params.verified) {
    const list = evidencedBySkill.get(item.skillId) ?? [];
    list.push(item);
    evidencedBySkill.set(item.skillId, list);
  }

  const distinctEvidencedSkills = Array.from(evidencedBySkill.keys());

  // Score each role purely from verified evidence (rejected claims never enter)
  const roles: RoleFitSummary[] = ROLE_LIST.map((role) => {
    const evidencedRequired = role.requiredSkills.filter((id) =>
      evidencedBySkill.has(id)
    );
    const evidencedSupporting = role.supportingSkills.filter((id) =>
      evidencedBySkill.has(id)
    );
    const topGapIds = role.requiredSkills
      .filter((id) => !evidencedBySkill.has(id))
      .slice(0, 3);

    return {
      roleId: role.id,
      label: role.label,
      summary: role.summary,
      evidencedRequiredCount: evidencedRequired.length,
      totalRequiredCount: role.requiredSkills.length,
      evidencedSupportingCount: evidencedSupporting.length,
      evidencedSkillIds: [...evidencedRequired, ...evidencedSupporting],
      topGapIds,
    };
  }).sort((a, b) => {
    const scoreA = a.evidencedRequiredCount * 3 + a.evidencedSupportingCount;
    const scoreB = b.evidencedRequiredCount * 3 + b.evidencedSupportingCount;
    if (scoreB !== scoreA) return scoreB - scoreA;
    // Tie-break: higher coverage ratio on required skills
    const ratioA = a.evidencedRequiredCount / a.totalRequiredCount;
    const ratioB = b.evidencedRequiredCount / b.totalRequiredCount;
    return ratioB - ratioA;
  });

  const bestRole = roles[0];
  const evidenceSufficiency = computeEvidenceSufficiency({
    verified: params.verified,
    rejected: params.rejected,
    bestRole,
    distinctSkillCount: distinctEvidencedSkills.length,
  });
  const lowConfidence = evidenceSufficiency.abstained;

  const recommendedRoleId: RoleId = bestRole.roleId;
  const activeRoleId: RoleId =
    params.requestedRoleId && ROLE_DEFINITIONS[params.requestedRoleId]
      ? params.requestedRoleId
      : recommendedRoleId;

  const activeDef = ROLE_DEFINITIONS[activeRoleId];

  // Build Evidence Map for active role (required first, then supporting)
  const orderedRoleSkills: { id: SkillId; importance: "required" | "supporting" }[] = [
    ...activeDef.requiredSkills.map((id) => ({ id, importance: "required" as const })),
    ...activeDef.supportingSkills.map((id) => ({ id, importance: "supporting" as const })),
  ];

  const evidenceMap: SkillEvidenceRow[] = orderedRoleSkills.map(({ id, importance }) => {
    const items = evidencedBySkill.get(id) ?? [];
    const def = SKILL_TAXONOMY[id];
    return {
      skillId: id,
      label: def.label,
      shortLabel: def.shortLabel,
      status: items.length > 0 ? "evidenced" : "not_demonstrated",
      importance,
      evidence: items,
    };
  });

  // Build prioritized roadmap (Top 1–3 un-evidenced required gaps in dependency order)
  const missingRequired = activeDef.requiredSkills.filter(
    (id) => !evidencedBySkill.has(id)
  );
  const missingSupporting = activeDef.supportingSkills.filter(
    (id) => !evidencedBySkill.has(id)
  );
  const gapQueue = [...missingRequired, ...missingSupporting].slice(0, 3);

  const roadmap: RoadmapTaskItem[] = gapQueue.map((skillId, idx) => {
    const def = SKILL_TAXONOMY[skillId];
    const pacedWeeks = Math.max(1, Math.ceil(def.estimatedHours / weeklyHours));
    const isRequired = activeDef.requiredSkills.includes(skillId);
    const whyNow =
      idx === 0
        ? `Highest-priority un-evidenced ${isRequired ? "core" : "supporting"} gap for ${activeDef.label}. Closing this unlocks the strongest next proof artifact.`
        : `Next un-evidenced ${isRequired ? "core" : "supporting"} gap for ${activeDef.label} once Step ${idx} is shipped.`;

    return {
      rank: idx + 1,
      skillId,
      skillLabel: def.label,
      deliverableTitle: def.deliverableTitle,
      deliverableDetail: def.deliverableDetail,
      estimatedHours: def.estimatedHours,
      pacedWeeks,
      proofArtifact: def.proofArtifact,
      doneCriterion: def.doneCriterion,
      sampleEvidenceLine: def.sampleEvidenceLine,
      whyNow,
    };
  });

  const confidenceNote = lowConfidence
    ? "Insufficient concrete evidence for a confident role recommendation. Add 2–3 lines describing specific things you built, queried, tested, or deployed (not just interests)."
    : `Recommended ${bestRole.label} based on ${bestRole.evidencedRequiredCount}/${bestRole.totalRequiredCount} evidenced core skills (${distinctEvidencedSkills.length} total verified skill areas).`;

  const timestamp = new Date().toISOString();
  const auditRecord: RecommendationAuditRecord = {
    taxonomyVersion: TAXONOMY_VERSION,
    timestamp,
    providerMode: params.meta.mode,
    isLiveAi: params.meta.isLiveAi,
    extractionModel: params.meta.extractionModel,
    verifierModel: params.meta.verifierModel,
    latencyMs: params.meta.latencyMs,
    acceptedEvidence: params.verified,
    rejectedEvidence: params.rejected,
    evidenceSufficiency,
  };

  return {
    lowConfidence,
    confidenceNote,
    evidenceSufficiency,
    auditRecord,
    recommendedRoleId,
    activeRoleId,
    weeklyHours,
    roles,
    evidenceMap,
    roadmap,
    verifiedEvidence: params.verified,
    rejectedClaims: params.rejected,
    meta: params.meta,
    limitations: {
      validates: [
        "Every evidenced skill maps to a real 1-based line number and an exact verbatim substring quote from your notes.",
        "Negated statements ('haven't tested yet') and future plans ('want to learn Docker') are rejected.",
        "Skill labels are checked against a strict allowlist and verified for domain-action alignment so misclassified quotes cannot affect recommendations.",
      ],
      cannotInfer: [
        "'Not demonstrated' means no evidence appeared in your text — it does NOT mean you lack the skill.",
        "Self-reported notes cannot verify code quality, edge-case rigor, or live execution without inspecting the actual repository.",
        "Sparse or aspiration-only notes cannot support a confident role recommendation.",
      ],
    },
  };
}
