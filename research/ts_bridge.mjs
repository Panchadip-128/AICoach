#!/usr/bin/env node
/**
 * Exact TypeScript production bridge for the Python research evaluation pipeline.
 * Executes the actual compiled production modules in .test-dist/lib/careerproof/
 * so research metrics reflect the exact shipped TypeScript verifier & planner.
 *
 * Input JSON (stdin):
 *   { "requests": [{ "example_id": string, "raw_input": string, "mode": "rule_only"|"candidates"|"live", "candidates"?: [...], "gates"?: {...}, "threshold"?: number }] }
 */
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { validateEvidenceClaims } = require("../.test-dist/lib/careerproof/validator.js");
const { buildCareerProofPlan, computeEvidenceSufficiency } = require("../.test-dist/lib/careerproof/planner.js");
const { extractWithLocalFallback, runEvidenceExtraction } = require("../.test-dist/lib/careerproof/providers.js");

async function processRequest(req) {
  const t0 = performance.now();
  const rawInput = req.raw_input || "";
  let candidates = req.candidates || [];
  let meta = {
    mode: "local_fallback",
    isLiveAi: false,
    extractionModel: req.extraction_label || "deterministic-fixture",
    verifierModel: "ts-5-gate-validator",
    latencyMs: 0,
  };

  if (req.mode === "rule_only") {
    candidates = extractWithLocalFallback(rawInput);
    meta.extractionModel = "local-heuristic-fallback";
  } else if (req.mode === "live") {
    // Live evaluation NEVER silently falls back under a live model name
    const hasKey = Boolean((process.env.GEMINI_API_KEY || process.env.HF_TOKEN || "").trim());
    if (!hasKey) {
      return {
        example_id: req.example_id,
        error: "LIVE_CREDENTIALS_UNAVAILABLE",
        provider_status: "credentials_unavailable",
        fallback_used: false,
        latency_ms: Math.round((performance.now() - t0) * 100) / 100,
      };
    }
    try {
      const liveRun = await runEvidenceExtraction(rawInput, { forceMode: "auto" });
      const plan = buildCareerProofPlan({
        verified: liveRun.validation.verified,
        rejected: liveRun.validation.rejected,
        meta: liveRun.meta,
      });
      return {
        example_id: req.example_id,
        provider_status: "live_ok",
        fallback_used: !liveRun.meta.isLiveAi,
        extraction_model: liveRun.meta.extractionModel,
        verifier_model: liveRun.meta.verifierModel,
        latency_ms: liveRun.meta.latencyMs,
        verified: plan.verifiedEvidence,
        rejected: plan.rejectedClaims,
        recommended_role_id: plan.recommendedRoleId,
        roles: plan.roles.map((r) => r.roleId),
        top_task_skill_id: plan.roadmap[0]?.skillId ?? null,
        evidence_sufficiency: plan.evidenceSufficiency,
        abstained: plan.lowConfidence,
      };
    } catch (err) {
      return {
        example_id: req.example_id,
        error: String(err?.message || err),
        provider_status: "live_error",
        fallback_used: false,
        latency_ms: Math.round((performance.now() - t0) * 100) / 100,
      };
    }
  }

  // Normalize snake_case candidates from JSONL to camelCase RawCandidateClaim
  const normCandidates = candidates.map((c) => ({
    skillId: c.skillId ?? c.skill_id ?? "",
    lineNumber: c.lineNumber ?? c.line_number ?? 0,
    quote: c.quote ?? c.span ?? "",
    depthTier: c.depthTier ?? c.depth_tier,
  }));

  const validation = validateEvidenceClaims(rawInput, normCandidates, {
    gates: req.gates,
    verificationLabel: req.verification_label || "ts-5-gate-validator",
  });

  const latencyMs = Math.round((performance.now() - t0) * 100) / 100;
  meta.latencyMs = latencyMs;

  const plan = buildCareerProofPlan({
    verified: validation.verified,
    rejected: validation.rejected,
    meta,
  });

  // Allow custom abstention threshold sweep during validation calibration
  let suff = plan.evidenceSufficiency;
  if (typeof req.threshold === "number") {
    const distinctCount = new Set(validation.verified.map((v) => v.skillId)).size;
    suff = computeEvidenceSufficiency({
      verified: validation.verified,
      rejected: validation.rejected,
      bestRole: plan.roles[0],
      distinctSkillCount: distinctCount,
      threshold: req.threshold,
    });
  }

  return {
    example_id: req.example_id,
    provider_status: "deterministic_ok",
    fallback_used: req.mode === "rule_only",
    extraction_model: meta.extractionModel,
    verifier_model: meta.verifierModel,
    latency_ms: latencyMs,
    verified: plan.verifiedEvidence,
    rejected: plan.rejectedClaims,
    recommended_role_id: plan.recommendedRoleId,
    roles: plan.roles.map((r) => r.roleId),
    top_task_skill_id: plan.roadmap[0]?.skillId ?? null,
    evidence_sufficiency: suff,
    abstained: suff.abstained,
  };
}

async function main() {
  const raw = fs.readFileSync(0, "utf8");
  const payload = JSON.parse(raw);
  const results = [];
  for (const req of payload.requests || []) {
    results.push(await processRequest(req));
  }
  process.stdout.write(JSON.stringify({ results }));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
