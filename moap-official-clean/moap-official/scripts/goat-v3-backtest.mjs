import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
import { MONTHLY_HONOR_CONFIRMATIONS } from "../monthly-honor-archive.js";
import { normalizeOfficialMatchArchive } from "../official-match-normalization.js";
import { calculateHonorSystem } from "../analytics-engine.js";
import { buildRecordCenter } from "../records-engine.js";
import { buildGoatV3System } from "../goat-engine-v3.js";
import { monthlyHonorEvidence } from "../monthly-honor-engine.js";

const players = CERTIFIED_SNAPSHOT.players;
const rawDb = {
  matches: CERTIFIED_SNAPSHOT.matches.map(match => ({
    id: match.matchId, season_id: match.season, round: match.round,
    match_date: match.date, match_type: match.matchType,
    venue: match.venue, status: "official"
  })),
  results: CERTIFIED_SNAPSHOT.matches.flatMap(match => match.results.map(result => ({
    match_id: match.matchId, player_id: result.playerId, score: result.score,
    is_mvp: result.isMvp, is_absent: result.isAbsent
  }))),
  matchups: []
};

const normalized = normalizeOfficialMatchArchive(rawDb);
assert.deepEqual(normalized.issues, [], "certified snapshot normalization must have no issues");
const resultRowsByMatch = new Map();
for (const result of normalized.db.results) {
  if (!resultRowsByMatch.has(result.match_id)) resultRowsByMatch.set(result.match_id, []);
  resultRowsByMatch.get(result.match_id).push({
    playerId: result.player_id, score: result.score,
    isMvp: result.is_mvp, isAbsent: result.is_absent
  });
}
const matchesById = new Map(normalized.db.matches.map(match => [match.id, {
  matchId: match.id, date: match.match_date, season: match.season_id,
  round: match.round, matchType: match.match_type, venue: match.venue,
  sourceMatchIds: match.sourceMatchIds, isSplitSession: !!match.isSplitSession,
  status: "official", results: resultRowsByMatch.get(match.id) || []
}]));

for (const [month, confirmation] of Object.entries(MONTHLY_HONOR_CONFIRMATIONS)) {
  const evidence = JSON.parse(confirmation.evidence);
  for (const [matchId, date, season, round, matchType, sourceMatchIds, results] of evidence) {
    matchesById.set(matchId, {
      ...(matchesById.get(matchId) || {}),
      matchId, date, season, round, matchType, sourceMatchIds,
      isSplitSession: sourceMatchIds.length > 1,
      status: "official",
      results: results.map(([playerId, score, isAbsent, isMvp]) => ({
        playerId, score, isAbsent, isMvp
      }))
    });
  }
}
const matches = [...matchesById.values()].sort((a,b) =>
  String(a.date).localeCompare(String(b.date)) ||
  Number(a.round)-Number(b.round) ||
  String(a.matchId).localeCompare(String(b.matchId))
);

const evidenceChecks = Object.entries(MONTHLY_HONOR_CONFIRMATIONS).map(([month, confirmation]) => {
  const monthMatches = matches.filter(match => String(match.date).slice(0,7) === month);
  assert.equal(monthlyHonorEvidence(monthMatches), confirmation.evidence,
    `H004 evidence mismatch for ${month}`);
  return month;
});
const ids = matches.map(match => Number(String(match.matchId).replace(/\D/g,""))).sort((a,b)=>a-b);
assert.equal(matches.length,79);
assert.deepEqual(ids,Array.from({length:79},(_,index)=>index+1));
for (const match of matches) {
  const played = match.results.filter(result => !result.isAbsent && result.score != null);
  assert.equal(match.results.length,5,`${match.matchId} must have five result rows`);
  assert.equal(played.reduce((total,result)=>total+Number(result.score),0),0,`${match.matchId} score total`);
  assert.equal(played.filter(result=>result.isMvp).length,1,`${match.matchId} must have one MVP`);
}

const seasonAwards = calculateHonorSystem(players,matches);
assert.deepEqual(seasonAwards.issues,[]);
const honors = Object.fromEntries(players.map(player => [
  player.playerId,[...(seasonAwards.honors[player.playerId] || [])]
]));
for (const [month, confirmation] of Object.entries(MONTHLY_HONOR_CONFIRMATIONS)) {
  if (!confirmation.winnerId) continue;
  honors[confirmation.winnerId].push({
    honorId:"H004", scope:month, status:"OFFICIAL_AWARDED"
  });
}
const recordCenter = buildRecordCenter(players,matches);
const rows = buildGoatV3System(players,matches,honors,recordCenter).rows;

const formatCounts = {
  four:matches.filter(match=>match.matchType==="四人局").length,
  five:matches.filter(match=>match.matchType==="五人局").length
};
const awardBoard = seasonAwards.board.map(row=>({
  season:row.scope, honorId:row.honorId, winners:row.winners
}));
const reportRows = rows.map(row=>`| ${row.rank ?? "暂定"} | ${row.player} | ${row.games} | ${row.goatIndex.toFixed(1)} | ${row.breakdown.performance.score.toFixed(2)}/35 | ${row.breakdown.mvp.score.toFixed(2)}/15 | ${row.breakdown.honors.score.toFixed(2)}/20 | ${row.breakdown.records.score.toFixed(2)}/10 | ${row.breakdown.stability.score.toFixed(2)}/20 |`).join("\n");
const honorRows = rows.map(row=>`| ${row.player} | ${row.honorRaw.H001} | ${row.honorRaw.H003} | ${row.honorRaw.H002} | ${row.honorRaw.H004} | ${row.honorRaw.weightedValue.toFixed(1)} | ${row.breakdown.honors.score.toFixed(1)} |`).join("\n");
const report = `# MOAP GOAT 历史回测报告

回测日期：2026-12-01
状态：正式评分模型历史回测。

## 一、数据来源与完整性

本报告使用仓库内认证快照与已确认 H004 月度证据重建规范正式牌局，不是实时 Supabase 直连查询。认证快照包含 65 条原始来源记录；规范化时合并 S2 巅峰赛双段记录，得到 64 场规范正式牌局；再补入 H004 月度档案中的 15 场后续规范牌局。

- 规范正式牌局：${matches.length} 场（MOAP0001—MOAP0079，编号连续）
- 四人局：${formatCounts.four} 场；五人局：${formatCounts.five} 场
- 最新日期：${matches.at(-1)?.date}
- 月最佳历史证据：${evidenceChecks.length}/${Object.keys(MONTHLY_HONOR_CONFIRMATIONS).length} 个月逐月完全匹配
- 牌局积分总和异常：0
- MVP 数量异常：0
- 每场结果行数量异常：0
- 规范化异常：0
- 正式赛季荣誉计算异常：0

## 二、GOAT 评分结果

| 名次 | 牌手 | 有效场次 | GOAT指数 | 对局表现 | MVP影响力 | 官方荣誉 | 历史纪录 | 生涯稳定性 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
${reportRows}


## 三、荣誉贡献明细

权重：H001=1.0，H003=1.0，H002=0.5，H004=0.1/正式确认月份；荣誉得分=min(20,加权荣誉值×4)。

| 牌手 | H001赛季冠军 | H003年度MVP | H002巅峰赛冠军 | H004月最佳 | 加权荣誉值 | 荣誉得分 |
|---|---:|---:|---:|---:|---:|---:|
${honorRows}

## 四、赛季荣誉复算

| 赛季 | 荣誉 | 回测获奖者 |
|---|---|---|
${awardBoard.map(row=>`| ${row.season} | ${row.honorId} | ${row.winners.join(" / ") || "不颁发"} |`).join("\n")}

## 五、模型变化观察

- GOAT 使用固定绝对评分；竞技及MVP采用固定分段曲线，荣誉使用4倍固定换算，纪录及稳定性不变。
- 陈丰的对局竞技表现分高于吴韬骏，但荣誉、纪录与其他维度的综合差异使其总排名不同。
- 所有五名牌手均达到 20 场正式排名门槛。
- H002 按 0.5 计权，H004 仅计正式归档且按自然月去重。

## 六、数据边界

本回测依据仓库认证快照和正式月度归档，验证当前评分公式与历史表现，不代表实时云端验收。OVR 和 Supabase 原始数据不变。
`;

await writeFile(new URL("../GOAT_V3_BACKTEST.md",import.meta.url),report,"utf8");
console.log("GOAT backtest completed", {matches:matches.length, evidenceMonths:evidenceChecks.length, formatCounts, ranking:rows.map(row=>({player:row.player,rank:row.rank,index:row.goatIndex}))});
