# Structured Error Analysis

**Generated From:** `research/results/error_analysis.csv` (`2026-12-08T15:22:27.544607+00:00`)

## 1. Error Distribution by Category (Test + Adversarial)
| Error Category | B1 Rule-Only Count | B7 Full 5-Gate Count |
| :--- | :---: | :---: |
| `depth_underestimation` | 5 | 1 |
| `domain_misalignment` | 10 | 0 |
| `extraction_omission` | 3 | 4 |
| `failure_to_abstain` | 2 | 0 |
| `inappropriate_abstention` | 1 | 1 |

## 2. Representative Failures (Synthetic Fixtures — No Private User Data)
- `tst-001` (`domain_misalignment` · `stats_ml`): Unsupported prediction (none): Implemented a sparse-attention transformer layer in PyTorch and ran seeded ablation studie
- `tst-002` (`domain_misalignment` · `finetuning_alignment`): Unsupported prediction (none): Served the 4-bit quantized checkpoint on vLLM with dynamic batching at 165ms p95 latency.
- `tst-002` (`domain_misalignment` · `python_core`): Unsupported prediction (none): Implemented an O(N log k) heap-based top-k candidate merger and LRU cache in Python.
- `tst-002` (`depth_underestimation` · `algorithms_coding`): Predicted applied vs gold production
- `tst-003` (`domain_misalignment` · `python_core`): Unsupported prediction (multi_skill_line): Built a FastAPI REST API orchestrating tool-calling AI agents over OpenSearch vector searc
- `tst-003` (`domain_misalignment` · `python_core`): Unsupported prediction (multi_skill_line): Wrote pytest unit tests validating valid, malformed, and missing tool arguments.
- `tst-003` (`depth_underestimation` · `automated_testing`): Predicted applied vs gold production
- `tst-004` (`depth_underestimation` · `deployment_ops`): Predicted foundational vs gold production
- `tst-005` (`depth_underestimation` · `data_viz_bi`): Predicted foundational vs gold applied
- `tst-007` (`domain_misalignment` · `stats_ml`): Unsupported prediction (none): Reproduced a NeurIPS contrastive retrieval paper in PyTorch and ran 4-seed ablation studie
- `tst-009` (`extraction_omission` · `web_backend_api`): Missed gold claim (non_native_english): I was making one Flask REST API server for hostel complain portal with proper JSON validat
- `tst-009` (`domain_misalignment` · `python_core`): Unsupported prediction (non_native_english): Automated pytest tests I added for valid input and missing recor

## 3. Evidence-Based Mitigations & Trade-Offs
- **`extraction_omission`**: *Cause:* Regex domain/action patterns miss indirect phrasing (e.g., 'put together', 'catches hallucinations') or typos ('transformr'). *Mitigation:* Use live semantic LLM extraction + fuzzy domain lemmatization in Gate 5. *Trade-off:* Relaxing Gate 5 improves recall on paraphrases/typos but risks higher domain-misalignment FPR.
- **`depth_overestimation`**: *Cause:* Keyword-based depth heuristic promotes applied claims containing words like 'validation' or 'schema'. *Mitigation:* Require co-occurrence of quantitative outcome or multi-case verification before assigning production tier. *Trade-off:* Stricter depth rules reduce overestimation but increase depth underestimation on concise bullets.
- **`depth_underestimation`**: *Cause:* Concise production claims without explicit trigger keywords fall back to applied/foundational. *Mitigation:* Collect human-annotated depth labels and train a lightweight calibrated ordinal classifier. *Trade-off:* Adds training/maintenance complexity compared to transparent regex heuristics.
- **`domain_misalignment`**: *Cause:* Keyword overlap across adjacent domains (e.g., ML serving vs deployment_ops). *Mitigation:* Add negative lookahead or NLI entailment verification (B8) on borderline domain claims. *Trade-off:* NLI adds ~150-400ms latency and requires live HF credentials.
