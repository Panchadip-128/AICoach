#!/usr/bin/env node
/**
 * Reproducible benchmark runner for PathForge x CareerProof.
 * Usage:
 *   node benchmarks/run-benchmark.mjs [baseUrl]
 * Default baseUrl: https://careerproof-pathforge.vercel.app
 */

const baseUrl = (process.argv[2] || "https://careerproof-pathforge.vercel.app").replace(/\/$/, "");

async function timedPost(path, body) {
  const start = performance.now();
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const ms = Math.round(performance.now() - start);
  const data = await res.json();
  return { status: res.status, ms, data };
}

async function main() {
  console.log(`\nRunning CareerProof Benchmark against: ${baseUrl}\n`);

  const statusRes = await fetch(`${baseUrl}/api/evidence/status`);
  const statusJson = await statusRes.json();
  console.log("1. Provider Status:", statusRes.status, statusJson.mode, statusJson.extractionModel);

  const beforeNotes = [
    "Built a Flask REST endpoint for creating and fetching student tasks.",
    "Wrote a SQLite JOIN query to compute overdue course summaries.",
  ].join("\n");

  const r1 = await timedPost("/api/evidence/analyze", { input: beforeNotes, weeklyHours: 10, provider: "auto" });
  console.log(`2. Before Proof: HTTP ${r1.status} · ${r1.ms}ms · model=${r1.data?.meta?.extractionModel} · evidenced=${r1.data?.evidenceMap?.filter((e) => e.status === "evidenced").length} · nextTask=${r1.data?.roadmap?.[0]?.skillId}`);

  const negNotes = `${beforeNotes}\nI plan to add tests next weekend.`;
  const r2 = await timedPost("/api/evidence/analyze", { input: negNotes, roleId: r1.data?.activeRoleId, weeklyHours: 10, provider: "auto" });
  const testingAfterNeg = r2.data?.evidenceMap?.find((e) => e.skillId === "automated_testing")?.status;
  console.log(`3. Negative Control ("plan to add tests"): HTTP ${r2.status} · ${r2.ms}ms · testing=${testingAfterNeg} · blockedClaims=${r2.data?.rejectedClaims?.length}`);

  const afterNotes = `${beforeNotes}\nI wrote automated checks that tried valid input, malformed input, and a missing record against the Flask endpoint.`;
  const r3 = await timedPost("/api/evidence/analyze", { input: afterNotes, roleId: r1.data?.activeRoleId, weeklyHours: 10, provider: "auto" });
  const testingAfterReal = r3.data?.evidenceMap?.find((e) => e.skillId === "automated_testing")?.status;
  console.log(`4. After Plain-English Proof: HTTP ${r3.status} · ${r3.ms}ms · testing=${testingAfterReal} · nextTask=${r3.data?.roadmap?.[0]?.skillId}`);

  const r4 = await timedPost("/api/evidence/github", { repo: "pallets/flask" });
  console.log(`5. GitHub Repo Inspector (pallets/flask): HTTP ${r4.status} · ${r4.ms}ms · hasTests=${r4.data?.hasTestsInTree}`);
}

main().catch((err) => {
  console.error("Benchmark failed:", err);
  process.exit(1);
});
