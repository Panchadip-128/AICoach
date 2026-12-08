# Dataset Card — CareerProof Benchmark v1.0.0

**Dataset Hash:** `7893ca7f8ae701c1` · **Total Examples:** `53`  
**Annotation Status:** `synthetic/unreviewed` (author-constructed; NOT expert human-labeled).

## 1. Split Distribution
| Split | Count | Role |
| :--- | :---: | :--- |
| `train.jsonl` | 6 | Prompt/pattern development |
| `validation.jsonl` | 10 | Abstention threshold calibration (`selected_threshold=0.4`) |
| `test.jsonl` | 16 | Held-out primary evaluation |
| `adversarial.jsonl` | 10 | Negation, future intent, prompt injection, misclassified quotes, bare lists |
| `counterfactual.jsonl` | 11 | Identity & irrelevant perturbation invariance audit |

## 2. Anti-Leakage & Quality Checks
- Disjoint `group_id` enforced across `train`, `validation`, and `test`.
- Near-duplicate check across splits (Jaccard >= 0.80): `0` pairs detected.
- Verbatim exact-span invariant verified on 100% of gold claims.

## 3. Inter-Annotator Agreement Policy
Inter-annotator agreement (Cohen's κ / claim F1) is intentionally **not reported** in v1.0.0 because all examples are currently `synthetic/unreviewed`. IAA will be published only after ≥2 independent human annotators label a shared split.
