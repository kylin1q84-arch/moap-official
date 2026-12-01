import assert from "node:assert/strict";
import test from "node:test";
import { buildGoatSystem, GOAT_HONOR_POLICY } from "../goat-engine.js";

const players = ["A", "B", "C", "D"].map((playerId, index) => ({
  playerId, name: ["甲", "乙", "丙", "丁"][index], joinSeason: "S1",
}));
const award = (honorId, scope, status) => ({ honorId, scope, ...(status ? { status } : {}) });
const monthly = count => Array.from({ length: count }, (_, index) =>
  award("H004", `2026-${String(index + 1).padStart(2, "0")}`, "OFFICIAL_AWARDED"));
const run = honors => buildGoatSystem(players, [], honors, {}).rows;
const byId = rows => Object.fromEntries(rows.map(row => [row.playerId, row]));

test("ten officially confirmed monthly honors equal one major official honor", () => {
  const rows = byId(run({
    A: monthly(10),
    B: [award("H001", "S1")],
    C: [award("H002", "S1")],
    D: [award("H003", "S1")],
  }));
  assert.equal(GOAT_HONOR_POLICY.monthlyHonorValue, 0.1);
  assert.equal(GOAT_HONOR_POLICY.majorHonorValue, 1);
  assert.equal(rows.A.monthlyAwards, 10);
  assert.equal(rows.A.adjustedHonorValue, 1);
  assert.equal(rows.B.adjustedHonorValue, 1);
  assert.equal(rows.C.adjustedHonorValue, 1);
  assert.equal(rows.D.adjustedHonorValue, 1);
  assert.equal(rows.A.breakdown.honors.score, rows.B.breakdown.honors.score);
  assert.equal(rows.A.breakdown.honors.score, rows.C.breakdown.honors.score);
  assert.equal(rows.A.breakdown.honors.score, rows.D.breakdown.honors.score);
});

test("monthly honors contribute only when officially confirmed and count once per month", () => {
  const rows = byId(run({
    A: [
      ...monthly(9),
      award("H004", "2026-01", "OFFICIAL_AWARDED"),
      award("H004", "2026-12", "PENDING_CONFIRMATION"),
      award("H004", "2026-11", "DATA_REVIEW"),
      award("H005", "2026-10", "OFFICIAL_AWARDED"),
    ],
    B: [award("H001", "S1")],
    C: [],
    D: [],
  }));
  assert.equal(rows.A.monthlyAwards, 9);
  assert.equal(rows.A.officialHonorCount, 9);
  assert.equal(rows.A.adjustedHonorValue, 0.9);
  assert.equal(rows.B.adjustedHonorValue, 1);
  assert.equal(rows.C.adjustedHonorValue, 0);
  assert.equal(rows.A.breakdown.honors.score, 36);
  assert.equal(rows.B.breakdown.honors.score, 40);
  assert.equal(rows.C.breakdown.honors.score, 0);
});

test("monthly honors do not alter career, records, or longevity components", () => {
  const baseline = byId(run({ A: [], B: [], C: [], D: [] }));
  const withMonthly = byId(run({ A: monthly(8), B: [], C: [], D: [] }));
  for (const key of ["career", "records", "longevity"]) {
    assert.equal(withMonthly.A.breakdown[key].score, baseline.A.breakdown[key].score);
  }
  assert.equal(withMonthly.A.monthlyAwards, 8);
  assert.match(withMonthly.A.evaluation.summary, /月最佳牌手8次/);
  assert.match(withMonthly.A.evaluation.facts[0], /加权荣誉值0.8/);
  assert.match(buildGoatSystem(players, [], {}, {}).methodology, /H004正式月最佳牌手×0.1/);
});

test("the GOAT honors ranking uses weighted honor value without changing major-honor priority", () => {
  const rows = run({
    A: monthly(10),
    B: [award("H001", "S1")],
    C: [award("H003", "S1")],
    D: monthly(9),
  });
  assert.equal(rows.find(row => row.playerId === "A").adjustedHonorValue, 1);
  assert.equal(rows.find(row => row.playerId === "B").adjustedHonorValue, 1);
  assert.equal(rows.find(row => row.playerId === "C").adjustedHonorValue, 1);
  assert.equal(rows.find(row => row.playerId === "D").adjustedHonorValue, 0.9);
  assert.equal(rows.find(row => row.playerId === "A").evaluation.facts[0].includes("月最佳牌手10次"), true);
});
