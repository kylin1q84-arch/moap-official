import { HONOR_CATALOG } from "./honor-details.js?v=h004-month-match-minimum";
import { aggregateMvpStars } from "./analytics-engine.js";
import { validateMoapData } from "./data-validation.js";

const EPS = 1e-9;
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const catalog = HONOR_CATALOG.find(item => item.honorId === "H004");
export const H004_POLICY_VERSION = 1;
const shanghaiDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
});

export function monthlyHonorSourceStatuses(sourceMatches, officialMatches) {
  const byId = new Map(sourceMatches.map(match => [match.id, match.status]));
  return new Map(officialMatches.map(match => {
    const ids = match.sourceMatchIds || [match.matchId];
    const statuses = ids.map(id => byId.get(id));
    const status = statuses.length && statuses.every(value => value === "official") ? "official"
      : statuses.length && statuses.every(value => value === "void") ? "void" : "unverified";
    return [match.matchId, status];
  }));
}

function compareTuple(a, b, criteria) {
  for (const [key, direction] of criteria) {
    const av = num(a[key]);
    const bv = num(b[key]);
    if (Math.abs(av - bv) <= EPS) continue;
    return direction === "asc" ? (av < bv ? -1 : 1) : (av > bv ? -1 : 1);
  }
  return 0;
}

function rankRows(rows, criteria) {
  const sorted = [...rows].sort((a, b) => compareTuple(a, b, criteria) || String(a.playerId).localeCompare(String(b.playerId)));
  let rank = 0;
  let previous = null;
  return sorted.map((row, index) => {
    if (!previous || compareTuple(row, previous, criteria) !== 0) rank = index + 1;
    previous = row;
    return { ...row, rank };
  });
}

function monthKey(date) {
  const value = String(date || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value.slice(0, 7) : null;
}

export function monthlyHonorEvidence(matches) {
  return JSON.stringify([...matches].sort((a, b) => String(a.matchId).localeCompare(String(b.matchId))).map(match => [
    match.matchId, match.date, match.season, match.round, match.matchType,
    [...(match.sourceMatchIds || [match.matchId])].sort(),
    [...(match.results || [])].sort((a, b) => String(a.playerId).localeCompare(String(b.playerId)))
      .map(({ playerId, score, isAbsent, isMvp }) => [playerId, score, !!isAbsent, !!isMvp]),
  ]));
}

function monthlyPlayerRows(players, matches) {
  const seenMatchIds = new Set();
  const monthMatches = [...(matches || [])]
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || num(a.round) - num(b.round) || String(a.matchId).localeCompare(String(b.matchId)))
    .filter(match => {
      const id = String(match.matchId || "").trim();
      if (!id) return true;
      if (seenMatchIds.has(id)) return false;
      seenMatchIds.add(id);
      return true;
    });
  return (players || []).map(player => {
    const entries = [];
    for (const match of monthMatches) {
      const result = (match.results || []).find(row => row.playerId === player.playerId);
      if (!result || result.isAbsent || result.score == null || !Number.isFinite(Number(result.score))) continue;
      entries.push({ matchId: match.matchId, season: match.season, round: match.round, date: match.date, matchType: match.matchType || "未标注", venue: match.venue || "未填写场地", score: Number(result.score), isMvp: !!result.isMvp });
    }
    if (!entries.length) return null;
    const mvp = aggregateMvpStars(entries, entries.length);
    const scores = entries.map(entry => entry.score);
    const total = scores.reduce((sum, score) => sum + score, 0);
    return {
      playerId: player.playerId, player: player.name, games: entries.length, total, average: total / entries.length,
      nonNegativeRate: entries.filter(entry => entry.score >= 0).length / entries.length, bestScore: Math.max(...scores),
      totalStars: mvp.totalStars, starEfficiency: mvp.totalStars / entries.length,
      mvpCount: mvp.mvpCount, fiveStar: mvp.fiveStar, fourPlus: mvp.fourPlus, threePlus: mvp.threePlus,
      mvpPoints: mvp.mvpPoints, mvpRate: mvp.mvpRate, oneStar: mvp.oneStar, twoStar: mvp.twoStar,
      threeStar: mvp.threeStar, fourStar: mvp.fourStar, mvpStarEntries: mvp.entries, entries
    };
  }).filter(Boolean);
}

function rankingDetail(row) {
  return {
    playerId: row.playerId, player: row.player, rank: row.rank, value: row.starEfficiency, unit: "星/场",
    metrics: { games: row.games, total: row.total, average: row.average, nonNegativeRate: row.nonNegativeRate, bestScore: row.bestScore, totalStars: row.totalStars, starEfficiency: row.starEfficiency, mvpCount: row.mvpCount, fiveStar: row.fiveStar, fourPlus: row.fourPlus, threePlus: row.threePlus, mvpPoints: row.mvpPoints, mvpRate: row.mvpRate, oneStar: row.oneStar, twoStar: row.twoStar, threeStar: row.threeStar, fourStar: row.fourStar },
    mvpMatches: (row.mvpStarEntries || []).map(entry => ({ matchId: entry.matchId, season: entry.season, round: entry.round, date: entry.date, matchType: entry.matchType, venue: entry.venue, score: entry.score, starLevel: entry.starLevel, starText: entry.starText }))
  };
}

function formatMetric(value, unit) {
  if (unit === "%") return (num(value) * 100).toFixed(2) + "%";
  if (unit === "星/场" || unit === "分/场") return num(value).toFixed(2) + unit;
  const valueText = Number.isInteger(num(value)) ? String(num(value)) : num(value).toFixed(2);
  return valueText + (unit || "");
}

function awardFormula(row, criteria) {
  return criteria.map(item => ({ 指标: item.label, 结果: formatMetric(row[item.key], item.unit) }));
}

function awardTiebreak(result) {
  const ranking = result.ranking || [];
  const criteria = result.criteria || [];
  const top = ranking[0];
  if (!top || !criteria.length) return { triggered: false, decidedBy: null, decidedLabel: null, summary: "暂无达到有效月门槛的牌手。" };
  let contenders = ranking.filter(row => Math.abs(num(row[criteria[0].key]) - num(top[criteria[0].key])) <= EPS);
  if (contenders.length <= 1) return { triggered: false, decidedBy: criteria[0].key, decidedLabel: criteria[0].label, candidates: [top.player], summary: "由MVP星效直接决出月最佳牌手，未触发同分决胜。" };
  const originalCandidates = contenders.map(row => row.player);
  for (const criterion of criteria.slice(1)) {
    contenders = contenders.filter(row => Math.abs(num(row[criterion.key]) - num(top[criterion.key])) <= EPS);
    if (contenders.length === 1) return { triggered: true, decidedBy: criterion.key, decidedLabel: criterion.label, candidates: originalCandidates, summary: "MVP星效相同，最终由" + criterion.label + "决出。" };
  }
  return { triggered: true, decidedBy: null, decidedLabel: null, candidates: originalCandidates, summary: "全部决胜条件仍完全相同，月最佳牌手荣誉不予颁发。" };
}

function buildAward(result, row, confirmationDate) {
  const names = result.winners.map(winner => winner.player);
  return { ownerPlayerId: row.playerId, scope: result.scope, honorId: "H004", name: catalog.name, value: row.starEfficiency, status: "OFFICIAL_AWARDED", details: {
    rule: catalog.rule, unit: catalog.unit, winner: row.player, winners: names, officialValue: row.starEfficiency, confirmationDate,
    calculationStatus: "LIVE_RECALCULATED_H004_MONTHLY_STAR_EFFICIENCY", ranking: result.ranking.map(rankingDetail),
    formula: awardFormula(row, result.criteria), evidence: row.mvpStarEntries || [], tiebreak: awardTiebreak(result), summary: result.summary
  }};
}

export function calculateMonthlyHonorSystem(players = [], matches = [], {
  asOf = new Date(), source = "snapshot", sourceStatuses, sourceComplete = true, confirmations = {},
} = {}) {
  if (!catalog) throw new Error("H004 honor catalog entry is missing.");
  const datedMonths = matches.map(match => monthKey(match.date));
  const months = [...new Set(datedMonths.filter(Boolean))].sort();
  const date = asOf instanceof Date ? asOf : new Date(asOf);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const today = shanghaiDate.format(safeDate);
  const currentMonth = today.slice(0, 7);
  const honors = Object.fromEntries(players.map(player => [player.playerId, []]));
  const board = [];
  const criteria = [
    { key: "starEfficiency", dir: "desc", label: "MVP星效", unit: "星/场" },
    { key: "totalStars", dir: "desc", label: "MVP累计星数", unit: "星" },
    { key: "fiveStar", dir: "desc", label: "五星MVP次数", unit: "次" },
    { key: "fourPlus", dir: "desc", label: "四星及以上MVP次数", unit: "次" },
    { key: "threePlus", dir: "desc", label: "三星及以上MVP次数", unit: "次" },
    { key: "mvpCount", dir: "desc", label: "MVP总次数", unit: "次" },
    { key: "mvpPoints", dir: "desc", label: "MVP场次累计积分", unit: "分" },
    { key: "average", dir: "desc", label: "当月场均积分", unit: "分/场" },
    { key: "nonNegativeRate", dir: "desc", label: "当月正分率", unit: "%" },
    { key: "bestScore", dir: "desc", label: "当月最高单场积分", unit: "分" }
  ];
  for (const month of months) {
    const scoped = matches.filter(match => monthKey(match.date) === month);
    const officialMatches = scoped.filter(match =>
      String(match.date).slice(0, 10) <= today && (source !== "cloud" || sourceStatuses?.get(match.matchId) === "official"));
    const officialMatchCount = officialMatches.length;
    const hasEnoughMatches = officialMatchCount >= 3;
    const ranking = hasEnoughMatches
      ? rankRows(monthlyPlayerRows(players, officialMatches).filter(row => row.games >= 3), criteria.map(item => [item.key, item.dir]))
      : [];
    const leaders = ranking.filter(row => row.rank === 1);
    const monthClosed = month < currentMonth;
    const proposedWinnerId = leaders.length === 1 ? leaders[0].playerId : null;
    const issues = [];
    if (source !== "cloud") issues.push("当前为认证快照，需使用云端正式成绩复核");
    if (!sourceComplete || datedMonths.some(month => month === null)) issues.push("云端牌局归档存在未解决的数据问题");
    if (source === "cloud" && scoped.some(match =>
      !["official", "void"].includes(sourceStatuses?.get(match.matchId)))) {
      issues.push("存在草稿、未知状态或未完整确认的分段牌局");
    }
    if (scoped.some(match => String(match.date).slice(0, 10) > today
      && sourceStatuses?.get(match.matchId) !== "void")) issues.push("存在未来日期的牌局");
    if (officialMatches.some(match => !match.matchId || !match.season || match.results?.some(result =>
      result.isAbsent ? result.score != null || result.isMvp : result.score == null || !Number.isFinite(result.score)))) {
      issues.push("存在缺失、无效或状态矛盾的成绩");
    }
    const invalid = validateMoapData(players, officialMatches).checks.filter(check => check.result === "FAIL");
    issues.push(...invalid.map(check => check.item));
    const confirmation = hasEnoughMatches ? confirmations[month] : undefined;
    const confirmed = Boolean(monthClosed && !issues.length && confirmation
      && confirmation.policyVersion === H004_POLICY_VERSION
      && /^\d{4}-\d{2}-\d{2}$/.test(confirmation.confirmedAt)
      && monthKey(confirmation.confirmedAt) > month && confirmation.confirmedAt <= today
      && confirmation.winnerId === proposedWinnerId && confirmation.evidence === monthlyHonorEvidence(officialMatches));
    if (monthClosed && !issues.length && confirmation && !confirmed) issues.push("存档确认记录与当前正式数据或规则版本不一致，需重新核验");
    const status = issues.length ? "DATA_REVIEW" : !hasEnoughMatches ? "INSUFFICIENT_MATCHES" : !monthClosed ? "LIVE_CALCULATED"
      : !confirmed ? "PENDING_CONFIRMATION" : proposedWinnerId ? "OFFICIAL_AWARDED" : "NOT_AWARDED";
    const winners = status === "OFFICIAL_AWARDED" ? leaders : [];
    const reason = !ranking.length ? "没有牌手达到 3 场有效参赛门槛"
      : leaders.length > 1 ? "全部决胜指标完全相同" : "";
    const summary = status === "DATA_REVIEW" ? issues.join("；") + "。"
      : status === "INSUFFICIENT_MATCHES" ? (monthClosed
        ? `该月有 ${officialMatchCount} 场正式牌局，未达到 3 场评选门槛。`
        : `本月已有 ${officialMatchCount} 场正式牌局，满 3 场后开始评选。`)
      : status === "PENDING_CONFIRMATION" ? `本月已结束，${reason || "排名已复算"}，等待正式确认。`
        : status === "NOT_AWARDED" ? `${reason}，本月不予颁发。`
          : status === "OFFICIAL_AWARDED" ? `${winners[0].player}正式获得${month} MOAP月最佳牌手。`
            : ranking.length ? `${month}实时暂列：${leaders.map(row => row.player).join(" / ")}。`
              : "本月尚无牌手达到 3 场有效参赛门槛。";
    const result = { scope: month, honorId: "H004", catalog, status, winners, ranking, criteria, leaders, summary, pending: leaders.length > 1 };
    if (status === "OFFICIAL_AWARDED") honors[winners[0].playerId].push(buildAward(result, winners[0], confirmation.confirmedAt));
    const primary = leaders[0] || null;
    const official = status === "OFFICIAL_AWARDED";
    board.push({
      scope: month, honorId: "H004", name: catalog.name, status,
      winners: official ? winners.map(row => row.player) : [], winnerIds: official ? winners.map(row => row.playerId) : [],
      leaders: leaders.map(row => row.player), leaderIds: leaders.map(row => row.playerId),
      value: primary ? primary.starEfficiency : null, unit: catalog.unit, summary, allowTie: false,
      details: {
        rule: catalog.rule, unit: catalog.unit,
        winner: official ? winners.map(row => row.player).join(" / ")
          : status === "INSUFFICIENT_MATCHES" ? "未达到评选门槛"
            : status === "NOT_AWARDED" ? "本月不颁发" : leaders.map(row => row.player).join(" / ") || "等待有效月资格",
        winners: official ? winners.map(row => row.player) : [], leaders: leaders.map(row => row.player),
        officialValue: official && primary ? primary.starEfficiency : null,
        calculationStatus: hasEnoughMatches ? "LIVE_RECALCULATED_H004_MONTHLY_STAR_EFFICIENCY" : "SKIPPED_INSUFFICIENT_MATCHES",
        ranking: ranking.map(rankingDetail), formula: primary ? awardFormula(primary, criteria) : [],
        evidence: primary ? primary.mvpStarEntries : [], tiebreak: awardTiebreak(result), summary, monthClosed,
        officialMatchCount, proposedWinnerId, confirmationDate: confirmed ? confirmation.confirmedAt : null, issues,
      }
    });
  }
  return { honors, board, months };
}
