import { eligiblePlayers } from "./analytics-engine.js?v=unified-ovr";
import { buildDataLeaderboard, rankDataLeaderboard, scoredSeasonIds, buildRoundHistory } from "./records-engine.js?v=unified-rankings";
import { CORE_HONOR_IDS, HONOR_CATALOG } from "./honor-details.js";
import { isPeakMatch, filterMatchesByFormat } from "./match-format.js";

const honorCatalog = HONOR_CATALOG.filter(honor => CORE_HONOR_IDS.has(honor.honorId));
const numericOrder = new Intl.Collator("zh-CN", { numeric: true });
const colors = ["#f2d990", "#73cfad", "#e4a88a", "#b5c9ee", "#c6b4e4"];
const dashPatterns = ["", "6 3", "2 3", "9 3", "7 3 2 3"];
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
  const waiting = !matches.length || (honor.honorId === "H002" && !matches.some(isPeakMatch));
  let status, tone, leaders;
  if (["PENDING_TIEBREAK", "DATA_ISSUE"].includes(row?.status)) {
    status = "待定"; tone = "pending";
    leaders = row.status === "PENDING_TIEBREAK" ? leadRows.map(item => item.player) : [];
  } else if (row?.winners?.length) {
    status = ended ? "正式获奖" : "实时暂列";
    tone = ended ? "official" : "live";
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
  return {
    ...honor, status, tone, leaders, ranking, value: leaders.length ? row.value : null, gapText,
    note: tone === "pending" ? row?.summary || "尚待确认评选结果"
      : waiting && !leaders.length ? (honor.honorId === "H002" && matches.length
        ? "本赛季暂无有效巅峰赛牌局" : "本赛季暂无已完成牌局") : "",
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
  return `<div class="season-honor-meta"><span>${esc(model.season.name||model.season.id)} · ${model.completed} 场</span><span>${model.season.status==="active"?"进行中 · 实时评选":model.season.status==="closed"?"已结束 · 历史结果":"赛季状态未确认"}</span></div>
    <div class="season-honor-grid">${model.honors.map(honor=>{
      const ranking=honor.ranking||[];
      const nextRank=ranking.filter(r=>r.rank>1).reduce((rank,row)=>Math.min(rank,row.rank),Infinity);
      const rivals=ranking.filter(r=>r.rank===nextRank);
      return `<article class="season-honor-card"><header><h4>${esc(honor.name)}</h4><span class="race-badge" data-tone="${esc(honor.tone)}">${esc(honor.status)}</span></header>
        <div class="season-honor-leader"><span>${honor.tone==="official"?"获奖牌手":"当前领先者"}</span><strong>${esc(honor.leaders.join("、")||"—")}</strong><b>${esc(unitValue(honor.value,honor.unit))}</b></div>
        ${rivals.length?`<p class="season-honor-rival"><span>下一名</span><b>${rivals.map(r=>esc(r.player)).join("、")}</b><span>${esc(unitValue(rivals[0].value,rivals[0].unit||honor.unit))}</span></p>`:""}
        ${ranking.length>1?`<p class="season-honor-gap">${esc(honor.gapText==="主指标并列"?"主指标并列": "领先差距 · "+honor.gapText)}</p>`:""}
        ${honor.note?`<p class="race-note">${esc(honor.note)}</p>`:""}
        <details class="race-rules"><summary>评选规则与前三名</summary>${ranking.length?`<div class="race-table-wrap" role="region" aria-label="${esc(honor.name)}前三名" tabindex="0"><table class="race-table"><thead><tr><th scope="col">排名</th><th scope="col">牌手</th><th scope="col">主指标</th></tr></thead><tbody>${ranking.filter(row=>row.rank<=3).map(row=>`<tr><td>${row.rank}</td><th scope="row"><button class="race-player-link" type="button" data-season-honor-player="${esc(row.playerId)}">${esc(row.player)}</button></th><td>${esc(unitValue(row.value,row.unit||honor.unit))}</td></tr>`).join("")}</tbody></table></div>`:""}<p>${esc(honor.rule)}</p></details>
      </article>`;
    }).join("")}</div>`;
}

// Follow exactly the records leaderboard's season/type/format selection.
// Cross-season round numbers cannot be meaningfully combined.
export function buildSeasonTrend(data,{season="all",type="all",format="all"}={}) {
  if(season==="all")return [];
  const scoped=filterMatchesByFormat(data.matches||[],format).filter(m=>m.season===season&&(type==="all"||m.matchType===(type==="four"?"四人局":"五人局")));
  const rows=buildDataLeaderboard(eligiblePlayers(data.players||[],season),scoped,{season,metric:"seasonTotal"});
  return buildRoundHistory(scoped,rows);
}
export function renderChart(root, history, type) {
  if (!history.length) {
    root.innerHTML = empty("该赛季暂无有效成绩，排名走势将在首轮比赛后显示。");
    return;
  }
  const players = history.at(-1).rows;
  const playerIndex = new Map(players.map((row, i) => [row.playerId, i]));
  const values = history.flatMap(frame => frame.rows.map(row => row[type]));
  const rank = type === "rank", width = 900, height = 250, top = 12, bottom = 229;
  const x = i => history.length === 1 ? width / 2 : 9 + 882 * i / (history.length - 1);
  const min = rank ? 1 : Math.min(0, ...values), max = rank ? players.length : Math.max(0, ...values);
  const y = value => max === min ? (top + bottom) / 2
    : rank ? top + (bottom - top) * (value - min) / (max - min)
      : bottom - (bottom - top) * (value - min) / (max - min);
  const ticks = rank ? players.map((_, i) => i + 1) : max === min ? [0]
    : [...new Set(Array.from({ length: 5 }, (_, i) => Math.round(min + (max - min) * i / 4)))];
  const strokes = players.map((player, i) => {
    const points = history.flatMap((frame, index) => {
      const row = frame.rows.find(item => item.playerId === player.playerId);
      return row ? [`${x(index)},${y(row[type])}`] : [];
    });
    return `<polyline points="${points.join(" ")}" stroke="${colors[i % colors.length]}" stroke-dasharray="${dashPatterns[i % dashPatterns.length]}"/>`;
  }).join("");
  const label = frame => frame.round == null ? frame.matchIds.at(-1) : `第 ${frame.round} 轮`;
  root.innerHTML = `<div class="race-chart-legend">${players.map((row, i) => `<span style="--race-series:${colors[i % colors.length]}">${esc(row.player)}</span>`).join("")}</div>
    <div class="race-chart-frame"><div class="race-axis" aria-hidden="true">${ticks.map(value =>
      `<span style="top:${y(value) / height * 100}%">${rank ? "#" : ""}${value}</span>`).join("")}</div>
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${rank ? "逐轮排名走势" : "逐轮累计积分走势"}">
        <g class="race-grid">${ticks.map(value => `<line x1="0" x2="${width}" y1="${y(value)}" y2="${y(value)}"/>`).join("")}</g>
        <g class="race-series">${strokes}</g><line class="race-chart-cursor" y1="${top}" y2="${bottom}"/><g class="race-markers"></g>
      </svg></div>
    <div class="race-chart-dates"><span>${esc(label(history[0]))}</span><span>${esc(label(history.at(-1)))}</span></div>
    ${history.length > 1 ? `<label class="race-field">选择轮次<input type="range" min="0" max="${history.length - 1}" step="1" value="${history.length - 1}"></label>` : ""}
    <div class="race-chart-readout"></div>`;
  const svg = root.querySelector("svg"), cursor = root.querySelector(".race-chart-cursor");
  const markers = root.querySelector(".race-markers"), readout = root.querySelector(".race-chart-readout");
  const slider = root.querySelector("input");
  let lastIndex = -1;
  function show(index) {
    if (index === lastIndex) return;
    lastIndex = index;
    const frame = history[index], gx = x(index);
    cursor.setAttribute("x1", gx);
    cursor.setAttribute("x2", gx);
    markers.innerHTML = frame.rows.map(row => `<circle cx="${gx}" cy="${y(row[type])}" r=".2" stroke="${colors[playerIndex.get(row.playerId) % colors.length]}"/>`).join("");
    if (slider) {
      slider.value = String(index);
      slider.setAttribute("aria-valuetext", label(frame));
    }
    readout.innerHTML = `<strong>${esc(label(frame))} · ${esc(frame.date)}</strong><small>${esc(frame.matchIds.join(" / "))}</small>
      <ul>${frame.rows.map(row => `<li><span>${esc(row.player)}</span><b>${point(row.total)} 分</b><b>#${row.rank}</b></li>`).join("")}</ul>`;
  }
  function pointAt(event) {
    const box = svg.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width * width - 9) / 882;
    show(Math.max(0, Math.min(history.length - 1, Math.round(position * (history.length - 1)))));
  }
  svg.addEventListener("pointermove", event => { if (event.pointerType === "mouse") pointAt(event); });
  svg.addEventListener("click", pointAt);
  slider?.addEventListener("input", () => show(Number(slider.value)));
  show(history.length - 1);
}

