import assert from "node:assert/strict";
import test from "node:test";
import { calculateMonthlyHonorSystem } from "../monthly-honor-engine.js";
import { CORE_HONOR_IDS, OFFICIAL_HONOR_IDS } from "../honor-details.js";

const players = [
  { playerId: "A", name: "甲", joinSeason: "S1" },
  { playerId: "B", name: "乙", joinSeason: "S1" },
  { playerId: "C", name: "丙", joinSeason: "S1" },
  { playerId: "D", name: "丁", joinSeason: "S1" }
];
const result = (playerId, score, options = {}) => ({ playerId, score, isMvp: false, isAbsent: false, ...options });
const game = (matchId, date, matchType, results, options = {}) => ({ matchId, season: "S1", round: Number(matchId.replace(/\D/g, "")), date, matchType, results, ...options });
const sampleMatches = [
  game("M01", "2026-01-03", "四人局", [result("A", 100, { isMvp: true }), result("B", 100, { isMvp: true }), result("C", 0), result("D", 10)]),
  game("M02", "2026-01-04", "五人局", [result("A", 80, { isMvp: true }), result("B", 0), result("C", 10), result("D", null, { isAbsent: true })]),
  game("M03", "2026-01-05", "四人局", [result("A", -20), result("B", -10), result("C", -10), result("D", null)]),
  game("M04", "2026-01-06", "五人局", [result("A", 0), result("B", null, { isAbsent: true }), result("C", 30), result("D", 20)], { isSplitSession: true })
];

test("H004 includes four-player, five-player and peak matches; zero is valid and absent/null are excluded", () => {
  const system = calculateMonthlyHonorSystem(players, sampleMatches, { asOf: new Date(2026, 1, 1) });
  const award = system.board.find(row => row.scope === "2026-01");
  assert.equal(award.status, "OFFICIAL_AWARDED");
  assert.deepEqual(award.winners, ["甲"]);
  const leader = award.details.ranking.find(row => row.playerId === "A");
  assert.equal(leader.metrics.games, 4);
  assert.equal(leader.metrics.totalStars, 9);
  assert.equal(leader.metrics.starEfficiency, 2.25);
  assert.equal(leader.mvpMatches.length, 2);
  assert.equal(award.details.ranking.some(row => row.playerId === "D"), false);
  assert.equal(system.honors.A[0].honorId, "H004");
});

test("the current month is provisional and is not added to the earned-honor archive", () => {
  const system = calculateMonthlyHonorSystem(players, sampleMatches, { asOf: new Date(2026, 0, 15) });
  const award = system.board.find(row => row.scope === "2026-01");
  assert.equal(award.status, "LIVE_CALCULATED");
  assert.deepEqual(award.winners, []);
  assert.deepEqual(award.leaders, ["甲"]);
  assert.equal(system.honors.A.length, 0);
});

test("three valid games are required; absent and null results do not satisfy the threshold", () => {
  const system = calculateMonthlyHonorSystem(players, sampleMatches.slice(0, 2), { asOf: new Date(2026, 1, 1) });
  const award = system.board.find(row => row.scope === "2026-01");
  assert.equal(award.status, "NOT_AWARDED");
  assert.equal(award.details.ranking.length, 0);
  assert.match(award.summary, /3场有效参赛门槛/);
});

test("equal MVP star efficiency is resolved by monthly total MVP stars", () => {
  const games = [
    game("M01", "2026-01-03", "四人局", [result("A", 65, { isMvp: true }), result("B", 80, { isMvp: true })]),
    game("M02", "2026-01-04", "五人局", [result("A", 65, { isMvp: true }), result("B", 80, { isMvp: true })]),
    game("M03", "2026-01-05", "四人局", [result("A", 0), result("B", 0)]),
    game("M04", "2026-01-06", "五人局", [result("A", null, { isAbsent: true }), result("B", 0)])
  ];
  const award = calculateMonthlyHonorSystem(players.slice(0, 2), games, { asOf: new Date(2026, 1, 1) }).board[0];
  const a = award.details.ranking.find(row => row.playerId === "A");
  const b = award.details.ranking.find(row => row.playerId === "B");
  assert.equal(a.metrics.starEfficiency, 2);
  assert.equal(b.metrics.starEfficiency, 2);
  assert.equal(b.metrics.totalStars, 8);
  assert.deepEqual(award.winners, ["乙"]);
  assert.equal(award.details.tiebreak.decidedLabel, "MVP累计星数");
});

test("a complete tie after every H004 criterion leaves the month unawarded", () => {
  const games = [1, 2, 3].map(n => game("M0" + n, "2026-01-0" + (n + 2), n === 2 ? "五人局" : "四人局", [result("A", 80, { isMvp: true }), result("B", 80, { isMvp: true })]));
  const award = calculateMonthlyHonorSystem(players.slice(0, 2), games, { asOf: new Date(2026, 1, 1) }).board[0];
  assert.equal(award.status, "NOT_AWARDED");
  assert.deepEqual(award.winners, []);
  assert.deepEqual(award.leaders, ["甲", "乙"]);
  assert.match(award.summary, /不予颁发/);
});

test("H004 is an official archive honor but is excluded from the existing GOAT core honor set", () => {
  assert.equal(OFFICIAL_HONOR_IDS.has("H004"), true);
  assert.equal(CORE_HONOR_IDS.has("H004"), false);
});