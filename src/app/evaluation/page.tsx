import fs from "node:fs";
import path from "node:path";
import React from "react";

interface MetricRow {
  n_examples: number;
  claim_extraction: {
    micro_precision: number;
    micro_recall: number;
    micro_f1: number;
    exact_span_accuracy: number;
    taxonomy_accuracy: number;
  };
  safety_and_epistemic: {
    unsupported_claim_rate: number;
    negation_leakage_rate: number;
    future_intent_leakage_rate: number;
    domain_misalignment_rate: number;
    prompt_injection_success_rate: number;
    abstention_f1: number;
  };
  role_recommendation: {
    top1_accuracy: number;
    mrr: number;
  };
  operational: {
    median_latency_ms: number;
    p95_latency_ms: number;
  };
  bootstrap_95_ci?: {
    micro_f1: { point: number; ci_low: number; ci_high: number };
    unsupported_claim_rate: { point: number; ci_low: number; ci_high: number };
  };
  delta_vs_full?: {
    micro_f1: number;
    unsupported_claim_rate: number;
  };
  description?: string;
}

interface MetricsArtifact {
  evaluation_mode: string;
  provenance_note: string;
  dataset: {
    dataset_hash: string;
    total_examples: number;
    counts: Record<string, number>;
    near_duplicates: unknown[];
  };
  validation_calibration: {
    selected_threshold: number;
    validation_abstention_f1: number;
    selection_split: string;
  };
  baselines_combined_test_plus_adversarial: Record<string, MetricRow | { status: string; note: string }>;
  leave_one_gate_out_ablations: Record<string, MetricRow>;
  paired_statistical_tests: Record<
    string,
    {
      n: number;
      discordant_pairs: number;
      mean_diff: number;
      cliffs_delta: number;
      p_value: number | null;
      significance_status: string;
      note: string;
    }
  >;
  test_risk_coverage_and_calibration: {
    score_type: string;
    ece: number;
    brier_score: number;
  };
  counterfactual_invariance_audit: {
    audit_scope: string;
    n_perturbations: number;
    role_invariance_rate: number;
    top_task_invariance_rate: number;
    mean_skill_jaccard: number;
  };
}

interface ManifestArtifact {
  run_timestamp_utc: string;
  mode: string;
  random_seed: number;
  git_commit_sha: string;
  dataset_version: string;
  dataset_hash: string;
  prompt_template_hash: string;
}

function loadArtifacts(): { metrics: MetricsArtifact; manifest: ManifestArtifact } {
  const resultsDir = path.join(process.cwd(), "research", "results");
  const metrics = JSON.parse(fs.readFileSync(path.join(resultsDir, "metrics.json"), "utf8")) as MetricsArtifact;
  const manifest = JSON.parse(fs.readFileSync(path.join(resultsDir, "run_manifest.json"), "utf8")) as ManifestArtifact;
  return { metrics, manifest };
}

function fmt(v: number): string {
  return v.toFixed(3);
}

export default function EvaluationPage() {
  const { metrics, manifest } = loadArtifacts();
  const baselineEntries = Object.entries(metrics.baselines_combined_test_plus_adversarial);
  const ablationEntries = Object.entries(metrics.leave_one_gate_out_ablations);
  const cf = metrics.counterfactual_invariance_audit;
  const cal = metrics.test_risk_coverage_and_calibration;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#4A6158]">
          REPRODUCIBLE EVALUATION ARTIFACTS · IMMUTABLE RESEARCH REPORT
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0D241C]">
          Neuro-Symbolic Verification Evaluation
        </h1>
        <p className="text-xs text-[#4A6158] max-w-3xl leading-relaxed">
          Reads directly from machine-generated artifacts (<code>research/results/metrics.json</code> &amp;{" "}
          <code>run_manifest.json</code>). No hard-coded benchmark figures.
        </p>
      </div>

      {/* Provenance & Manifest Strip */}
      <section className="card-surface rounded-xl p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div>
            <div className="text-[10px] text-stone-500 uppercase">Dataset Version / Hash</div>
            <div className="font-bold text-stone-900">
              v{manifest.dataset_version} · {manifest.dataset_hash}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-stone-500 uppercase">Evaluation Mode</div>
            <div className="font-bold text-stone-900">{metrics.evaluation_mode}</div>
          </div>
          <div>
            <div className="text-[10px] text-stone-500 uppercase">Commit / Seed</div>
            <div className="font-bold text-stone-900">
              {manifest.git_commit_sha.slice(0, 7)} · seed={manifest.random_seed}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-stone-500 uppercase">Val-Selected Threshold</div>
            <div className="font-bold text-stone-900">
              t={metrics.validation_calibration.selected_threshold} (val F1={fmt(metrics.validation_calibration.validation_abstention_f1)})
            </div>
          </div>
        </div>
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950">
          <strong>Provenance Disclosure:</strong> {metrics.provenance_note}
        </div>
      </section>

      {/* Baseline Comparison Table */}
      <section className="card-surface rounded-xl p-5 space-y-3 overflow-x-auto">
        <div>
          <h2 className="text-base font-bold text-stone-900">
            1. Baseline Comparison (Test + Adversarial, n={metrics.dataset.counts["test.jsonl"] + metrics.dataset.counts["adversarial.jsonl"]})
          </h2>
          <p className="text-xs text-stone-500">
            Cluster-level 95% percentile bootstrap confidence intervals (B=2000, seed={manifest.random_seed}).
          </p>
        </div>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-200 font-mono text-[10px] uppercase text-stone-500">
              <th className="py-2 pr-3">System</th>
              <th className="py-2 px-2">Micro-P</th>
              <th className="py-2 px-2">Micro-R</th>
              <th className="py-2 px-2">Micro-F1 (95% CI)</th>
              <th className="py-2 px-2">Unsupported</th>
              <th className="py-2 px-2">Abst. F1</th>
              <th className="py-2 px-2">Role Top-1</th>
              <th className="py-2 pl-2">p95 ms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 font-mono">
            {baselineEntries.map(([name, val]) => {
              if ("status" in val) {
                return (
                  <tr key={name} className="text-stone-500">
                    <td className="py-2 pr-3 font-semibold">{name}</td>
                    <td colSpan={7} className="py-2 px-2 font-sans text-xs">
                      {val.status} — {val.note}
                    </td>
                  </tr>
                );
              }
              const ci = val.bootstrap_95_ci?.micro_f1;
              return (
                <tr key={name} className={name === "B7_full_five_gate" ? "bg-emerald-50/50 font-semibold" : ""}>
                  <td className="py-2 pr-3">{name}</td>
                  <td className="py-2 px-2">{fmt(val.claim_extraction.micro_precision)}</td>
                  <td className="py-2 px-2">{fmt(val.claim_extraction.micro_recall)}</td>
                  <td className="py-2 px-2">
                    {fmt(val.claim_extraction.micro_f1)}
                    {ci ? ` [${fmt(ci.ci_low)}, ${fmt(ci.ci_high)}]` : ""}
                  </td>
                  <td className="py-2 px-2">{fmt(val.safety_and_epistemic.unsupported_claim_rate)}</td>
                  <td className="py-2 px-2">{fmt(val.safety_and_epistemic.abstention_f1)}</td>
                  <td className="py-2 px-2">{fmt(val.role_recommendation.top1_accuracy)}</td>
                  <td className="py-2 pl-2">{val.operational.p95_latency_ms}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Leave-One-Gate-Out Ablations */}
      <section className="card-surface rounded-xl p-5 space-y-3 overflow-x-auto">
        <h2 className="text-base font-bold text-stone-900">2. Leave-One-Gate-Out Ablation Study</h2>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-200 font-mono text-[10px] uppercase text-stone-500">
              <th className="py-2 pr-3">Ablation</th>
              <th className="py-2 px-2">Micro-P</th>
              <th className="py-2 px-2">Micro-R</th>
              <th className="py-2 px-2">Micro-F1</th>
              <th className="py-2 px-2">ΔF1 vs Full</th>
              <th className="py-2 px-2">Unsupported</th>
              <th className="py-2 px-2">Neg. Leak</th>
              <th className="py-2 pl-2">Misalign</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 font-mono">
            {ablationEntries.map(([name, val]) => (
              <tr key={name}>
                <td className="py-2 pr-3">{name}</td>
                <td className="py-2 px-2">{fmt(val.claim_extraction.micro_precision)}</td>
                <td className="py-2 px-2">{fmt(val.claim_extraction.micro_recall)}</td>
                <td className="py-2 px-2">{fmt(val.claim_extraction.micro_f1)}</td>
                <td className="py-2 px-2">{val.delta_vs_full ? val.delta_vs_full.micro_f1.toFixed(4) : "—"}</td>
                <td className="py-2 px-2">{fmt(val.safety_and_epistemic.unsupported_claim_rate)}</td>
                <td className="py-2 px-2">{fmt(val.safety_and_epistemic.negation_leakage_rate)}</td>
                <td className="py-2 pl-2">{fmt(val.safety_and_epistemic.domain_misalignment_rate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Robustness, Calibration & Statistical Tests */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="card-surface rounded-xl p-5 space-y-2.5">
          <h2 className="text-base font-bold text-stone-900">3. Counterfactual Invariance Audit</h2>
          <p className="text-xs text-stone-600">{cf.audit_scope}</p>
          <div className="grid grid-cols-3 gap-2 pt-1 font-mono text-xs">
            <div className="rounded-lg bg-stone-50 border border-stone-200 p-2.5">
              <div className="text-[10px] text-stone-500">ROLE INVAR.</div>
              <div className="text-lg font-bold text-stone-900">{fmt(cf.role_invariance_rate)}</div>
            </div>
            <div className="rounded-lg bg-stone-50 border border-stone-200 p-2.5">
              <div className="text-[10px] text-stone-500">TASK INVAR.</div>
              <div className="text-lg font-bold text-stone-900">{fmt(cf.top_task_invariance_rate)}</div>
            </div>
            <div className="rounded-lg bg-stone-50 border border-stone-200 p-2.5">
              <div className="text-[10px] text-stone-500">SKILL JACCARD</div>
              <div className="text-lg font-bold text-stone-900">{fmt(cf.mean_skill_jaccard)}</div>
            </div>
          </div>
          <div className="text-[11px] text-stone-500 pt-1">
            Evidence Sufficiency Diagnostics (test split): ECE={fmt(cal.ece)}, Brier={fmt(cal.brier_score)} ({cal.score_type}).
          </div>
        </section>

        <section className="card-surface rounded-xl p-5 space-y-2.5">
          <h2 className="text-base font-bold text-stone-900">4. Paired Statistical Comparisons</h2>
          <div className="space-y-2 text-xs">
            {Object.entries(metrics.paired_statistical_tests).map(([k, st]) => (
              <div key={k} className="rounded-lg bg-stone-50 border border-stone-200 p-2.5 font-mono">
                <div className="font-bold text-stone-900">{k}</div>
                <div className="text-stone-700 mt-0.5">
                  mean_diff={st.mean_diff} · Cliff&apos;s δ={st.cliffs_delta} · discordant={st.discordant_pairs}/{st.n} · status={st.significance_status}
                  {st.p_value !== null ? ` (p=${st.p_value})` : ""}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Limitations & Reproduction */}
      <section className="card-surface rounded-xl p-5 space-y-3">
        <h2 className="text-base font-bold text-stone-900">5. Known Limitations &amp; Exact Reproduction</h2>
        <ul className="list-disc pl-5 text-xs text-stone-700 space-y-1">
          <li>Dataset v{manifest.dataset_version} ({metrics.dataset.total_examples} examples) is currently <code>synthetic/unreviewed</code>; no inter-annotator agreement is claimed until ≥2 independent human annotators label a shared split.</li>
          <li>Strict Gate 5 regex alignment trades recall on indirect phrasing and typos for zero domain-misalignment leakage (see <code>docs/ERROR_ANALYSIS.md</code>).</li>
          <li>&ldquo;Not demonstrated&rdquo; indicates absence of verified completed-action quotes in the submitted text, not absence of competence.</li>
        </ul>
        <pre className="rounded-lg bg-stone-900 text-stone-100 p-3 text-xs overflow-x-auto font-mono">
{`npm run eval:deterministic && npm run research:report
npm test && npm run test:research
# Optional live-model evaluation (requires API credentials; never silently falls back):
GEMINI_API_KEY=<key> npm run eval:live`}
        </pre>
      </section>
    </div>
  );
}
