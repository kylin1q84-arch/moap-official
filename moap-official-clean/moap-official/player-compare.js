import { CORE_HONOR_IDS, HONOR_CATALOG } from "./honor-details.js?v=h004-confirmation-1";
import { matchFormatLabel, matchFormatKey } from "./match-format.js";
import { calculateOvr, OVR_DIMENSIONS, OVR_MIN_GAMES, aggregateMvpStars } from "./analytics-engine.js";
import { classifyMatch, completeDirectionRows } from "./records-engine.js";

const collator = new Intl.Collator("zh-CN", { numeric: true });
const officialHonors = HONOR_CATALOG.filter(({ honorId }) => CORE_HONOR_IDS.has(honorId));
const monthlyHonor = HONOR_CATALOG.find(({ honorId }) => honorId === "H004");
const sharedFilters = [
  ["all", "全部"],
  ["a", "A 积分领先"],
  ["b", "B 积分领先"],
  ["tie", "积分相同"],
];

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
export function preparePlayerComparison({ players, matches, goat = [], seasons = [], honors = {}, matchups = [], statusCenter = null }) {
  const roster = new Map(players.map(({ playerId, name, joinSeason }) =>
    [playerId, { playerId, name, joinSeason }]));
  const seasonIds = [...new Set([...seasons.map(season => season.id), ...matches.map(match => match.season)])]
    .filter(Boolean).sort(collator.compare);
  const matchupIndex=new Map();
  for(const row of matchups){const group=matchupIndex.get(row.matchId)||[];group.push(row);matchupIndex.set(row.matchId,group);}
  const abilityByPlayer=new Map((statusCenter?.rankings||[]).map(r=>[r.playerId,r.career]));
  const indexedMatches = matches.slice().sort(compareMatchOrder).map(match => {
    const { matchId, date, round, season, matchType, venue, results } = match;
    const scores = new Map();
    for (const { playerId, score, isAbsent, isMvp } of results) {
      const player = roster.get(playerId);
      if (!player || isAbsent || !Number.isFinite(score) || beforeJoin(season, player) || scores.has(playerId)) continue;
      scores.set(playerId, { score, isMvp: isMvp === true });
    }
    const validRows=[...scores].map(([playerId,result])=>({playerId,...result}));
    const flags=classifyMatch({...match,results:validRows}).metrics;
    const precise=completeDirectionRows(match,matchupIndex.get(matchId)||[]);
    const direction=precise?new Map(precise.map(row=>[JSON.stringify([row.fromPlayerId,row.toPlayerId]),row.points])):null;
    return { matchId, date, round, season, matchType, venue, format: matchFormatLabel(match), formatKey:matchFormatKey(match), scores,flags,direction };
  });
  const goatByPlayer = new Map(goat.map(({ playerId, goatIndex, rank }) => [playerId, { goatIndex, rank }]));
  const activeSeasons=new Set(seasons.filter(s=>s.status==="active").map(s=>s.id));
  // A running season's annual peak title is final only for its single
  // completed official match; never display a draft or duplicate as awarded.
  const settledActivePeakSeasons=new Set([...activeSeasons].filter(id=>{
    const peak=matches.filter(m=>m.season===id&&matchFormatKey(m)==="split_long");
    return peak.length===1&&(peak[0].status==null||peak[0].status==="official")&&
      peak[0].results.some(r=>!r.isAbsent&&Number.isFinite(r.score));
  }));
  const honorsByPlayer = new Map(players.map(({ playerId }) => [
    playerId, (honors[playerId] ?? []).filter(({ honorId, scope }) => CORE_HONOR_IDS.has(honorId)&&(!activeSeasons.has(scope)||(honorId==="H002"&&settledActivePeakSeasons.has(scope))))
      .map(({ honorId, scope }) => ({ honorId, scope })),
  ]));
  const monthsByPlayer = new Map(players.map(({ playerId }) => [
    playerId, [...new Set((honors[playerId] ?? []).filter(award =>
      award.honorId === monthlyHonor?.honorId && award.status === "OFFICIAL_AWARDED"
      && /^\d{4}-(0[1-9]|1[0-2])$/.test(award.scope)).map(award => award.scope))].sort(),
  ]));
  return { roster, seasonIds, matches: indexedMatches, goatByPlayer, honorsByPlayer, monthsByPlayer, abilityByPlayer };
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
  return matches.flatMap(({ scores, flags, direction, ...match }) => {
    const a = scores.get(aId);
    const b = scores.get(bId);
    if (!a || !b) return [];
    const difference = a.score - b.score;
    const outcome = difference === 0 ? "tie" : difference > 0 ? "a" : "b";
    return [{ ...match, a, b, difference, outcome, direction:direction?{a:direction.get(JSON.stringify([aId,bId])),b:direction.get(JSON.stringify([bId,aId]))}:null }];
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

export function summarizePrecise(rows){
 const valid=rows.filter(r=>Number.isFinite(r.direction?.a)&&Number.isFinite(r.direction?.b));
 const sides=["a","b"].map(key=>{
  const values=valid.map(r=>r.direction[key]);
  const eat=values.reduce((n,v)=>n+Math.max(0,v),0),eaten=values.reduce((n,v)=>n+Math.max(0,-v),0),net=eat-eaten;
  return {eat,eaten,net,average:values.length?net/values.length:null};
 });
 return {games:valid.length,first:valid[0]?{date:valid[0].date,matchId:valid[0].matchId}:null,sides};
}
function scopedEntries(matches,id){
 return matches.flatMap(m=>{const r=m.scores.get(id);return r?[{...r,matchType:m.matchType,...m.flags[id]}]:[];});
}
function advancedMetrics(entries){
 const n=entries.length;if(!n)return {starEfficiency:null,soloWinRate:null,soloLossRate:null,explosionRate:null,dominanceAverage:null};
 return {starEfficiency:aggregateMvpStars(entries,n).totalStars/n,soloWinRate:entries.filter(e=>e.isSoloWin).length/n,soloLossRate:entries.filter(e=>e.isSoloLoss).length/n,explosionRate:entries.filter(e=>e.isExplosion).length/n,dominanceAverage:entries.reduce((a,e)=>a+(e.dominanceMargin||0),0)/n};
}
export function comparePlayers(index, aId, bId, season = "all", {type="all",format="all",includeTrajectory=true}={}) {
  const a = index.roster.get(aId);
  const b = index.roster.get(bId);
  if (!a || !b || aId === bId) return null;

  const players = [a, b];
  const scopedMatches = index.matches.filter(match=>(season==="all"||match.season===season)&&(type==="all"||(type==="four"&&match.matchType==="四人局")||(type==="five"&&match.matchType==="五人局"))&&(format==="all"||match.formatKey===format));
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
  const entries=players.map(p=>scopedEntries(scopedMatches,p.playerId));
  const ability=players.map((p,i)=>{
    const career=index.abilityByPlayer.get(p.playerId);
    const existing=type==="all"&&format==="all"?(season==="all"?career:career?.seasonHistory?.find(r=>r.season===season)):null;
    return existing?.sampleGames===entries[i].length?existing:calculateOvr(entries[i]);
  });
  return {
    season,type,format,players,performance,honors,details,shared:summarizeShared(details),bySeason,
    ability,advanced:entries.map(advancedMetrics),precise:summarizePrecise(details),
    honorGames:players.map(p=>index.matches.filter(m=>(season==="all"||m.season===season)&&m.scores.has(p.playerId)).length),
    monthlyHonors: season === "all" && monthlyHonor ? players.map(({ playerId }) => index.monthsByPlayer.get(playerId)) : null,
    goat: players.map(({ playerId }) => index.goatByPlayer.get(playerId)),
    trajectory: includeTrajectory?careerTrajectory(scopedMatches,[aId,bId]):[],
  };
}

const number = value => Number.isFinite(value) ? String(value) : "—";
const signed = value => Number.isFinite(value)
  ? `${value > 0 ? "+" : ""}${Number.isInteger(value) ? value : value.toFixed(2)}` : "—";
const pct = value => Number.isFinite(value) ? `${(value * 100).toFixed(2)}%` : "—";
const decimal=value=>Number.isFinite(value)?value.toFixed(2):"—";
const cumulativeMetrics = [
  ["total", "累计积分", signed],
  ["mvps", "MVP 总次数", number],
];
const efficiencyMetrics = [
  ["average", "场均积分", signed],
  ["mvpRate", "MVP 获得率", pct],
  ["nonNegativeRate", "正分率", pct],
  ["best", "最高单场积分", signed],
  ["worst", "最低单场积分", signed],
  ["longest", "最长连续正分", number],
  ["starEfficiency","MVP星效（星/场）",decimal],
  ["soloWinRate","独赢率",pct],
  ["soloLossRate","独输率",pct,"lower"],
  ["explosionRate","爆发率",pct],
  ["dominanceAverage","场均统治分差",signed],
];

export function comparisonRow(label, values, format, notes = [], preference="higher") {
  const [left, right] = values;
  const comparable = Number.isFinite(left) && Number.isFinite(right);
  const delta=comparable?left-right:null;
  const lead = comparable ? Math.sign(delta)*(preference==="lower"?-1:preference==="none"?0:1) : 0;
  const magnitude = Math.max(Math.abs(left), Math.abs(right));
  const gap = comparable ? (magnitude ? Math.abs(left / magnitude - right / magnitude) / 2 : 0) : null;
  return { label, values, format, lead, gap, notes, magnitude,delta,preference };
}

const emptyPerformance = stats => stats.beforeJoin ? "尚未加入" : "暂无有效数据";
function metricComparison(metrics, stats) {
  return metrics.map(([key, label, format, preference]) => comparisonRow(label,
    stats.map(row => row.games ? row[key]??null : null), format,
    stats.map(row => row.games ? "" : emptyPerformance(row)),preference));
}

const escape = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function renderStrength(rows) {
  return rows.map(({label,values,format,lead,gap,notes,magnitude,delta,preference})=>{
    const signedMetric=format===signed||values.some(v=>v<0);
    const cells=values.map((value,side)=>{
      const key=side===0?"a":"b",leading=lead===(side===0?1:-1);
      const width=magnitude?100*Math.abs(value)/magnitude:0;
      const bar=gap!==null&&preference!=="none"?`<span class="pc-meter ${signedMetric?"pc-signed-meter":""}" aria-hidden="true"><i style="--pc-meter:${(signedMetric?width/2:width).toFixed(2)}%;--pc-start:${signedMetric?(value<0?50-width/2:50):0}%"></i></span>`:"";
      return `<dd class="pc-${key} pc-metric-${key}${leading?" pc-lead":""}">${value===null&&notes[side]?'<small>'+escape(notes[side])+'</small>':format(value)}${value!==null&&notes[side]?'<small>'+escape(notes[side])+'</small>':""}${bar}${leading?'<span class="pc-sr-only">该项更优</span>':""}</dd>`;
    });
    const difference=delta==null?"—":format===pct?`${signed(Number((delta*100).toFixed(2)))} 个百分点`:signed(Number(delta.toFixed(2)));
    return `<div class="pc-metric"><dt>${escape(label)}${preference==="lower"?'<small>越低越好</small>':""}<small class="pc-delta">A−B ${escape(difference)}</small></dt>${cells.join("")}</div>`;
  }).join("");
}
function renderAbility(model){
 const names=model.players.map(p=>p.name),ratings=model.ability;
 const rows=OVR_DIMENSIONS.map(([label,key,weight])=>comparisonRow(label+" · "+weight+"%",ratings.map(r=>r.dimensionScores?.[key]??null),decimal));
 const point=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/5;return [180+Math.cos(a)*r,138+Math.sin(a)*r];};
 const poly=r=>OVR_DIMENSIONS.map((_,i)=>point(i,r).join(",")).join(" ");
 const valid=ratings.some(r=>r.rating!=null);
 const svg=valid?`<svg class="pc-radar" viewBox="0 0 360 280" role="img" aria-label="${escape(names.map((name,i)=>name+" "+OVR_DIMENSIONS.map(([label,key])=>label+" "+decimal(ratings[i].dimensionScores?.[key])).join("，")).join("；"))}">${[.25,.5,.75,1].map(r=>`<polygon class="pc-radar-grid" points="${poly(r*92)}"/>`).join("")}${OVR_DIMENSIONS.map(([label],i)=>{const [x,y]=point(i,92),[tx,ty]=point(i,119);return `<line class="pc-radar-grid" x1="180" y1="138" x2="${x}" y2="${y}"/><text x="${tx}" y="${ty}" text-anchor="middle">${escape(label)}</text>`;}).join("")}${ratings.map((r,i)=>r.dimensionScores?`<polygon class="pc-radar-shape pc-${i?"b":"a"}" points="${OVR_DIMENSIONS.map(([,key],j)=>point(j,92*Math.max(0,Math.min(100,r.dimensionScores[key]))/100).join(",")).join(" ")}"/>`:"").join("")}</svg>`:'<p class="pc-muted">当前范围暂无有效评分样本。</p>';
 const summaries=ratings.map((r,i)=>{const comparable=rows.filter(x=>x.delta!=null&&x.lead===(i===0?1:-1)).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));return `<div class="pc-${i?"b":"a"}"><b>${escape(names[i])}</b><span>${r.rating==null?"暂无评分":comparable.length?"领先维度："+escape(comparable.map(x=>x.label.split(" · ")[0]).join("、")):ratings[1-i].rating==null?"对方暂无评分":"无领先维度"}</span></div>`;}).join("");
 return `<div class="pc-ability-grid"><div>${svg}<div class="pc-legend"><span class="pc-a">${escape(names[0])}</span><span class="pc-b">${escape(names[1])}</span></div></div><dl>${renderStrength(rows)}</dl></div><div class="pc-ability-summary">${summaries}</div>`;
}
function renderShared(data,a,b){
 const n=data.games;
 const count=x=>n?number(x):"—",rate=x=>n?pct(x/n):"—";
 const items=[
 ["共同参赛",number(n)],["积分相同",count(data.ties)],
 [a+" · 领先次数 / 率",count(data.aLeads)+" / "+rate(data.aLeads)],[b+" · 领先次数 / 率",count(data.bLeads)+" / "+rate(data.bLeads)],
 [a+" · 同场累计 / 场均",n?signed(data.aTotal)+" / "+signed(data.aTotal/n):"—"],[b+" · 同场累计 / 场均",n?signed(data.bTotal)+" / "+signed(data.bTotal/n):"—"],
 ["累计积分差 A−B",n?signed(data.difference):"—"],["同场MVP次数 A / B",n?data.aMvps+" / "+data.bMvps:"—"]
 ];
 return items.map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join("");
}
function renderPrecise(model){
 const {precise,players}=model;
 const coverage=precise.games?`完整核验 ${precise.games} / ${model.shared.games} 场 · 起点 ${precise.first.date}（${precise.first.matchId}）`:"当前范围暂无完整核验的精准对位数据";
 const stats=precise.sides.map(s=>precise.games?s:{eat:null,eaten:null,net:null,average:null});
 const fields=[["eat","累计吃分",number],["eaten","累计被吃分",number,"lower"],["net","对位净积分",signed],["average","场均对位净积分",signed]];
 return `<p class="pc-muted">${escape(coverage)}。方向格独立：A→B 与 B→A 不互相推算；被吃分以绝对值展示。</p><div class="pc-compare-head"><strong class="pc-a">${escape(players[0].name)} → ${escape(players[1].name)}</strong><strong class="pc-b">${escape(players[1].name)} → ${escape(players[0].name)}</strong></div><dl>${renderStrength(fields.map(([key,label,fmt,preference])=>comparisonRow(label,stats.map(s=>s[key]),fmt,[],preference)))}</dl>`;
}
function renderSharedRows(rows) {
  const score = result => `${signed(result.score)}${result.isMvp ? ' <span class="pc-mvp">MVP</span>' : ""}`;
  return rows.map(row => `<tr data-outcome="${row.outcome}">
    <td>${escape(row.date)}</td><td>${escape(row.season)}</td><td>${escape(row.round)}</td>
    <th scope="row">${escape(row.matchId)}</th><td>${escape(row.matchType)} · ${escape(row.format)}</td>
    <td>${escape(row.venue || "未填写")}</td><td class="pc-a">${score(row.a)}</td>
    <td class="pc-b">${score(row.b)}</td><td>${signed(row.difference)}</td><td>${row.direction?signed(row.direction.a)+" / "+signed(row.direction.b):"—"}</td>
  </tr>`).join("") || '<tr><td colspan="10">此筛选下暂无共同牌局</td></tr>';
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

let stylesheet;
function loadStyles() {
  stylesheet ??= new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("./player-compare.css?v=5.6.0", import.meta.url).href;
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
    <div class="pc-scope"><label>赛季<select data-pc="season"><option value="all">全部生涯</option>${index.seasonIds.map(id=>`<option value="${escape(id)}">${escape(id)}</option>`).join("")}</select></label>
      <label>场次类型<select data-pc="type"><option value="all">全部</option><option value="four">四人场</option><option value="five">五人轮换场</option></select></label>
      <label>赛制<select data-pc="format"><option value="all">全部赛制</option><option value="regular">常规场</option><option value="split_long">巅峰赛</option></select></label>
    </div><p class="pc-muted">成绩、OVR及交锋跟随全部筛选；GOAT为生涯值，荣誉仅跟随赛季。</p>
    <section class="pc-section"><h3>五维能力对比</h3><p class="pc-muted">沿用统一OVR固定锚点 · 维度0–100 · 不足${OVR_MIN_GAMES}场为暂定评分，无样本不评分。</p><div data-pc="ability"></div></section>
    <section class="pc-section"><h3>综合竞技数据</h3><p class="pc-muted">高亮表示该项更优，独输率越低越好；积分条以中央零线区分正负，差值为A减B。0分计入正分。</p>
      <div class="pc-compare-head"><strong class="pc-a" data-pc="head-a"></strong><strong class="pc-b" data-pc="head-b"></strong></div>
      <h4 data-pc="cumulative-title">累计表现</h4><dl data-pc="cumulative"></dl><h4>竞技效率</h4><dl data-pc="efficiency"></dl>
    </section>
    <section class="pc-section"><h3>双方交锋</h3><h4>同场成绩</h4><p class="pc-muted">仅统计双方均有效参赛的牌局。领先率以全部共同参赛场次为分母（含平分），并非直接吃分胜率。</p>
      <p class="pc-muted" data-pc="shared-status" hidden></p><dl class="pc-shared"></dl>
      <h4 class="pc-precise-title">精准对位</h4><div data-pc="precise"></div>
    </section>
    <section class="pc-section"><h3>荣誉与历史档案</h3><h4>官方荣誉对比</h4><p class="pc-muted">荣誉按赛季全量统计，不随人数及赛制筛选；进行中赛季的H001、H003暂列结果不计入已获荣誉；H002在唯一正式巅峰赛结束后计入；历史月最佳仅作已停评档案展示，不计官方荣誉。</p>
      <div class="pc-compare-head"><strong class="pc-a">A 方</strong><strong class="pc-b">B 方</strong></div><dl data-pc="honors"></dl>
      <details class="pc-archive"><summary>赛季表现对比</summary><p class="pc-muted">按筛选范围统计，四人场及五人轮换场分别显示累计／场均积分。</p><div class="pc-table-wrap" tabindex="0" role="region" aria-label="赛季表现对比表格"><table data-pc="season-table"><thead><tr>${["赛季","牌手","累计积分","场均积分","MVP","正分率","四人场","五人轮换场"].map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead></table></div></details>
      <details class="pc-archive"><summary>逐场交锋明细</summary><div class="pc-section-head pc-detail-head"><h4>共同参赛牌局</h4><div class="pc-filters"><label>明细筛选<select data-pc="outcome">${sharedFilters.map(([key,label])=>`<option value="${key}">${label}</option>`).join("")}</select></label></div></div>
      <p class="pc-muted" data-pc="detail-count" aria-live="polite"></p>
      <div class="pc-table-wrap pc-detail-table" tabindex="0" role="region" aria-label="逐场对决记录表格"><table><thead><tr>${["日期","赛季","轮次","牌局编号","场次类型","场地","A 方积分","B 方积分","积分差 A−B","对位 A→B / B→A"].map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead><tbody data-pc="details"></tbody></table></div></details>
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
    const a=get("a"),b=get("b"),season=get("season"),type=get("type"),format=get("format");
    const scope=()=>({type:type.value,format:format.value,includeTrajectory:false});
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
      get("details").innerHTML = renderSharedRows([...details].reverse());
      get("detail-count").textContent = `显示 ${details.length} / ${model.shared.games} 场 · 最新牌局优先`;
    }
    function renderAll(model) {
      syncPickers();
      const names = model.players.map(player => player.name);
      for (const [side, key] of ["a", "b"].entries()) {
        const player = model.players[side], goat = model.goat[side];
        get(`name-${key}`).textContent = player.name;
        get(`id-${key}`).textContent = `牌手编号 ${player.playerId}`;
        get(`head-${key}`).textContent = `${key.toUpperCase()} 方 · ${player.name}`;
        const rating=model.ability[side];
        const rank = Number.isFinite(goat?.rank) ? `#${goat.rank}` : "—";
        get(`goat-${key}`).innerHTML = `<div><dt>生涯 GOAT 指数</dt><dd>${number(goat?.goatIndex)}</dd></div><div><dt>历史排名</dt><dd>${rank}</dd></div><div><dt>当前范围 OVR</dt><dd>${number(rating.rating)}${rating.provisional?"*":""}</dd></div><div><dt>有效参赛样本</dt><dd>${model.performance[side].games} 场</dd></div>`;
      }
      const honors = model.honors.map(({ name, seasons }) => comparisonRow(name, seasons.map((awards, side) =>
        awards.length || model.honorGames[side] ? awards.length : null), number, seasons.map((awards, side) =>
        awards.length ? awards.join("、") : model.honorGames[side] ? "暂无已获荣誉" : emptyPerformance(model.performance[side]))));
      const cumulative = metricComparison(cumulativeMetrics, model.performance);
      const efficiency=metricComparison(efficiencyMetrics,model.performance.map((row,i)=>({...row,...model.advanced[i]})));
      get("cumulative-title").textContent = model.season === "all" ? "生涯累计" : `${model.season} 累计`;
      get("cumulative").innerHTML=renderStrength(cumulative);
      get("ability").innerHTML=renderAbility(model);
      get("precise").innerHTML=renderPrecise(model);
      get("efficiency").innerHTML = renderStrength(efficiency);
      const archiveHonors = [...honors];
      if (model.monthlyHonors) {
        archiveHonors.push(comparisonRow("历史月最佳（已停评）", model.monthlyHonors.map(months => months.length), number,
          model.monthlyHonors.map(months => months.join("、") || "暂无已确认月份")));
      }
      get("honors").innerHTML = renderStrength(archiveHonors);
      const unavailable = model.performance.flatMap((stats, i) => stats.games ? [] : [`${names[i]} · ${emptyPerformance(stats)}`]);
      get("shared-status").hidden = !unavailable.length;
      get("shared-status").textContent = unavailable.join("；");
      dialog.querySelector(".pc-shared").innerHTML = renderShared(model.shared, ...names);
      renderDetails(model);
      for (const body of Array.from(table.tBodies)) body.remove();
      table.insertAdjacentHTML("beforeend", renderSeasonRows(model.bySeason, names));
    }
    let model = comparePlayers(index, aId, bId, season.value,scope());
    function updatePair(nextA, nextB) {
      const updated = comparePlayers(index, nextA, nextB, season.value,scope());
      if (!updated) return syncPickers();
      aId = nextA;
      bId = nextB;
      model = updated;
      renderAll(model);
    }
    a.addEventListener("change", () => updatePair(a.value, bId));
    b.addEventListener("change", () => updatePair(aId, b.value));
    dialog.querySelector(".pc-swap").addEventListener("click", () => updatePair(bId, aId));
    for(const select of [season,type,format])select.addEventListener("change",()=>{model=comparePlayers(index,aId,bId,season.value,scope());renderAll(model);});
    outcome.addEventListener("change", () => renderDetails(model));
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
