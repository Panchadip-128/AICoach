# Reproducibility Guide

**Recorded Manifest:** `research/results/run_manifest.json`  
- **Git Commit:** `5ffa4327f53fed7321e3ac2bcfb2fda48e4d6a73`  
- **Dataset Hash:** `7893ca7f8ae701c1`  
- **Prompt Template Hash:** `c054446ccd3e7030`  
- **Random Seed:** `42`  
- **Environment:** Python `3.14.2` · Node `v24.13.0`

## Exact Reproduction Commands
```bash
# 1. Install JS dependencies & compile TypeScript test/bridge modules
npm ci
npm run typecheck

# 2. Validate dataset schema, verbatim spans, group disjointness & near-duplicates
python research/validate_dataset.py

# 3. Run deterministic offline evaluation (B0-B7, ablations, calibration, counterfactuals)
npm run eval:deterministic

# 4. Regenerate SVG figures and research markdown cards from results/metrics.json
npm run research:report

# 5. Run TypeScript + Python test suites
npm test
python -m pytest research/tests -v

# 6. Optional live-model evaluation (requires real API credentials; never silently falls back)
GEMINI_API_KEY=<your-key> npm run eval:live
```
