import { eligiblePlayers, OVR_DIMENSIONS, OVR_METHODOLOGY } from "./analytics-engine.js?v=unified-ovr";
import { ovrEvidenceHtml } from "./scoring-transparency.js";
import { forecastPanelHtml, requestForecast } from "./championship-forecast-ui.js";
import { createDatasetCache } from "./experience-runtime.js";
import { buildDataLeaderboard, rankDataLeaderboard, scoredSeasonIds, buildRoundHistory } from "./records-engine.js?v=unified-rankings";
import { CORE_HONOR_IDS, HONOR_CATALOG } from "./honor-details.js";
import { isPeakMatch } from "./match-format.js";

const tabs = [
  ["overview", "赛季总览"],
  ["honors", "官方荣誉争夺"], ["trend", "赛季排名走势"], ["forecast", "争冠预测"],
];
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
function playerButton(row) {
  return `<button type="button" class="race-player-link" data-race-player="${esc(row.playerId)}" aria-label="查看${esc(row.player)}的牌手档案">${esc(row.player)}</button>`;
}
function table(headers, body, label) {
  return `<div class="race-table-wrap" role="region" aria-label="${esc(label)}" tabindex="0">
    <table class="race-table"><thead><tr>${headers.map(header => `<th scope="col">${esc(header)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>
  </div>`;
}

function leaders(rows, metric, formatter) {
  if (!rows.length) return ["暂无数据", "—"];
  const top = rows.filter(row => row.rank === 1);
  return [top.map(row => row.player).join("、"), formatter(top[0][metric])];
}

function overview(model, currentSeason, state, spotlightId) {
  const { season, history } = model;
  if (!season) return empty("暂无赛季数据。");
  const last = history.at(-1);
  const status = ({ active: "进行中", closed: "已结束", draft: "未开始" })[season.status] || "赛季状态未确认";
  const metrics = [
    ["已完成牌局", `${model.completed} 场`, last?.round != null ? `最近完成第 ${last.round} 轮` : "尚无轮次"],
    ["有效参赛牌手", `${model.participants} 位`, "以有效成绩为准"],
    ["累计积分领先", ...leaders(model.boards.seasonTotal, "total", value => unitValue(value, "分"))],
    ["MVP 星数领先", ...leaders(model.boards.mvpStars, "totalStars", value => unitValue(value, "星"))],
    ["场均积分领先", ...leaders(model.boards.average, "average", value => `${fmt(value, 2)} 分/场`)],
  ];
  return `<div class="race-panel-head"><div><h3>${esc(season.name || season.id)}概览</h3>
    <p class="race-note">${season.id === currentSeason ? "当前赛季 · " : ""}${esc(status)}</p>${season.statusNote?`<p class="race-note">${esc(season.statusNote)}</p>`:""}</div></div>
    <dl class="race-kpis">${metrics.map(([label, value, detail]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd><small>${esc(detail)}</small></div>`).join("")}</dl>
    <button type="button" class="race-data-link" data-race-open-records>查看本赛季完整数据榜 →</button>
    ${spotlight(state, spotlightId, season.id)}`;
}

function spotlight(state, playerId, seasonId) {
  const ratings = state.statusCenter, player = state.players.find(item => item.playerId === playerId);
  const row = ratings?.rankings?.find(item => item.playerId === playerId);
  const career = row?.career, current=ratings?.currentSeasonRating?.season===seasonId;
  const perf=current?row?.seasonPerformance:career?.seasonHistory?.find(item=>item.season===seasonId);
  const selector = `<label class="race-field">牌手<select data-race-spotlight>${state.players.map(p => `<option value="${esc(p.playerId)}"${p.playerId === playerId ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`;
  const head = `<header class="race-panel-head"><div><h3>赛季 OVR 观察</h3><p class="race-note">${esc(seasonId)} · 统一五维能力评分</p></div>${selector}</header>`;
  if (!perf) return `<section class="race-spotlight">${head}${empty(`${player?.name || "该牌手"}暂无该赛季 OVR 数据。`)}</section>`;
  const dimensions=OVR_DIMENSIONS;
  const grade = perf.rating >= 92 ? "S" : perf.rating >= 86 ? "A+" : perf.rating >= 80 ? "A"
    : perf.rating >= 74 ? "B+" : perf.rating >= 68 ? "B" : perf.rating >= 62 ? "C+" : "C";
  const diff = career?.overallRating == null ? null : perf.rating - career.overallRating;
  return `<section class="race-spotlight">${head}
    <div class="race-ovr-grid"><div class="race-ovr-score">
      <strong>${fmt(perf.rating)}</strong><span>${grade} · 赛季 OVR 第 ${fmt(perf.rank)} 名${perf.provisional?" · 暂定":""}</span>
      <small>生涯 OVR ${fmt(career?.overallRating)} · 相差 ${point(diff)}${career?.provisional?" · 暂定":""}</small>
    </div>
    <dl class="race-ovr-dimensions">${dimensions.map(([label, key, weight]) => {
      const value = perf.dimensionScores?.[key] ?? 0;
      return `<div><dt>${label}</dt><dd>${fmt(value, 1)}</dd><meter min="0" max="100" value="${Math.min(100, Math.max(0, value))}" aria-label="${label}"></meter><small>权重 ${weight}%</small></div>`;
    }).join("")}</dl></div>
    <p class="race-note">MVP 率 ${fmt(perf.mvpRate * 100, 2)}% · 爆发率 ${fmt((perf.bigStageRate??perf.explosionRate) * 100, 2)}% · 爆发 ${fmt(perf.bigStageCount??perf.explosionCount)} 场 · 最高单场 ${point(perf.best)}</p>
    <p>${esc(current?(row.report?.seasonLabel||perf.ratingLabel):perf.ratingLabel)} · ${fmt(perf.sampleGames)} 场${perf.provisional?" · 样本不足10场，评分暂定":""}</p>
    <details class="race-rules score-rules race-score-transparency"><summary>赛季 OVR 评分依据与固定锚点</summary>${ovrEvidenceHtml(perf.ovrEvidence?perf:career?.seasonHistory?.find(item=>item.season===seasonId))}</details>
  </section>`;
}

function honorPanel(model) {
  return `<div class="race-honors">${model.honors.map(honor => `<article class="race-honor">
    <header><h3>${esc(honor.name)}</h3><span class="race-badge" data-tone="${honor.tone}">${honor.status}</span></header>
    <dl class="race-honor-lead"><div><dt>${honor.tone === "official" ? "获奖牌手" : "当前领先者"}</dt><dd>${esc(honor.leaders.join("、") || "—")}</dd></div>
      <div><dt>领先数据</dt><dd>${esc(unitValue(honor.value, honor.unit))}</dd></div>
      <div><dt>与第二名差距</dt><dd>${esc(honor.gapText)}</dd></div></dl>
    ${honor.note ? `<p class="race-note">${esc(honor.note)}</p>` : ""}
    ${honor.ranking.length ? table(["排名", "牌手", "评选主指标"], honor.ranking.filter(row => row.rank <= 3).map(row =>
      `<tr><td>${row.rank}</td><th scope="row">${playerButton(row)}</th><td>${esc(unitValue(row.value, row.unit || honor.unit))}</td></tr>`).join(""), `${honor.name}前三名`) : empty("暂无可比较的排名。")}
    <details class="race-rules"><summary>官方评选规则</summary><p>${esc(honor.rule)}</p></details>
  </article>`).join("")}</div>`;
}

function switchGroup(options, active, dataAttr, label) {
  return `<div class="race-switch" role="group" aria-label="${label}">${options.map(([key, text]) =>
    `<button type="button" data-${dataAttr}="${key}" aria-pressed="${key === active}">${text}</button>`).join("")}</div>`;
}

function renderChart(root, history, type) {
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

export function createSeasonRace(root, { getState, getCurrentPlayer, onOpenPlayer, onOpenRecords }) {
  const workspace = root.querySelector("#seasonRaceWorkspace");
  const seasonSelect = root.querySelector("#raceSeasonFilter");
  let tab = "overview", trend = "total", selectedSeason, spotlightId, model, currentSeason;
  let forecastRemaining=5,forecastFormat="mixed",forecastRequest=null;
  const modelCache=createDatasetCache(8);
  workspace.innerHTML = `<div class="race-tabs" role="tablist" aria-label="赛季竞争模块">${tabs.map(([key, label]) =>
    `<button type="button" role="tab" id="race-tab-${key}" aria-controls="race-panel" data-race-tab="${key}">${label}</button>`).join("")}</div>
    <div id="race-panel" class="race-panel" role="tabpanel" tabindex="0"></div>`;
  const panel = workspace.querySelector("#race-panel");
  const tabElements = [...workspace.querySelectorAll("[data-race-tab]")];

  function renderPanel() {
    forecastRequest?.abort();forecastRequest=null;
    panel.setAttribute("aria-busy","false");
    tabElements.forEach(button => {
      const selected = button.dataset.raceTab === tab;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute("aria-selected", String(selected));
    });
    panel.setAttribute("aria-labelledby", `race-tab-${tab}`);
    if (tab === "overview") panel.innerHTML = overview(model, currentSeason, getState(), spotlightId);
    if (tab === "honors") panel.innerHTML = honorPanel(model);
    if (tab === "forecast") {
      const source=getState(),season=model.season?.id,options={remaining:forecastRemaining,format:forecastFormat};
      const controller=new AbortController();forecastRequest=controller;
      panel.setAttribute("aria-busy","true");
      panel.innerHTML=forecastPanelHtml(source,season,{...options,result:{status:"loading"}});
      requestForecast(source,season,options,{signal:controller.signal}).then(result=>{
        if(controller.signal.aborted||forecastRequest!==controller||source!==getState())return;
        const focus=document.activeElement,selector=panel.contains(focus)&&focus.matches("[data-forecast-horizon]")?"[data-forecast-horizon]":panel.contains(focus)&&focus.matches("[data-forecast-format]")?"[data-forecast-format]":null;
        panel.innerHTML=forecastPanelHtml(source,season,{...options,result});
        if(selector&&root.classList.contains("active"))panel.querySelector(selector)?.focus({preventScroll:true});
      }).catch(error=>{
        if(controller.signal.aborted||forecastRequest!==controller)return;
        console.error("Championship forecast",error);panel.innerHTML=empty("争冠预测暂时无法加载，请重新同步数据后重试。");
      }).finally(()=>{if(forecastRequest===controller){forecastRequest=null;panel.setAttribute("aria-busy","false");}});
    }
    if (tab === "trend") {
      panel.innerHTML = switchGroup([["total", "累计积分"], ["rank", "排名变化"]], trend, "race-trend", "走势指标")
        + '<p class="race-note">同轮多场牌局合并后排名，牌手从首场有效成绩起进入走势。</p><div class="race-chart"></div>';
      renderChart(panel.querySelector(".race-chart"), model.history, trend);
    }
  }

  function refresh(selection) {
    const data = getState();
    const seasons = startedRaceSeasons(data);
    const has = id => seasons.some(season => season.id === id);
    currentSeason = seasons.filter(item => item.status === "active").at(-1)?.id;
    if (has(selection?.season)) selectedSeason = selection.season;
    const seasonId = has(selectedSeason) ? selectedSeason : seasons.at(-1)?.id;
    if (selection?.tab) tab = tabs.some(([id])=>id===selection.tab)?selection.tab:"overview";
    if (!data.players?.some(player => player.playerId === spotlightId)) spotlightId = getCurrentPlayer();
    const options = seasons.map(season => `<option value="${esc(season.id)}">${esc(season.name || season.id)}${season.id === currentSeason ? " · 当前" : ""}</option>`).join("");
    if (seasonSelect.dataset.raceOptions !== options) {
      seasonSelect.innerHTML = options || '<option value="">暂无赛季</option>';
      seasonSelect.dataset.raceOptions = options;
    }
    seasonSelect.disabled = !seasons.length;
    seasonSelect.value = seasonId || "";
    model = modelCache.get(data,seasonId,()=>buildSeasonRace(data, seasonId));
    workspace.setAttribute("aria-busy", "false");
    renderPanel();
  }
  seasonSelect.addEventListener("change", () => refresh({ season: seasonSelect.value }));
  workspace.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-race-open-records")) {
      onOpenRecords?.(model.season?.id);
    } else if (button.dataset.racePlayer) {
      onOpenPlayer(button.dataset.racePlayer);
    } else if (button.dataset.raceTab) {
      tab = button.dataset.raceTab;
      renderPanel();
    } else if (button.dataset.raceTrend) {
      trend = button.dataset.raceTrend;
      renderPanel();
      panel.querySelector(`[data-race-trend="${trend}"]`)?.focus({ preventScroll: true });
    }
  });
  workspace.addEventListener("keydown", event => {
    if (!event.target.matches("[data-race-tab]") || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = tabElements.indexOf(event.target);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabElements.length - 1
      : (index + (event.key === "ArrowRight" ? 1 : -1) + tabElements.length) % tabElements.length;
    tab = tabElements[next].dataset.raceTab;
    renderPanel();
    tabElements[next].focus();
  });
  workspace.addEventListener("change", event => {
    if(event.target.matches("[data-forecast-horizon], [data-forecast-format]")) {
      const horizon=event.target.matches("[data-forecast-horizon]");
      if(horizon)forecastRemaining=Number(event.target.value);else forecastFormat=event.target.value;
      renderPanel();
      panel.querySelector(horizon?"[data-forecast-horizon]":"[data-forecast-format]")?.focus({preventScroll:true});
      return;
    }
    if (!event.target.matches("[data-race-spotlight]")) return;
    spotlightId = event.target.value;
    renderPanel();
    panel.querySelector("[data-race-spotlight]")?.focus({ preventScroll: true });
  });
  return { refresh, suspend(){forecastRequest?.abort();forecastRequest=null;panel.setAttribute("aria-busy","false");} };
}
