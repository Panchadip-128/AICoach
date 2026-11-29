import {
  ROLE_DEFINITIONS,
  ROLE_LIST,
  SKILL_TAXONOMY,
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

export interface CareerProofAnalysis {
  lowConfidence: boolean;
  confidenceNote: string;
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
  const lowConfidence =
    distinctEvidencedSkills.length < 2 || bestRole.evidencedRequiredCount < 1;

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

  return {
    lowConfidence,
    confidenceNote,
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
