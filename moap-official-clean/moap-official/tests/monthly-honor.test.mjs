import assert from "node:assert/strict";
import test from "node:test";
import { H004_POLICY_VERSION, calculateMonthlyHonorSystem, monthlyHonorEvidence, monthlyHonorSourceStatuses } from "../monthly-honor-engine.js";
import { MONTHLY_HONOR_CONFIRMATIONS } from "../monthly-honor-archive.js";
import { CORE_HONOR_IDS, OFFICIAL_HONOR_IDS } from "../honor-details.js";
import { isPeakMatch } from "../match-format.js";
import { comparePlayers, preparePlayerComparison } from "../player-compare.js";

const players = ["A", "B", "C", "D", "E"].map((playerId, index) =>
  ({ playerId, name: ["甲", "乙", "丙", "丁", "戊"][index], joinSeason: "S1" }));
function game(round, scores, options = {}) {
  const high = Math.max(...scores.filter(score => score !== null));
  return {
    matchId: "M" + round, date: `2026-01-0${round + 2}`, season: "S1", round,
    matchType: scores.filter(score => score !== null).length === 5 ? "五人局" : "四人局",
    results: players.map(({ playerId }, index) => ({
      playerId, score: scores[index], isAbsent: scores[index] === null, isMvp: scores[index] === high,
    })),
    ...options,
  };
}
const games = [
  game(1, [100, 0, -50, -50, null]),
  game(2, [80, 0, -40, -25, -15]),
  game(3, [0, 30, -10, -20, null], { isSplitSession: true, sourceMatchIds: ["M3a", "M3b"] }),
];
const close = "2026-01-31T16:00:00Z";
const policies = (matches, winnerId, confirmedAt = "2026-02-01") => ({
  "2026-01": { winnerId, confirmedAt, policyVersion: H004_POLICY_VERSION, evidence: monthlyHonorEvidence(matches) },
});
const run = (matches, options = {}) => calculateMonthlyHonorSystem(players, matches, {
  asOf: close, source: "cloud", sourceStatuses: new Map(matches.map(match => [match.matchId, "official"])), ...options,
});

test("four-, five-player and official peak matches count, and zero is valid", () => {
  assert.equal(isPeakMatch(games[2]), true);
  const { board: [award], honors } = run(games);
  assert.equal(award.status, "PENDING_CONFIRMATION");
  assert.equal(award.details.proposedWinnerId, "A");
  assert.deepEqual(award.winners, []);
  const [leader] = award.details.ranking;
  assert.equal(leader.metrics.games, 3);
  assert.equal(leader.metrics.totalStars, 9);
  assert.equal(leader.metrics.starEfficiency, 3);
  assert.equal(leader.metrics.nonNegativeRate, 1);
  assert.equal(leader.mvpMatches.length, 2);
  assert.equal(award.details.ranking.some(row => row.playerId === "E"), false);
  assert.deepEqual(honors.A, []);
});

test("Shanghai calendar boundary and matching, dated evidence are required for official archival", () => {
  const confirmations = policies(games, "A");
  const before = run(games, { asOf: "2026-01-31T15:59:59Z", confirmations });
  assert.equal(before.board[0].status, "LIVE_CALCULATED");
  assert.deepEqual(before.honors.A, []);
  const after = run(games, { confirmations });
  assert.equal(after.board[0].status, "OFFICIAL_AWARDED");
  assert.deepEqual(after.board[0].winnerIds, ["A"]);
  assert.equal(after.honors.A[0].details.confirmationDate, "2026-02-01");
  assert.equal(after.honors.A[0].scope, "2026-01");
  assert.equal(run(games, { confirmations: policies(games, "A", "2026-01-31") }).board[0].status, "DATA_REVIEW");
  assert.equal(run(games, { confirmations: policies(games, "A", "2026-02-02") }).board[0].status, "DATA_REVIEW");
  assert.equal(run(games, { confirmations: policies(games, "B") }).board[0].status, "DATA_REVIEW");
});

test("cached snapshots, corrected or missing scores, and unverified halves cannot award", () => {
  const confirmations = policies(games, "A");
  const corrected = [game(1, [101, 0, -51, -50, null]), ...games.slice(1)];
  const missing = [game(1, [100, 0, -50, -50, null]), ...games.slice(1)];
  missing[0].results[0].score = null;
  const statuses = monthlyHonorSourceStatuses(
    [{ id: "M1", status: "official" }, { id: "M2", status: "official" },
      { id: "M3a", status: "official" }, { id: "M3b", status: "draft" }], games);
  assert.equal(statuses.get("M3"), "unverified");
  const reviews = [
    run(games, { source: "snapshot", confirmations }),
    run(games, { sourceComplete: false, confirmations }),
    run(games, { sourceStatuses: statuses, confirmations }),
    run(corrected, { confirmations }),
    run(missing, { confirmations: policies(missing, "A") }),
  ];
  for (const review of reviews) {
    assert.equal(review.board[0].status, "DATA_REVIEW");
    assert.deepEqual(review.honors.A, []);
  }
});

test("months below three official matches skip evaluation and confirmation", () => {
  const sourceStatuses = new Map([["M1", "official"], ["M2", "official"], ["M3", "void"]]);
  const beforeClose = run(games, { sourceStatuses, asOf: "2026-01-31T15:59:59Z" }).board[0];
  assert.equal(beforeClose.status, "INSUFFICIENT_MATCHES");
  assert.equal(beforeClose.details.officialMatchCount, 2);
  assert.match(beforeClose.summary, /满 3 场后开始评选/);

  const { board: [closed], honors } = run(games, { sourceStatuses, confirmations: policies(games.slice(0, 2), null) });
  assert.equal(closed.status, "INSUFFICIENT_MATCHES");
  assert.match(closed.summary, /未达到 3 场评选门槛/);
  assert.deepEqual(closed.details.ranking, []);
  assert.equal(closed.details.confirmationDate, null);
  assert.deepEqual(honors.A, []);

  const afterThird = run(games, { asOf: "2026-01-31T15:59:59Z" }).board[0];
  assert.equal(afterThird.status, "LIVE_CALCULATED");
  assert.equal(afterThird.details.officialMatchCount, 3);
  assert.equal(afterThird.details.proposedWinnerId, "A");
});

test("equal MVP star efficiency is resolved by total stars using real valid records", () => {
  const tied = [
    game(1, [65, 0, -35, -30, null]), game(2, [65, 0, -35, -30, null]),
    game(3, [0, 80, -40, -40, null]), game(4, [null, 80, -40, -20, -20]),
  ];
  const { board: [award] } = run(tied, { confirmations: policies(tied, "B") });
  assert.deepEqual(award.winnerIds, ["B"]);
  assert.equal(award.details.ranking[0].metrics.starEfficiency, 2);
  assert.equal(award.details.ranking[1].metrics.starEfficiency, 2);
  assert.equal(award.details.tiebreak.decidedBy, "totalStars");
});

test("a full tie is never awarded and can be archived as no award", () => {
  const tied = [1, 2, 3].map(round => game(round, [80, 80, -80, -80, null]));
  const { board: [award], honors } = run(tied, { confirmations: policies(tied, null) });
  assert.equal(award.status, "NOT_AWARDED");
  assert.deepEqual(award.winnerIds, []);
  assert.deepEqual(award.leaders, ["甲", "乙"]);
  assert.equal(award.details.tiebreak.triggered, true);
  assert.equal(award.details.tiebreak.decidedBy, null);
  assert.deepEqual(honors.A, []);
});

test("VS displays confirmed calendar months once in career mode; season honors remain separate", () => {
  assert.equal(OFFICIAL_HONOR_IDS.has("H004"), false);
  assert.equal(CORE_HONOR_IDS.has("H004"), false);
  const official = run(games, { confirmations: policies(games, "A") }).honors.A[0];
  const index = preparePlayerComparison({
    players, matches: games, goat: [],
    honors: { A: [official, official, { ...official, scope: "2026-02", status: "PENDING_CONFIRMATION" },
      { ...official, scope: "S1" }, { honorId: "H001", scope: "S1" }] },
  });
  const career = comparePlayers(index, "A", "B");
  assert.deepEqual(career.monthlyHonors, [["2026-01"], []]);
  assert.deepEqual(career.honors.find(row => row.honorId === "H001").seasons, [["S1"], []]);
  assert.equal(career.honors.some(row => row.honorId === "H004"), false);
  assert.equal(comparePlayers(index, "A", "B", "S1").monthlyHonors, null);
});


test("H004 V2 compares MVP count before any star-level distribution", () => {
  const tied = [
    game(1, [70, 0, -35, -35, null]), game(2, [0, 55, -25, -30, null]),
    game(3, [0, 30, -15, -15, null]),
  ];
  const { board: [award] } = run(tied, { confirmations: policies(tied, "B") });
  assert.deepEqual(award.winnerIds, ["B"]);
  assert.equal(award.details.tiebreak.decidedBy, "mvpCount");
  assert.deepEqual(award.details.formula.map(row => row.指标),
    ["MVP星效", "MVP累计星数", "MVP总次数", "MVP场次累计积分", "当月场均积分"]);
});

test("H004 V2 leaves an award vacant when five criteria tie even if non-negative rate differs", () => {
  const tied = [
    game(1, [70, 0, -35, -35, null]), game(2, [0, 70, -35, -35, null]),
    game(3, [-10, -20, 40, -10, null]), game(4, [-10, 0, 30, -20, null]),
  ];
  const { board: [award] } = run(tied, { confirmations: policies(tied, null) });
  assert.equal(award.status, "NOT_AWARDED");
  assert.deepEqual(award.leaders, ["甲", "乙"]);
  assert.equal(award.details.ranking[0].metrics.nonNegativeRate, 0.5);
  assert.equal(award.details.ranking[1].metrics.nonNegativeRate, 0.75);
});

test("all existing H004 archive records replay under V2 without changing match evidence", () => {
  assert.equal(H004_POLICY_VERSION, 2);
  for (const [month, record] of Object.entries(MONTHLY_HONOR_CONFIRMATIONS)) {
    const matches = JSON.parse(record.evidence).map(([matchId, date, season, round, matchType, sourceMatchIds, results]) => ({
      matchId, date, season, round, matchType, sourceMatchIds,
      results: results.map(([playerId, score, isAbsent, isMvp]) => ({ playerId, score, isAbsent, isMvp })),
    }));
    const archivedPlayers = [...new Set(matches.flatMap(match => match.results.map(row => row.playerId)))].sort()
      .map(playerId => ({ playerId, name: playerId, joinSeason: "S1" }));
    assert.equal(record.policyVersion, H004_POLICY_VERSION);
    assert.equal(monthlyHonorEvidence(matches), record.evidence);
    const { board: [award] } = calculateMonthlyHonorSystem(archivedPlayers, matches, {
      asOf: record.confirmedAt + "T12:00:00+08:00", source: "cloud",
      sourceStatuses: new Map(matches.map(match => [match.matchId, "official"])),
      confirmations: { [month]: record },
    });
    assert.equal(award.status, record.winnerId ? "OFFICIAL_AWARDED" : "NOT_AWARDED");
    assert.deepEqual(award.winnerIds, record.winnerId ? [record.winnerId] : []);
  }
  assert.equal(MONTHLY_HONOR_CONFIRMATIONS["2026-08"].winnerId, "P001");
});

import { approvedHandMatch } from "../approved-match66.js";
test("V5.12.2 confirmed H004 evidence matches approved hand ledgers; corrected months retain their winners",()=>{
 const allMatches=Object.values(MONTHLY_HONOR_CONFIRMATIONS).flatMap(record=>JSON.parse(record.evidence).map(([matchId,date,season,round,matchType,sourceMatchIds,results])=>({matchId,date,season,round,matchType,sourceMatchIds,results:results.map(([playerId,score,isAbsent,isMvp])=>({playerId,score,isAbsent,isMvp}))})));
 const ids=[...new Set(allMatches.flatMap(m=>m.results.map(r=>r.playerId)))].sort(),archivedPlayers=ids.map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
 for(const match of allMatches){const approved=approvedHandMatch(match.matchId);if(!approved)continue;for(const row of match.results){assert.equal(row.score,approved.scores[row.playerId]??null,match.matchId+" "+row.playerId);assert.equal(row.isAbsent,!Object.hasOwn(approved.scores,row.playerId));assert.equal(row.isMvp,approved.scores[row.playerId]===Math.max(...Object.values(approved.scores)));}}
 const options={asOf:"2026-12-11T12:00:00+08:00",source:"cloud",sourceStatuses:new Map(allMatches.map(m=>[m.matchId,"official"])),confirmations:MONTHLY_HONOR_CONFIRMATIONS};
 const result=calculateMonthlyHonorSystem(archivedPlayers,allMatches,options);
 assert.equal(result.board.filter(b=>b.status==="OFFICIAL_AWARDED").length,18);
 for(const [month,id,stars,total] of [["2026-08","P001",0.75,131],["2026-09","P001",1/3,-13],["2026-11","P002",1,83]]){const award=result.board.find(b=>b.scope===month);assert.equal(award.status,"OFFICIAL_AWARDED");assert.deepEqual(award.winnerIds,[id]);assert.equal(award.details.ranking[0].metrics.starEfficiency,stars);assert.equal(award.details.ranking[0].metrics.total,total);assert.equal(award.details.confirmationDate,"2026-12-11");assert.equal(result.honors[id].filter(h=>h.scope===month&&h.honorId==="H004").length,1);}
 assert.equal(result.honors.P002.filter(h=>h.honorId==="H004").length,2);
 const changed=structuredClone(allMatches);const last=changed.find(m=>m.matchId==="MOAP0079");last.results.find(r=>r.playerId==="P002").score--;last.results.find(r=>r.playerId==="P001").score++;
 const rejected=calculateMonthlyHonorSystem(archivedPlayers,changed,options);
 assert.equal(rejected.board.find(b=>b.scope==="2026-11").status,"DATA_REVIEW");assert.ok(!rejected.honors.P002.some(h=>h.scope==="2026-11"));
});
