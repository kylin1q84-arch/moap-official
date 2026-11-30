import { CORE_HONOR_IDS, HONOR_CATALOG } from "./honor-details.js?v=h004-confirmation-1";
import { matchFormatLabel } from "./match-format.js";

const collator = new Intl.Collator("zh-CN", { numeric: true });
const officialHonors = HONOR_CATALOG.filter(({ honorId }) => CORE_HONOR_IDS.has(honorId));
const monthlyHonor = HONOR_CATALOG.find(({ honorId }) => honorId === "H004");
const sharedFilters = [
  ["all", "全部"],
  ["a", "A 积分领先"],
  ["b", "B 积分领先"],
  ["tie", "积分相同"],
];
const PHASES = Object.freeze({
  total: "累计积分",
  average: "场均积分变化",
  mvps: "MVP 累计次数",
});

function compareMatchOrder(a, b) {
  return collator.compare(a.date, b.date)
    || collator.compare(a.season, b.season)
    || collator.compare(a.round, b.round)
    || collator.compare(a.matchId, b.matchId);
}

function beforeJoin(season, player) {
  const seasonNumber = /^S(\d+)$/i.exec(season)?.[1];
  const joined = /^S(\d+)$/i.exec(player.joinSeason)?.[1];
  return seasonNumber != null && joined != null && Number(seasonNumber) < Number(joined);
}

// Build a comparison-only index of the normalized archive. Source rows are read-only.
export function preparePlayerComparison({ players, matches, goat, seasons = [], honors = {} }) {
  const roster = new Map(players.map(({ playerId, name, joinSeason }) =>
    [playerId, { playerId, name, joinSeason }]));
  const seasonIds = [...new Set([...seasons.map(season => season.id), ...matches.map(match => match.season)])]
    .filter(Boolean).sort(collator.compare);
  const indexedMatches = matches.slice().sort(compareMatchOrder).map(match => {
    const { matchId, date, round, season, matchType, venue, results } = match;
    const scores = new Map();
    for (const { playerId, score, isAbsent, isMvp } of results) {
      const player = roster.get(playerId);
      if (!player || isAbsent || !Number.isFinite(score) || beforeJoin(season, player) || scores.has(playerId)) continue;
      scores.set(playerId, { score, isMvp: isMvp === true });
    }
    return { matchId, date, round, season, matchType, venue, format: matchFormatLabel(match), scores };
  });
  const goatByPlayer = new Map(goat.map(({ playerId, goatIndex, rank }) => [playerId, { goatIndex, rank }]));
  const honorsByPlayer = new Map(players.map(({ playerId }) => [
    playerId, (honors[playerId] ?? []).filter(({ honorId }) => CORE_HONOR_IDS.has(honorId))
      .map(({ honorId, scope }) => ({ honorId, scope })),
  ]));
  const monthsByPlayer = new Map(players.map(({ playerId }) => [
    playerId, [...new Set((honors[playerId] ?? []).filter(award =>
      award.honorId === monthlyHonor?.honorId && award.status === "OFFICIAL_AWARDED"
      && /^\d{4}-(0[1-9]|1[0-2])$/.test(award.scope)).map(award => award.scope))].sort(),
  ]));
  return { roster, seasonIds, matches: indexedMatches, goatByPlayer, honorsByPlayer, monthsByPlayer };
}

function summarize(played) {
  let total = 0, mvps = 0, nonNegative = 0, streak = 0, longest = 0;
  let best = null, worst = null;
  for (const { score, isMvp } of played) {
    total += score;
    if (isMvp) mvps++;
    if (score >= 0) {
      nonNegative++;
      streak++;
      longest = Math.max(longest, streak);
    } else {
      streak = 0;
    }
    best = best === null ? score : Math.max(best, score);
    worst = worst === null ? score : Math.min(worst, score);
  }
  const games = played.length;
  return {
    total, mvps, best, worst, games, longest,
    average: games ? total / games : null,
    mvpRate: games ? mvps / games : null,
    nonNegativeRate: games ? nonNegative / games : null,
  };
}

function seasonPerformance(matches, playerId, player, season) {
  const played = matches.flatMap(match => {
    const result = match.scores.get(playerId);
    return result ? [{ ...result, matchType: match.matchType }] : [];
  });
  return {
    ...summarize(played),
    four: summarize(played.filter(row => row.matchType === "四人局")),
    five: summarize(played.filter(row => row.matchType === "五人局")),
    beforeJoin: beforeJoin(season, player),
  };
}

function careerTrajectory(matches, ids) {
  const a = { total: 0, games: 0, mvps: 0 };
  const b = { total: 0, games: 0, mvps: 0 };
  function point(running, result) {
    if (result) {
      running.total += result.score;
      running.games++;
      if (result.isMvp) running.mvps++;
    }
    return {
      total: running.games ? running.total : null,
      average: running.games ? running.total / running.games : null,
      mvps: running.games ? running.mvps : null,
      score: result?.score ?? null,
    };
  }
  return matches.flatMap(({ scores, matchId, date, round, season }) => {
    const aResult = scores.get(ids[0]);
    const bResult = scores.get(ids[1]);
    if (!aResult && !bResult) return [];
    return [{ matchId, date, round, season, a: point(a, aResult), b: point(b, bResult) }];
  });
}

function sharedMatches(matches, aId, bId) {
  return matches.flatMap(({ scores, ...match }) => {
    const a = scores.get(aId);
    const b = scores.get(bId);
    if (!a || !b) return [];
    const difference = a.score - b.score;
    const outcome = difference === 0 ? "tie" : difference > 0 ? "a" : "b";
    return [{ ...match, a, b, difference, outcome }];
  });
}

export function filterSharedMatches(rows, filter = "all") {
  return filter === "all" ? rows : rows.filter(row => row.outcome === filter);
}

function summarizeShared(rows) {
  const shared = { games: rows.length, aLeads: 0, bLeads: 0, ties: 0, aTotal: 0, bTotal: 0, aMvps: 0, bMvps: 0 };
  for (const { a, b, outcome } of rows) {
    if (outcome === "a") shared.aLeads++;
    else if (outcome === "b") shared.bLeads++;
    else shared.ties++;
    shared.aTotal += a.score;
    shared.bTotal += b.score;
    if (a.isMvp) shared.aMvps++;
    if (b.isMvp) shared.bMvps++;
  }
  shared.difference = shared.aTotal - shared.bTotal;
  return shared;
}

export function comparePlayers(index, aId, bId, season = "all") {
  const a = index.roster.get(aId);
  const b = index.roster.get(bId);
  if (!a || !b || aId === bId) return null;

  const players = [a, b];
  const scopedMatches = season === "all" ? index.matches : index.matches.filter(match => match.season === season);
  const details = sharedMatches(scopedMatches, aId, bId);
  const selectedSeasons = season === "all" ? index.seasonIds : index.seasonIds.filter(id => id === season);
  const bySeason = selectedSeasons.map(id => {
    const matches = scopedMatches.filter(match => match.season === id);
    return { id, a: seasonPerformance(matches, aId, a, id), b: seasonPerformance(matches, bId, b, id) };
  });
  const performance = bySeason.length === 1 && season !== "all"
    ? [bySeason[0].a, bySeason[0].b]
    : players.map(player => {
      const played = scopedMatches.flatMap(match => match.scores.has(player.playerId) ? [match.scores.get(player.playerId)] : []);
      return { ...summarize(played), beforeJoin: beforeJoin(season, player) };
    });
  const honors = officialHonors.map(({ honorId, name }) => ({
    honorId, name,
    seasons: players.map(({ playerId }) => index.honorsByPlayer.get(playerId)
      .filter(award => award.honorId === honorId && (season === "all" || award.scope === season))
      .map(award => award.scope).sort(collator.compare)),
  }));
  return {
    season, players, performance, honors, details, shared: summarizeShared(details), bySeason,
    monthlyHonors: season === "all" && monthlyHonor ? players.map(({ playerId }) => index.monthsByPlayer.get(playerId)) : null,
    goat: players.map(({ playerId }) => index.goatByPlayer.get(playerId)),
    trajectory: careerTrajectory(scopedMatches, [aId, bId]),
  };
}

const number = value => Number.isFinite(value) ? String(value) : "—";
const signed = value => Number.isFinite(value)
  ? `${value > 0 ? "+" : ""}${Number.isInteger(value) ? value : value.toFixed(2)}` : "—";
const pct = value => Number.isFinite(value) ? `${(value * 100).toFixed(2)}%` : "—";
const cumulativeMetrics = [
  ["total", "累计积分", signed],
  ["games", "有效参赛场次", number],
  ["mvps", "MVP 总次数", number],
];
const efficiencyMetrics = [
  ["average", "场均积分", signed],
  ["mvpRate", "MVP 获得率", pct],
  ["nonNegativeRate", "正分率", pct],
  ["best", "最高单场积分", signed],
  ["worst", "最低单场积分", signed],
  ["longest", "最长连续正分", number],
];

function comparisonRow(label, values, format, notes = []) {
  const [left, right] = values;
  const comparable = Number.isFinite(left) && Number.isFinite(right);
  const lead = comparable ? Math.sign(left - right) : 0;
  const magnitude = Math.max(Math.abs(left), Math.abs(right));
  const gap = comparable ? (magnitude ? Math.abs(left / magnitude - right / magnitude) / 2 : 0) : null;
  return { label, values, format, lead, gap, notes, magnitude };
}

const emptyPerformance = stats => stats.beforeJoin ? "尚未加入" : "暂无有效数据";
function metricComparison(metrics, stats) {
  return metrics.map(([key, label, format]) => comparisonRow(label,
    stats.map(row => row.games ? row[key] : null), format,
    stats.map(row => row.games ? "" : emptyPerformance(row))));
}

const escape = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function renderStrength(rows) {
  return rows.map(({ label, values, format, lead, gap, notes, magnitude }) => {
    const cells = values.map((value, side) => {
      const key = side === 0 ? "a" : "b";
      const leading = lead === (side === 0 ? 1 : -1);
      const width = magnitude ? 100 * Math.abs(value) / magnitude : 0;
      const bar = gap !== null ? `<span class="pc-meter" aria-hidden="true"><i style="--pc-meter:${width.toFixed(2)}%"></i></span>` : "";
      return `<dd class="pc-${key} pc-metric-${key}${leading ? " pc-lead" : ""}">
        ${value === null && notes[side] ? `<small>${escape(notes[side])}</small>` : format(value)}
        ${value !== null && notes[side] ? `<small>${escape(notes[side])}</small>` : ""}
        ${bar}${leading ? '<span class="pc-sr-only">该项领先</span>' : ""}
      </dd>`;
    });
    return `<div class="pc-metric">
      <dt>${escape(label)}</dt>${cells.join("")}
    </div>`;
  }).join("");
}

function renderShared(data, a, b, comparable) {
  const items = [
    ["共同参赛", number(data.games)],
    [`${a} · 同场积分领先`, number(data.aLeads)],
    [`${b} · 同场积分领先`, number(data.bLeads)],
    ["同场积分相同", number(data.ties)],
    [`累计积分差 · ${a} − ${b}`, data.games ? signed(data.difference) : "—"],
    [`${a} · 同场 MVP`, number(data.aMvps)],
    [`${b} · 同场 MVP`, number(data.bMvps)],
  ];
  return items.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${comparable ? value : "—"}</dd></div>`).join("");
}

function renderSharedRows(rows) {
  const score = result => `${signed(result.score)}${result.isMvp ? ' <span class="pc-mvp">MVP</span>' : ""}`;
  return rows.map(row => `<tr data-outcome="${row.outcome}">
    <td>${escape(row.date)}</td><td>${escape(row.season)}</td><td>${escape(row.round)}</td>
    <th scope="row">${escape(row.matchId)}</th><td>${escape(row.matchType)} · ${escape(row.format)}</td>
    <td>${escape(row.venue || "未填写")}</td><td class="pc-a">${score(row.a)}</td>
    <td class="pc-b">${score(row.b)}</td><td>${signed(row.difference)}</td>
  </tr>`).join("") || '<tr><td colspan="9">此筛选下暂无共同牌局</td></tr>';
}

function renderSeasonRows(seasons, names) {
  const fields = stats => {
    if (!stats.games) return `<td colspan="6">${emptyPerformance(stats)}</td>`;
    const formatType = row => row.games ? `${signed(row.total)} / ${signed(row.average)}（${row.games} 场）` : "—";
    return `<td>${signed(stats.total)}</td><td>${signed(stats.average)}</td><td>${stats.mvps}</td>
      <td>${pct(stats.nonNegativeRate)}</td><td>${formatType(stats.four)}</td><td>${formatType(stats.five)}</td>`;
  };
  return seasons.map(({ id, a, b }) => [a, b].map((stats, i) => `<tr>
    ${i === 0 ? `<th scope="rowgroup" rowspan="2">${escape(id)}</th>` : ""}
    <th scope="row">${escape(names[i])}</th>${fields(stats)}
  </tr>`).join("")).map(rows => `<tbody>${rows}</tbody>`).join("")
    || '<tbody><tr><td colspan="8">暂无赛季数据</td></tr></tbody>';
}

function describeGaps(sorted, gap) {
  if (gap == null) return "暂无可比数据";
  return sorted.filter(row => row.gap === gap)
    .map(row => `${row.label}（${row.values.map(row.format).join(" / ")}）`).join("、");
}

function renderAnalysis(rows, model) {
  const a = model.players[0].name, b = model.players[1].name;
  const gaps = rows.filter(row => row.gap !== null).sort((x, y) => y.gap - x.gap);
  const advantages = direction => rows.filter(row => row.lead === direction).map(row => row.label).join("、") || "暂无领先指标";
  const strengths = [
    [`${a}优势指标`, advantages(1)],
    [`${b}优势指标`, advantages(-1)],
    ["相对差距最大", describeGaps(gaps, gaps[0]?.gap)],
    ["最接近", describeGaps(gaps, gaps.at(-1)?.gap)],
    ...model.performance.map((stats, i) => [`${model.players[i].name} · ${model.season === "all" ? "生涯" : model.season}表现`,
      stats.games ? `${stats.games} 场 · 场均 ${signed(stats.average)} · 正分率 ${pct(stats.nonNegativeRate)} · MVP 率 ${pct(stats.mvpRate)} · 最长连续正分 ${stats.longest} 场` : emptyPerformance(stats)]),
  ];
  return strengths.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join("");
}

function renderTrajectory(root, rows, names, metric) {
  if (!rows.length) {
    root.innerHTML = '<p class="pc-muted">该赛季两位牌手暂无有效参赛记录。</p>';
    return;
  }
  const width = 900, height = 260, left = 8, right = 883, top = 15, bottom = 235;
  const values = rows.flatMap(row => [row.a[metric], row.b[metric]]).filter(Number.isFinite);
  const rawMin = Math.min(0, ...values), rawMax = Math.max(0, ...values);
  const tickSize = (rawMax - rawMin) / 4 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(tickSize));
  const step = Math.max(metric === "mvps" ? 1 : 0.01,
    ([1, 2, 5, 10].find(size => size * magnitude >= tickSize) ?? 10) * magnitude);
  const min = Math.floor(rawMin / step) * step;
  const max = Math.max(min + step, Math.ceil(rawMax / step) * step);
  const x = i => rows.length === 1 ? (left + right) / 2 : left + (right - left) * i / (rows.length - 1);
  const y = value => bottom - (bottom - top) * (value - min) / (max - min);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);
  const grid = ticks.map(value => `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/>`).join("");
  const axis = ticks.map(value => `<span style="top:${(100 * y(value) / height).toFixed(2)}%">${Number(value.toFixed(2))}</span>`).join("");
  const line = key => rows.flatMap((row, i) =>
    row[key][metric] === null ? [] : [`${x(i)},${y(row[key][metric])}`]).join(" ");
  root.innerHTML = `<div class="pc-chart-frame"><div class="pc-chart-axis" aria-hidden="true">${axis}</div>
  <svg class="pc-plot" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${PHASES[metric]}：按实际牌局顺序">
    <g class="pc-grid">${grid}</g>
    <polyline class="pc-line pc-a" points="${line("a")}"/><polyline class="pc-line pc-b" points="${line("b")}"/>
    <line class="pc-crosshair" x1="0" x2="0" y1="${top}" y2="${bottom}"/>
    <circle class="pc-dot pc-a" r=".2"/><circle class="pc-dot pc-b" r=".2"/>
  </svg></div>
  <div class="pc-dates"><span>${escape(rows[0].date)}</span><span>${escape(rows.at(-1).date)}</span></div>
  <label class="pc-scrub">${rows.length > 1 ? `选择牌局<input type="range" min="0" max="${rows.length - 1}" step="1" value="${rows.length - 1}">` : ""}</label>
  <div class="pc-chart-readout"><strong></strong><div class="pc-a"></div><div class="pc-b"></div></div>`;
  const svg = root.querySelector("svg"), scrub = root.querySelector("input");
  const cursor = root.querySelector(".pc-crosshair");
  const readout = root.querySelector(".pc-chart-readout");
  let previous = -1;
  function update(i) {
    if (i === previous) return;
    previous = i;
    const row = rows[i], position = x(i);
    const match = `${row.matchId} · ${row.season} 第${row.round}局 · ${row.date}`;
    if (scrub) {
      scrub.value = i;
      scrub.setAttribute("aria-valuetext", match);
    }
    cursor.setAttribute("x1", position);
    cursor.setAttribute("x2", position);
    readout.querySelector("strong").textContent = match;
    for (const [n, key] of ["a", "b"].entries()) {
      const point = row[key], dot = svg.querySelector(`.pc-dot.pc-${key}`);
      dot.style.display = point[metric] === null ? "none" : "";
      if (point[metric] !== null) {
        dot.setAttribute("cx", position);
        dot.setAttribute("cy", y(point[metric]));
      }
      const value = metric === "mvps" ? number(point[metric]) : signed(point[metric]);
      readout.querySelector(`.pc-${key}`).textContent =
        `${names[n]} · ${value} · ${point.score === null ? "本局无有效成绩" : `本局 ${signed(point.score)}`}`;
    }
  }
  update(rows.length - 1);
  scrub?.addEventListener("input", () => update(Number(scrub.value)));
  function selectAt(event) {
    const rect = svg.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width * width;
    const slot = Math.round((px - left) / (right - left) * (rows.length - 1));
    update(Math.max(0, Math.min(rows.length - 1, slot)));
  }
  svg.addEventListener("pointermove", event => { if (event.pointerType === "mouse") selectAt(event); });
  svg.addEventListener("click", selectAt);
}

let stylesheet;
function loadStyles() {
  stylesheet ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("./player-compare.css?v=2", import.meta.url).href;
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      stylesheet = undefined;
      reject(new Error("Could not load player-compare.css"));
    };
    document.head.append(link);
  });
  return stylesheet;
}

export async function openPlayerCompare(data, { playerId, sourceLabel, canOpen, returnFocus }) {
  await loadStyles();
  if (!canOpen() || document.querySelector(".player-compare[open]")) return;
  const index = preparePlayerComparison(data);
  const ids = [...index.roster.keys()];
  let aId = index.roster.has(playerId) ? playerId : ids[0];
  let bId = ids.find(id => id !== aId);
  const dialog = document.createElement("dialog");
  dialog.className = "player-compare";
  dialog.setAttribute("aria-labelledby", "pc-title");
  dialog.innerHTML = `<div class="pc-top"><div><p>个人中心 / 牌手对比</p><h2 id="pc-title">双人 VS 实力对决</h2></div>
    <button type="button" class="pc-close" autofocus>关闭比较</button></div>
    <div class="pc-content">
    <p class="pc-source">${escape(sourceLabel)}</p>
    ${ids.length < 2 ? '<p>至少需要两位牌手才能比较。</p>' : `
    <div class="pc-pickers">
      <div class="pc-player pc-a">
        <p class="pc-player-tag">A 方</p><strong data-pc="name-a"></strong>
        <p class="pc-player-id" data-pc="id-a"></p>
        <dl data-pc="goat-a"></dl>
        <label>选择 A 方<select data-pc="a"></select></label>
      </div>
      <div class="pc-versus"><span aria-hidden="true">VS</span>
        <button type="button" class="pc-swap" aria-label="交换牌手 A 和 B">交换 A / B</button>
      </div>
      <div class="pc-player pc-b">
        <p class="pc-player-tag">B 方</p><strong data-pc="name-b"></strong>
        <p class="pc-player-id" data-pc="id-b"></p>
        <dl data-pc="goat-b"></dl>
        <label>选择 B 方<select data-pc="b"></select></label>
      </div>
    </div>
    <div class="pc-scope"><label>统计范围<select data-pc="season">
      <option value="all">全部生涯</option>${index.seasonIds.map(id => `<option value="${escape(id)}">${escape(id)}</option>`).join("")}
    </select></label><p class="pc-muted">应用于成绩、同场记录、趋势及荣誉。顶部显示生涯 GOAT 指数和历史排名。</p></div>
    <section class="pc-section"><h3>综合实力对比</h3><p class="pc-muted">条长按数值绝对值绘制，高亮表示该项数值较高。参赛次数仅表示参赛量。</p>
      <div class="pc-compare-head"><strong class="pc-a" data-pc="head-a"></strong><strong class="pc-b" data-pc="head-b"></strong></div>
      <div class="pc-strength">
        <h4 data-pc="cumulative-title">生涯累计</h4><dl data-pc="cumulative"></dl>
        <h4>竞技效率</h4><dl data-pc="efficiency"></dl>
      </div>
    </section>
    <section class="pc-section"><div class="pc-section-head"><div><h3>生涯轨迹对比</h3><p class="pc-muted">按牌局时间排列。选择赛季后从该赛季首场有效成绩开始统计。</p></div>
      <div class="pc-filters">
      <label>图表指标<select data-pc="metric">${Object.entries(PHASES).map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}</select></label></div></div>
      <div class="pc-legend"><span class="pc-a" data-pc="legend-a"></span><span class="pc-b" data-pc="legend-b"></span></div>
      <div class="pc-chart"></div>
    </section>
    <section class="pc-section"><h3>同场对决记录</h3><p class="pc-muted">只统计当前范围内双方都有有效成绩的牌局。同场积分领先仅表示两人之间的积分比较。</p>
      <p class="pc-muted" data-pc="shared-status" hidden></p>
      <dl class="pc-shared"></dl>
      <div class="pc-section-head pc-detail-head"><h4>逐场记录</h4><div class="pc-filters"><label>明细筛选<select data-pc="outcome">
        ${sharedFilters.map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}
      </select></label></div></div>
      <p class="pc-muted" data-pc="detail-count" aria-live="polite"></p>
      <div class="pc-table-wrap pc-detail-table" tabindex="0" role="region" aria-label="逐场对决记录表格"><table><thead><tr>
        ${["日期", "赛季", "轮次", "牌局编号", "牌局类型", "场地", "A 方积分", "B 方积分", "积分差 A − B"].map(label => `<th scope="col">${label}</th>`).join("")}
      </tr></thead><tbody data-pc="details"></tbody></table></div>
    </section>
    <section class="pc-section"><h3>官方荣誉对比</h3><p class="pc-muted">赛季荣誉按赛季展示，已确认的月最佳牌手按自然月列在生涯视图。</p>
      <div class="pc-compare-head"><strong class="pc-a">A 方</strong><strong class="pc-b">B 方</strong></div>
      <dl data-pc="honors"></dl>
    </section>
    <section class="pc-section"><h3>赛季表现对比</h3><p class="pc-muted">四人局和五人局按累计／场均积分展示。</p>
      <div class="pc-table-wrap" tabindex="0" role="region" aria-label="赛季表现对比表格"><table data-pc="season-table"><thead><tr>
      ${["赛季", "牌手", "累计积分", "场均积分", "MVP", "正分率", "四人局", "五人局"].map(label => `<th scope="col">${label}</th>`).join("")}</tr></thead></table></div>
    </section>
    <section class="pc-section"><h3>优势分析</h3><p class="pc-muted">按各项真实数据比较。相对差距为差值绝对值除以双方绝对值最大值的两倍；相同值的差距为零。</p>
      <dl class="pc-analysis"></dl>
    </section>`}
    </div>`;
  dialog.querySelector(".pc-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.stopPropagation();
    }
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }, { once: true });

  if (ids.length >= 2) {
    const get = name => dialog.querySelector(`[data-pc="${name}"]`);
    const a = get("a"), b = get("b"), metric = get("metric"), season = get("season");
    const table = get("season-table"), outcome = get("outcome");
    const options = ids.map(id => `<option value="${escape(id)}">${escape(index.roster.get(id).name)}</option>`).join("");
    a.innerHTML = b.innerHTML = options;
    function syncPickers() {
      for (const option of a.options) option.disabled = option.value === bId;
      for (const option of b.options) option.disabled = option.value === aId;
      a.value = aId;
      b.value = bId;
    }
    function renderDetails(model) {
      const details = filterSharedMatches(model.details, outcome.value);
      get("details").innerHTML = renderSharedRows(details);
      get("detail-count").textContent = `显示 ${details.length} / ${model.shared.games} 场 · 按牌局时间排列`;
    }
    function renderAll(model) {
      syncPickers();
      const names = model.players.map(player => player.name);
      for (const [side, key] of ["a", "b"].entries()) {
        const player = model.players[side], goat = model.goat[side];
        get(`name-${key}`).textContent = player.name;
        get(`id-${key}`).textContent = `牌手编号 ${player.playerId}`;
        get(`head-${key}`).textContent = `${key.toUpperCase()} 方 · ${player.name}`;
        get(`legend-${key}`).textContent = `${key.toUpperCase()} · ${player.name}`;
        const rank = Number.isFinite(goat?.rank) ? `#${goat.rank}` : "—";
        get(`goat-${key}`).innerHTML = `<div><dt>生涯 GOAT 指数</dt><dd>${number(goat?.goatIndex)}</dd></div><div><dt>历史排名</dt><dd>${rank}</dd></div>`;
      }
      const honors = model.honors.map(({ name, seasons }) => comparisonRow(name, seasons.map((awards, side) =>
        awards.length || model.performance[side].games ? awards.length : null), number, seasons.map((awards, side) =>
        awards.length ? awards.join("、") : model.performance[side].games ? "无获奖赛季" : emptyPerformance(model.performance[side]))));
      const cumulative = metricComparison(cumulativeMetrics, model.performance);
      const efficiency = metricComparison(efficiencyMetrics, model.performance);
      get("cumulative-title").textContent = model.season === "all" ? "生涯累计" : `${model.season} 累计`;
      get("cumulative").innerHTML = renderStrength([...cumulative, ...honors.map(row =>
        ({ ...row, notes: row.notes.map((note, i) => row.values[i] === null ? note : "") }))]);
      get("efficiency").innerHTML = renderStrength(efficiency);
      const archiveHonors = [...honors];
      if (model.monthlyHonors) {
        archiveHonors.push(comparisonRow(monthlyHonor.name, model.monthlyHonors.map(months => months.length), number,
          model.monthlyHonors.map(months => months.join("、") || "暂无已确认月份")));
      }
      get("honors").innerHTML = renderStrength(archiveHonors);
      const unavailable = model.performance.flatMap((stats, i) => stats.games ? [] : [`${names[i]} · ${emptyPerformance(stats)}`]);
      get("shared-status").hidden = !unavailable.length;
      get("shared-status").textContent = unavailable.join("；");
      dialog.querySelector(".pc-shared").innerHTML = renderShared(model.shared, ...names, !unavailable.length);
      renderDetails(model);
      dialog.querySelector(".pc-analysis").innerHTML = renderAnalysis([...cumulative, ...honors, ...efficiency], model);
      renderTrajectory(dialog.querySelector(".pc-chart"), model.trajectory, names, metric.value);
      for (const body of Array.from(table.tBodies)) body.remove();
      table.insertAdjacentHTML("beforeend", renderSeasonRows(model.bySeason, names));
    }
    let model = comparePlayers(index, aId, bId, season.value);
    function updatePair(nextA, nextB) {
      const updated = comparePlayers(index, nextA, nextB, season.value);
      if (!updated) return syncPickers();
      aId = nextA;
      bId = nextB;
      model = updated;
      renderAll(model);
    }
    a.addEventListener("change", () => updatePair(a.value, bId));
    b.addEventListener("change", () => updatePair(aId, b.value));
    dialog.querySelector(".pc-swap").addEventListener("click", () => updatePair(bId, aId));
    season.addEventListener("change", () => {
      model = comparePlayers(index, aId, bId, season.value);
      renderAll(model);
    });
    outcome.addEventListener("change", () => renderDetails(model));
    metric.addEventListener("change", () => {
      renderTrajectory(dialog.querySelector(".pc-chart"), model.trajectory,
        model.players.map(player => player.name), metric.value);
    });
    renderAll(model);
  }

  document.body.append(dialog);
  try {
    dialog.showModal();
  } catch (error) {
    dialog.remove();
    throw error;
  }
}
