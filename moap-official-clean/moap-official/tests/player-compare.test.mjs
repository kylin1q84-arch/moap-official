import assert from "node:assert/strict";
import test from "node:test";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
import { comparePlayers, filterSharedMatches, preparePlayerComparison } from "../player-compare.js";

const result = (playerId, score, { isMvp = false, isAbsent = false } = {}) => ({
  playerId, score, isMvp, isAbsent,
});
const A = (score, flags) => result("A", score, flags);
const B = (score, flags) => result("B", score, flags);
const game = (matchId, season, date, round, matchType, ...results) => ({
  matchId, season, date, round, matchType, venue: "测试场地", results,
});
const data = {
  players: [
    { playerId: "A", name: "甲", joinSeason: "S1" },
    { playerId: "B", name: "乙", joinSeason: "S2" },
  ],
  goat: [{ playerId: "A", goatIndex: 91.4, rank: 2 }, { playerId: "B", goatIndex: 95, rank: 1 }],
  honors: {
    A: [{ honorId: "H001", scope: "S1" }, { honorId: "H001", scope: "S3" },
      { honorId: "H003", scope: "S1" }, { honorId: "H004", scope: "S1" }],
    B: [{ honorId: "H002", scope: "S2" }, { honorId: "H003", scope: "S3" }],
  },
  seasons: [{ id: "S1" }, { id: "S2" }, { id: "S3" }, { id: "S4" }],
  matches: [
    game("MOAP0006", "S3", "2026-03-01", 2, "五人局", A(13), B(15, { isMvp: true })),
    game("MOAP0004", "S2", "2026-02-02", 3, "四人局", A(4), B(null, { isMvp: true })),
    game("MOAP0001", "S1", "2026-01-01", 1, "四人局", A(5, { isMvp: true })),
    game("MOAP0003", "S2", "2026-02-01", 2, "五人局", A(-90, { isAbsent: true, isMvp: true }), B(10, { isMvp: true })),
    game("MOAP0002", "S2", "2026-02-01", 1, "四人局", A(0), B(0)),
    game("MOAP0005", "S3", "2026-03-01", 1, "五人局", A(-5), B(-10)),
  ],
};
const build = (season = "all") => comparePlayers(preparePlayerComparison(data), "A", "B", season);

test("career totals, averages, extrema and original GOAT values", () => {
  const { performance: [a, b], goat } = build();
  assert.deepEqual([a.games, a.total, a.average, a.best, a.worst], [5, 17, 3.4, 13, -5]);
  assert.deepEqual([b.games, b.total, b.average, b.best, b.worst], [4, 15, 3.75, 15, -10]);
  assert.deepEqual(goat, data.goat.map(({ goatIndex, rank }) => ({ goatIndex, rank })));
});

test("head-to-head uses only joint valid games, classifies ties and accumulates directional differences", () => {
  assert.deepEqual(build().shared, {
    games: 3, aLeads: 1, bLeads: 1, ties: 1, aTotal: 8, bTotal: 5,
    aMvps: 0, bMvps: 1, difference: 3,
  });
  const reversed = comparePlayers(preparePlayerComparison(data), "B", "A").shared;
  assert.deepEqual([reversed.aTotal, reversed.bTotal, reversed.aMvps, reversed.bMvps, reversed.difference], [5, 8, 1, 0, -3]);
});

test("absence and null are excluded; zero is a valid non-negative score", () => {
  const { trajectory, performance: [a, b] } = build();
  assert.deepEqual(trajectory.map(row => [row.a.score, row.b.score]), [
    [5, null], [0, 0], [null, 10], [4, null], [-5, -10], [13, 15],
  ]);
  assert.deepEqual([a.nonNegativeRate, b.nonNegativeRate], [4 / 5, 3 / 4]);
});

test("MVP counts only eligible results and supports both players as MVP in a shared game", () => {
  const { performance: [a, b] } = build();
  assert.deepEqual([a.mvps, a.mvpRate, b.mvps, b.mvpRate], [1, 1 / 5, 2, 2 / 4]);
  const sharedMvpData = {
    ...data, matches: [game("MOAP0008", "S3", "2026-03-03", 3, "五人局",
      A(8, { isMvp: true }), B(8, { isMvp: true }))],
  };
  const { shared } = comparePlayers(preparePlayerComparison(sharedMvpData), "A", "B");
  assert.deepEqual([shared.games, shared.ties, shared.aMvps, shared.bMvps], [1, 1, 1, 1]);
});

test("non-negative streak uses calendar and round order, skips missing scores, breaks on negatives", () => {
  const { trajectory, performance: [a, b] } = build();
  assert.deepEqual(trajectory.map(row => row.matchId), [
    "MOAP0001", "MOAP0002", "MOAP0003", "MOAP0004", "MOAP0005", "MOAP0006",
  ]);
  assert.deepEqual([a.longest, b.longest], [3, 2]);
});

test("season filters consistently scope metrics, details, trajectories, season rows and honors; GOAT stays career-wide", () => {
  const expected = [[5, 0, 0], [4, 10, 1], [8, 5, 2], [0, 0, 0]];
  for (const id of ["S1", "S2", "S3", "S4"]) {
    const scoped = build(id);
    assert.deepEqual(scoped.bySeason.map(row => row.id), [id]);
    assert.ok(scoped.trajectory.every(row => row.season === id));
    assert.ok(scoped.details.every(row => row.season === id));
    assert.deepEqual(scoped.performance, [scoped.bySeason[0].a, scoped.bySeason[0].b]);
    assert.deepEqual([...scoped.performance.map(row => row.total), scoped.shared.games], expected[Number(id.slice(1)) - 1]);
    assert.ok(scoped.honors.every(row => row.seasons.flat().every(s => s === id)));
    assert.deepEqual(scoped.goat, build().goat);
  }
  const { trajectory: s2 } = build("S2");
  assert.deepEqual(s2.map(row => [row.a.total, row.a.average, row.b.mvps]), [[0, 0, 0], [0, 0, 1], [4, 2, 1]]);
  assert.equal(build("S4").trajectory.length, 0);
});

test("correct season starts, including a player who had not joined and a season with no games", () => {
  const [s1, s2, s3, s4] = build().bySeason;
  assert.equal(s1.b.beforeJoin, true);
  assert.equal(s1.b.games, 0);
  assert.equal(s1.b.average, null);
  assert.deepEqual([s2.b.games, s2.b.total, s3.b.games, s3.b.total], [2, 10, 2, 5]);
  assert.equal(s4.b.beforeJoin, false);
  assert.equal(s4.b.nonNegativeRate, null);
});

test("four-person and five-person games remain independent", () => {
  const [s1, s2, s3] = build().bySeason;
  assert.deepEqual([s1.a.four.total, s1.a.four.games, s1.a.five.games], [5, 1, 0]);
  assert.deepEqual([s2.b.four.total, s2.b.four.games, s2.b.five.total, s2.b.five.games], [0, 1, 10, 1]);
  assert.deepEqual([s3.a.four.games, s3.a.five.total, s3.a.five.average], [0, 8, 4]);
});

test("duplicate or unavailable player selections are rejected", () => {
  const index = preparePlayerComparison(data);
  assert.equal(comparePlayers(index, "A", "A"), null);
  assert.equal(comparePlayers(index, "A", "missing"), null);
});

test("official baseline validates every player and every pair without mutating the input", () => {
  const { players, matches, goat } = CERTIFIED_SNAPSHOT;
  const snapshot = JSON.stringify({ players, matches, goat });
  const index = preparePlayerComparison({ players, matches, goat });
  const valid = (match, id) => match.results.find(row => row.playerId === id && !row.isAbsent && Number.isFinite(row.score));
  for (const [i, player] of players.entries()) {
    for (const other of players.slice(i + 1)) {
      for (const season of ["all", "S1", "S2", "S3"]) {
        const model = comparePlayers(index, player.playerId, other.playerId, season);
        const scoped = matches.filter(match => season === "all" || match.season === season);
        model.players.forEach((entry, side) => {
          const rows = scoped.map(match => valid(match, entry.playerId)).filter(Boolean);
          const officialGoat = goat.find(row => row.playerId === entry.playerId);
          assert.deepEqual([model.performance[side].games, model.performance[side].total, model.performance[side].mvps,
            model.goat[side].goatIndex, model.goat[side].rank],
          [rows.length, rows.reduce((sum, row) => sum + row.score, 0), rows.filter(row => row.isMvp).length,
            officialGoat.goatIndex, officialGoat.rank]);
        });
        const shared = scoped.filter(match => valid(match, player.playerId) && valid(match, other.playerId));
        assert.equal(model.shared.games, shared.length);
        assert.equal(model.details.length, shared.length);
        assert.equal(model.shared.games, model.shared.aLeads + model.shared.bLeads + model.shared.ties);
      }
    }
  }
  assert.equal(JSON.stringify({ players, matches, goat }), snapshot);
});

test("shared match rows retain chronological order, metadata, differences and MVP; filters partition them", () => {
  const { details, shared } = build();
  assert.deepEqual(details.map(row => [row.matchId, row.date, row.season, row.round, row.matchType, row.venue]), [
    ["MOAP0002", "2026-02-01", "S2", 1, "四人局", "测试场地"],
    ["MOAP0005", "2026-03-01", "S3", 1, "五人局", "测试场地"],
    ["MOAP0006", "2026-03-01", "S3", 2, "五人局", "测试场地"],
  ]);
  assert.deepEqual(details.map(row => [row.difference, row.outcome, row.a.isMvp, row.b.isMvp]), [
    [0, "tie", false, false], [5, "a", false, false], [-2, "b", false, true],
  ]);
  assert.equal(filterSharedMatches(details, "all").length, shared.games);
  for (const [filter, count] of [["a", shared.aLeads], ["b", shared.bLeads], ["tie", shared.ties]]) {
    const rows = filterSharedMatches(details, filter);
    assert.equal(rows.length, count);
    assert.ok(rows.every(row => row.outcome === filter));
  }
  assert.equal(shared.difference, shared.aTotal - shared.bTotal);
});

test("only official award IDs are counted and their original seasons are preserved", () => {
  const initial = JSON.stringify(data.honors);
  assert.deepEqual(build().honors.map(({ honorId, seasons }) => [honorId, seasons]), [
    ["H001", [["S1", "S3"], []]], ["H002", [[], ["S2"]]], ["H003", [["S1"], ["S3"]]],
  ]);
  assert.deepEqual(build("S3").honors.map(({ seasons }) => seasons), [[["S3"], []], [[], []], [[], ["S3"]]]);
  assert.equal(JSON.stringify(data.honors), initial);
});

test("swapping sides mirrors every directional scoped result", () => {
  const index = preparePlayerComparison(data);
  for (const season of ["all", "S1", "S2", "S3", "S4"]) {
    const normal = comparePlayers(index, "A", "B", season);
    const swapped = comparePlayers(index, "B", "A", season);
    assert.deepEqual(swapped.performance, normal.performance.toReversed());
    assert.deepEqual(swapped.goat, normal.goat.toReversed());
    assert.deepEqual(swapped.honors.map(row => row.seasons), normal.honors.map(row => row.seasons.toReversed()));
    assert.deepEqual(swapped.details.map(row => [row.matchId, row.a.score, row.a.isMvp, row.difference, row.outcome]),
      normal.details.map(row => [row.matchId, row.b.score, row.b.isMvp, 0 - row.difference,
        row.outcome === "a" ? "b" : row.outcome === "b" ? "a" : "tie"]));
    assert.deepEqual([swapped.shared.aLeads, swapped.shared.bLeads, swapped.shared.ties, swapped.shared.difference],
      [normal.shared.bLeads, normal.shared.aLeads, normal.shared.ties, 0 - normal.shared.difference]);
  }
});
