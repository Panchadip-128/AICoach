# CareerProof Reproducible Research Pipeline (`research/`)

This directory implements the reproducible evaluation, baseline comparison, leave-one-gate-out ablation, calibration, counterfactual invariance, and artifact-generation pipeline for CareerProof.

## Architecture
- `ts_bridge.mjs`: Calls the **exact compiled TypeScript production verifier & planner** (`.test-dist/lib/careerproof/`) so all offline and live research metrics reflect the shipped product code without dual-implementation drift.
- `data/`: Versioned JSONL splits (`train`, `validation`, `test`, `adversarial`, `counterfactual`), JSON schema, and annotation guide.
- `validate_dataset.py`: Enforces schema compliance, 100% verbatim gold spans, disjoint `group_id` splits, and near-duplicate detection (Jaccard < 0.80).
- `evaluate.py`: Orchestrates deterministic (`--mode deterministic`) and optional live (`--mode live`) runs, recording commit SHA, dataset hash, prompt hash, seed, and machine-readable predictions.
- `generate_report.py`: Generates all 5 SVG figures and 5 governance/research markdown docs strictly from `results/metrics.json` and `results/error_analysis.csv`.

## One-Command Workflows
```bash
npm run eval:deterministic   # Compile TS bridge, validate dataset, run B0-B7 + ablations + calibration + counterfactuals
npm run eval:ablation        # Same unified pipeline outputting research/results/ablation_results.csv
npm run research:report      # Regenerate SVG charts & docs cards from results/metrics.json
npm run eval:live            # Optional live-model evaluation (explicitly logs credentials_unavailable if no key)
python -m pytest research/tests -v
```
