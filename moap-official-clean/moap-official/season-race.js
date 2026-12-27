import { eligiblePlayers } from "./analytics-engine.js?v=unified-ovr";
import { buildDataLeaderboard, rankDataLeaderboard, scoredSeasonIds, buildRoundHistory } from "./records-engine.js?v=unified-rankings";
import { CORE_HONOR_IDS, HONOR_CATALOG } from "./honor-details.js";
import { honorTrophyHtml } from "./honor-trophy.js";
import { isPeakMatch } from "./match-format.js";
import { featuredPlayerNameHtml } from "./scoring-transparency.js";

const honorCatalog = HONOR_CATALOG.filter(honor => CORE_HONOR_IDS.has(honor.honorId));
const numericOrder = new Intl.Collator("zh-CN", { numeric: true });
const esc = value => String(value ?? "").replace(/[&<>"']/g,
  char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const fmt = (value, digits = 0) => Number.isFinite(value) ? value.toFixed(digits) : "—";
const point = value => Number.isFinite(value) ? `${value > 0 ? "+" : ""}${fmt(value, Number.isInteger(value) ? 0 : 2)}` : "—";
const unitValue = (value, unit) => value == null ? "—" : `${unit === "星" ? value : point(value)} ${unit}`;

export function seasonChoices({ seasons = [], matches = [] }) {
  const byId = new Map(seasons.filter(season => season.id).map(season => [season.id, season]));
  for (const { season } of matches) {
    if (season && !byId.has(season)) byId.set(season, { id: season });
  }
  return [...byId.values()].sort((a, b) => numericOrder.compare(a.id, b.id));
}

export function startedRaceSeasons(data) {
  const knownSeasons = new Map(seasonChoices(data).map(season => [season.id, season]));
  return scoredSeasonIds(data.matches).map(id => knownSeasons.get(id));
}

function honorRace(honor, row, season, matches) {
  const ended = season?.status === "closed";
  const ranking = row?.details?.ranking || [];
  const leadRows = ranking.filter(item => item.rank === 1);
  const peakHonor=honor.honorId==="H002";
  const peakMatches=peakHonor?matches.filter(isPeakMatch):[];
  const settledPeak=peakHonor&&row?.settlementStatus!=="PROVISIONAL"&&peakMatches.length===1&&(peakMatches[0].status==null||peakMatches[0].status==="official")&&row?.status==="LIVE_CALCULATED"&&row?.winners?.length>0;
  const waiting = !matches.length || (peakHonor && !peakMatches.length);
  let status, tone, leaders;
  if (!peakHonor&&ended&&season.settlementReady===false) {
    status = "待同步核验"; tone = "pending"; leaders = [];
  } else if (["PENDING_TIEBREAK", "DATA_ISSUE"].includes(row?.status)|| (peakHonor&&peakMatches.length>1)) {
    status = "待定"; tone = "pending";
    leaders = row?.status === "PENDING_TIEBREAK" ? leadRows.map(item => item.player) : [];
  } else if (row?.winners?.length && (!peakHonor||settledPeak)) {
    const settled=peakHonor?settledPeak:ended&&row.settlementStatus!=="PROVISIONAL";
    status = settled ? "正式获奖" : "实时暂列";
    tone = settled ? "official" : "live";
    leaders = row.winners;
  } else {
    status = ended ? "本赛季不颁发" : "等待比赛";
    tone = ended ? "closed" : "waiting";
    leaders = [];
  }
  const top = ranking[0], next = ranking[1], gap = top && next ? top.value - next.value : null;
  const gapText = gap == null ? "暂无可比较差距" : gap !== 0 ? unitValue(gap, honor.unit)
    : row?.details?.tiebreak?.triggered && row.details.tiebreak.decidedLabel && tone !== "pending"
      ? `主指标相同 · ${row.details.tiebreak.decidedLabel}决胜` : "主指标并列";
  const mvpTie = honor.honorId==="H003" && gap===0 && top?.metrics?.mvpCount!==next?.metrics?.mvpCount
    && row?.details?.tiebreak?.triggered && tone!=="pending";
  return {
    ...honor, status, tone, leaders, ranking, value: leaders.length ? row.value : null, gapText:mvpTie?`同为 ${top.value} 星，MVP总次数 ${top.metrics.mvpCount} 比 ${next.metrics.mvpCount}`:gapText,
    winnerIds: tone==="official" ? row.winnerIds || [] : [],
    note: tone === "pending" ? (!peakHonor&&ended&&season.settlementReady===false ? season.statusNote : row?.summary || "尚待确认评选结果")
      : settledPeak ? `本赛季唯一巅峰赛已结束 · ${peakMatches[0].date} · ${peakMatches[0].matchId}。冠军已确定，不随常规场变化。`
      : peakHonor && !leaders.length ? (waiting ? "本赛季暂无有效巅峰赛牌局" : "巅峰赛成绩尚待正式确认")
      : waiting && !leaders.length ? "本赛季暂无已完成牌局" : "",
    settledPeak:!!settledPeak,
    rule: row?.details?.rule || honor.rule,
  };
}

export function buildSeasonRace(data, seasonId) {
  const season = seasonChoices(data).find(item => item.id === seasonId);
  const scopedMatches = (data.matches || []).filter(match => match.season === seasonId);
  const points = buildDataLeaderboard(eligiblePlayers(data.players || [], seasonId), scopedMatches, { season: seasonId, metric: "seasonTotal" });
  const completedIds = new Set(points.flatMap(row => row.entries.map(entry => entry.match.matchId)));
  const completed = scopedMatches.filter(match => completedIds.has(match.matchId));
  const history = buildRoundHistory(completed, points);
  const previous = new Map((history.at(-2)?.rows || []).map(row => [row.playerId, row.rank]));
  const honorRows = new Map((data.honorBoard || []).filter(row => row.scope === seasonId)
    .map(row => [row.honorId, row]));
  // The H003 board already contains the official star aggregation and full tiebreak ranking.
  const mvpStars = (honorRows.get("H003")?.details?.ranking || []).map(row => ({
    playerId: row.playerId, player: row.player, rank: row.rank, ...row.metrics,
  }));
  return {
    season, completed: completed.length, participants: points.length, history,
    boards: {
      seasonTotal: points.map((row, i) => ({
        ...row, previousRank: previous.get(row.playerId) ?? null,
        gap: i === 0 ? null : points[i - 1].total - row.total,
      })),
      average: rankDataLeaderboard(points, "average"),
      mvpStars,
      nonNegativeRate: rankDataLeaderboard(points, "nonNegativeRate"),
    },
    honors: honorCatalog.map(honor => honorRace(honor, honorRows.get(honor.honorId), season, completed)),
  };
}

function empty(text) {
  return `<p class="race-empty">${esc(text)}</p>`;
}
// Compact, current-season view for the dashboard. The award calculation and
// tie-breaking semantics remain those of buildSeasonRace / the honor board.
export function currentCompetitionSeason(data) {
  const seasons=startedRaceSeasons(data);
  return seasons.filter(s=>s.status==="active").at(-1)??seasons.at(-1)??null;
}
export function seasonHonorSummaryHtml(model) {
  if(!model?.season)return empty("暂无已开始的赛季。");
  return `<div class="season-honor-meta"><span>${esc(model.season.name||model.season.id)} · ${model.completed} 场</span><span>${model.season.status==="active"?"进行中 · 常规荣誉实时评选":model.season.status==="closed"?(model.season.settlementReady===false?"已结束 · 荣誉待同步核验":"已结束 · 正式结果"):"赛季状态未确认"}</span></div>
    <div class="season-honor-grid">${model.honors.map(honor=>{
      const ranking=honor.ranking||[];
      const official=honor.tone==="official"&&CORE_HONOR_IDS.has(honor.honorId)
        &&honor.leaders.some(name=>name&&name!=="—");
      const light=official&&Number.isFinite(honor.value)
        ?` data-score-light="award" data-roll-key="award-${esc(model.season.id)}-${esc(honor.honorId)}"`
        :"";
      const names=honor.leaders.map((name,index)=>official&&name&&name!=="—"
        ? featuredPlayerNameHtml(honor.winnerIds?.[index],name,honor.honorId)
        : esc(name)).join(official?'<span class="honor-name-separator">、</span>':"、");
      const nextRank=ranking.filter(r=>r.rank>1).reduce((rank,row)=>Math.min(rank,row.rank),Infinity);
      const rivals=ranking.filter(r=>r.rank===nextRank);
      return `<article class="season-honor-card"><header><h4>${esc(honor.name)}</h4><span class="race-badge" data-tone="${esc(honor.tone)}">${esc(honor.status)}</span></header>
        <div class="season-honor-result${official?"":" is-unearned"}">
          ${honorTrophyHtml(honor.honorId,official)}
          <div class="season-honor-leader"><span>${honor.tone==="official"?"获奖牌手":"当前领先者"}</span><strong>${names||"—"}</strong><b${light}>${esc(unitValue(honor.value,honor.unit))}</b></div>
        </div>
        <div class="season-honor-comparison">
          ${rivals.length?`<p class="season-honor-rival"><span>${honor.tone==="official"?"次名":"下一名"}</span><b>${rivals.map(r=>esc(r.player)).join("、")}</b><span>${esc(unitValue(rivals[0].value,rivals[0].unit||honor.unit))}</span></p>`:""}
          ${ranking.length>1?`<p class="season-honor-gap">${esc(honor.gapText==="主指标并列"?"主指标并列": (honor.tone==="official"?"最终差距 · ":"领先差距 · ")+honor.gapText)}</p>`:""}
          ${honor.note?`<p class="race-note">${esc(honor.note)}</p>`:""}
        </div>
        <details class="race-rules"><summary>${honor.settledPeak?"比赛结果与评选规则":"评选规则与前三名"}</summary>${ranking.length?`<div class="race-table-wrap" role="region" aria-label="${esc(honor.name)}前三名" tabindex="0"><table class="race-table"><thead><tr><th scope="col">排名</th><th scope="col">牌手</th><th scope="col">主指标</th></tr></thead><tbody>${ranking.filter(row=>row.rank<=3).map(row=>`<tr><td>${row.rank}</td><th scope="row"><button class="race-player-link" type="button" data-season-honor-player="${esc(row.playerId)}">${esc(row.player)}</button></th><td>${esc(unitValue(row.value,row.unit||honor.unit))}</td></tr>`).join("")}</tbody></table></div>`:""}<p>${esc(honor.rule)}</p></details>
      </article>`;
    }).join("")}</div>`;
}
