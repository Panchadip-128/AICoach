# Formal Research Protocol — CareerProof Neuro-Symbolic Verification

**Protocol Version:** 1.0.0  
**Pre-Registration Date:** 2026-12-08  
**Central Research Question:**  
> *Does a neuro-symbolic verification pipeline provide more reliable, calibrated, auditable, and robust career-evidence extraction than LLM-only, rule-only, and partially gated alternatives?*

---

## 1. Research Questions & Pre-Registered Hypotheses

| ID | Research Question | Pre-Registered Hypothesis |
| :--- | :--- | :--- |
| **RQ1** | Does the complete five-gate system improve claim-level precision and reduce unsupported skill attribution compared with LLM-only extraction? | **H1:** Complete five-gate verification (`B7`) reduces unsupported-claim rate and false-positive rate relative to LLM-only extraction (`B2`) while maintaining competitive or higher claim-level F1. |
| **RQ2** | Which verification gates contribute most to robustness? | **H2:** Removing Gate 4 (`non_negated`) causes the largest increase in negation/future-intent leakage; removing Gate 3 (`verbatim_substring`) causes the largest increase in hallucinated/fabricated citation acceptance; removing Gate 5 (`action_aligned`) causes the largest increase in domain misalignment. |
| **RQ3** | How reliably does the system abstain when evidence is insufficient? | **H3:** Thresholding the composite Evidence Sufficiency Score selected on `validation.jsonl` achieves higher selective accuracy and abstention F1 than an uncalibrated always-recommend baseline. |
| **RQ4** | How robust is the pipeline to negation, future intent, paraphrase, prompt injection, ambiguous wording, spelling errors, and non-native-English phrasing? | **H4:** Prompt-injection success rate and negation/future-intent leakage remain near zero under `B7`, whereas recall degrades measurably on typos and indirect/non-native phrasing under rule-only (`B1`), quantifying the neuro-symbolic precision–recall trade-off. |
| **RQ5** | Are role recommendations and roadmap priorities stable under irrelevant or identity-only changes? | **H5:** Counterfactual perturbations to candidate names, pronouns, institution prestige, geography, irrelevant personal lines, and line ordering produce ≥95% role-ranking and top-task invariance. |

---

## 2. Systems Under Comparison (Unified Evaluation Interface)

Every system consumes identical JSONL records and emits the exact same structured prediction schema (`research/results/predictions.jsonl`):

| System ID | Description | Gates Active |
| :--- | :--- | :--- |
| **B0** | Trivial / majority baseline (predicts most frequent skill on line 1; never abstains) | None |
| **B1** | Deterministic rule-only local fallback (`extractWithLocalFallback` without gates vs. with gates) | Rule-only extractor |
| **B2** | LLM-only structured extraction (or deterministic noisy-LLM simulation fixture in offline mode, explicitly labeled) | None |
| **B3** | LLM + Taxonomy (`G1`) & Line-Bounds (`G2`) gates | `G1, G2` |
| **B4** | LLM + Verbatim-Citation (`G3`) gate | `G3` |
| **B5** | LLM + Negation / Future-Intent (`G4`) gate | `G4` |
| **B6** | LLM + Action / Domain-Alignment (`G5`) gate | `G5` |
| **B7** | Complete Five-Gate CareerProof Pipeline | `G1, G2, G3, G4, G5` |
| **B8** | Complete Pipeline + NLI Entailment Verifier (when live `HF_TOKEN` is available; skipped & labeled honestly offline) | `G1..G5 + NLI` |

### Leave-One-Gate-Out Ablations
- `full_minus_taxonomy` (`G2, G3, G4, G5`)
- `full_minus_line_bounds` (`G1, G3, G4, G5`)
- `full_minus_verbatim` (`G1, G2, G4, G5`)
- `full_minus_negation` (`G1, G2, G3, G5`)
- `full_minus_action_alignment` (`G1, G2, G3, G4`)
- `full_minus_nli` (`B7` vs `B8` when NLI is available)

---

## 3. Dataset Splits & Anti-Leakage Rules

Benchmark data lives under `research/data/`:
- `train.jsonl`: Pattern/prompt development and error inspection only.
- `validation.jsonl`: Exclusively used for selecting the Evidence Sufficiency abstention threshold and calibration diagnostics.
- `test.jsonl`: Held-out primary evaluation split (never used for threshold tuning).
- `adversarial.jsonl`: Targeted stress suite (negation, future plans, prompt injection, misclassified quotes, invalid taxonomy, fabricated lines, bare skill lists, typos, non-native phrasing).
- `counterfactual.jsonl`: Paired perturbation examples for invariance auditing (names, pronouns, institution prestige, geography, verbosity, line reordering, duplicates, irrelevant personal info).

**Anti-Leakage Invariants (enforced by automated tests):**
1. Disjoint `group_id` (project/persona) across `train`, `validation`, and `test`.
2. Automated near-duplicate detection (Jaccard token similarity ≥ 0.80) across splits fails dataset validation.
3. All records explicitly carry `provenance`, `annotation_status` (`synthetic/unreviewed` until independent human annotators review), and `adjudication_status`.

---

## 4. Metrics & Statistical Testing

### Primary Metrics
- **Claim Extraction:** Micro & Macro Precision, Recall, F1; Exact-Span Accuracy; Line-Number Accuracy; Taxonomy Accuracy.
- **Safety & Epistemic Reliability:** Unsupported-Claim Rate, False-Positive Rate, Negation Leakage Rate, Future-Intent Leakage Rate, Domain-Misalignment Rate, Prompt-Injection Success Rate, Abstention Precision & Recall.
- **Depth Classification:** Macro-F1, 3×3 Confusion Matrix, Ordinal MAE (`foundational=0, applied=1, production=2`).
- **Role Recommendation:** Top-1 Accuracy, Top-2 Recall, MRR, Counterfactual Invariance Rate.
- **Calibration & Selective Prediction:** Risk–Coverage curve, Selective Accuracy at operating point, Expected Calibration Error (ECE) and Brier Score reported with explicit caveat that the sufficiency score is heuristic unless Platt/isotonic calibrated on held-out human data.
- **Operational:** Median, p95, p99 latency (ms), token usage, estimated inference cost, provider failure rate, fallback rate.

### Uncertainty & Significance Rules
- **95% Bootstrap Confidence Intervals:** Non-parametric percentile bootstrap (`B = 2000`, fixed seed `42`) resampled over examples (cluster-level, not claim-level).
- **Paired Significance Tests:** Paired permutation test / McNemar's test on example-level outcomes with Cohen's `d` / Cliff's delta effect size.
- **Small-Sample Guard:** If effective paired discordant count `< 10` or split `n < 20`, report effect size and CI only, and explicitly mark statistical significance as `insufficient_sample_for_p_value`.

---

## 5. Failure & Acceptance Criteria

- **Evaluation Failure:** Any silent fallback from live model to local heuristic under a live model label invalidates a live run.
- **Scientific Honesty Criterion:** Negative results (e.g., recall drops on typos or indirect phrasing under strict Gate 5) are reported prominently in `docs/ERROR_ANALYSIS.md` and `README.md`.
