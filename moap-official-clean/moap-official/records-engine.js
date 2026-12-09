import { rankMvpStarLeaderboard, aggregateMvpStars } from "./analytics-engine.js?v=unified-rankings";

const EPS = 1e-9;
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const sum = values => values.reduce((total, value) => total + num(value), 0);
const mean = values => values.length ? sum(values) / values.length : 0;
const eq = (a, b) => Math.abs(num(a) - num(b)) <= EPS;
const seasonNumber = value => Number(String(value || "").replace(/\D/g, "")) || 0;

export function scoredSeasonIds(matches = []) {
  const ids = new Set();
  for (const { season, results } of matches) {
    if (season && results?.some(result => !result.isAbsent && Number.isFinite(result.score))) ids.add(season);
  }
  return [...ids].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function sortedMatches(matches) {
  return [...(matches || [])].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)) ||
    num(a.round) - num(b.round) ||
    String(a.matchId).localeCompare(String(b.matchId))
  );
}

function played(match) {
  return (match.results || []).filter(result => !result.isAbsent && result.score != null);
}

function resultFor(match, playerId) {
  return (match.results || []).find(result => result.playerId === playerId);
}

function displayNumber(value, unit, forcePlus = false) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const number = Number(value);
  const decimals = Number.isInteger(number) ? 0 : 2;
  const prefix = forcePlus && number > 0 ? "+" : "";
  if (unit === "分/场") return `${prefix}${number.toFixed(2)} 分/场`;
  if (unit === "%") return `${(number * 100).toFixed(2)}%`;
  return `${prefix}${number.toFixed(decimals)}${unit ? ` ${unit}` : ""}`;
}

function rankCandidates(candidates, direction = "desc") {
  const filtered = candidates.filter(candidate => candidate && Number.isFinite(Number(candidate.value)));
  filtered.sort((a, b) => {
    const av = num(a.value), bv = num(b.value);
    if (!eq(av, bv)) return direction === "asc" ? av - bv : bv - av;
    return String(a.createdAt || "9999").localeCompare(String(b.createdAt || "9999")) ||
      String(a.playerId || "").localeCompare(String(b.playerId || ""));
  });
  let rank = 0, previous = null;
  return filtered.map((candidate, index) => {
    if (previous == null || !eq(candidate.value, previous)) rank = index + 1;
    previous = candidate.value;
    return { ...candidate, rank };
  });
}

function makeRecord({ id, section, name, rule, unit, direction = "desc", candidates = [], requirePositive = false, forcePlus = false }) {
  let ranking = rankCandidates(candidates, direction);
  if (requirePositive && (!ranking.length || num(ranking[0].value) <= 0)) ranking = [];
  const holderCandidates = ranking.filter(candidate => candidate.rank === 1);
  const holderMap = new Map();
  for (const candidate of holderCandidates) {
    const existing = holderMap.get(candidate.playerId);
    if (!existing || String(candidate.createdAt || "9999").localeCompare(String(existing.createdAt || "9999")) < 0) holderMap.set(candidate.playerId, candidate);
  }
  const holders = [...holderMap.values()];
  const value = holderCandidates.length ? holderCandidates[0].value : null;
  return {
    id, section, name, rule, unit, direction, forcePlus,
    holders: holders.map(candidate => ({
      playerId: candidate.playerId,
      player: candidate.player,
      season: candidate.season,
      createdAt: candidate.createdAt,
      evidence: candidate.evidence || []
    })),
    holderNames: [...new Set(holders.map(candidate => candidate.player))],
    value,
    displayValue: displayNumber(value, unit, forcePlus),
    createdAt: holderCandidates.length ? holderCandidates.map(candidate => candidate.createdAt).filter(Boolean).sort()[0] || "—" : "—",
    ranking,
    evidence: holderCandidates.flatMap(holder => holder.evidence || [])
  };
}

function matchEvidence(match, result, extra = {}) {
  return {
    matchId: match.matchId,
    season: match.season,
    round: match.round,
    date: match.date,
    matchType: match.matchType,
    venue: match.venue || "未填写场地",
    playerId: result.playerId,
    player: result.player,
    score: num(result.score),
    isMvp: !!result.isMvp,
    ...extra
  };
}

export function classifyMatch(match) {
  const rows = played(match);
  const nonNegative = rows.filter(result => num(result.score) >= 0);
  const negative = rows.filter(result => num(result.score) < 0);
  const soloWinnerId = nonNegative.length === 1 && rows.every(result => result.playerId === nonNegative[0].playerId || num(result.score) < 0)
    ? nonNegative[0].playerId : null;
  const soloLoserId = negative.length === 1 && rows.every(result => result.playerId === negative[0].playerId || num(result.score) >= 0)
    ? negative[0].playerId : null;
  const metrics = Object.fromEntries(rows.map(result => {
    const opponents = rows.filter(other => other.playerId !== result.playerId);
    const opponentAverage = opponents.length ? mean(opponents.map(other => other.score)) : 0;
    const dominanceMargin = num(result.score) - opponentAverage;
    return [result.playerId, {
      isSoloWin: result.playerId === soloWinnerId,
      isSoloLoss: result.playerId === soloLoserId,
      isBigWin: opponents.length > 0 && dominanceMargin >= 100,
      isExplosion: num(result.score) >= 50,
      opponentAverage,
      dominanceMargin
    }];
  }));
  return { rows, metrics };
}

function selectMatches(matches, { season = "all", type = "all" } = {}) {
  return sortedMatches(matches).filter(match => {
    if (season !== "all" && match.season !== season) return false;
    if (type === "four" && match.matchType !== "四人局") return false;
    if (type === "five" && match.matchType !== "五人局") return false;
    return true;
  });
}

function playerSchedule(players, matches) {
  const classified = new Map(matches.map(match => [match.matchId, classifyMatch(match)]));
  return Object.fromEntries(players.map(player => [player.playerId, matches.map(match => {
    const result = resultFor(match, player.playerId);
    const absent = !result || result.isAbsent || result.score == null;
    const flags = absent ? {} : classified.get(match.matchId)?.metrics?.[player.playerId] || {};
    return {
      playerId: player.playerId,
      player: player.name,
      match,
      result,
      absent,
      score: absent ? null : num(result.score),
      isMvp: !!(!absent && result.isMvp),
      isSoloWin: !!flags.isSoloWin,
      isSoloLoss: !!flags.isSoloLoss,
      isBigWin: !!flags.isBigWin,
      isExplosion: !!flags.isExplosion,
      dominanceMargin: num(flags.dominanceMargin),
      opponentAverage: num(flags.opponentAverage)
    };
  })]));
}

function buildStages(schedule, predicate, { ignoreAbsent = true } = {}) {
  const stages = [];
  let current = [];
  const close = () => {
    if (!current.length) return;
    stages.push({
      playerId: current[0].playerId,
      player: current[0].player,
      value: current.length,
      length: current.length,
      points: sum(current.map(item => item.score)),
      startDate: current[0].match.date,
      endDate: current[current.length - 1].match.date,
      createdAt: current[current.length - 1].match.date,
      season: current[0].match.season,
      evidence: current.map(item => matchEvidence(item.match, item.result, {
        dominanceMargin: item.dominanceMargin,
        opponentAverage: item.opponentAverage
      }))
    });
    current = [];
  };
  for (const item of schedule) {
    if (item.absent && ignoreAbsent) continue;
    if (!item.absent && predicate(item)) current.push(item);
    else close();
  }
  close();
  return stages;
}

function singleRecords(players, matches, extended=false) {
  const schedules = playerSchedule(players, matches);
  const events = Object.values(schedules).flat().filter(item => !item.absent);
  const candidates = predicate => events.filter(predicate).map(item => ({
    playerId: item.playerId,
    player: item.player,
    value: item.score,
    createdAt: item.match.date,
    season: item.match.season,
    matchId: item.match.matchId,
    matchType: item.match.matchType,
    evidence: [matchEvidence(item.match, item.result, { dominanceMargin: item.dominanceMargin, opponentAverage: item.opponentAverage })]
  }));
  const dominance = events.map(item => ({
    playerId: item.playerId,
    player: item.player,
    value: item.dominanceMargin,
    createdAt: item.match.date,
    season: item.match.season,
    matchId: item.match.matchId,
    matchType: item.match.matchType,
    evidence: [matchEvidence(item.match, item.result, { dominanceMargin: item.dominanceMargin, opponentAverage: item.opponentAverage })]
  }));
  const records = [
    makeRecord({ id:"HIST_SINGLE_HIGH", section:"single", name:"单场最高积分", rule:"所选范围内实际参赛牌手的最高单场积分。", unit:"分", candidates:candidates(() => true) }),
    makeRecord({ id:"HIST_SINGLE_LOW", section:"single", name:"单场最低积分", rule:"所选范围内实际参赛牌手的最低单场积分。", unit:"分", direction:"asc", candidates:candidates(() => true) }),
    makeRecord({ id:"HIST_MVP_HIGH", section:"single", name:"单场MVP最高积分", rule:"获得MVP的牌局中，MVP牌手的最高单场积分。", unit:"分", candidates:candidates(item => item.isMvp) }),
    makeRecord({ id:"HIST_MVP_LOW", section:"single", name:"单场MVP最低积分", rule:"获得MVP的牌局中，MVP牌手的最低单场积分。", unit:"分", direction:"asc", candidates:candidates(item => item.isMvp) }),
    makeRecord({ id:"HIST_SOLO_HIGH", section:"single", name:"单场独赢最高积分", rule:"独赢场次中的最高积分；独赢要求本人积分≥0且其他实际参赛牌手均＜0。", unit:"分", candidates:candidates(item => item.isSoloWin) }),
    makeRecord({ id:"HIST_SOLO_LOW", section:"single", name:"单场独赢最低积分", rule:"独赢场次中的最低积分。", unit:"分", direction:"asc", candidates:candidates(item => item.isSoloWin) }),
    makeRecord({ id:"HIST_MAX_LEAD", section:"single", name:"单场最大领先分差", rule:"单场本人积分－同场其他实际参赛牌手平均积分，取最高值。", unit:"分", forcePlus:true, candidates:dominance })
  ];
  if(!extended)return records;
  const visible=records.filter(r=>r.id!=="HIST_MVP_HIGH").map(r=>r.id==="HIST_MAX_LEAD"?{...r,name:"单场最大统治分差"}:r);
  visible.push(extensionRecord({id:"EXT_SOLO_LOSS_LOW",section:"single",name:"单场独输最低积分",rule:"本人积分＜0、其余实际参赛牌手均≥0的场次中最低的个人积分。",unit:"分",direction:"asc",candidates:candidates(item=>item.isSoloLoss)}));
  return visible;
}

function continuousRecords(players, matches, extended=false) {
  const schedules = playerSchedule(players, matches);
  const stageDefinitions = {
    positive: item => item.score >= 0,
    negative: item => item.score < 0,
    mvp: item => item.isMvp,
    solo: item => item.isSoloWin,
    explosion: item => item.isExplosion
  };
  if(extended)Object.assign(stageDefinitions,{soloLoss:item=>item.isSoloLoss,bigWin:item=>item.isBigWin,noMvp:item=>!item.isMvp});
  const stages = {};
  for (const [key, predicate] of Object.entries(stageDefinitions)) {
    stages[key] = Object.values(schedules).flatMap(schedule => buildStages(schedule, predicate, { ignoreAbsent: true }));
  }
  stages.participation = Object.values(schedules).flatMap(schedule => buildStages(schedule, () => true, { ignoreAbsent: false }));
  const lengthCandidates = key => stages[key].map(stage => ({ ...stage, value: stage.length }));
  const pointCandidates = key => stages[key].map(stage => ({ ...stage, value: stage.points }));
  const records = [
    makeRecord({ id:"HIST_POS_STREAK", section:"continuous", name:"最长连续正分场次", rule:"按个人实际参赛序列统计得分≥0的最长连续场次；缺席不增加也不中断。", unit:"场", candidates:lengthCandidates("positive") }),
    makeRecord({ id:"HIST_NEG_STREAK", section:"continuous", name:"最长连续负分场次", rule:"按个人实际参赛序列统计得分＜0的最长连续场次；缺席不增加也不中断。", unit:"场", candidates:lengthCandidates("negative") }),
    makeRecord({ id:"HIST_POS_STAGE_POINTS", section:"continuous", name:"最长连续正分阶段积分", rule:"所有连续正分阶段中累计积分最高的一段；详情同时展示阶段长度和逐场过程。", unit:"分", candidates:pointCandidates("positive") }),
    makeRecord({ id:"HIST_NEG_STAGE_POINTS", section:"continuous", name:"最长连续负分阶段积分", rule:"所有连续负分阶段中累计积分最低的一段；详情同时展示阶段长度和逐场过程。", unit:"分", direction:"asc", candidates:pointCandidates("negative") }),
    makeRecord({ id:"HIST_MVP_STREAK", section:"continuous", name:"最长连续MVP场次", rule:"按个人实际参赛序列统计连续获得MVP的最长场次；缺席不增加也不中断。", unit:"场", candidates:lengthCandidates("mvp") }),
    makeRecord({ id:"HIST_MVP_STAGE_POINTS", section:"continuous", name:"最长连续MVP阶段积分", rule:"所有连续MVP阶段中累计积分最高的一段。", unit:"分", candidates:pointCandidates("mvp") }),
    makeRecord({ id:"HIST_SOLO_STREAK", section:"continuous", name:"最长连续独赢场次", rule:"按个人实际参赛序列统计连续独赢的最长场次；缺席不增加也不中断。", unit:"场", candidates:lengthCandidates("solo") }),
    makeRecord({ id:"HIST_SOLO_STAGE_POINTS", section:"continuous", name:"最长连续独赢阶段积分", rule:"所有连续独赢阶段中累计积分最高的一段。", unit:"分", candidates:pointCandidates("solo") }),
    makeRecord({ id:"HIST_BIG_STAGE_STREAK", section:"continuous", name:"最长连续爆发场次", rule:"按个人实际参赛序列统计单场积分≥50的最长连续场次；缺席不增加也不中断。", unit:"场", candidates:lengthCandidates("explosion") }),
    makeRecord({ id:"HIST_BIG_STAGE_POINTS", section:"continuous", name:"最长连续爆发阶段积分", rule:"所有连续爆发阶段中累计积分最高的一段；爆发定义为单场积分≥50。", unit:"分", candidates:pointCandidates("explosion") }),
    makeRecord({ id:"HIST_PARTICIPATION_STREAK", section:"continuous", name:"最长连续参赛场次", rule:"连续出席牌局的最长场次；缺席会中断。", unit:"场", candidates:lengthCandidates("participation") })
  ];
  if(!extended)return records;
  const names={HIST_POS_STAGE_POINTS:"连续正分阶段最高积分",HIST_NEG_STAGE_POINTS:"连续负分阶段最低积分",HIST_MVP_STAGE_POINTS:"连续MVP阶段最高积分",HIST_SOLO_STAGE_POINTS:"连续独赢阶段最高积分",HIST_BIG_STAGE_POINTS:"连续爆发阶段最高积分"};
  const renamed=records.map(r=>names[r.id]?{...r,name:names[r.id]}:r);
  const byId=new Map(renamed.map(r=>[r.id,r]));
  const extra=[
    extensionRecord({id:"EXT_SOLO_LOSS_STREAK",section:"continuous",name:"最长连续独输场次",rule:"按个人实际参赛序列统计连续独输的最长场次；缺席不增加也不中断。",unit:"场",candidates:lengthCandidates("soloLoss")}),
    extensionRecord({id:"EXT_SOLO_LOSS_POINTS",section:"continuous",name:"连续独输阶段最低积分",rule:"连续独输阶段中累计积分最低的一段；缺席不增加也不中断。",unit:"分",direction:"asc",candidates:pointCandidates("soloLoss")}),
    extensionRecord({id:"EXT_BIG_WIN_STREAK",section:"continuous",name:"最长连续大胜场次",rule:"连续参赛且本人积分减去其他实际参赛牌手平均积分≥100分；缺席不增加也不中断。",unit:"场",candidates:lengthCandidates("bigWin")}),
    extensionRecord({id:"EXT_NO_MVP_STREAK",section:"continuous",name:"最长连续未获MVP场次",rule:"按个人实际参赛序列统计连续未获MVP的最长场次；缺席不增加也不中断。",unit:"场",candidates:lengthCandidates("noMvp")})
  ];
  for(const r of extra)byId.set(r.id,r);
  return ["HIST_POS_STREAK","HIST_POS_STAGE_POINTS","HIST_NEG_STREAK","HIST_NEG_STAGE_POINTS","HIST_MVP_STREAK","HIST_MVP_STAGE_POINTS","HIST_SOLO_STREAK","HIST_SOLO_STAGE_POINTS","EXT_SOLO_LOSS_STREAK","EXT_SOLO_LOSS_POINTS","HIST_BIG_STAGE_STREAK","HIST_BIG_STAGE_POINTS","EXT_BIG_WIN_STREAK","EXT_NO_MVP_STREAK","HIST_PARTICIPATION_STREAK"].map(id=>byId.get(id));
}

// Expanded display records are deliberately isolated from the original GOAT catalog.
function extensionRecord(options){return {...makeRecord(options),goatEligible:false};}

// Every direction is independent. Require all n*(n-1) cells, valid integer
// values, no duplicates/absentees, and each direction row equal to final score.
export function completeDirectionRows(match,rows=[]){
  const participants=(match?.results||[]).filter(r=>!r.isAbsent&&r.score!=null&&String(r.score).trim()!==""&&Number.isFinite(Number(r.score)));
  const ids=participants.map(r=>r.playerId),active=new Set(ids);
  if(![4,5].includes(ids.length)||active.size!==ids.length||rows.length!==ids.length*(ids.length-1))return null;
  if((match.results||[]).some(r=>!r.isAbsent&&!active.has(r.playerId)))return null;
  const cells=new Map();
  for(const row of rows){
    const key=JSON.stringify([row.fromPlayerId,row.toPlayerId]);
    if(row.matchId!==match.matchId||!active.has(row.fromPlayerId)||!active.has(row.toPlayerId)||row.fromPlayerId===row.toPlayerId||row.points==null||String(row.points).trim()===""||typeof row.points==="boolean"||!Number.isInteger(Number(row.points))||cells.has(key))return null;
    cells.set(key,Number(row.points));
  }
  for(const r of participants){
    const total=ids.filter(to=>to!==r.playerId).reduce((n,to)=>n+cells.get(JSON.stringify([r.playerId,to])),0);
    if(total!==Number(r.score))return null;
  }
  return rows.map(r=>({...r,points:Number(r.points)}));
}
function directionRecordIndex(matchups){
  const index=new Map();
  for(const row of matchups||[]){const group=index.get(row.matchId)||[];group.push(row);index.set(row.matchId,group);}
  return index;
}
function directionRecords(players,matches,index){
  const names=new Map(players.map(p=>[p.playerId,p.name]));
  const candidates={eat:[],eaten:[],singleEat:[],singleEaten:[]};
  const validMatches=[];
  for(const match of matches){
    const rows=completeDirectionRows(match,index.get(match.matchId)||[]);
    if(!rows)continue;
    validMatches.push(match);
    for(const r of played(match)){
      const row=rows.filter(x=>x.fromPlayerId===r.playerId);
      const name=names.get(r.playerId)||r.player||r.playerId;
      const base={playerId:r.playerId,player:name,season:match.season,createdAt:match.date,matchId:match.matchId,matchType:match.matchType};
      const evidence=(value,opponent=null)=>[matchEvidence(match,{...r,player:name},{recordValue:value,recordOpponent:opponent,recordDirection:true,directionCells:row.map(x=>({opponent:names.get(x.toPlayerId)||x.toPlayerId,points:x.points}))})];
      const eat=row.reduce((n,x)=>n+(x.eatPoints??Math.max(0,x.points)),0);
      const eaten=row.reduce((n,x)=>n+(x.eatenPoints??Math.max(0,-x.points)),0);
      if(eat>0)candidates.eat.push({...base,value:eat,evidence:evidence(eat)});
      if(eaten>0)candidates.eaten.push({...base,value:eaten,evidence:evidence(eaten)});
      for(const cell of row){
        const opponent=names.get(cell.toPlayerId)||cell.toPlayerId;
        for(const [key,value] of [["singleEat",cell.eatPoints??Math.max(0,cell.points)],["singleEaten",cell.eatenPoints??Math.max(0,-cell.points)]])if(value>0)candidates[key].push({...base,value,opponent,evidence:evidence(value,opponent)});
      }
    }
  }
  const first=validMatches[0];
  const coverage=first?`当前筛选范围：完整核验 ${validMatches.length} 场，始于 ${first.date}（${first.matchId}）。`:"当前筛选范围暂无完整核验的精准对位牌局。";
  return [
    ["EXT_MAX_EAT","单场最大吃分","本人所有吃分合计最高值；有逐局复算的场次按累计吃分，历史场次按原始正向格。","eat"],
    ["EXT_MAX_EATEN","单场最大被吃分","本人所有被吃分合计最高值；有逐局复算的场次按累计被吃分，历史场次按原始负向格绝对值。","eaten"],
    ["EXT_MAX_SINGLE_EAT","单场最大单向吃分","本人对单一对手最大累计吃分；历史场次按原始正向格。","singleEat"],
    ["EXT_MAX_SINGLE_EATEN","单场最大单向被吃分","本人对单一对手最大累计被吃分；历史场次按原始负向格绝对值。","singleEaten"]
  ].map(([id,name,rule,key])=>extensionRecord({id,section:"single",name,rule:rule+"仅统计完整精准对位且逐行核验一致的牌局；"+coverage,unit:"分",candidates:candidates[key]}));
}
export function buildExtendedRecordView(players,matches,{season="all",type="all",matchups=[],index}={}){
  const selected=selectMatches(matches,{season,type});
  return {single:[...singleRecords(players,selected,true),...directionRecords(players,selected,index||directionRecordIndex(matchups))],continuous:continuousRecords(players,selected,true)};
}
export function buildExtendedRecordCenter(players,matches,matchups=[]){
  const seasons=[...new Set((matches||[]).map(m=>m.season).filter(Boolean))].sort((a,b)=>seasonNumber(a)-seasonNumber(b));
  const views={},index=directionRecordIndex(matchups);
  for(const season of ["all",...seasons]){
    views[season]={};
    for(const type of ["all","four","five"])views[season][type]=buildExtendedRecordView(players,matches,{season,type,index});
  }
  return {generatedAt:new Date().toISOString(),seasons,views,methodology:"单场纪录11项、连续纪录15项；0分计入正分。表现类连续纪录按个人实际参赛序列计算，缺席不增加也不中断；连续参赛缺席即中断。精准对位仅统计完整且行合计核验一致的牌局，被吃分按绝对值展示。新增纪录不计入GOAT。纪录允许并列保持。"};
}

function buildRecordView(players, matches, season, type) {
  const selected = selectMatches(matches, { season, type });
  return {
    single: singleRecords(players, selected),
    continuous: continuousRecords(players, selected)
  };
}

function rankedRows(rows, comparator, sameRank) {
  const sorted = [...rows].sort(comparator);
  let rank = 0, previous = null;
  return sorted.map((row, index) => {
    if (previous == null || !sameRank(row, previous)) rank = index + 1;
    previous = row;
    return { ...row, rank };
  });
}

function summaryRows(players, matches, season, type) {
  const selected = selectMatches(matches, { season, type });
  const schedules = playerSchedule(players, selected);
  return players.map(player => {
    const entries = (schedules[player.playerId] || []).filter(item => !item.absent);
    if (!entries.length) return null;
    const mvp = entries.filter(item => item.isMvp);
    const positive = entries.filter(item => item.score >= 0);
    const negative = entries.filter(item => item.score < 0);
    const soloWin = entries.filter(item => item.isSoloWin);
    const soloLoss = entries.filter(item => item.isSoloLoss);
    const explosion = entries.filter(item => item.score >= 50);
    const make = items => ({
      count: items.length,
      points: sum(items.map(item => item.score)),
      average: mean(items.map(item => item.score)),
      rate: entries.length ? items.length / entries.length : 0
    });
    let cumulative = 0;
    const cumulativeSeries = entries.map(item => (cumulative += item.score));
    const bins = { over50:0, over60:0, over70:0, over80:0, over90:0, over100:0 };
    for (const item of explosion) {
      const score = item.score;
      if (score >= 100) bins.over100 += 1;
      else if (score >= 90) bins.over90 += 1;
      else if (score >= 80) bins.over80 += 1;
      else if (score >= 70) bins.over70 += 1;
      else if (score >= 60) bins.over60 += 1;
      else bins.over50 += 1;
    }
    return {
      playerId: player.playerId,
      player: player.name,
      games: entries.length,
      total: sum(entries.map(item => item.score)),
      average: mean(entries.map(item => item.score)),
      cumulativeHigh: cumulativeSeries.length ? Math.max(...cumulativeSeries) : null,
      cumulativeLow: cumulativeSeries.length ? Math.min(...cumulativeSeries) : null,
      best: entries.length ? Math.max(...entries.map(item => item.score)) : null,
      worst: entries.length ? Math.min(...entries.map(item => item.score)) : null,
      mvp: make(mvp),
      positive: make(positive),
      negative: make(negative),
      soloWin: make(soloWin),
      soloLoss: make(soloLoss),
      explosion: make(explosion),
      explosionBins: bins,
      entries
    };
  }).filter(Boolean);
}

export function buildDataLeaderboard(players, matches, { season = "all", type = "all", metric = "points" } = {}) {
  return rankDataLeaderboard(summaryRows(players, matches, season, type), metric);
}

// Canonical ranking entry point for the combined records center.
export function buildUnifiedDataLeaderboard(players,matches,{season="all",type="all",metric="points"}={}) {
  const selected=selectMatches(matches,{season,type});
  const migrated=["points","average","mvpStars","nonNegativeRate"].includes(metric);
  const roster=season==="all"||!migrated?players:players.filter(p=>seasonNumber(p.joinSeason)<=seasonNumber(season));
  if(metric==="mvpStars")return rankMvpStarLeaderboard(summaryRows(roster,selected,"all","all"));
  const rows=buildDataLeaderboard(roster,selected,{metric:metric==="points"?"seasonTotal":metric});
  if(metric==="average")return rows.map(r=>({...r,gapToLeader:Math.abs(rows[0].average-r.average)}));
  if(metric!=="points")return rows;
  const history=season==="all"?[]:buildRoundHistory(selected,rows);
  const previous=new Map((history.at(-2)?.rows||[]).map(r=>[r.playerId,r.rank]));
  return rows.map((row,i)=>({...row,gap:i===0?null:rows[i-1].total-row.total,
    previousRank:previous.get(row.playerId)??null,hasRoundComparison:history.length>=2}));
}

// One category, one shared dataset; sort only changes the displayed ranking.
export const RECORD_RANKING_GROUPS = Object.freeze({
  points:[["total","累计积分"],["average","场均积分"]],
  mvp:[["stars","MVP星数"],["count","MVP次数"],["rate","MVP率"]],
  positive:[["count","正分次数"],["rate","正分率"]],
  negative:[["count","负分次数"],["rate","负分率"]],
  soloWin:[["count","独赢次数"],["rate","独赢率"]],
  soloLoss:[["count","独输次数"],["rate","独输率"]],
  explosion:[["count","爆发次数"],["rate","爆发率"]]
});
export function recordRankingSort(group,sort) {
  const options=RECORD_RANKING_GROUPS[group]||RECORD_RANKING_GROUPS.points;
  return options.some(([id])=>id===sort)?sort:options[0][0];
}
export function buildGroupedDataLeaderboard(players,matches,{season="all",type="all",group="points",sort}={}){
  if(!Object.hasOwn(RECORD_RANKING_GROUPS,group))group="points";
  sort=recordRankingSort(group,sort);
  if(group==="points"){
    const rows=buildUnifiedDataLeaderboard(players,matches,{season,type,metric:"points"});
    const leaderAverage=rows.length?Math.max(...rows.map(row=>row.average)):0;
    const enriched=rows.map(row=>({...row,pointsRank:row.rank,gapToLeader:leaderAverage-row.average}));
    return sort==="average"?rankDataLeaderboard(enriched,"average"):enriched;
  }
  const rows=buildDataLeaderboard(players,matches,{season,type,metric:group});
  if(group==="mvp"){
    const enriched=rows.map(row=>{
      const stars=aggregateMvpStars(row.entries,row.games);
      return {...row,totalStars:stars.totalStars,oneStar:stars.oneStar,twoStar:stars.twoStar,threeStar:stars.threeStar,fourStar:stars.fourStar,fiveStar:stars.fiveStar};
    });
    if(sort==="stars"){
      const ranked=buildUnifiedDataLeaderboard(players,matches,{season,type,metric:"mvpStars"});
      const byId=new Map(enriched.map(row=>[row.playerId,row]));
      return [...ranked.map(row=>({...byId.get(row.playerId),rank:row.rank})),
        ...enriched.filter(row=>!row.mvp.count).map(row=>({...row,rank:null}))];
    }
    if(sort==="count")return enriched;
    return rankedRows(enriched,(a,b)=>eq(a.mvp.rate,b.mvp.rate)?String(a.playerId).localeCompare(String(b.playerId)):b.mvp.rate-a.mvp.rate,(a,b)=>eq(a.mvp.rate,b.mvp.rate));
  }
  if(sort==="count")return rows;
  return rankedRows(rows,(a,b)=>eq(a[group].rate,b[group].rate)?String(a.playerId).localeCompare(String(b.playerId)):b[group].rate-a[group].rate,(a,b)=>eq(a[group].rate,b[group].rate));
}

export function buildRoundHistory(matches, rows) {
  const groups = new Map(), entriesByMatch = new Map(), totals = new Map();
  for (const row of rows) {
    for (const entry of row.entries) {
      const list = entriesByMatch.get(entry.match.matchId) || [];
      list.push({ playerId: row.playerId, player: row.player, score: entry.score });
      entriesByMatch.set(entry.match.matchId, list);
    }
  }
  for (const match of sortedMatches(matches)) {
    if(!entriesByMatch.has(match.matchId))continue;
    const hasRound = match.round != null && String(match.round).trim() !== "" && Number.isFinite(Number(match.round));
    const roundKey = hasRound ? `round:${Number(match.round)}` : `match:${match.matchId}`;
    const group = groups.get(roundKey) || { round: match.round, matches: [] };
    group.matches.push(match);
    group.end = match;
    groups.set(roundKey, group);
  }
  const byEnd = new Map([...groups.values()].map(group => [group.end, group]));
  return sortedMatches([...byEnd.keys()]).map(end => {
    const group = byEnd.get(end);
    for (const match of group.matches) {
      for (const entry of entriesByMatch.get(match.matchId)) {
        const prior = totals.get(entry.playerId)?.total ?? 0;
        totals.set(entry.playerId, { playerId: entry.playerId, player: entry.player, total: prior + entry.score });
      }
    }
    return {
      round: group.round, date: end.date, matchIds: group.matches.map(match => match.matchId),
      rows: rankDataLeaderboard([...totals.values()], "seasonTotal"),
    };
  });
}

export function rankDataLeaderboard(rows, metric) {
  const cmpText = (a, b) => String(a.playerId).localeCompare(String(b.playerId));
  let comparator, sameRank;
  if (metric === "seasonTotal" || metric === "average" || metric === "nonNegativeRate") {
    const value = metric === "seasonTotal" ? row => row.total
      : metric === "average" ? row => row.average : row => row.positive.rate;
    comparator = (a,b) => eq(value(a), value(b)) ? cmpText(a,b) : value(b) - value(a);
    sameRank = (a,b) => eq(value(a), value(b));
  } else if (metric === "mvp") {
    comparator = (a,b)=>b.mvp.count-a.mvp.count || b.mvp.rate-a.mvp.rate || b.mvp.points-a.mvp.points || cmpText(a,b);
    sameRank = (a,b)=>a.mvp.count===b.mvp.count && eq(a.mvp.rate,b.mvp.rate) && eq(a.mvp.points,b.mvp.points);
  } else if (metric === "positive") {
    comparator = (a,b)=>b.positive.count-a.positive.count || b.positive.rate-a.positive.rate || b.positive.points-a.positive.points || cmpText(a,b);
    sameRank = (a,b)=>a.positive.count===b.positive.count && eq(a.positive.rate,b.positive.rate) && eq(a.positive.points,b.positive.points);
  } else if (metric === "negative") {
    comparator = (a,b)=>b.negative.count-a.negative.count || b.negative.rate-a.negative.rate || a.negative.points-b.negative.points || cmpText(a,b);
    sameRank = (a,b)=>a.negative.count===b.negative.count && eq(a.negative.rate,b.negative.rate) && eq(a.negative.points,b.negative.points);
  } else if (metric === "soloWin") {
    comparator = (a,b)=>b.soloWin.count-a.soloWin.count || b.soloWin.rate-a.soloWin.rate || b.soloWin.points-a.soloWin.points || cmpText(a,b);
    sameRank = (a,b)=>a.soloWin.count===b.soloWin.count && eq(a.soloWin.rate,b.soloWin.rate) && eq(a.soloWin.points,b.soloWin.points);
  } else if (metric === "soloLoss") {
    comparator = (a,b)=>b.soloLoss.count-a.soloLoss.count || b.soloLoss.rate-a.soloLoss.rate || a.soloLoss.points-b.soloLoss.points || cmpText(a,b);
    sameRank = (a,b)=>a.soloLoss.count===b.soloLoss.count && eq(a.soloLoss.rate,b.soloLoss.rate) && eq(a.soloLoss.points,b.soloLoss.points);
  } else if (metric === "explosion" || metric === "explosionTier") {
    comparator = (a,b)=>b.explosion.count-a.explosion.count || b.explosion.points-a.explosion.points || b.explosion.average-a.explosion.average || cmpText(a,b);
    sameRank = (a,b)=>a.explosion.count===b.explosion.count && eq(a.explosion.points,b.explosion.points) && eq(a.explosion.average,b.explosion.average);
  } else {
    comparator = (a,b)=>b.total-a.total || b.average-a.average || cmpText(a,b);
    sameRank = (a,b)=>eq(a.total,b.total) && eq(a.average,b.average);
  }
  return rankedRows(rows, comparator, sameRank);
}

export function buildExplosionLeaderboard(players, matches, { season = "all", type = "all" } = {}) {
  const selected = selectMatches(matches, { season, type });
  const schedules = playerSchedule(players, selected);
  const rows = players.map(player => {
    const entries = (schedules[player.playerId] || []).filter(item => !item.absent);
    if (!entries.length) return null;
    const explosions = entries.filter(item => item.score >= 50);
    const bins = { over50:0, over60:0, over70:0, over80:0, over90:0, over100:0 };
    for (const item of explosions) {
      const score = item.score;
      if (score >= 100) bins.over100 += 1;
      else if (score >= 90) bins.over90 += 1;
      else if (score >= 80) bins.over80 += 1;
      else if (score >= 70) bins.over70 += 1;
      else if (score >= 60) bins.over60 += 1;
      else bins.over50 += 1;
    }
    return {
      playerId: player.playerId,
      player: player.name,
      games: entries.length,
      explosionCount: explosions.length,
      explosionPoints: sum(explosions.map(item => item.score)),
      explosionAverage: mean(explosions.map(item => item.score)),
      explosionRate: entries.length ? explosions.length / entries.length : 0,
      ...bins
    };
  }).filter(Boolean);
  return rankedRows(rows,
    (a,b)=>b.explosionCount-a.explosionCount || b.explosionPoints-a.explosionPoints || b.explosionAverage-a.explosionAverage || String(a.playerId).localeCompare(String(b.playerId)),
    (a,b)=>a.explosionCount===b.explosionCount && eq(a.explosionPoints,b.explosionPoints) && eq(a.explosionAverage,b.explosionAverage)
  );
}

export function buildRecordCenter(players, matches) {
  const availableSeasons = [...new Set((matches || []).map(match => match.season).filter(Boolean))].sort((a,b)=>seasonNumber(a)-seasonNumber(b));
  const seasonKeys = ["all", ...availableSeasons];
  const views = {};
  for (const season of seasonKeys) {
    views[season] = {
      all: buildRecordView(players, matches, season, "all"),
      four: buildRecordView(players, matches, season, "four"),
      five: buildRecordView(players, matches, season, "five")
    };
  }
  return {
    generatedAt: new Date().toISOString(),
    seasons: availableSeasons,
    views,
    methodology: "记录中心由牌局数据实时重算。单场记录只比较单场表现；连续记录按所选赛季与牌局类型内的个人实际参赛序列计算，缺席在表现连续记录中不增加也不中断，在连续参赛记录中会中断。爆发定义为单场积分≥50。记录允许并列保持。"
  };
}
