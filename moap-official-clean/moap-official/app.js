import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.110.7/+esm";
import { CERTIFIED_SNAPSHOT } from "./certified-data.js";
const CERTIFIED_BASELINE_LABEL = `认证基线快照 · 截至 ${CERTIFIED_SNAPSHOT.meta.releaseDate} · ${CERTIFIED_SNAPSHOT.meta.matches} 场`;
import { HONOR_CATALOG, OFFICIAL_HONOR_IDS } from "./honor-details.js?v=h004-v2-five-criteria";
import { calculateHonorSystem, buildMoapStatusCenter, formatMvpStars } from "./analytics-engine.js?v=unified-ovr";
import { buildRecordCenter, buildExtendedRecordCenter, buildGroupedDataLeaderboard, RECORD_RANKING_GROUPS, recordRankingSort, scoredSeasonIds } from "./records-engine.js?v=grouped-rankings";
import { buildProductionGoat as buildGoatSystem, normalizeGoatSnapshot } from "./goat-production.js?v=calibrated-20261201";
import { validateMoapData } from "./data-validation.js";
import { fetchAllRows } from "./cloud-pagination.js";
import { normalizeSeasonStatuses } from "./season-status.js";
import { buildMatchInsights, matchRecordEvents, matchInsightsHtml } from "./match-insights.js";
import { getHandArchive, matchHandArchiveHtml } from "./match-hands.js";
import { buildHandCatalog, handAnalysisHtml, personalHandSummaryHtml, buildHandAudit, DEFAULT_HAND_FILTERS } from "./hand-analysis.js";
import { currentCompetitionSeason, buildSeasonRace, seasonHonorSummaryHtml } from "./season-race.js";
import { createDatasetCache, groupByMatchId, debounceLatest, matchesParticipantSelection, fastestStatusRise } from "./experience-runtime.js";
import { renderAbilityProfile, goatDetailsHtml } from "./scoring-transparency.js";
import { buildMonthlyBrief } from "./monthly-brief.js?v=20261201";
import { MOAP_CONFIG } from "./config.js";
import { normalizeOfficialMatchArchive } from "./official-match-normalization.js";
import { correctSourceData } from "./source-data-corrections.js";
import { applyApprovedMatch66, applyApprovedMatch67, applyApprovedMatch68, applyApprovedMatch69, applyApprovedMatch70, applyApprovedMatch71, applyApprovedMatch72, applyApprovedMatch73, applyApprovedLateMatches, confirmedMatch81Draft } from "./approved-match66.js";
import { canonicalizeMatchIds } from "./match-id.js";
import { matchFormatKey, matchFormatLabel, matchTypeLabel, filterMatchesByFormat } from "./match-format.js?v=4.8.1-format-filters";
let monthlyHonorSupport;
const monthlyHonorReady = Promise.all([
  import("./monthly-honor-engine.js?v=h004-v2-five-criteria"),
  import("./monthly-honor-archive.js?v=h004-v2-2026-12-11"),
]).then(([engine, archive]) => {
  monthlyHonorSupport = { ...engine, confirmations: archive.MONTHLY_HONOR_CONFIRMATIONS };
}).catch(error => console.error("H004 support could not be loaded", error));
// Keep semantic icon markup local to the application module so the production
// deployment remains resilient even when static module assets are edge-cached
// independently of app.js.
const ICON_PATHS = Object.freeze({
  crown: '<path d="M3 8.5 7.5 12l4.5-7 4.5 7L21 8.5l-1.5 9H4.5L3 8.5Z"/><path d="M4.7 20h14.6"/>',
  "trend-up": '<path d="M3 16 9 10l4 4 7-8"/><path d="M15 6h5v5"/>',
  "trend-down": '<path d="m3 8 6 6 4-4 7 8"/><path d="M15 18h5v-5"/>',
  "check-circle": '<circle cx="12" cy="12" r="8.5"/><path d="m8 12 2.6 2.6L16.5 9"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  activity: '<path d="M22 12h-4l-3 8-6-16-3 8H2"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>',
  flame: '<path d="M8.5 14.5A3.5 3.5 0 0 0 12 18a4 4 0 0 0 4-4c0-2.2-1.5-4.1-4-7-1.2 2.2-3.5 4.5-3.5 7.5Z"/><path d="M11 18a2 2 0 0 0 2-2c0-.8-.4-1.4-1-2.1-.9 1-1 1.5-1 2.1"/>',
  "minus-circle": '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  "cloud-rain": '<path d="M20 16.2A4.8 4.8 0 0 0 18 7h-1.1A7 7 0 1 0 4 15.3"/><path d="m8 16-1 4m6-4-1 4m6-4-1 4"/>',
  snowflake: '<path d="M12 2v20M4.9 6l14.2 12M4.9 18 19.1 6M8 4l4 2 4-2M8 20l4-2 4 2M3 10l4 2-1 4M21 10l-4 2 1 4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h8V4M8 20v-6h8v6"/>',
  shield: '<path d="M12 3 19 6v5c0 4.6-2.8 8.1-7 10-4.2-1.9-7-5.4-7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  "audit-check": '<path d="m5 12 4 4L19 6"/>',
  download: '<path data-icon-part="arrow" d="M12 3v11"/><path data-icon-part="arrow" d="m7 10 5 5 5-5"/><path d="M5 20h14"/>'
});
function iconSvg(name,className="",attributes=""){
  const paths=ICON_PATHS[name];
  if(!paths)return "";
  const classes=["semantic-icon",className].filter(Boolean).join(" ");
  return `<svg class="${classes}" data-motion-icon="${name}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" pointer-events="none" ${attributes}>${paths}</svg>`;
}
import {
  initAnimationSystem,
  prefersReducedMotion,
  transitionView,
  animateViewExperience,
  transitionRecordContent,
  transitionReportContent,
  transitionMatchContent,
  transitionRivalContent,
  transitionRivalDetail,
  animateEntryValidation,
  animateNumbers,
  animateRecordDetails,
  animateMatchDetails,
  animatePlayerSeasonNumbers,
  transitionPlayerProfile,
  transitionPlayerData,
  animateNavIndicator,
  animateStatusTrendChanges,
  animateIconClick
} from "./animations.js?v=4.10.1-rival-unified";
let state = JSON.parse(JSON.stringify(CERTIFIED_SNAPSHOT));
clearLegacyRivalState(state);
let currentView = "overview";
const renderedViews = new Set();
let currentPlayer = "P001";
let abilityScope="all";
let matchLimit = 15;
let monthlyReportMonth = "";
let monthlyReportMonthTouched = false;
let recordSection = "single";
let recordType = "all";
let recordSeason = "all";
let recordFormat = "all";
let dataSeason = "all";
let dataMatchType = "all";
let dataFormat = "all";
let dataMetric = "points";
let dataSort = "total";
let playerSeasonMatchType = "all";
let playerSeasonFormat = "all";
let playerSeasonMetric = "points";
let playerSeasonSort = "total";
let rivalMode = "cumulative";
let rivalFormat = "all", rivalSeason="all", rivalRoster="all";
let selectedRivalPair = null;
const recordFormatCache=createDatasetCache(3),rivalFormatCache=createDatasetCache(3);
const groupedLeaderboardCache=createDatasetCache(64),monthlyBriefCache=createDatasetCache(12),precisionCache=createDatasetCache(2);
const selectedMatchPlayers = new Set();

const NAV = [
  ["overview","数据总览"],
  ["records","记录中心"],
  ["status","状态中心"],
  ["player","个人中心"],
  ["matches","比赛中心"],
  ["handanalysis","技术分析"],
  ["rival","对位中心"],
  ["system","系统审计"],
  ["entry","录入场次"]
];

const NAV_GROUPS = [
  {label:"数据",ids:["overview","records","status","player","matches","handanalysis","rival"]},
  {label:"系统",ids:["system","entry"]}
];

const MOAP_RELEASE = Object.freeze({
  version:"v5.12.10",
  releaseStage:"正式维护版",
  releaseDate:"2026-12-17",
  currentStatus:"正式运行",
  certification:"LIVE DATA VERIFIED",
  note:"常规维护版本"
});


const VENUE_OVERRIDES = {
  MOAP0026: "拾月金秋茶馆（浦南一里店）",
  MOAP0069: "七囍茶室（厦门站店）"
};
function normalizedVenue(matchId, venue, {isOfficialSplitSession=false}={}){ const displayVenue=VENUE_OVERRIDES[String(matchId||"")] || venue || ""; return isOfficialSplitSession ? String(displayVenue).replace(/上半场\s*$/u,"").trimEnd() : displayVenue; }

function hasMatchSegmentEvidence(matchId){
  const segments=state.matchSegments?.[matchId];
  return Array.isArray(segments)&&["first_half","second_half"].every(key=>segments.some(segment=>segment.key===key&&Array.isArray(segment.results)&&segment.results.length>0));
}

const HONOR_NAME_OVERRIDES = {};
function honorCatalogItem(honorId){ return HONOR_CATALOG.find(x => x.honorId === honorId); }
function honorDisplayName(honorId, fallback=""){ return HONOR_NAME_OVERRIDES[honorId] || honorCatalogItem(honorId)?.name || fallback || honorId; }
function safeHonorName(item={}){
  const candidate=String(item?.name??"").trim();
  if(candidate&&candidate!=="undefined"&&candidate!=="null")return candidate;
  return honorDisplayName(item?.honorId,"荣誉");
}
function officialHonorStats(honors=[]){
  const official=honors.filter(h=>OFFICIAL_HONOR_IDS.has(h.honorId));
  return {
    honorCount:official.length,
    titles:official.filter(h=>h.honorId==="H001").length,
    peakTitles:official.filter(h=>h.honorId==="H002").length,
    mvAwards:official.filter(h=>h.honorId==="H003").length,
    monthlyAwards:official.filter(h=>h.honorId==="H004").length,
    honorTypes:new Set(official.map(h=>h.honorId)).size
  };
}
function officialHonorRanking(players,stats){
  const sorted=players.map(p=>({playerId:p.playerId,...stats[p.playerId]})).sort((a,b)=>b.titles-a.titles||b.mvAwards-a.mvAwards||b.peakTitles-a.peakTitles||b.honorCount-a.honorCount||a.playerId.localeCompare(b.playerId));
  let rank=0,previous="";
  return sorted.map((row,index)=>{
    const key=`${row.titles}|${row.mvAwards}|${row.peakTitles}|${row.honorCount}`;
    if(index===0||key!==previous)rank=index+1;
    previous=key;
    return {...row,rank};
  });
}
function mergeMonthlyHonorSystem(system, players, matches, sourceOptions = {}){
  if (!monthlyHonorSupport) return system;
  try {
    const monthly = monthlyHonorSupport.calculateMonthlyHonorSystem(players, matches, {
      ...sourceOptions,
      sourceStatuses: sourceOptions.source === "cloud"
        ? monthlyHonorSupport.monthlyHonorSourceStatuses(sourceOptions.sourceMatches, matches) : undefined,
      confirmations: monthlyHonorSupport.confirmations,
    });
    const honors = Object.fromEntries(players.map(({ playerId }) =>
      [playerId, [...(system.honors[playerId] || []), ...(monthly.honors[playerId] || [])]]));
    return { ...system, honors, board: [...system.board, ...monthly.board] };
  } catch (error) {
    console.error("H004 calculation could not be loaded", error);
    return system;
  }
}
function applyAnalyticsToState(target){
  if(!target?.players || !target?.matches)return target;
  target.seasons=normalizeSeasonStatuses(target.seasons||[],target.matches,{baseline:true});
  target.matches.forEach(match=>{match.venue=normalizedVenue(match.matchId,match.venue);});
  const orderedMatches=[...target.matches].sort((a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.round||0)-Number(b.round||0)||String(a.matchId).localeCompare(String(b.matchId)));
  const seasonSystem=calculateHonorSystem(target.players,orderedMatches);
  const honorSystem=mergeMonthlyHonorSystem(seasonSystem,target.players,orderedMatches,{source:"snapshot"});
  const honors=honorSystem.honors;
  target.honors=honors;
  target.honorBoard=honorSystem.board;
  target.honorCatalog=honorSystem.catalog;
  target.recordCenter=buildExtendedRecordCenter(target.players,orderedMatches,target.recordMatchups??target.matchups??[]);
  const goatMatches=normalizeGoatSnapshot(orderedMatches);
  target.goatMatches=goatMatches;
  const previousMatches=goatMatches.slice(0,-1);
  const previousSeasonSystem=calculateHonorSystem(target.players,previousMatches);
  const previousHonorSystem=mergeMonthlyHonorSystem(previousSeasonSystem,target.players,previousMatches,{source:"snapshot"});
  const previousRecordCenter=buildRecordCenter(target.players,previousMatches);
  const previousGoat=buildGoatSystem(target.players,previousMatches,previousHonorSystem.honors,previousRecordCenter).rows;
  const goatSystem=buildGoatSystem(target.players,goatMatches,honors,target.recordCenter,previousGoat);
  target.goat=goatSystem.rows;
  target.goatMethodology=goatSystem.methodology;
  target.statusCenter=buildMoapStatusCenter(target.players,orderedMatches,seasonSystem.honors);
  target.profiles=target.profiles||{};
  const stats={};
  target.players.forEach(p=>{stats[p.playerId]=officialHonorStats(target.honors[p.playerId]||[]);});
  const honorRanked=officialHonorRanking(target.players,stats);
  const honorRanks=Object.fromEntries(honorRanked.map(x=>[x.playerId,x.rank]));
  const goatBy=Object.fromEntries(target.goat.map(x=>[x.playerId,x]));
  (target.leaderboard||[]).forEach(row=>{
    const h=stats[row.playerId],g=goatBy[row.playerId];
    if(h){row.honorCount=h.honorCount;row.titles=h.titles;row.peakTitles=h.peakTitles;row.mvAwards=h.mvAwards;row.monthlyAwards=h.monthlyAwards;}
    if(g){row.goatIndex=g.goatIndex;row.goatRank=g.rank;}
  });
  target.players.forEach(p=>{
    const h=stats[p.playerId],g=goatBy[p.playerId];
    target.profiles[p.playerId]={...(target.profiles?.[p.playerId]||{}),...h,honorRank:honorRanks[p.playerId],goatIndex:g?.goatIndex,goatRank:g?.rank};
  });
  const validation=validateMoapData(target.players,orderedMatches,target.matchups||[]);
  const peakCheck={id:"HONOR_PEAK",item:"每赛季巅峰赛唯一性",found:seasonSystem.issues.length,target:"0",result:seasonSystem.issues.length?"FAIL":"PASS",evidence:"MOAP巅峰赛冠军",details:seasonSystem.issues};
  target.healthChecks=[...validation.checks,peakCheck];
  target.meta={...(target.meta||{}),healthScore:Math.round(target.healthChecks.filter(check=>check.result==="PASS").length/target.healthChecks.length*100)};
  const top=target.goat.find(row=>row.rank===1),honorTop=officialHonorRanking(target.players,stats)[0];
  const seasonIds=[...new Set(orderedMatches.map(match=>match.season))].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
  const awardWinners=id=>seasonIds.map(season=>{const row=target.honorBoard.find(item=>item.scope===season&&item.honorId===id);return row?.winners?.length?`${season} ${row.winners.join("/")}`:null;}).filter(Boolean).join("；")||"暂无";
  target.version={...(target.version||{}),...MOAP_RELEASE,formulaIntegrity:target.meta.healthScore===100?"PASS":"CHECK WARNINGS",currentGoat:top?.player||"—",goatIndex:top?.goatIndex||0,honorKing:honorTop?`${target.players.find(p=>p.playerId===honorTop.playerId)?.name||honorTop.playerId} · ${honorTop.honorCount}次荣誉`:"—",seasonMvp:awardWinners("H003")};
  return target;
}
applyAnalyticsToState(state);

const sb = MOAP_CONFIG.supabaseUrl && MOAP_CONFIG.supabaseKey
  ? createClient(MOAP_CONFIG.supabaseUrl, MOAP_CONFIG.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    })
  : null;
let currentRole="readonly",appBooted=false;
let cloudSyncPromise=null,lastCloudSyncAt=null,cloudSyncError=null,entrySaving=false;

function setAuthStatus(message,isError=false,isOk=false){
  const el=document.querySelector("#authStatus"); if(!el)return;
  el.textContent=message; el.className="auth-status"+(isError?" error":isOk?" ok":"");
}
function showLogin(){document.querySelector("#authGate").hidden=false;document.querySelector("#appShell").hidden=true;setAuthStatus("等待登录");}
function clearLegacyRivalState(target){
  const names=(target.players||[]).map(p=>p.name||p.player);
  const net={},history={};
  names.forEach(a=>{net[a]={};history[a]={};names.forEach(b=>{net[a][b]=a===b?null:0;history[a][b]=[];});});
  target.rivalNet=net;
  target.rivalHistory=history;
  target.rivalSummary=(target.players||[]).map(p=>({playerId:p.playerId,player:p.name||p.player,eat:0,eaten:0,total:0}));
  target.rivalryMeta={startDate:null,trackedMatches:0,entries:0,mode:"DIRECTIONAL_CELL_MATRIX"};
  delete target.rivalWinRate;
  return target;
}

// Aggregate only recorded directional cells; the same calculation serves the
// complete live archive and each format-scoped rival view.
function buildRivalData(players,matches,matchupRows){
  const nameBy=Object.fromEntries(players.map(p=>[p.playerId,p.name]));
  const matchById=Object.fromEntries(matches.map(m=>[m.matchId,m]));
  const rivalNet={},rivalHistory={};
  players.forEach(a=>{rivalNet[a.name]={};rivalHistory[a.name]={};players.forEach(b=>{
    rivalNet[a.name][b.name]=a.playerId===b.playerId?null:0;
    rivalHistory[a.name][b.name]=[];
  });});
  matchupRows.forEach(t=>{
    const from=nameBy[t.fromPlayerId],to=nameBy[t.toPlayerId],points=Number(t.points),m=matchById[t.matchId];
    rivalNet[from][to]+=points;
    const base={matchId:t.matchId,date:m?.date||"—",season:m?.season||"—",round:m?.round??"—",matchType:m?.matchType||"—",venue:m?.venue||"未填写场地",points};
    rivalHistory[from][to].push({...base,net:points,eatPoints:t.eatPoints??Math.max(0,points),eatenPoints:t.eatenPoints??Math.max(0,-points)});
  });
  Object.values(rivalHistory).forEach(row=>Object.values(row).forEach(items=>items.sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.matchId).localeCompare(String(a.matchId)))));
  const rivalSummary=players.map(p=>{
    const rows=matchupRows.filter(t=>t.fromPlayerId===p.playerId);
    const eat=rows.reduce((sum,t)=>sum+(t.eatPoints??Math.max(0,Number(t.points))),0);
    const eaten=rows.reduce((sum,t)=>sum+(t.eatenPoints??Math.max(0,-Number(t.points))),0);
    const total=rows.reduce((sum,t)=>sum+Number(t.points),0);
    return {playerId:p.playerId,player:p.name,eat,eaten,total};
  });
  const trackedMatchIds=[...new Set(matchupRows.map(x=>x.matchId))];
  const trackedDates=trackedMatchIds.map(id=>matchById[id]?.date).filter(Boolean).sort();
  const rivalryMeta={
    startDate:trackedDates[0]||null,
    trackedMatches:trackedMatchIds.length,
    entries:matchupRows.length,
    nonZeroEntries:matchupRows.filter(x=>Number(x.points)!==0).length,
    mode:"DIRECTIONAL_CELL_MATRIX"
  };
  return {rivalNet,rivalHistory,rivalSummary,rivalryMeta};
}

function average(values){return values.length?values.reduce((a,b)=>a+Number(b),0)/values.length:null;}
function normalizeMatchSegments(rows=[],players=[]){
  const playerById=Object.fromEntries((players||[]).map(player=>[player.playerId,player.name]));
  return (rows||[]).reduce((byMatch,row)=>{
    const matchId=String(row?.match_id??row?.matchId??"");
    if(!matchId)return byMatch;
    const key=String(row.segment_key??row.key??"");
    const results=(Array.isArray(row.results)?row.results:[]).map(result=>{
      const playerId=String(result?.player_id??result?.playerId??"");
      const score=result?.score==null?null:Number(result.score);
      return {...result,playerId,player:playerById[playerId]||String(result?.player||playerId||"—"),score,
        isAbsent:!!(result?.is_absent??result?.isAbsent),isMvp:!!(result?.is_mvp??result?.isMvp)};
    });
    const matchups=(Array.isArray(row.matchups)?row.matchups:[]).map(item=>({
      ...item,
      fromPlayerId:String(item?.from_player_id??item?.fromPlayerId??""),
      toPlayerId:String(item?.to_player_id??item?.toPlayerId??""),
      points:Number(item?.points)
    })).filter(item=>item.fromPlayerId&&item.toPlayerId&&Number.isFinite(item.points));
    (byMatch[matchId]??=[]).push({
      key,
      label:String(row.segment_label??row.label??(key==="first_half"?"上半场":key==="second_half"?"下半场":"分段")),
      order:Number(row.segment_order??row.order)||0,
      sourceMatchId:String(row.sourceMatchId??""),
      sourceVenue:String(row.sourceVenue??""),
      sourceRound:row.sourceRound??null,
      results,
      matchups
    });
    return byMatch;
  },{});
}
function competitionRanks(rows,key){
  let last=null,rank=0;return rows.map((x,i)=>{const v=x[key];if(i===0||v!==last)rank=i+1;last=v;return {...x,rank};});
}
function buildLiveState(db){
  const source = correctSourceData(canonicalizeMatchIds(db));
  const normalization=normalizeOfficialMatchArchive(source);
  normalization.issues.forEach(issue=>console.error("Official match normalization failed",issue));
  db=applyApprovedLateMatches(applyApprovedMatch73(applyApprovedMatch72(applyApprovedMatch71(applyApprovedMatch70(applyApprovedMatch69(applyApprovedMatch68(applyApprovedMatch67(applyApprovedMatch66(normalization.db))))))),normalization.segments));
  const players=db.players.map(p=>({playerId:p.id,name:p.name,joinSeason:p.join_season,status:p.active?"Active":"Inactive"}));
  const nameBy=Object.fromEntries(players.map(p=>[p.playerId,p.name]));
  const resultMap={};db.results.forEach(r=>(resultMap[r.match_id]??=[]).push(r));
  const matches=db.matches.slice().sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date))||a.id.localeCompare(b.id)).map(m=>({
    matchId:m.id,season:m.season_id,round:m.round,date:m.match_date,matchType:m.match_type,status:m.status,approvedHandSettlement:!!m.approvedHandSettlement,venue:normalizedVenue(m.primarySourceMatchId||m.id,m.venue,{isOfficialSplitSession:!!m.isSplitSession}),isHomeVenue:!!m.is_home_venue,notes:m.notes||"",
    sourceMatchIds:m.sourceMatchIds||[m.id],primarySourceMatchId:m.primarySourceMatchId||m.id,sourceOrdinalStart:m.sourceOrdinalStart??null,sourceRounds:m.sourceRounds||[m.round],isSplitSession:!!m.isSplitSession,
    results:(resultMap[m.id]||[]).map(r=>({playerId:r.player_id,player:nameBy[r.player_id]||r.player_id,score:r.score==null||String(r.score).trim()===""?null:Number(r.score),isMvp:!!r.is_mvp,isAbsent:!!r.is_absent}))
  }));
  const seasonSystem = calculateHonorSystem(players,matches);
  const sourceIds = new Set(source.matches.map(match => match.id));
  const honorSystem=mergeMonthlyHonorSystem(seasonSystem,players,matches,{
    source: "cloud", sourceMatches: source.matches,
    sourceComplete: !normalization.issues.length && sourceIds.size === source.matches.length
      && source.results.every(row => sourceIds.has(row.match_id)),
  });
  const honors=honorSystem.honors;
  const seasonIds=[...new Set([...(db.seasons||[]).map(s=>s.id),...matches.map(m=>m.season)])].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
  const seasons=normalizeSeasonStatuses(db.seasons||[],matches);

  function metrics(pid,season=null){
    let streak=0,bestStreak=0;const played=[];let absences=0;
    matches.filter(m=>!season||m.season===season).forEach(m=>{
      const r=m.results.find(x=>x.playerId===pid);if(!r)return;
      if(r.isAbsent){absences++;return;}
      played.push({...r,matchType:m.matchType});
      if(Number(r.score)>=0){streak++;bestStreak=Math.max(bestStreak,streak)}else streak=0;
    });
    const scores=played.map(r=>Number(r.score)),four=played.filter(r=>r.matchType==="四人局").map(r=>Number(r.score)),five=played.filter(r=>r.matchType==="五人局").map(r=>Number(r.score)),explosions=scores.filter(score=>score>=50);
    const total=scores.reduce((a,b)=>a+b,0),games=scores.length,mvps=played.filter(r=>r.isMvp).length,explosionPoints=explosions.reduce((n,score)=>n+score,0);
    return {games,totalScore:total,total,averageScore:games?total/games:0,average:games?total/games:0,positiveRate:games?played.filter(r=>Number(r.score)>=0).length/games:0,
      mvps,mvpRate:games?mvps/games:0,bestStreak,fourAverage:average(four),fiveAverage:average(five),best:scores.length?Math.max(...scores):null,worst:scores.length?Math.min(...scores):null,
      absences,explosionCount:explosions.length,explosionPoints,explosionAverage:explosions.length?explosionPoints/explosions.length:0,explosionRate:games?explosions.length/games:0};
  }

  const honorStats={};players.forEach(p=>{honorStats[p.playerId]=officialHonorStats(honors[p.playerId]||[]);});
  const honorRanked=officialHonorRanking(players,honorStats);
  const honorRank=Object.fromEntries(honorRanked.map(x=>[x.playerId,x.rank]));
  const recordCenter=buildRecordCenter(players,matches);
  const sourceStatusById=new Map(source.matches.map(m=>[m.id,m.status]));
  const goatMatches=matches.filter(m=>(m.sourceMatchIds||[m.matchId]).every(id=>sourceStatusById.get(id)==="official"));
  const previousMatches=goatMatches.slice(0,-1);
  const previousSourceIds=new Set(previousMatches.flatMap(match=>match.sourceMatchIds||[match.matchId]));
  const previousSourceMatches=source.matches.filter(match=>previousSourceIds.has(match.id));
  const previousSeasonSystem=calculateHonorSystem(players,previousMatches);
  const previousHonorSystem=mergeMonthlyHonorSystem(previousSeasonSystem,players,previousMatches,{
    source:"cloud",
    sourceMatches:previousSourceMatches,
    sourceComplete:!normalization.issues.length&&previousSourceIds.size===previousSourceMatches.length,
  });
  const previousRecordCenter=buildRecordCenter(players,previousMatches);
  const previousGoat=buildGoatSystem(players,previousMatches,previousHonorSystem.honors,previousRecordCenter).rows;
  const goatSystem=buildGoatSystem(players,goatMatches,honors,recordCenter,previousGoat);
  const goat=goatSystem.rows;
  const goatBy=Object.fromEntries(goat.map(x=>[x.playerId,x]));
  const leaderboard=players.map(p=>{const c=metrics(p.playerId),h=honorStats[p.playerId],g=goatBy[p.playerId];return {playerId:p.playerId,player:p.name,...c,honorCount:h.honorCount,titles:h.titles,peakTitles:h.peakTitles,mvAwards:h.mvAwards,monthlyAwards:h.monthlyAwards,goatIndex:g.goatIndex,goatRank:g.rank};});
  const seasonStats={};seasonIds.forEach(s=>seasonStats[s]=players.map(p=>{const c=metrics(p.playerId,s);return {playerId:p.playerId,player:p.name,games:c.games,total:c.total,average:c.average,positiveRate:c.positiveRate,mvps:c.mvps,best:c.best,worst:c.worst,fourAverage:c.fourAverage,fiveAverage:c.fiveAverage,explosionCount:c.explosionCount,explosionPoints:c.explosionPoints,explosionAverage:c.explosionAverage,explosionRate:c.explosionRate};}));
  const profiles={};players.forEach(p=>{const c=metrics(p.playerId),h=honorStats[p.playerId];profiles[p.playerId]={name:p.name,games:c.games,total:c.total,average:c.average,positiveRate:c.positiveRate,mvps:c.mvps,absences:c.absences,best:c.best,worst:c.worst,honorRank:honorRank[p.playerId],...h};});

  // 精准对位采用“方向格独立记录”：
  // A→B 与 B→A 是两条独立数据，不要求互为相反数，也绝不通过一侧反推另一侧。
  // points 可为正、负或 0；每名牌手一行所有方向格的合计必须等于该场总分。
  const matchupRows=(db.matchups||[]).map(x=>({
    id:x.id,matchId:x.match_id,fromPlayerId:x.from_player_id,toPlayerId:x.to_player_id,
    points:x.points==null||String(x.points).trim()===""?null:Number(x.points),eatPoints:x.eat_points==null?null:Number(x.eat_points),eatenPoints:x.eaten_points==null?null:Number(x.eaten_points),createdAt:x.created_at||null
  }));
  const validMatchupRows=matchupRows.filter(x=>x.points!==null&&Number.isFinite(x.points)&&nameBy[x.fromPlayerId]&&nameBy[x.toPlayerId]&&x.fromPlayerId!==x.toPlayerId);
  const {rivalNet,rivalHistory,rivalSummary,rivalryMeta}=buildRivalData(players,matches,validMatchupRows);

  const checks=[...normalization.checks];
  const pushCheck=(id,item,found,evidence)=>checks.push({id,item,found,target:"0",result:found===0?"PASS":"FAIL",evidence,details:[]});
  pushCheck("DB001","牌局成绩 ResultID 唯一性",db.results.length-new Set(db.results.map(r=>r.id)).size,"official match_results.id");
  pushCheck("DB002","牌局 MatchID 唯一性",db.matches.length-new Set(db.matches.map(m=>m.id)).size,"official matches.id");
  pushCheck("DB003","荣誉记录唯一性",db.awards.length-new Set(db.awards.map(a=>`${a.player_id}|${a.scope}|${a.award_id}`)).size,"award_results");
  pushCheck("DB004","缺失 PlayerID",db.results.filter(r=>!r.player_id||!nameBy[r.player_id]).length,"match_results.player_id");
  pushCheck("DB005","缺失 Season",db.matches.filter(m=>!m.season_id).length,"matches.season_id");
  pushCheck("DB006","非缺席但缺失 Score",db.results.filter(r=>!r.is_absent&&r.score==null).length,"match_results.score/is_absent");
  checks.push({id:"HONOR_PEAK",item:"每赛季巅峰赛唯一性",found:honorSystem.issues.length,target:"0",result:honorSystem.issues.length?"FAIL":"PASS",evidence:"MOAP巅峰赛冠军",details:honorSystem.issues});
  const matchIds=new Set(db.matches.map(m=>m.id));pushCheck("DB007","Result MatchID 未登记",db.results.filter(r=>!matchIds.has(r.match_id)).length,"match_results→matches");
  const validation=validateMoapData(players,matches,matchupRows);
  checks.push(...validation.checks);
  const passCount=checks.filter(x=>x.result==="PASS").length,healthScore=Math.round(passCount/checks.length*100);
  const topGoat=goat.find(row=>row.rank===1),topHonor=officialHonorRanking(players,honorStats)[0];
  const awardWinners=id=>seasonIds.map(s=>{const row=honorSystem.board.find(a=>a.scope===s&&a.honorId===id);return row?.winners?.length?`${s} ${row.winners.join("/")}`:null}).filter(Boolean).join("；")||"暂无";
  const version={...CERTIFIED_SNAPSHOT.version,...MOAP_RELEASE,formulaIntegrity:healthScore===100?"PASS":"CHECK WARNINGS",currentGoat:topGoat?.player||"—",goatIndex:topGoat?.goatIndex||0,honorKing:topHonor?`${players.find(p=>p.playerId===topHonor.playerId)?.name||topHonor.playerId} · ${topHonor.honorCount}次荣誉`:"—",seasonMvp:awardWinners("H003"),scoringKing:"已由记录中心替代"};
  const statusCenter=buildMoapStatusCenter(players,matches,seasonSystem.honors);
  return {...JSON.parse(JSON.stringify(CERTIFIED_SNAPSHOT)),meta:{...CERTIFIED_SNAPSHOT.meta,matches:matches.length,results:db.results.length,players:players.length,healthScore},players,seasons,matches,goatMatches,leaderboard,seasonStats,honors,honorBoard:honorSystem.board,honorCatalog:honorSystem.catalog,profiles,goat,goatMethodology:goatSystem.methodology,statusCenter,recordCenter:buildExtendedRecordCenter(players,matches,matchupRows),recordMatchups:matchupRows,matchups:validMatchupRows,matchSegments:normalizeMatchSegments(normalization.segments,players),sourceToOfficialMatchId:normalization.sourceToOfficialMatchId,rawSourceContext:normalization.rawSourceContext,rivalNet,rivalHistory,rivalSummary,rivalryMeta,version,healthChecks:checks};
}

const CLOUD_TABLE_KEYS={
  players:["id"],seasons:["id"],matches:["id"],match_results:["id"],
  award_results:["id"],system_versions:["version"],
  matchup_transfers:["match_id","from_player_id","to_player_id"]
};
function updateCloudSyncStatus(){
  const busy=!!cloudSyncPromise;
  const formatted=lastCloudSyncAt?new Date(lastCloudSyncAt).toLocaleString("zh-CN",{hour12:false}):"尚未成功同步";
  const label=busy?"正在同步":cloudSyncError?"同步失败":lastCloudSyncAt?"已同步":"等待同步";
  const badge=$("#accountBadge");
  if(badge){badge.hidden=false;badge.textContent=busy?"云端同步中":cloudSyncError?"同步失败 · "+(lastCloudSyncAt?"保留上次数据":"认证基线") : lastCloudSyncAt?"免登录 · 云端已同步 · 可录入":"认证基线 · 等待同步";}
  const time=$("#lastCloudSync");if(time)time.textContent=formatted;
  const status=$("#cloudSyncStatus");if(status)status.textContent=label;
  const health=$("#healthBadge");if(health)health.textContent=busy?"云端同步中":cloudSyncError?"云端同步失败":lastCloudSyncAt?`云端健康 ${state.meta.healthScore}%`:`基线健康 ${state.meta.healthScore}%`;
  const entryStatus=$("#entryConnectionStatus"),entryNote=$("#entryConnectionNote");
  if(entryStatus)entryStatus.textContent=label;
  if(entryNote)entryNote.textContent=cloudSyncError?"请重新同步后再录入":formatted;
  for(const button of [$("#systemRefreshBtn"),$("#resetDemoBtn")])if(button)button.disabled=busy||entrySaving;
  const prefill=$("#entryConfirmed81Btn");if(prefill){const available=!!lastCloudSyncAt&&!busy&&!cloudSyncError&&currentRole==="admin"&&!!confirmedMatch81Draft(state.matches);prefill.hidden=!available;prefill.disabled=!available||entrySaving;}
}
function captureEntryDraft(){
  return {season:$("#entrySeason")?.value,date:$("#entryDate")?.value,type:$("#entryType")?.value,venue:$("#entryVenue")?.value,
    checked:Object.fromEntries($$(".entry-check").map(el=>[el.dataset.pid,el.checked])),
    scores:Object.fromEntries($$(".entry-score").map(el=>[el.dataset.score,el.value])),
    cells:Object.fromEntries($$(".matchup-input").map(el=>[el.dataset.matchupFrom+"|"+el.dataset.matchupTo,el.value]))};
}
function restoreEntryDraft(draft){
  if(!draft)return;
  if([...$("#entrySeason").options].some(o=>o.value===draft.season))$("#entrySeason").value=draft.season;
  if(draft.date)$("#entryDate").value=draft.date;
  if(draft.type)$("#entryType").value=draft.type;
  $("#entryVenue").value=draft.venue||"";
  for(const el of $$(".entry-check"))if(Object.hasOwn(draft.checked,el.dataset.pid))el.checked=draft.checked[el.dataset.pid];
  for(const el of $$(".entry-score"))if(Object.hasOwn(draft.scores,el.dataset.score))el.value=draft.scores[el.dataset.score];
  for(const el of $$(".matchup-input")){el.value=draft.cells[el.dataset.matchupFrom+"|"+el.dataset.matchupTo]||"";updateMatchupCellStyle(el);}
  updateEntryMatrixAvailability();validateEntry();syncPremiumDropdowns();
}
async function readCloudData(){
  if(!sb)throw new Error("缺少 Supabase 配置");
  const tables=Object.keys(CLOUD_TABLE_KEYS);
  const [players,seasons,matches,results,awards,versions,matchups]=await Promise.all(tables.map(table=>
    fetchAllRows(sb,table,CLOUD_TABLE_KEYS[table]).catch(error=>{
      // Historical installations may not have this optional table yet.
      if(table==="matchup_transfers"&&["42P01","PGRST205"].includes(error.code))return [];
      throw error;
    })
  ));
  if(!players.length||!matches.length||!results.length)throw new Error("云端未返回完整核心数据，请检查公开读取权限");
  await monthlyHonorReady;
  const nextState=buildLiveState({players,seasons,matches,results,awards,versions,matchups});
  const draft=appBooted?captureEntryDraft():null;
  state=nextState;
  for(const cache of [recordFormatCache,rivalFormatCache,groupedLeaderboardCache,monthlyBriefCache,precisionCache,seasonHonorCache,matchInsightsCache])cache.clear();
  currentRole="admin"; // UI availability only; actual writes are authorized by the existing RPC.
  if(appBooted){renderedViews.clear();initNav();populateSelects();initEntry();restoreEntryDraft(draft);showView(currentView,{forceRender:true});}
  lastCloudSyncAt=new Date().toISOString();
  cloudSyncError=null;
}
function reloadCloudData(){
  if(cloudSyncPromise)return cloudSyncPromise;
  cloudSyncError=null;
  cloudSyncPromise=readCloudData().catch(error=>{cloudSyncError=error;throw error;}).finally(()=>{
    cloudSyncPromise=null;updateCloudSyncStatus();
  });
  updateCloudSyncStatus();
  return cloudSyncPromise;
}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmtScore = n => (n > 0 ? "+" : "") + Number(n).toFixed(Number.isInteger(Number(n)) ? 0 : 2);
const fmtAvg = n => n == null ? "—" : Number(n).toFixed(2);
const fmtPct = n => n == null ? "—" : (Number(n)*100).toFixed(2)+"%";
const scoreClass = n => Number(n) >= 0 ? "score-pos" : "score-neg";
const initials = name => name.slice(-2);
const escapeHtml = str => String(str ?? "").replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
const matchupPlayerNameHtml = name => {
  const text=String(name??"");
  const compact=[...text].length===2?" two-char":"";
  return `<span class="matchup-player-name${compact}">${escapeHtml(text)}</span>`;
};
const PLAYER_PORTRAITS={P001:"luohaihong.png",P002:"chenfeng.png",P003:"chenyusheng.png",P004:"wutaojun.png",P005:"chenrongsheng.png"};
function playerPortraitHtml(player){
  const file=PLAYER_PORTRAITS[player?.playerId]||`${player?.playerId||"player"}.png`;
  return `<div class="player-portrait-shell"><img class="player-portrait-img" src="/assets/players/${escapeHtml(file)}" alt="${escapeHtml(player?.name||"牌手")}头像" onload="this.parentElement.classList.add('has-image')" onerror="this.remove()"><div class="player-portrait-placeholder"><span>${escapeHtml(initials(player?.name||"牌"))}</span><small>头像预留</small></div></div>`;
}
function hasPreciseMatchup(match){
  if(!match)return false;
  const participants=(match.results||[]).filter(row=>!row.isAbsent&&row.score!=null);
  const ids=participants.map(row=>row.playerId);
  if(ids.length<2)return false;
  const active=new Set(ids);
  const rows=precisionCache.get(state,"index",()=>groupByMatchId(state.matchups||[])).get(match.matchId)||[];
  if(rows.length!==ids.length*(ids.length-1))return false;
  const cells=new Map();
  for(const row of rows){
    const key=`${row.fromPlayerId}|${row.toPlayerId}`;
    if(!active.has(row.fromPlayerId)||!active.has(row.toPlayerId)||row.fromPlayerId===row.toPlayerId||!Number.isInteger(Number(row.points))||cells.has(key))return false;
    cells.set(key,Number(row.points));
  }
  return participants.every(row=>ids.filter(to=>to!==row.playerId).every(to=>cells.has(`${row.playerId}|${to}`))
    &&ids.filter(to=>to!==row.playerId).reduce((sum,to)=>sum+cells.get(`${row.playerId}|${to}`),0)===Number(row.score));
}
function firstPreciseMatchId(){return precisionCache.get(state,"first",()=> (state.matches||[]).find(hasPreciseMatchup)?.matchId||null);}
function latestActualSeason(){return [...new Set((state.matches||[]).map(m=>m.season).filter(Boolean))].sort((a,b)=>Number(String(a).replace(/\D/g,""))-Number(String(b).replace(/\D/g,""))).at(-1)||"S3";}


function toast(msg){
  const el=$("#toast"); el.textContent=msg; el.classList.add("show");
  clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),2200);
}

/* Global Premium Dropdown System
   Native selects remain the single source of truth. The custom UI mirrors values
   and dispatches the existing change event so every current filter keeps its logic. */
const premiumSelects=new Map();
let activePremiumDropdown=null;
let premiumDropdownRaf=0;
let premiumDropdownUid=0;

function dropdownMotionReduced(){
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches===true;
}

function selectAccessibleLabel(select){
  const label=select.closest("label");
  if(!label)return select.getAttribute("aria-label")||select.id||"选择选项";
  const clone=label.cloneNode(true);
  clone.querySelectorAll("select,input,button,.moap-select").forEach(node=>node.remove());
  return clone.textContent.trim()||select.id||"选择选项";
}

function positionPremiumDropdown(panel,trigger,{minimumWidth=0}={}){
  if(!panel||!trigger||panel.hidden)return;
  const gutter=12,gap=6,viewportWidth=window.innerWidth,viewportHeight=window.innerHeight;
  const rect=trigger.getBoundingClientRect();
  const maxWidth=Math.max(0,viewportWidth-gutter*2);
  const width=Math.min(maxWidth,Math.max(rect.width,minimumWidth));
  panel.style.width=`${Math.ceil(width)}px`;
  panel.style.left="0px";
  panel.style.top="0px";
  panel.style.maxHeight="320px";
  panel.style.visibility="hidden";
  const naturalHeight=Math.min(panel.scrollHeight,320);
  const below=Math.max(0,viewportHeight-rect.bottom-gap-gutter);
  const above=Math.max(0,rect.top-gap-gutter);
  const opensUp=below<Math.min(naturalHeight,180)&&above>below;
  const available=Math.max(96,opensUp?above:below);
  panel.style.maxHeight=`${Math.min(320,available)}px`;
  const height=Math.min(panel.getBoundingClientRect().height,available);
  const left=Math.min(Math.max(gutter,rect.left),Math.max(gutter,viewportWidth-gutter-width));
  const top=opensUp?Math.max(gutter,rect.top-gap-height):Math.min(viewportHeight-gutter-height,rect.bottom+gap);
  panel.style.left=`${Math.round(left)}px`;
  panel.style.top=`${Math.round(top)}px`;
  panel.classList.toggle("opens-upward",opensUp);
  panel.style.visibility="visible";
}

function schedulePremiumDropdownPosition(){
  if(!activePremiumDropdown||premiumDropdownRaf)return;
  premiumDropdownRaf=requestAnimationFrame(()=>{
    premiumDropdownRaf=0;
    activePremiumDropdown?.position?.();
  });
}

function finishPremiumDropdownClose(state,{focusTrigger=false}={}){
  if(!state?.panel)return;
  clearTimeout(state.closeTimer);
  state.panel.hidden=true;
  state.panel.classList.remove("is-opening","is-closing");
  state.panel.style.visibility="";
  state.trigger?.setAttribute("aria-expanded","false");
  if(activePremiumDropdown===state)activePremiumDropdown=null;
  if(focusTrigger)state.trigger?.focus({preventScroll:true});
}

function closePremiumDropdown(state=activePremiumDropdown,{immediate=false,focusTrigger=false}={}){
  if(!state?.panel||state.panel.hidden)return;
  state.trigger?.setAttribute("aria-expanded","false");
  const finish=()=>finishPremiumDropdownClose(state,{focusTrigger});
  if(immediate||dropdownMotionReduced())return finish();
  state.panel.classList.remove("is-opening");
  state.panel.classList.add("is-closing");
  clearTimeout(state.closeTimer);
  state.closeTimer=setTimeout(finish,145);
}

function closeAllPremiumDropdowns(options={}){
  closePremiumDropdown(activePremiumDropdown,options);
}

function openPremiumDropdown(state,{focus="selected"}={}){
  if(!state?.panel||!state?.trigger)return;
  if(activePremiumDropdown&&activePremiumDropdown!==state)closePremiumDropdown(activePremiumDropdown,{immediate:true});
  clearTimeout(state.closeTimer);
  state.panel.hidden=false;
  state.panel.classList.remove("is-closing");
  state.panel.classList.add("is-opening");
  state.trigger.setAttribute("aria-expanded","true");
  activePremiumDropdown=state;
  state.position();
  const focusOptions=[...state.panel.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
  const selected=focusOptions.find(option=>option.getAttribute("aria-selected")==="true");
  const target=focus==="last"?focusOptions.at(-1):focus==="first"?focusOptions[0]:selected||focusOptions[0];
  (target?.querySelector?.("input,button")||target)?.focus({preventScroll:true});
  requestAnimationFrame(()=>{
    state.position();
  });
}

function premiumSelectOptions(state){
  return [...state.panel.querySelectorAll(".moap-dropdown-option:not([aria-disabled='true'])")];
}

function syncPremiumSelect(state,{rebuild=false}={}){
  if(!state?.select?.isConnected)return;
  const options=[...state.select.options];
  const signature=options.map(option=>`${option.value}\u0000${option.text}\u0000${option.disabled}`).join("\u0001");
  const selection=options.map(option=>option.selected?"1":"0").join("");
  if(rebuild||signature!==state.signature){
    state.signature=signature;
    state.panel.innerHTML=options.map((option,index)=>`<button type="button" class="moap-dropdown-option" role="option" tabindex="-1" data-option-index="${index}" aria-selected="${option.selected}" aria-disabled="${option.disabled}"><span>${escapeHtml(option.text)}</span></button>`).join("");
  }else if(selection!==state.selection){
    [...state.panel.querySelectorAll(".moap-dropdown-option")].forEach((row,index)=>row.setAttribute("aria-selected",String(Boolean(options[index]?.selected))));
  }
  state.selection=selection;
  const selected=state.select.selectedOptions?.[0]||options[0],label=selected?.text||"请选择",value=state.trigger.querySelector(".moap-select-value");
  if(value.textContent!==label)value.textContent=label;
  if(state.trigger.disabled!==state.select.disabled)state.trigger.disabled=state.select.disabled;
  state.wrapper.classList.toggle("is-disabled",state.select.disabled);
}

function choosePremiumSelectOption(state,index){
  const option=state.select.options[index];
  if(!option||option.disabled)return;
  const changed=state.select.value!==option.value;
  state.select.value=option.value;
  syncPremiumSelect(state);
  closePremiumDropdown(state,{focusTrigger:true});
  if(changed)state.select.dispatchEvent(new Event("change",{bubbles:true}));
}

function enhancePremiumSelect(select){
  if(!select||select.dataset.moapEnhanced)return premiumSelects.get(select);
  const uid=++premiumDropdownUid;
  const accessibleLabel=selectAccessibleLabel(select);
  const wrapper=document.createElement("span");
  wrapper.className="moap-select";
  const trigger=document.createElement("button");
  trigger.type="button";
  trigger.className="moap-select-trigger";
  trigger.id=`moap-select-trigger-${uid}`;
  trigger.setAttribute("aria-label",accessibleLabel);
  trigger.setAttribute("aria-haspopup","listbox");
  trigger.setAttribute("aria-expanded","false");
  trigger.innerHTML='<span class="moap-select-value"></span>';
  const panel=document.createElement("div");
  panel.className="moap-dropdown moap-select-panel";
  panel.id=`moap-select-panel-${uid}`;
  panel.setAttribute("role","listbox");
  panel.setAttribute("aria-labelledby",trigger.id);
  panel.hidden=true;
  trigger.setAttribute("aria-controls",panel.id);
  select.insertAdjacentElement("afterend",wrapper);
  wrapper.append(select,trigger);
  document.body.append(panel);
  select.dataset.moapEnhanced="true";
  select.classList.add("moap-native-select");
  select.tabIndex=-1;
  select.setAttribute("aria-hidden","true");
  const state={select,wrapper,trigger,panel,signature:"",closeTimer:0,position:()=>positionPremiumDropdown(panel,trigger)};
  premiumSelects.set(select,state);
  syncPremiumSelect(state,{rebuild:true});
  const observer=new MutationObserver(()=>syncPremiumSelect(state));
  observer.observe(select,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled","selected","label","value"]});
  state.observer=observer;
  trigger.addEventListener("click",()=>panel.hidden?openPremiumDropdown(state):closePremiumDropdown(state,{focusTrigger:true}));
  trigger.addEventListener("keydown",event=>{
    if(!["Enter"," ","ArrowDown","ArrowUp"].includes(event.key))return;
    event.preventDefault();
    if(panel.hidden)openPremiumDropdown(state,{focus:event.key==="ArrowUp"?"last":"selected"});
  });
  panel.addEventListener("click",event=>{
    const row=event.target.closest(".moap-dropdown-option");
    if(row)choosePremiumSelectOption(state,Number(row.dataset.optionIndex));
  });
  panel.addEventListener("keydown",event=>{
    const rows=premiumSelectOptions(state),current=Math.max(0,rows.indexOf(document.activeElement));
    if(event.key==="ArrowDown"||event.key==="ArrowUp"){
      event.preventDefault();
      rows[(current+(event.key==="ArrowDown"?1:-1)+rows.length)%rows.length]?.focus({preventScroll:true});
    }else if(event.key==="Home"||event.key==="End"){
      event.preventDefault();(event.key==="Home"?rows[0]:rows.at(-1))?.focus({preventScroll:true});
    }else if(event.key==="Enter"||event.key===" "){
      event.preventDefault();const row=document.activeElement.closest?.(".moap-dropdown-option");if(row)choosePremiumSelectOption(state,Number(row.dataset.optionIndex));
    }else if(event.key==="Escape"){
      event.preventDefault();closePremiumDropdown(state,{focusTrigger:true});
    }else if(event.key==="Tab")closePremiumDropdown(state,{immediate:true});
  });
  return state;
}

function syncPremiumDropdowns(){
  premiumSelects.forEach((state,select)=>{
    if(!select.isConnected){
      if(activePremiumDropdown===state)finishPremiumDropdownClose(state);
      state.observer?.disconnect();clearTimeout(state.closeTimer);state.panel.remove();premiumSelects.delete(select);return;
    }
    syncPremiumSelect(state);
  });
  syncMatchPlayerOptionAccessibility();
}

function syncMatchPlayerOptionAccessibility(){
  const menu=$("#matchPlayerMenu");if(!menu)return;
  menu.querySelectorAll(".match-player-option").forEach(row=>{
    const checkbox=row.querySelector('[data-match-player]');
    row.setAttribute("role","option");
    row.setAttribute("aria-selected",String(Boolean(checkbox?.checked)));
    checkbox?.setAttribute("aria-label",row.textContent.trim());
  });
}

function matchPlayerDropdownState(){
  const trigger=$("#matchPlayerTrigger"),panel=$("#matchPlayerMenu");
  if(!trigger||!panel)return null;
  return {trigger,panel,minimumWidth:260,position:()=>positionPremiumDropdown(panel,trigger,{minimumWidth:260})};
}

function openMatchPlayerDropdown({focus="selected"}={}){
  const state=matchPlayerDropdownState();if(!state)return;
  openPremiumDropdown(state,{focus});
}

function closeMatchPlayerDropdown(options={}){
  const state=activePremiumDropdown?.panel===$("#matchPlayerMenu")?activePremiumDropdown:matchPlayerDropdownState();
  closePremiumDropdown(state,options);
}

function initPremiumDropdownSystem(){
  $$('select:not([data-moap-enhanced])').forEach(enhancePremiumSelect);
  const filter=$(".match-player-filter"),trigger=$("#matchPlayerTrigger"),menu=$("#matchPlayerMenu");
  if(filter&&trigger&&menu&&!menu.dataset.moapEnhanced){
    filter.classList.add("moap-multiselect");
    trigger.classList.add("moap-select-trigger");
    trigger.setAttribute("aria-haspopup","listbox");
    trigger.setAttribute("aria-controls",menu.id);
    menu.classList.add("moap-dropdown","moap-multiselect-panel");
    menu.setAttribute("role","listbox");
    menu.setAttribute("aria-multiselectable","true");
    menu.setAttribute("aria-labelledby",trigger.id);
    menu.dataset.moapEnhanced="true";
    document.body.append(menu);
    syncMatchPlayerOptionAccessibility();
  }
  window.addEventListener("resize",schedulePremiumDropdownPosition,{passive:true});
  window.addEventListener("scroll",schedulePremiumDropdownPosition,{passive:true,capture:true});
  document.addEventListener("pointerdown",event=>{
    const state=activePremiumDropdown;
    if(!state||state.panel.hidden||state.panel.contains(event.target)||state.trigger.contains(event.target))return;
    closePremiumDropdown(state);
  });
}

function initNav(){
  const desktop=$("#sidebarNav"), mobile=$("#mobileNav");
  const visibleNav = NAV.filter(([id])=>id!=="entry" || currentRole==="admin");
  const navButton=([id,label])=>`<button type="button" class="nav-btn ${id===currentView?"active":""}" data-nav="${id}">${label}</button>`;
  desktop.innerHTML = `<span class="nav-active-indicator" aria-hidden="true"></span>`+NAV_GROUPS.map(group=>{
    const items=visibleNav.filter(([id])=>group.ids.includes(id));
    if(!items.length)return "";
    return `<div class="nav-group"><div class="nav-group-label">${group.label}</div>${items.map(navButton).join("")}</div>`;
  }).join("");
  mobile.innerHTML = visibleNav.map(navButton).join("");
  $$('[data-nav]').forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.nav)));
  requestAnimationFrame(()=>animateNavIndicator(desktop,desktop.querySelector(`.nav-btn[data-nav="${currentView}"]`),{immediate:true}));
  requestAnimationFrame(()=>centerActiveMobileNav(currentView));
}

function centerActiveMobileNav(id){
  const nav=$("#mobileNav"),button=nav?.querySelector(`.nav-btn[data-nav="${id}"]`);
  if(!nav||!button||getComputedStyle(nav).display==="none")return;
  const left=Math.max(0,button.offsetLeft-(nav.clientWidth-button.offsetWidth)/2);
  nav.scrollTo({left,behavior:"auto"});
}

const seasonHonorCache=createDatasetCache(4);
function renderOverviewSeasonHonors(){
  const holder=$("#overviewSeasonHonors");
  if(!holder)return;
  const season=currentCompetitionSeason(state);
  const model=season?seasonHonorCache.get(state,season.id,()=>buildSeasonRace(state,season.id)):null;
  holder.innerHTML=seasonHonorSummaryHtml(model);
}
$("#overviewSeasonHonors")?.addEventListener("click",event=>{
  const button=event.target.closest("[data-season-honor-player]");
  if(button&&state.players.some(p=>p.playerId===button.dataset.seasonHonorPlayer)){
    currentPlayer=button.dataset.seasonHonorPlayer;syncPlayerSelectors();showView("player",{forceRender:true});
  }
});

const handAnalysisCache=createDatasetCache(2);
let handAnalysisFilters={...DEFAULT_HAND_FILTERS};
function currentHandCatalog(){return handAnalysisCache.get(state,"archives",()=>buildHandCatalog(state.matches||[],undefined,state.players||[]));}
function renderHandAnalysis(){
  const root=$("#handAnalysisContent");if(!root)return;
  const source=currentHandCatalog();
  root.innerHTML=handAnalysisHtml(source,handAnalysisFilters);
  // Keep analysis controls native: they are rebuilt after filters change.
  syncPremiumDropdowns();
}
$("#handAnalysisContent")?.addEventListener("change",event=>{
  const control=event.target.closest("[data-ha-filter]");if(!control)return;
  const key=control.dataset.haFilter;
  handAnalysisFilters={...handAnalysisFilters,[key]:control.value};
  if(["season","format","roster","match","player","patternMode","pattern","archiveScope","archiveMethod","archiveBand","archivePayer","archiveSort"].includes(key)){handAnalysisFilters.fanPage=1;handAnalysisFilters.highPage=1;}
  if(key==="patternMode")handAnalysisFilters.pattern="all";
  if(["season","format","roster","match","eventPlayer","eventKind"].includes(key))handAnalysisFilters.eventPage=1;
  if(["season","format","roster","match","pairA","pairB","pairDirection"].includes(key))handAnalysisFilters.pairPage=1;
  if(key==="archivePayer"&&control.value!=="all")handAnalysisFilters.archiveMethod="点炮胡";
  if(key==="archiveMethod"&&control.value==="自摸")handAnalysisFilters.archivePayer="all";
  if(["season","format","roster"].includes(key))handAnalysisFilters.match="all";
  renderHandAnalysis();
  $("#handAnalysisContent")?.querySelector('[data-ha-filter="'+key+'"]')?.focus({preventScroll:true});
});
$("#handAnalysisContent")?.addEventListener("click",event=>{
  const target=event.target;
  if(target.closest("[data-ha-reset]")){handAnalysisFilters={...DEFAULT_HAND_FILTERS,tab:handAnalysisFilters.tab};renderHandAnalysis();return;}
  const eventLink=target.closest("[data-ha-event-player]");if(eventLink){handAnalysisFilters={...handAnalysisFilters,eventPlayer:eventLink.dataset.haEventPlayer,eventKind:eventLink.dataset.haEventKind,eventPage:1};renderHandAnalysis();$("#ha-kong-events")?.scrollIntoView({block:"start",behavior:"auto"});return;}
  const group=target.closest("[data-ha-metric-group]");if(group){const groupKey=group.dataset.haMetricGroup;const defaults={core:"winRate",attack:"wins",defense:"discardRate",efficiency:"per100Net"};handAnalysisFilters={...handAnalysisFilters,metricGroup:groupKey,metric:defaults[groupKey]??"winRate"};renderHandAnalysis();return;}
  const sort=target.closest("[data-ha-sort]");if(sort){handAnalysisFilters={...handAnalysisFilters,metric:sort.dataset.haSort};renderHandAnalysis();return;}
  const scroll=target.closest("[data-ha-scroll]");if(scroll){const section=scroll.dataset.haScroll;if(["filters","summary","special","archive"].includes(section))$("#ha-fan-"+section)?.scrollIntoView({block:"start",behavior:"auto"});return;}
  const atlasMode=target.closest("[data-ha-atlas-mode]");if(atlasMode){handAnalysisFilters={...handAnalysisFilters,atlasMode:atlasMode.dataset.haAtlasMode,atlasCategory:"all"};renderHandAnalysis();$("#handAnalysisContent")?.querySelector('[data-ha-atlas-mode="'+atlasMode.dataset.haAtlasMode+'"]')?.focus({preventScroll:true});return;}
  const atlasCategory=target.closest("[data-ha-atlas-category]");if(atlasCategory){handAnalysisFilters={...handAnalysisFilters,atlasCategory:atlasCategory.dataset.haAtlasCategory};renderHandAnalysis();$("#handAnalysisContent")?.querySelector('[data-ha-atlas-category="'+atlasCategory.dataset.haAtlasCategory+'"]')?.focus({preventScroll:true});return;}
  const tone=target.closest("[data-ha-record-tone]");if(tone){handAnalysisFilters={...handAnalysisFilters,recordTone:tone.dataset.haRecordTone,recordGroup:"all"};renderHandAnalysis();return;}
  const pattern=target.closest("[data-ha-pattern]");if(pattern){handAnalysisFilters={...handAnalysisFilters,patternMode:pattern.dataset.haPatternMode,pattern:pattern.dataset.haPattern,player:pattern.dataset.haPatternPlayer??handAnalysisFilters.player,atlasMode:pattern.dataset.haPatternMode,archiveScope:"all",archiveMethod:"all",archiveBand:"all",archivePayer:"all",fanPage:1,highPage:1};renderHandAnalysis();$("#ha-fan-archive")?.scrollIntoView({block:"start",behavior:"auto"});return;}
  const page=target.closest("[data-ha-page-key]");if(page&&!page.disabled){handAnalysisFilters={...handAnalysisFilters,[page.dataset.haPageKey]:Number(page.dataset.haPage)};renderHandAnalysis();return;}
  const rg=target.closest("[data-ha-record-group]");if(rg){handAnalysisFilters={...handAnalysisFilters,recordGroup:rg.dataset.haRecordGroup};renderHandAnalysis();return;}
  const rm=target.closest("[data-ha-record-mode]");if(rm){handAnalysisFilters={...handAnalysisFilters,recordMode:rm.dataset.haRecordMode};renderHandAnalysis();return;}
  const tab=target.closest("[data-ha-tab]");
  if(tab){handAnalysisFilters={...handAnalysisFilters,tab:tab.dataset.haTab};renderHandAnalysis();$("#handAnalysisContent")?.querySelector('[data-ha-tab="'+tab.dataset.haTab+'"]')?.focus({preventScroll:true});return;}
  const pair=event.target.closest("[data-ha-pair-a]");
  if(pair){handAnalysisFilters={...handAnalysisFilters,pairA:pair.dataset.haPairA,pairB:pair.dataset.haPairB,pairDirection:"all",pairPage:1};renderHandAnalysis();return;}
  const jump=event.target.closest("[data-ha-jump]");if(!jump)return;
  openMatchModal(jump.dataset.haJump);
  const hand=Number(jump.dataset.haHand);
  requestAnimationFrame(()=>{const root=$("#matchModalBody");const target=hand?root?.querySelector('[data-hand-number="'+hand+'"]'):root?.querySelector("#matchHandArchiveSection");target?.scrollIntoView({block:"start",behavior:"auto"});});
});
$("#handAnalysisContent")?.addEventListener("keydown",event=>{
  const jump=event.target.closest("svg [data-ha-jump]");
  if(jump&&["Enter"," "].includes(event.key)){event.preventDefault();jump.dispatchEvent(new MouseEvent("click",{bubbles:true}));}
});
function renderViewContent(id){
  if(id==="overview") renderOverview();
  if(id==="records") renderRecords();
  if(id==="status") renderStatus();
  if(id==="player") renderPlayer();
  if(id==="matches") renderMatches(true);
  if(id==="handanalysis") renderHandAnalysis();
  if(id==="rival") renderRival();
  if(id==="system") renderSystem();
}

function showView(id,{immediate=false,forceRender=false}={}){
  closeAllPremiumDropdowns({immediate:true});
  if(id!=="matches"&&scheduleMatchSearch.pending()){scheduleMatchSearch.cancel();renderedViews.delete("matches");}
  if(id==="honors"||!NAV.some(([viewId])=>viewId===id))id="overview";
  if(id==="entry"&&currentRole!=="admin"){toast("当前账号为只读成员");id="overview";}
  const outgoing=$(".view.active"),incoming=$(`.view[data-view="${id}"]`);
  const swap=()=>{
    currentView=id;
    $$(".view").forEach(v=>v.classList.toggle("active",v.dataset.view===id));
    $$("[data-nav]").forEach(b=>b.classList.toggle("active",b.dataset.nav===id));
    const desktopNav=$("#sidebarNav");
    animateNavIndicator(desktopNav,desktopNav?.querySelector(`.nav-btn[data-nav="${id}"]`));
    requestAnimationFrame(()=>centerActiveMobileNav(id));
    window.scrollTo({top:0,behavior:"auto"});
    if(forceRender||!renderedViews.has(id)){
      renderViewContent(id);
      renderedViews.add(id);
    }
    syncPremiumDropdowns();
  };
  transitionView({
    outgoing,
    incoming,
    swap,
    immediate,
    onEntered:()=>animateViewExperience(incoming,id)
  });
}

function currentLeaderboard(){
  return (state.leaderboard||[]).map(row=>({...row}));
}

function recentScore(pid,n=5){
  const rows=[];
  [...state.matches].reverse().forEach(m=>{
    const r=m.results.find(x=>x.playerId===pid && !x.isAbsent && x.score!=null);
    if(r && rows.length<n) rows.push(r);
  });
  return rows.reduce((a,b)=>a+Number(b.score),0);
}

function availableReportMonths(){
  return [...new Set((state.goatMatches||[]).map(m=>String(m.date||"").slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x)))].sort().reverse();
}
function monthLabel(month){
  if(!/^\d{4}-\d{2}$/.test(String(month)))return month||"—";
  const [y,m]=month.split("-");return `${y}年${Number(m)}月`;
}
function monthlyHonorPanelHtml(award,month){
  if(award?.status==="INSUFFICIENT_MATCHES"){
    const title=award.details?.monthClosed?"本月不参与评选":"本月尚未开始评选";
    return `<section class="monthly-honor-panel"><div class="monthly-hero monthly-honor-hero"><div><span>H004 · ${escapeHtml(monthLabel(month))}</span><h4>MOAP月最佳牌手 · ${title}</h4><p>${escapeHtml(award.summary)}</p></div></div></section>`;
  }
  const ranking=award?.details?.ranking||[];
  const leaders=ranking.filter(row=>row.rank===1);
  const official=award?.status==="OFFICIAL_AWARDED";
  const notAwarded=award?.status==="NOT_AWARDED";
  const primary=leaders[0]||null;
  const metrics=primary?.metrics||{};
  const names=official?(award?.winners||[]):notAwarded?[]:leaders.map(row=>row.player);
  const statusLabel=!award?"暂无评选数据":official?"正式获奖":notAwarded?"本月不颁发":award?.status==="DATA_REVIEW"?"数据待核验"
    :award?.status==="PENDING_CONFIRMATION"?"等待正式确认":names.length?(leaders.length>1?"实时并列暂列":"实时暂列第一"):"等待有效月资格";
  const title=names.length?names.join(" / "):notAwarded?"本月无获奖者":"暂无符合资格的牌手";
  const summary=award?.summary||"本月暂无可用的H004评选数据。";
  const topHtml=ranking.map(row=>{const m=row.metrics||{};return `<div class="monthly-honor-top-row"><span class="rank">#${row.rank}</span><strong>${escapeHtml(row.player)}</strong><b>${Number(m.starEfficiency||0).toFixed(2)}星/场</b><small>${Number(m.totalStars||0)}星 · ${Number(m.games||0)}场</small></div>`;}).join("");
  const stats=primary?`<div class="monthly-honor-kpis"><div><span>有效参赛</span><b>${Number(metrics.games||0)}场</b></div><div><span>MVP累计星数</span><b>${Number(metrics.totalStars||0)}★</b></div><div><span>MVP次数</span><b>${Number(metrics.mvpCount||0)}次</b></div><div><span>MVP场次累计积分</span><b>${fmtScore(metrics.mvpPoints||0)}</b></div><div><span>场均积分</span><b>${fmtAvg(metrics.average)}</b></div></div>`:"";
  const top=topHtml?`<div class="monthly-honor-top"><h4>H004评选排名</h4>${topHtml}</div>`:"";
  return `<section class="monthly-honor-panel"><div class="monthly-hero monthly-honor-hero"><div><span>H004 · ${escapeHtml(monthLabel(month))} · ${escapeHtml(statusLabel)}</span><h4>MOAP月最佳牌手 · ${escapeHtml(title)}</h4><p>${escapeHtml(summary)}</p></div><b>${primary?Number(metrics.starEfficiency||0).toFixed(2):"—"}<small>星/场</small></b></div>${stats}${top}</section>`;
}
function monthlyRankChange(before,after){
  if(after==null)return before==null?"—":"#"+before+" → —";
  if(before==null)return "新入榜 #"+after;
  if(before===after)return "#"+after+" —";
  return "#"+before+" → #"+after+" "+(after<before?"↑":"↓")+Math.abs(after-before);
}
function renderMonthlyReport(){
  const select=$("#monthlyReportMonth"),months=availableReportMonths();if(!select)return;
  if(!monthlyReportMonth||!months.includes(monthlyReportMonth)||(!monthlyReportMonthTouched&&monthlyReportMonth!==months[0]))monthlyReportMonth=months[0]||"";
  select.innerHTML=months.map(m=>`<option value="${m}">${monthLabel(m)}</option>`).join("")||'<option value="">暂无月份</option>';select.value=monthlyReportMonth;
  const holder=$("#monthlyReport"),month=monthlyReportMonth;
  const brief=monthlyBriefCache.get(state,month,()=>buildMonthlyBrief(state.players||[],state.goatMatches||[],state.honors||{},month,state.recordMatchups??state.matchups??[]));
  if(!brief){holder.innerHTML='<div class="empty">该月份暂无正式场次。</div>';return;}
  const award=(state.honorBoard||[]).find(item=>item.honorId==="H004"&&item.scope===month);
  const standingRows=brief.standings.map(r=>`<tr><td><span class="rank ${r.rank===1?"top":""}">${r.rank??"—"}</span></td><td>${escapeHtml(r.player)}</td><td>${r.games}</td><td class="${r.games?scoreClass(r.total):""}">${r.games?fmtScore(r.total):"—"}</td><td>${fmtAvg(r.average)}</td><td>${r.seasonChanges.map(s=>`<span class="monthly-season-change">${escapeHtml(s.season)} · ${escapeHtml(monthlyRankChange(s.before,s.after))}</span>`).join("")||"—"}</td></tr>`).join("");
  const fmtIndex=n=>n==null?"—":Number(n).toFixed(1);
  const rankText=r=>r==null?"暂定":"#"+r;
  const goatRows=brief.goatRows.map(r=>`<tr><td>${escapeHtml(r.player)}</td><td>${fmtIndex(r.startIndex)}</td><td><b>${fmtIndex(r.endIndex)}</b></td><td class="${r.change==null?"":scoreClass(r.change)}">${r.change==null?"—":(r.change>0?"+":"")+r.change.toFixed(1)}</td><td>${escapeHtml(r.startGames===0&&r.endGames===0?"—":r.startRank==null&&r.endRank==null?"暂定":r.endRank==null?rankText(r.startRank)+" → 暂定":monthlyRankChange(r.startRank,r.endRank))}</td></tr>`).join("");
  const events=brief.events.map(e=>`<span><b>${escapeHtml(e.type)}</b> · ${escapeHtml(e.players)} · ${escapeHtml(e.name)} ${escapeHtml(e.value)} <small>${escapeHtml(e.date)} · <button type="button" class="site-evidence-link" data-site-match="${escapeHtml(e.matchId)}">${escapeHtml(e.matchId)}</button></small></span>`).join("");
  holder.innerHTML=`${monthlyHonorPanelHtml(award,month)}
  <div class="monthly-section monthly-brief-section"><div class="monthly-brief-heading"><h4>月度积分榜</h4><small>正式场次 ${brief.matchCount} 场</small></div><div class="table-scroll"><table><thead><tr><th>排名</th><th>牌手</th><th>场次</th><th>积分</th><th>场均</th><th>赛季排名变化</th></tr></thead><tbody>${standingRows}</tbody></table></div></div>
  <div class="monthly-section monthly-brief-section"><div class="monthly-brief-heading"><h4>GOAT 月度变化</h4><small>截至 ${escapeHtml(brief.lastDate)}</small></div><div class="table-scroll"><table><thead><tr><th>牌手</th><th>月初</th><th>月末 / 最新</th><th>指数变化</th><th>历史排名变化</th></tr></thead><tbody>${goatRows}</tbody></table></div><p class="monthly-brief-note">按现行 GOAT 规则，以月初前和月内最后一场正式场次为截点回算；仅纳入截点所属月份及以前已正式确认的月最佳，赛季荣誉按截点牌局重新计算。并非当时保存的指数；不足20场不列正式排名。</p></div>
  <div class="monthly-section monthly-brief-section"><div class="monthly-brief-heading"><h4>月度历史事件</h4><small>${brief.events.length} 项纪录动态</small></div>${events?`<details class="monthly-brief-events" ${brief.events.length<=6?"open":""}><summary>查看本月新创造、打破及追平的纪录</summary><div class="monthly-record-list">${events}</div></details>`:'<p class="muted">本月没有新增、打破或追平的官方纪录。</p>'}</div>`;
}
function renderOverview(){
  const goat=(state.goat||[]).find(row=>row.rank===1)||{};
  const goatChange=Number(goat.indexChange||0),goatMovement=Number(goat.movement||0);
  const compositionNames={performance:"竞技",mvp:"MVP",honors:"荣誉",records:"纪录",stability:"稳定性"};
  const composition=Object.entries(goat.breakdown||{}).map(([key,item])=>{const score=Number(item?.score||0),max=Number(item?.max||0),level=max?Math.max(0,Math.min(100,score/max*100)):0;return `<div class="command-composition-segment"><div><span>${escapeHtml(compositionNames[key]||String(key).toUpperCase())}</span><small>${escapeHtml(item?.label||key)}</small></div><b>${score.toFixed(1)}<small> / ${max.toFixed(0)}</small></b><div class="command-composition-meter" aria-label="${escapeHtml(item?.label||key)} ${score.toFixed(1)} / ${max.toFixed(0)}"><i style="width:${level.toFixed(2)}%"></i></div></div>`;}).join("");
  $("#overviewGoatHero").innerHTML=`<div class="command-goat-identity"><span class="command-goat-kicker">${iconSvg("crown","overview-goat-crown-icon")}<span>${goat.rank===1?"当前 GOAT · 历史 #1":"暂无正式 GOAT 排名"}${goatMovement?` · ${goatMovement>0?"↑":"↓"}${Math.abs(goatMovement)}`:""}</span></span><h3>${escapeHtml(goat.player||"—")}</h3><p>${escapeHtml(goat.evaluation?.label||"历史观察中")}</p></div><div class="command-goat-index" tabindex="0"><span>GOAT 指数</span><strong>${goat.rank===1?Number(goat.goatIndex).toFixed(1):"—"}</strong><b class="${goatChange>0?"score-pos":goatChange<0?"score-neg":""}">${goatChange>0?"+":""}${goatChange.toFixed(1)} <small>本期变化</small></b></div><div class="command-goat-composition"><div class="command-composition-head"><span>GOAT 构成</span><small>百分制</small></div><div class="command-composition-rail">${composition}</div></div><p class="command-goat-copy">${escapeHtml(goat.evaluation?.summary||"暂无GOAT综合评价。")}</p>`;
  renderGoatRows("#goatRanking");
  renderOverviewSeasonHonors();renderMonthlyReport();
}
$("#monthlyReportMonth")?.addEventListener("change",e=>{
  const target=$("#monthlyReport");
  transitionReportContent({
    target,
    update:()=>{monthlyReportMonthTouched=true;monthlyReportMonth=e.target.value;renderMonthlyReport();},
    onUpdated:()=>animateNumbers(target)
  });
});

function movementText(r){return r.movement>0?`+${r.movement}`:r.movement<0?`-${Math.abs(r.movement)}`:"—";}
function statusTrendMarkup(value,key){
  const numeric=Number(value||0),direction=numeric>0?"up":numeric<0?"down":"neutral";
  if(direction==="neutral")return "—";
  const icon=iconSvg(direction==="up"?"trend-up":"trend-down","status-trend-icon");
  return `<span class="status-trend-value" data-icon-key="${escapeHtml(key)}" data-icon-state="${direction}">${icon}<span>${numeric>0?`+${numeric}`:numeric<0?`-${Math.abs(numeric)}`:"0"}</span></span>`;
}
function statusStateLabel(label){
  const text=String(label||"").replace(/^[^A-Za-z0-9\u4e00-\u9fff]+/,"").trim();
  const rules=[
    [/样本不足/,"clock","is-muted"],
    [/MVP状态/,"crown","is-mvp"],
    [/连续正分/,"target","is-positive"],
    [/强势上升|回暖中/,"trend-up","is-up"],
    [/高开低走|状态下滑/,"trend-down","is-down"],
    [/爆发模式/,"zap","is-volatile"],
    [/表现起伏/,"activity","is-volatile"],
    [/炙手可热|手感火热/,"flame","is-hot"],
    [/状态稳定/,"shield","is-stable"],
    [/状态平平/,"minus-circle","is-neutral"],
    [/状态低迷/,"cloud-rain","is-down"],
    [/深陷低谷/,"snowflake","is-down"]
  ];
  const match=rules.find(([pattern])=>pattern.test(text))||[null,"activity","is-neutral"];
  return {text,icon:iconSvg(match[1],"status-state-icon " + match[2])};
}

function renderStatus(){
  const center=state.statusCenter||{rankings:[],storylines:[],methodology:"",gameRecap:null},rows=center.rankings||[];
  const hot=rows[0],cold=rows.at(-1),up=fastestStatusRise(rows);
  const volatile=[...rows].sort((a,b)=>(b.recentStd||0)-(a.recentStd||0))[0];
  const relative=[...rows].sort((a,b)=>Math.abs(b.vsSeason||0)-Math.abs(a.vsSeason||0))[0];
  const recentMvp=[...rows].map(r=>({row:r,count:(r.recent||[]).filter(x=>x.isMvp).length})).sort((a,b)=>b.count-a.count||(b.row.powerIndex||0)-(a.row.powerIndex||0))[0];
  const observations=[
    volatile?{number:"01",title:"近期波动最大",player:volatile.player,detail:`波动指数 ${Number(volatile.recentStd||0).toFixed(1)}`}:null,
    relative?{number:"02",title:"偏离赛季均值最大",player:relative.player,detail:`${relative.vsSeason>=0?"+":""}${Number(relative.vsSeason||0).toFixed(1)}`}:null,
    recentMvp?.count?{number:"03",title:"近期MVP最集中",player:recentMvp.row.player,detail:`${recentMvp.count} 次MVP`}:null
  ].filter(Boolean).slice(0,3);
  const signals=[
    {key:"hot",eyebrow:"当前状态",label:"当前最火热",player:hot?.player||"—",value:hot?.powerIndex??"—",meta:hot?"状态指数":"暂无"},
    {key:"cold",eyebrow:"低迷状态",label:"当前最低迷",player:cold?.player||"—",value:cold?.powerIndex??"—",meta:cold?"状态指数":"暂无"},
    {key:"rise",eyebrow:"上升最快",label:"上升最快",player:up?.player||"暂无上升",value:up?movementText(up):"—",meta:up?`指数 ${up.indexChange>=0?"+":""}${up.indexChange}`:"本轮无排名上升"}
  ];
  $("#statusKpis").innerHTML=signals.map(signal=>`<div class="status-signal-cell is-${signal.key}"><div class="status-signal-label"><span>${signal.eyebrow}</span><small>${signal.label}</small></div><div class="status-signal-value"><strong>${escapeHtml(signal.player)}</strong><b>${escapeHtml(signal.value)}</b></div><p>${escapeHtml(signal.meta)}</p></div>`).join("");
  $("#powerRanking").innerHTML=rows.map(r=>{
    const railWidth=Math.max(0,Math.min(100,Number(r.powerIndex)||0));
    const recent=(r.recent||[]).map(item=>{
      const rawMatchId=String(item.matchId||"—"),matchNumber=rawMatchId.replace(/^MOAP/i,"")||rawMatchId;
      const shortNumber=matchNumber.replace(/^0+(?=\d)/,"")||matchNumber;
      const fullLabel=`${rawMatchId} · ${item.date||"日期未知"}${item.isMvp?" · MVP":""}`;
      return `<span class="status-recent-node ${item.score>0?"is-positive":item.score<0?"is-negative":"is-neutral"}" title="${escapeHtml(fullLabel)}" aria-label="${escapeHtml(fullLabel)}"><small class="status-match-id" data-mobile-id="#${escapeHtml(shortNumber)}">#${escapeHtml(matchNumber)}</small><b>${fmtScore(item.score)}</b></span>`;
    }).join("");
    const stateLabel=statusStateLabel(r.label),statusSummary=[stateLabel.text,r.report?.headline,r.archetype].filter(Boolean).join(" · ");
    const seasonLabel=r.seasonPerformance?.season||latestActualSeason();
    const movementValue=movementText(r),indexChange=Number(r.indexChange||0);
    return `<button type="button" class="status-ranking-row ${r.rank===1?"is-leader":""}" data-status-player="${r.playerId}" aria-label="查看${escapeHtml(r.player)}个人中心"><span class="status-rank-number">${String(r.rank).padStart(2,"0")}</span><div class="status-player-profile"><div class="status-player-primary"><strong>${escapeHtml(r.player)}</strong><span class="status-view-cue">查看牌手 →</span></div><div class="status-state-summary">${stateLabel.icon}<span class="status-state-copy">${escapeHtml(statusSummary||"暂无状态描述")}</span></div><div class="status-rating-pair"><span><small>${escapeHtml(seasonLabel)} OVR</small><b>${r.seasonPerformance?.rating??"—"}${r.seasonPerformance?.provisional?" · 暂定":""}</b></span><span><small>生涯 OVR</small><b>${r.career?.overallRating??"—"}${r.career?.provisional?" · 暂定":""}</b></span></div></div><div class="status-recent-form"><div class="status-recent-head"><span>最近5场得分</span><small>旧 → 新</small><strong class="status-recent-total-mobile">近5场合计 ${fmtScore(r.recentTotal)}</strong></div><div class="status-recent-strip" aria-label="${escapeHtml(r.player)}最近${(r.recent||[]).length}场">${recent||'<small>暂无近期牌局</small>'}</div></div><div class="status-change-panel"><div><span>较上一轮排名</span><b class="${r.movement>0?"score-pos":r.movement<0?"score-neg":""}">${statusTrendMarkup(r.movement,`${r.playerId}-movement`)}</b></div><div><span>较上一轮指数</span><b class="${indexChange>0?"score-pos":indexChange<0?"score-neg":""}">${statusTrendMarkup(indexChange,`${r.playerId}-index`)}</b></div></div><div class="status-rank-index"><small>状态指数</small><b data-animate-number data-animation-key="status-index-${r.playerId}">${r.powerIndex}</b><span class="status-recent-total">近5场合计 ${fmtScore(r.recentTotal)}</span></div><div class="status-index-rail" aria-hidden="true"><i style="width:${railWidth}%"></i></div></button>`;
  }).join("");
  if(renderedViews.has("status"))animateStatusTrendChanges($("#powerRanking"));
  $("#statusStorylines").innerHTML=observations.length?observations.map(x=>`<article class="status-observation-item"><span>${x.number}</span><div><h4>${escapeHtml(x.title)}</h4><p>${escapeHtml(x.player)} · <b>${escapeHtml(x.detail)}</b></p></div></article>`).join(""):`<div class="empty">暂无足够的近期牌局数据。</div>`;
  const weights=[["近期加权净分",35],["正分率",20],["MVP",15],["近期爆发表现",10],["走势",10],["相对赛季表现",10]];
  $("#statusMethodology").innerHTML=`<p>状态指数只衡量最近5场的即时表现与走势，与赛季 OVR、生涯 OVR、GOAT及荣誉互不影响。</p><div class="status-method-list">${weights.map(([label,value])=>`<div class="status-method-row"><span>${label}</span><b>${value}%</b><i aria-hidden="true"><em style="width:${value}%"></em></i></div>`).join("")}</div>`;
}

document.addEventListener("click",e=>{const b=e.target.closest("[data-status-player]");if(!b)return;currentPlayer=b.dataset.statusPlayer;syncPlayerSelectors();showView("player",{forceRender:true});});

function formatRecordValue(record,value=record?.value){
  if(value==null||!Number.isFinite(Number(value)))return "—";
  const number=Number(value),unit=record?.unit||"";const prefix=record?.forcePlus&&number>0?"+":"";
  if(unit==="分/场")return `${prefix}${number.toFixed(2)} 分/场`;if(unit==="%")return `${(number*100).toFixed(2)}%`;return `${prefix}${number.toFixed(Number.isInteger(number)?0:2)}${unit?` ${unit}`:""}`;
}
document.addEventListener("click",e=>{const match=e.target.closest("[data-site-match]");if(match){e.preventDefault();openMatchModal(match.dataset.siteMatch);}});
function recordHolderText(record){return record?.holderNames?.length?record.holderNames.join(" / "):"暂无纪录";}
function recordCurrentHolders(record){return (record?.ranking||[]).filter(row=>row.rank===1);}
function recordFirstHolder(record){return [...recordCurrentHolders(record)].sort((a,b)=>String(a.createdAt||"9999").localeCompare(String(b.createdAt||"9999"))||String(a.playerId).localeCompare(String(b.playerId)))[0]||null;}
function recordLatestCoHolder(record,first){return [...recordCurrentHolders(record)].filter(row=>!first||row.playerId!==first.playerId).sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||""))||String(a.playerId).localeCompare(String(b.playerId)))[0]||null;}
function dataMetricLabel(metric){return ({points:"累计积分",average:"场均积分",mvpStars:"MVP星数",nonNegativeRate:"正分率",mvp:"MVP",positive:"正分",negative:"负分",soloWin:"独赢",soloLoss:"独输",explosion:"爆发",explosionTier:"爆发档位"})[metric]||"积分";}
function groupedRankingFields(r,group,sort,season){
  const points=(label,n)=>[label,n==null?"—":fmtScore(n),n==null?"":scoreClass(n)];
  const average=(label,n)=>[label,fmtAvg(n),n==null?"":scoreClass(n)];
  let fields,primary;
  if(group==="points"){
    fields=[points("累计积分",r.total),average("场均积分",r.average),["有效场次",r.games],points("最高累计积分",r.cumulativeHigh),points("最低累计积分",r.cumulativeLow),["累计距上一名",r.gap==null?"—":fmtScore(r.gap)],["场均距榜首",fmtAvg(r.gapToLeader)]];
    if(season!=="all"){
      const change=r.previousRank==null?null:r.previousRank-r.pointsRank;
      fields.push(["累计排名较上一轮",!r.hasRoundComparison?"—":change==null?"新入榜":change===0?"—":(change>0?"↑":"↓")+Math.abs(change)]);
    }
    primary=sort==="average"?"场均积分":"累计积分";
  }else{
    const prefix={mvp:"MVP",positive:"正分",negative:"负分",soloWin:"独赢",soloLoss:"独输",explosion:"爆发"}[group];
    const x=r[group];
    fields=[[prefix+"次数",x.count],[prefix+"率",fmtPct(x.rate)],["有效场次",r.games],points(prefix+"积分",x.points),average(prefix+"场均",x.count?x.average:null)];
    if(group==="mvp")fields.unshift(["MVP星数",r.totalStars+"星"]);
    if(group==="mvp")fields.push(...["one","two","three","four","five"].map((k,i)=>[["一","二","三","四","五"][i]+"星MVP",r[k+"Star"]||0]));
    if(group==="explosion")fields.push(...[50,60,70,80,90,100].map(n=>[n===100?"100+分":n+"–"+(n+9)+"分",r.explosionBins?.["over"+n]||0]));
    primary=sort==="stars"?"MVP星数":prefix+(sort==="rate"?"率":"次数");
  }
  return [fields.find(f=>f[0]===primary),...fields.filter(f=>f[0]!==primary)];
}
function dataLeaderboardMobileHtml(rows,group,sort,season){
  if(!rows.length)return '<div class="records-mobile-empty empty">当前筛选范围暂无数据。</div>';
  return rows.map(r=>{
    const fields=groupedRankingFields(r,group,sort,season),rank=r.rank==null?"—":String(r.rank).padStart(2,"0");
    const split=group==="explosion"?fields.length-6:group==="mvp"?fields.length-5:fields.length;
    const extras=fields.slice(split);
    return `<article class="records-mobile-data-row ${r.rank===1?"is-leader":""}"><header><span>${rank}</span><strong>${escapeHtml(r.player)}</strong><b class="${fields[0][2]||""}">${escapeHtml(fields[0][1])}</b></header><div class="records-mobile-data-meta">${fields.slice(1,split).map(([label,value,cls=""])=>`<span>${label} <b class="${cls}">${escapeHtml(value)}</b></span>`).join("")}</div>${extras.length?`<div class="records-mobile-tier-grid grouped-ranking-breakdown">${extras.map(([label,value])=>`<span><small>${label}</small><b>${escapeHtml(value)}</b></span>`).join("")}</div>`:""}</article>`;
  }).join("");
}
function sharedGroupedRankingRows(season,type,format,group,sort){
  return groupedLeaderboardCache.get(state,JSON.stringify([season,type,format,group,sort]),()=>buildGroupedDataLeaderboard(state.players||[],filterMatchesByFormat(state.matches||[],format),{season,type,group,sort}));
}
function renderDataLeaderboard(){
  const seasonSel=$("#dataSeasonFilter"),typeSel=$("#dataMatchTypeFilter"),formatSel=$("#dataFormatFilter"),metricSel=$("#dataMetricFilter"),sortSel=$("#dataSortFilter");
  if(!seasonSel||!sortSel)return;
  dataSeason=seasonSel.value||dataSeason;dataMatchType=typeSel.value||dataMatchType;dataFormat=formatSel.value||dataFormat;
  const next=metricSel.value||"points";
  if(next!==dataMetric){dataMetric=next;dataSort=recordRankingSort(next);}
  dataSort=recordRankingSort(dataMetric,dataSort);
  const options=RECORD_RANKING_GROUPS[dataMetric]||RECORD_RANKING_GROUPS.points;
  const optionHtml=options.map(([id,label])=>`<option value="${id}">${label}</option>`).join("");
  if(sortSel.dataset.rankingGroup!==dataMetric){sortSel.innerHTML=optionHtml;sortSel.dataset.rankingGroup=dataMetric;}
  sortSel.value=dataSort;
  const rows=sharedGroupedRankingRows(dataSeason,dataMatchType,dataFormat,dataMetric,dataSort);
  const head=$("#dataLeaderboardHead"),body=$("#dataLeaderboardBody"),stage=head?.closest(".record-data-leaderboard");
  if(stage){stage.dataset.metric="grouped";stage.dataset.category=dataMetric;}
  const note=$("#dataLeaderboardMetricNote");
  if(note)note.textContent=dataMetric==="mvp"&&dataSort==="stars"?"按H003同星决胜规则排序；未获得MVP的牌手展示零星，不列名次。":dataMetric==="points"?"累计积分或场均积分相同并列；积分差距和上一轮变化注明各自口径。":dataMetric==="explosion"?"单场积分≥50计为爆发；档位互斥，不重复累计。":dataMetric==="positive"?"0分计入正分；按所选次数或比率排序。":dataSort==="rate"?"比率相同并列，分母为当前筛选范围内的有效参赛场次。":"按现有次数排名规则排序。";
  const emptyMetric={count:0,rate:0,points:0,average:0};
  const sample=rows[0]||{total:0,games:0,average:0,cumulativeHigh:null,cumulativeLow:null,totalStars:0,[dataMetric]:emptyMetric};
  const fields=groupedRankingFields(sample,dataMetric,dataSort,dataSeason);
  head.innerHTML='<tr><th>排名</th><th>牌手</th>'+fields.map(([label],i)=>`<th class="${i===0?"unified-rank-primary":""}">${label}${i===0?" ↓":""}</th>`).join("")+'</tr>';
  body.innerHTML=rows.map(r=>`<tr><td><span class="rank ${r.rank===1?"top":""}">${r.rank==null?"—":String(r.rank).padStart(2,"0")}</span></td><td><strong>${escapeHtml(r.player)}</strong></td>${groupedRankingFields(r,dataMetric,dataSort,dataSeason).map(([label,value,cls=""],i)=>`<td class="${cls} ${i===0?"unified-rank-primary":""}">${escapeHtml(value)}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${fields.length+2}" class="empty">当前筛选范围暂无数据。</td></tr>`;
  const mobile=$("#dataLeaderboardMobile");if(mobile)mobile.innerHTML=dataLeaderboardMobileHtml(rows,dataMetric,dataSort,dataSeason);
  syncPremiumDropdowns();
}
function recordLedgerMobileHtml(records){
  if(!records.length)return '<div class="records-mobile-empty empty">暂无纪录。</div>';
  return records.map(record=>`<button type="button" class="records-mobile-record" data-record-id="${escapeHtml(record.id)}" aria-label="查看${escapeHtml(record.name)}纪录"><span class="records-mobile-record-title"><strong>${escapeHtml(record.name)}</strong><small>${escapeHtml(recordHolderText(record))}</small></span><b class="records-mobile-record-value ${record.value!=null&&Number(record.value)<0?"score-neg":"score-pos"}">${escapeHtml(record.displayValue||formatRecordValue(record))}</b><time>${escapeHtml(record.createdAt||"—")}</time><span class="records-mobile-record-action">查看纪录 →</span><small class="records-mobile-record-rule">${escapeHtml(record.rule)}</small></button>`).join("");
}
function activeRecordCenter(){
  if(recordFormat==="all")return state.recordCenter||buildExtendedRecordCenter(state.players||[],state.matches||[],state.recordMatchups??state.matchups??[]);
  return recordFormatCache.get(state,recordFormat,()=>buildExtendedRecordCenter(state.players||[],filterMatchesByFormat(state.matches||[],recordFormat),state.recordMatchups??state.matchups??[]));
}
function renderRecords({includeLeaderboard=true}={}){
  const sectionSel=$("#recordSectionFilter"),seasonSel=$("#recordSeasonFilter"),typeSel=$("#recordTypeFilter"),formatSel=$("#recordFormatFilter");
  if(sectionSel){recordSection=sectionSel.value||recordSection;sectionSel.value=recordSection;}
  if(seasonSel){recordSeason=seasonSel.value||recordSeason;seasonSel.value=recordSeason;}
  if(typeSel){recordType=typeSel.value||recordType;typeSel.value=recordType;}
  if(formatSel){recordFormat=formatSel.value||recordFormat;formatSel.value=recordFormat;}
  const center=activeRecordCenter();
  const calculatedRecords=center.views?.[recordSeason]?.[recordType]?.[recordSection]||[];
  const keyword=($("#recordQuery")?.value||"").trim().toLowerCase(),holder=$("#recordHolderFilter")?.value||"all";
  const records=(calculatedRecords.some(record=>record.value!=null)?calculatedRecords:[]).filter(record=>(holder==="all"||(record.holderNames||[]).includes(holder))&&(!keyword||[record.name,record.rule,recordHolderText(record)].join(" ").toLowerCase().includes(keyword)));
  const resultCount=$("#recordResultCount"),methodNote=$("#recordMethodNote");
  if(resultCount)resultCount.innerHTML=`<span>查询结果</span><strong>${records.length} 项纪录</strong>`;
  if(methodNote)methodNote.textContent=String(center.methodology||"").replaceAll("单场记录","单场纪录").replaceAll("连续记录","连续纪录").replaceAll("连续参赛记录","连续参赛纪录");
  $("#recordTableHead").innerHTML='<tr><th>纪录名称</th><th>保持者</th><th>纪录</th><th>创造时间</th><th></th></tr>';
  $("#recordTableBody").innerHTML=records.map(record=>`<tr class="record-row" data-record-id="${escapeHtml(record.id)}"><td><strong>${escapeHtml(record.name)}</strong><small>${escapeHtml(record.rule)}</small></td><td>${escapeHtml(recordHolderText(record))}</td><td><b class="${record.value!=null&&Number(record.value)<0?"score-neg":"score-pos"}">${escapeHtml(record.displayValue||formatRecordValue(record))}</b></td><td>${escapeHtml(record.createdAt||"—")}</td><td><button type="button" class="record-detail-btn" data-record-id="${escapeHtml(record.id)}">查看纪录 →</button></td></tr>`).join("")||'<tr><td colspan="5" class="empty">暂无纪录。</td></tr>';
  const mobile=$("#recordLedgerMobile");if(mobile)mobile.innerHTML=recordLedgerMobileHtml(records);
  if(includeLeaderboard)renderDataLeaderboard();
}
function currentRecordById(recordId){return activeRecordCenter()?.views?.[recordSeason]?.[recordType]?.[recordSection]?.find(record=>record.id===recordId)||null;}
function ensureRecordModal(){if($("#recordModalBackdrop"))return;document.body.insertAdjacentHTML("beforeend",`<div class="record-modal-backdrop" id="recordModalBackdrop" hidden><section class="record-modal" role="dialog" aria-modal="true" aria-labelledby="recordModalTitle"><button type="button" class="record-modal-close" id="recordModalClose" aria-label="关闭">×</button><div id="recordModalBody"></div></section></div>`);$("#recordModalBackdrop").addEventListener("mousedown",event=>{if(event.target.id==="recordModalBackdrop")closeRecordModal();});$("#recordModalClose").addEventListener("click",closeRecordModal);}
function closeRecordModal(){
  const modal=$("#recordModalBackdrop");if(!modal||modal.hidden)return;
  animateRecordDetails(modal,{open:false,onComplete:()=>{modal.hidden=true;document.body.classList.remove("modal-open");}});
}
function recordRankingNote(row){const parts=[];if(row.season)parts.push(row.season);if(row.length)parts.push(`连续${row.length}场`);if(row.startDate&&row.endDate)parts.push(`${row.startDate} 至 ${row.endDate}`);if(row.matchId)parts.push(row.matchId);if(row.opponent)parts.push("对位 "+row.opponent);return parts.join(" · ");}
function renderRecordEvidence(evidence){if(!evidence?.length)return '<div class="empty">暂无可展示的场次明细。</div>';let cumulative=0,currentPlayer="";return evidence.map(item=>{if(item.player!==currentPlayer){currentPlayer=item.player||"";cumulative=0;}cumulative+=Number(item.score||0);if(item.recordDirection){const cells=(item.directionCells||[]).map(cell=>`${escapeHtml(cell.opponent)} ${fmtScore(cell.points)}`).join(" / ");return `<article><div><strong>${escapeHtml(item.player||"")} · ${escapeHtml(item.matchId||"")} · ${escapeHtml(item.date||"")}</strong><span>${escapeHtml(matchTypeLabel(item.matchType||""))} · ${escapeHtml(item.venue||"未填写场地")}${item.recordOpponent?` · 对位 ${escapeHtml(item.recordOpponent)}`:""}</span><span>${cells}</span></div><div><b>${escapeHtml(String(item.recordValue))} 分</b><small>本场净积分 ${fmtScore(item.score)}</small></div></article>`;}const margin=item.dominanceMargin!=null?` · 领先均分 ${Number(item.dominanceMargin)>=0?"+":""}${Number(item.dominanceMargin).toFixed(2)}`:"";const player=item.player?`${escapeHtml(item.player)} · `:"";return `<article><div><strong>${player}${escapeHtml(item.season||"")} 第${escapeHtml(item.round??"—")}场 · ${escapeHtml(item.date||"—")}</strong><span>${escapeHtml(item.matchType||"—")} · ${escapeHtml(item.venue||"未填写场地")}${escapeHtml(margin)}</span></div><div><b class="${scoreClass(item.score)}">${fmtScore(item.score)}</b><small>阶段累计 ${fmtScore(cumulative)}</small></div></article>`;}).join("");}
function openRecordModal(recordId){
  const record=currentRecordById(recordId);if(!record)return;ensureRecordModal();const topFive=(record.ranking||[]).filter(row=>Number(row.rank)<=5);const ranking=topFive.map(row=>`<div class="record-ranking-row ${row.rank===1?"is-holder":""}"><span>#${row.rank}</span><div><strong>${escapeHtml(row.player)}</strong><small>${escapeHtml(recordRankingNote(row))}</small></div><b>${escapeHtml(formatRecordValue(record,row.value))}</b><time>${escapeHtml(row.createdAt||"—")}</time></div>`).join("")||'<div class="empty">暂无历史排名。</div>';
  const holders=recordCurrentHolders(record),first=recordFirstHolder(record),latest=recordLatestCoHolder(record,first);const typeName=recordType==="all"?"全部场次":recordType==="four"?"四人场":"五人轮换场",seasonName=recordSeason==="all"?"全部赛季":recordSeason,recentTie=latest?`${latest.player} · ${latest.createdAt}`:"暂无后来追平";
  const infoGrid=`<div><span>保持者</span><b>${escapeHtml(recordHolderText(record))}</b></div><div class="is-current-record"><span>当前纪录</span><b class="${record.value!=null&&Number(record.value)<0?"score-neg":"score-pos"}">${escapeHtml(record.displayValue)}</b></div><div><span>首次创造</span><b>${escapeHtml(first?`${first.player} · ${first.createdAt}`:"—")}</b></div><div><span>最近追平</span><b>${escapeHtml(recentTie)}</b></div>`;
  const evidence=(record.evidence||[]).length?record.evidence:holders.flatMap(item=>item.evidence||[]);
  $("#recordModalBody").innerHTML=`<header class="record-modal-header"><span class="record-dossier-kicker">MOAP 纪录</span><p>${escapeHtml(seasonName)} · ${escapeHtml(typeName)} · ${recordSection==="single"?"单场纪录":"连续纪录"}</p><h2 id="recordModalTitle">${escapeHtml(record.name)}</h2><strong>${escapeHtml(recordHolderText(record))} · ${escapeHtml(record.displayValue)}</strong></header><section class="record-modal-section record-dossier-info"><span class="record-dossier-label">证据概览</span><h3>纪录信息</h3><p>${escapeHtml(record.rule)}</p><div class="record-info-grid">${infoGrid}</div></section><section class="record-modal-section"><span class="record-dossier-label">排名</span><h3>历史排名 · 前5名</h3><div class="record-ranking-list">${ranking}</div></section><section class="record-modal-section"><span class="record-dossier-label">纪录依据</span><h3>纪录过程</h3><div class="record-evidence-list">${renderRecordEvidence(evidence)}</div></section><footer class="record-modal-footer">纪录由MOAP牌局数据实时计算 · 并列第5名完整保留 · 允许并列保持</footer>`;
  const modal=$("#recordModalBackdrop");modal.hidden=false;document.body.classList.add("modal-open");animateRecordDetails(modal,{open:true});animateNumbers(modal);
}
function refreshRecordResults(updateState){
  const root=$('.view[data-view="records"]');
  transitionRecordContent({
    targets:[$("#recordResultCount"),root?.querySelector(".records-desktop-ledger"),$("#recordLedgerMobile")].filter(Boolean),
    update:()=>{updateState();renderRecords({includeLeaderboard:false});},
    onUpdated:()=>animateNumbers(root)
  });
}
function refreshDataLeaderboard(updateState){
  const root=$('.view[data-view="records"]');
  transitionRecordContent({
    targets:[root?.querySelector(".records-desktop-ranking"),$("#dataLeaderboardMobile")].filter(Boolean),
    update:()=>{updateState();renderDataLeaderboard();},
    onUpdated:()=>animateNumbers(root?.querySelector(".record-data-leaderboard"))
  });
}
document.addEventListener("click",event=>{const detailButton=event.target.closest("[data-record-id]");if(detailButton&&currentView==="records"){openRecordModal(detailButton.dataset.recordId);return;}});
$("#recordSectionFilter")?.addEventListener("change",e=>refreshRecordResults(()=>{recordSection=e.target.value;}));
$("#recordSeasonFilter")?.addEventListener("change",e=>refreshRecordResults(()=>{recordSeason=e.target.value;}));
$("#recordTypeFilter")?.addEventListener("change",e=>refreshRecordResults(()=>{recordType=e.target.value;}));
$("#recordFormatFilter")?.addEventListener("change",e=>refreshRecordResults(()=>{recordFormat=e.target.value;}));
$("#recordHolderFilter")?.addEventListener("change",()=>renderRecords({includeLeaderboard:false}));
$("#recordQuery")?.addEventListener("input",()=>renderRecords({includeLeaderboard:false}));
$("#dataSeasonFilter")?.addEventListener("change",e=>refreshDataLeaderboard(()=>{dataSeason=e.target.value;}));
$("#dataMatchTypeFilter")?.addEventListener("change",e=>refreshDataLeaderboard(()=>{dataMatchType=e.target.value;}));
$("#dataFormatFilter")?.addEventListener("change",e=>refreshDataLeaderboard(()=>{dataFormat=e.target.value;}));
$("#dataMetricFilter")?.addEventListener("change",e=>refreshDataLeaderboard(()=>{dataMetric=e.target.value;dataSort=recordRankingSort(dataMetric);}));
$("#dataSortFilter")?.addEventListener("change",e=>refreshDataLeaderboard(()=>{dataSort=recordRankingSort(dataMetric,e.target.value);}));

function renderMatchPlayerOptions(){
  const holder=$("#matchPlayerOptions");if(!holder)return;
  const valid=new Set((state.players||[]).map(p=>p.playerId));
  [...selectedMatchPlayers].forEach(id=>{if(!valid.has(id))selectedMatchPlayers.delete(id);});
  holder.innerHTML=(state.players||[]).map(p=>`<label class="match-player-option" role="option" aria-selected="${selectedMatchPlayers.has(p.playerId)}"><input type="checkbox" data-match-player="${escapeHtml(p.playerId)}" aria-label="${escapeHtml(p.name)}" ${selectedMatchPlayers.has(p.playerId)?"checked":""}><span class="moap-checkbox" aria-hidden="true"></span><span class="match-player-option-name">${escapeHtml(p.name)}</span></label>`).join("");
  updateMatchPlayerTrigger();
  syncMatchPlayerOptionAccessibility();
}
function updateMatchPlayerTrigger(){
  const button=$("#matchPlayerTrigger");if(!button)return;
  const names=(state.players||[]).filter(p=>selectedMatchPlayers.has(p.playerId)).map(p=>p.name);
  button.textContent=!names.length?"全部牌手":names.length===1?names[0]:names.length===2?names.join("、"):`已选择${names.length}名牌手`;
  button.title=names.length?names.join("、"):"不限制牌手";
  const count=$("#matchPlayerCount");if(count)count.textContent=`已选择${names.length}人`;
}
function populateSelects(){
  const opts=state.players.map(p=>`<option value="${p.playerId}">${p.name}</option>`).join("");
  $("#playerSelect").innerHTML=opts;
  const rivalSeasonSelect=$("#rivalSeasonFilter");if(rivalSeasonSelect){const options=scoredSeasonIds(state.matches||[]);rivalSeasonSelect.innerHTML='<option value="all">全部赛季</option>'+options.map(season=>`<option value="${escapeHtml(season)}">${escapeHtml(season)}</option>`).join("");if(!options.includes(rivalSeason))rivalSeason="all";rivalSeasonSelect.value=rivalSeason;}
  const holder=$("#recordHolderFilter");if(holder){const prior=holder.value;holder.innerHTML='<option value="all">全部牌手</option>'+(state.players||[]).map(p=>`<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`).join("");holder.value=[...holder.options].some(o=>o.value===prior)?prior:"all";}

  renderMatchPlayerOptions();
  const seasons=(state.seasons||[]).map(s=>s.id);
  const querySeasons = scoredSeasonIds(state.matches);
  $("#dataSeasonFilter").innerHTML = '<option value="all">全部赛季</option>' + querySeasons.map(season =>
    `<option value="${escapeHtml(season)}">${escapeHtml(season)}</option>`).join("");
  if(!querySeasons.includes(dataSeason)) dataSeason = "all";
  $("#dataSeasonFilter").value = dataSeason;
  const matchSeason=$("#matchSeason"),selectedMatchSeason=matchSeason.value;
  matchSeason.innerHTML='<option value="all">全部赛季</option>'+seasons.map(s=>`<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
  matchSeason.value=seasons.includes(selectedMatchSeason)?selectedMatchSeason:"all";
  const currentSeason=latestActualSeason();
  $("#entrySeason").innerHTML=(state.seasons||[]).map(s=>`<option value="${s.id}" ${s.id===currentSeason?"selected":""}>${s.id}${s.id===currentSeason?"（进行中）":""}</option>`).join("");
  if(!state.players.some(p=>p.playerId===currentPlayer)) currentPlayer=state.players[0]?.playerId||"P001";
  $("#playerSelect").value=currentPlayer;
  syncPremiumDropdowns();
}

function syncPlayerSelectors(){
  $("#playerSelect").value=currentPlayer;
  syncPremiumDropdowns();
}

function playerCareer(pid){
  return currentLeaderboard().find(x=>x.playerId===pid);
}
function playerTimeline(pid){
  const arr=[];
  let cum=0;
  state.matches.forEach(m=>{
    const r=m.results.find(x=>x.playerId===pid && !x.isAbsent && x.score!=null);
    if(r){cum+=Number(r.score);arr.push({matchId:m.matchId,season:m.season,round:m.round,date:m.date,matchType:m.matchType,venue:m.venue,score:Number(r.score),isMvp:r.isMvp,cumulative:cum});}
  });
  return arr;
}
function drawTrend(pid){
  const svg=$("#trendChart"),arr=playerTimeline(pid);
  svg?.classList.remove("trend-ambient-ready");
  const wrap=svg?.closest?.(".trend-wrap");
  if(wrap&&!wrap.querySelector(".trend-tooltip")){
    wrap.insertAdjacentHTML("beforeend",'<div class="trend-tooltip" role="tooltip" aria-hidden="true"><strong data-trend-title></strong><span data-trend-date></span><span data-trend-mvp hidden>MVP</span><span data-trend-score></span><span data-trend-total></span></div>');
  }
  if(!arr.length){svg.innerHTML="";return}
  const W=760,H=250,pad={l:42,r:18,t:18,b:30};
  const vals=arr.map(x=>x.cumulative),min=Math.min(0,...vals),max=Math.max(0,...vals),range=(max-min)||1;
  const x=i=>pad.l+(W-pad.l-pad.r)*(i/(arr.length-1||1));
  const y=v=>pad.t+(H-pad.t-pad.b)*(1-(v-min)/range);
  const pts=arr.map((d,i)=>`${x(i)},${y(d.cumulative)}`).join(" ");
  const area=`${x(0)},${y(0)} ${pts} ${x(arr.length-1)},${y(0)}`;
  const grid=[0,.25,.5,.75,1].map(t=>{const v=min+range*t;return `<line class="axis" x1="${pad.l}" y1="${y(v)}" x2="${W-pad.r}" y2="${y(v)}"/><text class="chart-label" x="3" y="${y(v)+3}">${Math.round(v)}</text>`}).join("");
  const dots=arr.map((d,i)=>`<circle class="trend-dot" cx="${x(i)}" cy="${y(d.cumulative)}" r="3.2" data-season="${escapeHtml(d.season||"")}" data-round="${escapeHtml(String(d.round??""))}" data-date="${escapeHtml(d.date||"")}" data-mvp="${d.isMvp?"true":"false"}" data-score="${escapeHtml(fmtScore(d.score))}" data-score-value="${Number(d.score)}" data-cumulative="${escapeHtml(fmtScore(d.cumulative))}"><title>${escapeHtml([d.season,d.round?`第${d.round}场`:"",d.date,d.isMvp?"MVP":"",fmtScore(d.score),`累计 ${fmtScore(d.cumulative)}`].filter(Boolean).join(" · "))}</title></circle>`).join("");
  svg.innerHTML=`<defs><linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#d7b25b" stop-opacity=".24"/><stop offset="100%" stop-color="#d7b25b" stop-opacity="0"/></linearGradient><clipPath id="trendAreaClip"><rect class="trend-area-reveal" x="${pad.l}" y="${pad.t}" width="${W-pad.l-pad.r}" height="${H-pad.t-pad.b}"/></clipPath></defs>${grid}<polygon class="trend-area" clip-path="url(#trendAreaClip)" points="${area}"/><polyline class="trend-line" points="${pts}"/><polyline class="trend-line-ambient" pathLength="100" points="${pts}" aria-hidden="true"/><line class="trend-guide" x1="${x(arr.length-1)}" y1="${pad.t}" x2="${x(arr.length-1)}" y2="${H-pad.b}"/>${dots}<text class="chart-label" x="${pad.l}" y="${H-7}">${arr[0].season} · 第1场</text><text class="chart-label" text-anchor="end" x="${W-pad.r}" y="${H-7}">${arr[arr.length-1].season} · 第${arr[arr.length-1].round}场</text>`;
  $("#chartCaption").textContent=`${arr.length}场 · 当前累计 ${fmtScore(arr[arr.length-1].cumulative)}`;
}
function playerSeasonFields(row,group,sort,scope){
  const fields=groupedRankingFields(row,group,sort,scope);
  if(group==="points")fields.push(["单场最高积分",row.best==null?"—":fmtScore(row.best),row.best==null?"":scoreClass(row.best)],["单场最低积分",row.worst==null?"—":fmtScore(row.worst),row.worst==null?"":scoreClass(row.worst)]);
  return fields;
}
function renderPlayerSeasonData(pid){
  const typeSel=$("#playerSeasonMatchType"),formatSel=$("#playerSeasonFormat"),metricSel=$("#playerSeasonMetric"),sortSel=$("#playerSeasonSort"),head=$("#playerSeasonHead"),body=$("#playerSeasonTable"),cards=$("#playerSeasonCards");
  if(!head||!body||!cards||!sortSel)return;
  playerSeasonMatchType=typeSel?.value||playerSeasonMatchType;
  playerSeasonFormat=formatSel?.value||playerSeasonFormat;
  const next=metricSel?.value||"points";
  if(next!==playerSeasonMetric){playerSeasonMetric=next;playerSeasonSort=recordRankingSort(next);}
  playerSeasonSort=recordRankingSort(playerSeasonMetric,playerSeasonSort);
  const group=playerSeasonMetric,sort=playerSeasonSort,options=RECORD_RANKING_GROUPS[group]||RECORD_RANKING_GROUPS.points;
  if(sortSel.dataset.rankingGroup!==group){
    sortSel.innerHTML=options.map(([id,label])=>`<option value="${id}">${escapeHtml(label)}</option>`).join("");
    sortSel.dataset.rankingGroup=group;
  }
  sortSel.value=sort;
  const sortLabel=options.find(([id])=>id===sort)?.[1]||"累计积分";
  const stage=head.closest(".player-season-data-card");
  if(stage)stage.dataset.category=group;
  const seasons=scoredSeasonIds(state.matches||[]),scopes=[...seasons,"all"];
  const seasonRows=scopes.map(scope=>{
    const rows=sharedGroupedRankingRows(scope,playerSeasonMatchType,playerSeasonFormat,group,sort);
    const row=rows.find(r=>r.playerId===pid)||null;
    return {scope,label:scope==="all"?"合计":scope,row,rankedCount:rows.filter(r=>r.rank!=null).length,fields:row?playerSeasonFields(row,group,sort,scope):[]};
  });
  const emptyMetric={count:0,rate:0,points:0,average:0};
  const sample=seasonRows.find(r=>r.scope!=="all"&&r.row)?.row||seasonRows.find(r=>r.row)?.row||{total:0,games:0,average:0,cumulativeHigh:null,cumulativeLow:null,best:null,worst:null,totalStars:0,[group]:emptyMetric};
  const columns=playerSeasonFields(sample,group,sort,seasons[0]||"all").map(([label])=>label);
  const rankText=r=>r?.rank==null?"—":"#"+r.rank;
  const animationKey=(scope,label)=>`player-season-${scope}-${group}-${label}`;
  const note=$("#playerSeasonMetricNote");
  if(note)note.textContent="与记录中心综合数据榜使用相同统计和排名规则 · "+sortLabel+"排名为该赛季同范围全员排名，合计为生涯同范围排名；赛季仍按时间排列。"+(group==="mvp"&&sort==="stars"?" 未获MVP展示零星，不列名次。":group==="positive"?" 0分计入正分。":group==="explosion"?" 爆发≥50分；档位互斥。":"");
  head.innerHTML='<tr><th>赛季</th><th>排名</th>'+columns.map((label,i)=>`<th class="${i===0?"player-season-primary":""}">${escapeHtml(label)}</th>`).join("")+'</tr>';
  body.innerHTML=seasonRows.map(({scope,label,row,fields})=>{
    const seasonCell=`<td><span class="chip ${scope==="all"?"":"gold"}">${escapeHtml(label)}</span></td>`;
    if(!row)return `<tr class="${scope==="all"?"season-total-row":""}">${seasonCell}<td colspan="${columns.length+1}" class="muted">暂无参赛数据</td></tr>`;
    const byLabel=new Map(fields.map(f=>[f[0],f]));
    return `<tr class="${scope==="all"?"season-total-row":""}">${seasonCell}<td><span class="rank ${row.rank===1?"top":""}">${escapeHtml(rankText(row))}</span></td>${columns.map((label,i)=>{const [,value,cls=""]=byLabel.get(label)||[label,"—",""];return `<td class="${cls} ${i===0?"player-season-primary":""}" data-player-number data-animation-key="${escapeHtml(animationKey(scope,label))}">${escapeHtml(value)}</td>`;}).join("")}</tr>`;
  }).join("");
  cards.innerHTML=seasonRows.map(({scope,label,row,fields,rankedCount})=>{
    const title=`<span class="chip ${scope==="all"?"":"gold"}">${escapeHtml(label)}</span>`;
    const base=`<article class="player-season-summary-card ${scope==="all"?"is-total":""}">`;
    if(!row)return base+`<header>${title}<small>${escapeHtml(sortLabel)}</small></header><p class="muted">暂无参赛数据</p></article>`;
    const [primary,...rest]=fields,extrasCount=group==="mvp"?5:group==="explosion"?6:0;
    const core=extrasCount?rest.slice(0,-extrasCount):rest,extras=extrasCount?rest.slice(-extrasCount):[];
    const dataCells=items=>items.map(([name,value,cls=""])=>`<div><span>${escapeHtml(name)}</span><b class="${cls}" data-player-number data-animation-key="${escapeHtml(animationKey(scope,name))}">${escapeHtml(value)}</b></div>`).join("");
    return base+`<header>${title}<small class="player-season-rank">排名 <b class="${row.rank===1?"is-first":""}">${escapeHtml(rankText(row))}</b>${row.rank!=null?` / ${rankedCount}`:""}</small><div class="player-season-key"><small>${escapeHtml(primary[0])}</small><b class="${primary[2]||""}" data-player-number data-animation-key="${escapeHtml(animationKey(scope,primary[0]))}">${escapeHtml(primary[1])}</b></div></header><div class="player-season-summary-grid">${dataCells(core)}</div>${extras.length?`<div class="player-season-breakdown"><small>${group==="mvp"?"MVP星级分布":"爆发档位分布"}</small><div class="player-season-breakdown-grid">${dataCells(extras)}</div></div>`:""}</article>`;
  }).join("");
  syncPremiumDropdowns();
}

function renderPlayer(){
  const pid=currentPlayer,p=state.players.find(x=>x.playerId===pid),c=playerCareer(pid),prof=state.profiles[pid];
  const statusRow=state.statusCenter?.rankings?.find(x=>x.playerId===pid),career=statusRow?.career||{};
  const honors=state.honors[pid]||[],groups=groupPlayerHonors(honors);
  $("#playerHeader").innerHTML=`<div class="profile-name-block"><span class="profile-kicker">牌手档案</span><h3>${escapeHtml(p.name)}</h3><div class="profile-observer-meta"><span><small>牌手编号</small><b>${escapeHtml(pid)}</b></span><span><small>荣誉排名</small><b>#${prof.honorRank}</b></span></div><div class="profile-career-status"><span class="profile-career-ovr"><small>生涯 OVR</small><b>${career.overallRating??"—"}${career.provisional?" · 暂定":""}</b></span><span class="profile-goat-status"><small>GOAT 定位</small><b>${c.goatRank===1?"当前 GOAT":c.goatRank==null?"暂定指数":"GOAT #"+c.goatRank}</b></span></div></div>`;
  const obtainedGroups=groups.filter(group=>group.awards.length>0);
  const summary=$("#profileHonorSummary");if(summary)summary.textContent=`${obtainedGroups.length}类荣誉 · 生涯累计${honors.length}次`;
  const list=$("#profileHonorList");if(list)list.innerHTML=obtainedGroups.length?obtainedGroups.map(g=>profileHonorRowHtml(g)).join(""):'<p class="profile-honor-empty">暂无生涯荣誉</p>';
  renderPlayerSeasonData(pid);
  const handProfile=$("#playerHandProfileContent");if(handProfile){try{handProfile.innerHTML=personalHandSummaryHtml(currentHandCatalog(),pid);}catch(error){console.error("Hand profile",error);handProfile.textContent="逐局技术表现暂时无法加载。";}}
  drawTrend(pid);
  const ability=$("#playerAbilityProfile");
  if(ability){try{renderAbilityProfile(ability,state,pid,abilityScope);}catch(error){console.error("Ability profile",error);ability.textContent="能力档案暂时无法加载，请重新同步后重试。";}}
}

$("#playerHandProfileContent")?.addEventListener("click",event=>{const button=event.target.closest("[data-ha-personal]");if(!button)return;const id=button.dataset.haPersonal,tab=button.dataset.haPersonalTab||"fans";handAnalysisFilters={...DEFAULT_HAND_FILTERS,tab,player:id,focusPlayer:id,atlasPlayer:id,atlasView:"single",pairA:id,pairB:(state.players||[]).find(p=>p.playerId!==id)?.playerId||"P001"};showView("handanalysis",{forceRender:true});});

$("#openPlayerCompare")?.addEventListener("click", async event => {
  const trigger = event.currentTarget;
  trigger.disabled = true;
  trigger.setAttribute("aria-busy", "true");
  try {
    const { openPlayerCompare } = await import("./player-compare.js?v=5.6.0");
    if (currentView !== "player") return;
    const { players, matches, goat, seasons, honors, statusCenter } = state;
    await openPlayerCompare(structuredClone({ players, matches, goat, seasons, honors, statusCenter, matchups:state.recordMatchups??state.matchups??[] }), {
      playerId: currentPlayer,
      sourceLabel: lastCloudSyncAt ? "最近成功同步的数据" : CERTIFIED_BASELINE_LABEL,
      canOpen: () => currentView === "player",
      returnFocus: trigger,
    });
  } catch (error) {
    console.error("Player comparison could not open", error);
    toast("双人比较暂时无法打开，请稍后重试。");
  } finally {
    trigger.disabled = false;
    trigger.removeAttribute("aria-busy");
  }
});

$("#playerSelect").addEventListener("change",e=>{
  closeProfileHonorModal();
  const nextPlayer=e.target.value,root=$('.view[data-view="player"]');
  transitionPlayerProfile({
    root,
    update:()=>{currentPlayer=nextPlayer;syncPlayerSelectors();renderPlayer();},
    onUpdated:()=>animateNumbers(root)
  });
});
$("#playerSeasonMatchType")?.addEventListener("change",e=>{
  const nextType=e.target.value,target=$('.player-season-data-body');
  transitionPlayerData({
    target,
    update:()=>{playerSeasonMatchType=nextType;renderPlayerSeasonData(currentPlayer);},
    onUpdated:()=>animatePlayerSeasonNumbers(target)
  });
});
$("#playerSeasonFormat")?.addEventListener("change",e=>{
  const nextFormat=e.target.value,target=$('.player-season-data-body');
  transitionPlayerData({
    target,
    update:()=>{playerSeasonFormat=nextFormat;renderPlayerSeasonData(currentPlayer);},
    onUpdated:()=>animatePlayerSeasonNumbers(target)
  });
});
$("#playerSeasonMetric")?.addEventListener("change",e=>{
  const nextMetric=e.target.value,target=$('.player-season-data-body');
  transitionPlayerData({
    target,
    update:()=>{playerSeasonMetric=nextMetric;playerSeasonSort=recordRankingSort(nextMetric);renderPlayerSeasonData(currentPlayer);},
    onUpdated:()=>animatePlayerSeasonNumbers(target)
  });
});

$("#playerSeasonSort")?.addEventListener("change",e=>{
  const nextSort=e.target.value,target=$('.player-season-data-body');
  transitionPlayerData({
    target,
    update:()=>{playerSeasonSort=recordRankingSort(playerSeasonMetric,nextSort);renderPlayerSeasonData(currentPlayer);},
    onUpdated:()=>animatePlayerSeasonNumbers(target)
  });
});

function matchResultStripHtml(played,{detail=false}={}){
  return `<div class="match-result-strip ${detail?"match-detail-result-strip":""}">${played.map((r,index)=>`<span class="match-result-item ${r.isMvp?"is-mvp":""}"><span class="match-result-rank">${String(index+1).padStart(2,"0")}</span><span class="match-result-player">${escapeHtml(r.player)}</span><b class="${scoreClass(r.score)}">${fmtScore(r.score)}</b>${r.isMvp?'<small class="match-result-mvp">MVP</small>':'<small class="match-result-mvp" aria-hidden="true"></small>'}</span>`).join("")}</div>`;
}
function matchCard(m){
  const played=m.results.filter(r=>!r.isAbsent).sort((a,b)=>b.score-a.score),hasDetail=true,isLatest=m.matchId===(state.matches||[]).at(-1)?.matchId;
  const handArchive=getHandArchive(m);
  const format=matchFormatKey(m)==="split_long"?`<span class="match-format-label"> · ${matchFormatLabel(m)}</span>`:"";
  return `<article class="season-log-entry match-ledger-row ${hasDetail?"is-clickable":""} ${isLatest?"is-latest":""}" ${hasDetail?`data-match-id="${escapeHtml(m.matchId)}" tabindex="0" role="button" aria-label="查看${escapeHtml(m.matchId)}场次详情"`:""}><header class="match-ledger-row-head"><div class="match-ledger-id-block">${isLatest?'<span class="match-latest-label">最新场次</span>':""}<strong class="match-ledger-id">${escapeHtml(m.matchId)}</strong>${handArchive?`<span class="match-hand-label">逐局胡牌 · ${handArchive.hands.length}局</span>`:""}</div><div class="match-ledger-meta"><b>${escapeHtml(m.season)} · 第${m.round}场 · ${escapeHtml(matchTypeLabel(m.matchType))}${format}</b><small>${escapeHtml(m.date)} · ${escapeHtml(m.venue||"未填写场地")}</small></div>${hasDetail?'<span class="match-ledger-view">查看场次 →</span>':""}</header>${matchResultStripHtml(played)}</article>`;
}
let matchDetailSegmentMatchId=null;
let matchDetailSegmentView="full";
const MATCH_DETAIL_SEGMENT_TABS=[["full","全场"],["first_half","上半场"],["second_half","下半场"]];
function ensureMatchModal(){
  if($("#matchModalBackdrop"))return;
  document.body.insertAdjacentHTML("beforeend",`<div class="honor-modal-backdrop rival-detail-modal-backdrop" id="matchModalBackdrop" hidden><section class="honor-modal rival-detail-modal match-detail-modal" role="dialog" aria-modal="true" aria-labelledby="matchModalTitle"><button type="button" class="honor-modal-close rival-detail-modal-close" id="matchModalClose" aria-label="关闭">×</button><div id="matchModalBody"></div></section></div>`);
  $("#matchModalBackdrop").addEventListener("mousedown",e=>{if(e.target.id==="matchModalBackdrop")closeMatchModal();});$("#matchModalClose").addEventListener("click",closeMatchModal);
  $("#matchModalBody").addEventListener("click",e=>{
    const tab=e.target.closest("[data-match-detail-view]");
    if(tab)setMatchDetailSegmentView(tab.dataset.matchDetailView);
    if(e.target.closest("[data-hand-archive-jump]")){if(matchDetailSegmentMatchId)setMatchDetailSegmentView("full");const section=$("#matchHandArchiveSection");if(section){section.scrollIntoView({block:"start",behavior:"auto"});section.focus({preventScroll:true});}}
  });
  $("#matchModalBody").addEventListener("keydown",e=>{
    const tab=e.target.closest("[data-match-detail-view]");
    if(!tab||!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
    e.preventDefault();
    const current=MATCH_DETAIL_SEGMENT_TABS.findIndex(([key])=>key===tab.dataset.matchDetailView);
    const next=e.key==="Home"?0:e.key==="End"?MATCH_DETAIL_SEGMENT_TABS.length-1:
      (current+(e.key==="ArrowRight"?1:-1)+MATCH_DETAIL_SEGMENT_TABS.length)%MATCH_DETAIL_SEGMENT_TABS.length;
    setMatchDetailSegmentView(MATCH_DETAIL_SEGMENT_TABS[next][0]);
    $("#matchModalBody [data-match-detail-view][aria-selected='true']")?.focus();
  });
}
function closeMatchModal(){
  const m=$("#matchModalBackdrop");
  if(m&&!m.hidden)animateMatchDetails(m,{open:false,onComplete:()=>{m.hidden=true;document.body.classList.remove("modal-open");}});
  matchDetailSegmentMatchId=null;
  matchDetailSegmentView="full";
}
function matchDetailVerifiedScoreHtml(score,complete,matched,comparison){
  const label=matched?"✓":complete?"异常":"未完整";
  const detail=matched?`${comparison}与本场得分一致`:complete?`${comparison}与本场得分不一致`:"方向格尚未完整记录";
  return `<span class="match-detail-verified-score">${fmtScore(score)}<small class="${matched?"status-pass":complete?"status-fail":"is-incomplete"}" title="${detail}" aria-label="${detail}">${label}</small></span>`;
}
function singleMatchMatrixHtml(match){
  const participants=match.results.filter(r=>!r.isAbsent&&r.score!=null),ids=participants.map(r=>r.playerId),nameBy=Object.fromEntries(participants.map(r=>[r.playerId,r.player]));
  const rows=(state.matchups||[]).filter(x=>x.matchId===match.matchId),cell=new Map(rows.map(x=>[`${x.fromPlayerId}|${x.toPlayerId}`,Number(x.points)]));
  if(!rows.length)return '<div class="empty">精准对位尚未录入。</div>';
  let html=`<div class="matrix-wrap"><table class="matrix match-detail-matrix"><thead><tr><th>攻击方 ↓</th>${ids.map(id=>`<th>${escapeHtml(nameBy[id])}</th>`).join("")}<th>吃分</th><th>被吃分</th><th>净积分</th><th>本场得分</th></tr></thead><tbody>`;
  ids.forEach(from=>{
    const values=ids.filter(to=>to!==from).map(to=>cell.has(`${from}|${to}`)?cell.get(`${from}|${to}`):null),complete=values.every(v=>v!==null),eat=rows.filter(r=>r.fromPlayerId===from).reduce((sum,r)=>sum+(r.eatPoints??Math.max(0,r.points)),0),eaten=rows.filter(r=>r.fromPlayerId===from).reduce((sum,r)=>sum+(r.eatenPoints??Math.max(0,-r.points)),0),net=values.filter(v=>v!==null).reduce((a,b)=>a+b,0),score=Number(participants.find(r=>r.playerId===from)?.score||0),ok=complete&&Math.abs(net-score)<1e-9;
    html+=`<tr><td><div class="player-cell matchup-player-cell">${matchupPlayerNameHtml(nameBy[from])}</div></td>${ids.map(to=>{if(to===from)return '<td><span class="matrix-cell neutral diagonal" aria-label="不可比较">—</span></td>';const key=`${from}|${to}`;if(!cell.has(key))return '<td><span class="matrix-cell neutral empty" aria-label="暂无对位数据">—</span></td>';const v=cell.get(key),cls=v>0?"pos":v<0?"neg":"neutral";return `<td><span class="matrix-cell ${cls}">${fmtScore(v)}</span></td>`}).join("")}<td class="score-pos">${fmtScore(eat)}</td><td class="score-neg">${eaten?`-${eaten}`:"0"}</td><td class="${scoreClass(net)}">${fmtScore(net)}</td><td class="${scoreClass(score)}">${matchDetailVerifiedScoreHtml(score,complete,ok,"净积分")}</td></tr>`;
  });
  return html+'</tbody></table></div><small class="match-detail-note">'+(match.approvedHandSettlement?'已核验场次：此处为净对位，吃分/被吃分采用同局抵消、跨局独立累计的实际吃分；详见逐局档案。':'方向格独立统计：A→B 与 B→A 不互相反推；吃分、被吃分与净积分均按本场原始方向格汇总。')+'</small>';
}
function matchSegmentMatrixHtml(segment){
  const participants=(segment.results||[]).filter(row=>!row.isAbsent&&row.score!=null),ids=participants.map(row=>row.playerId);
  const nameBy=Object.fromEntries(participants.map(row=>[row.playerId,row.player]));
  const scores=Object.fromEntries(participants.map(row=>[row.playerId,Number(row.score)]));
  const cells=new Map((segment.matchups||[]).map(row=>[`${row.fromPlayerId}|${row.toPlayerId}`,Number(row.points)]));
  if(ids.length<2)return '<div class="empty">该分段没有可比较的方向对位。</div>';
  if(!cells.size)return '<div class="match-detail-segment-empty">本段未记录精准对位数据</div>';
  let html=`<div class="matrix-wrap match-segment-matrix-scroll"><table class="matrix match-detail-matrix match-segment-matrix"><thead><tr><th>攻击方 ↓</th>${ids.map(id=>`<th>${escapeHtml(nameBy[id])}</th>`).join("")}<th>方向合计</th><th>本场得分</th></tr></thead><tbody>`;
  ids.forEach(from=>{
    const values=ids.filter(to=>to!==from).map(to=>cells.has(`${from}|${to}`)?cells.get(`${from}|${to}`):null);
    const complete=values.every(value=>value!==null),total=values.filter(value=>value!==null).reduce((sum,value)=>sum+value,0),score=scores[from],valid=complete&&Number.isFinite(score)&&Math.abs(total-score)<1e-9;
    html+=`<tr><td><div class="player-cell matchup-player-cell">${matchupPlayerNameHtml(nameBy[from])}</div></td>${ids.map(to=>{
      if(to===from)return '<td><span class="matrix-cell neutral diagonal" aria-label="不可比较">—</span></td>';
      const key=`${from}|${to}`;
      if(!cells.has(key))return '<td><span class="matrix-cell neutral empty" aria-label="暂无对位数据">—</span></td>';
      const value=cells.get(key),kind=value>0?"pos":value<0?"neg":"neutral";
      return `<td><span class="matrix-cell ${kind}">${fmtScore(value)}</span></td>`;
    }).join("")}<td class="${scoreClass(total)}">${fmtScore(total)}</td><td class="${scoreClass(score)}">${matchDetailVerifiedScoreHtml(score,complete,valid,"方向合计")}</td></tr>`;
  });
  return html+'</tbody></table></div><small class="match-detail-note">半场方向格独立保留；每名牌手的方向行合计与该半场得分逐行核对。</small>';
}
function splitSessionResultsHtml(rows,{showMvp=true,label="分段成绩"}={}){
  const played=(rows||[]).filter(row=>!row.isAbsent&&row.score!=null);
  if(!played.length)return '<p class="match-detail-segment-empty">本段暂无有效成绩。</p>';
  const visible=played.map(row=>({...row,isMvp:showMvp&&row.isMvp}));
  return `<section class="match-detail-overview"><div class="match-detail-section-heading"><div><span>OFFICIAL RESULT</span><h3>${label}</h3></div><small>${played.length} 位牌手 · 按积分排序</small></div>${matchResultStripHtml(visible,{detail:true})}</section>`;
}
const matchInsightsCache=createDatasetCache(18);
function fullMatchInsightsHtml(match){
  return matchInsightsCache.get(state,match.matchId,()=>{
    const insights=buildMatchInsights(match,state.matchups||[],hasPreciseMatchup(match));
    const events=insights?matchRecordEvents(state.players||[],state.goatMatches??state.matches??[],match.matchId,state.recordMatchups??state.matchups??[]):null;
    return matchInsightsHtml(insights,events);
  });
}
function splitSessionPanelHtml(match,view,{hasSegments=true}={}){
  const segment=view==="full"?null:(state.matchSegments?.[match.matchId]||[]).find(item=>item.key===view);
  const rows=view==="full"
    ?match.results.filter(row=>!row.isAbsent&&row.score!=null).sort((a,b)=>b.score-a.score)
    :segment?.results||[];
  const matrix=view==="full"
    ?(hasPreciseMatchup(match)?singleMatchMatrixHtml(match):`<div class="match-detail-segment-empty">${hasSegments?"本段":"本场"}未记录精准对位数据</div>`)
    :(segment?matchSegmentMatrixHtml(segment):'<div class="match-detail-segment-empty">本段未记录精准对位数据</div>');
  const label=view==="full"?"全场成绩":view==="first_half"?"上半场成绩":"下半场成绩";
  return `${splitSessionResultsHtml(rows,{showMvp:view==="full",label})}${view==="full"?matchHandArchiveHtml(match,state.recordMatchups??state.matchups??[]):matchHandArchiveHtml(match,state.recordMatchups??state.matchups??[],view)}${view==="full"?fullMatchInsightsHtml(match):""}<section class="record-modal-section match-detail-focus match-detail-matrix-section"><div class="match-detail-section-heading"><div><span>HEAD-TO-HEAD</span><h3>精准对位</h3></div></div>${matrix}</section>`;
}
function setMatchDetailSegmentView(view){
  if(!MATCH_DETAIL_SEGMENT_TABS.some(([key])=>key===view)||!matchDetailSegmentMatchId)return;
  const match=(state.matches||[]).find(item=>item.matchId===matchDetailSegmentMatchId);
  const panel=$("#matchDetailSegmentPanel");
  if(!match||!panel)return;
  if(matchDetailSegmentView===view&&panel.childElementCount)return;
  matchDetailSegmentView=view;
  $("#matchModalBody").querySelectorAll("[data-match-detail-view]").forEach(tab=>{
    const selected=tab.dataset.matchDetailView===view;
    tab.setAttribute("aria-selected",String(selected));
    tab.tabIndex=selected?0:-1;
  });
  panel.setAttribute("aria-labelledby",`matchDetailTab-${view}`);
  panel.innerHTML=splitSessionPanelHtml(match,view);
}
function openMatchModal(matchId){
  const match=(state.matches||[]).find(m=>m.matchId===matchId);if(!match)return;
  ensureMatchModal();
  const played=match.results.filter(r=>!r.isAbsent&&r.score!=null).sort((a,b)=>b.score-a.score);
  const participants=played.length;
  const modal=$("#matchModalBackdrop .match-detail-modal");
  modal?.classList.toggle("match-detail-four",participants===4);
  modal?.classList.toggle("match-detail-five",participants===5);
  const format=matchFormatKey(match)==="split_long"?`<span class="match-format-label"> · ${matchFormatLabel(match)}</span>`:"";
  const hasSegments=hasMatchSegmentEvidence(match.matchId);
  const preciseAvailable=hasPreciseMatchup(match);
  const handArchive=getHandArchive(match);
  const badge=hasSegments?"分段场次":preciseAvailable?"精准对位已记录":"成绩档案";
  const header=`<header class="rival-detail-modal-header match-detail-modal-header"><div><p>场次档案 / ${escapeHtml(match.season)} · 第${match.round}场 · ${escapeHtml(matchTypeLabel(match.matchType))}${format}</p><h2 id="matchModalTitle">${escapeHtml(match.matchId)} 场次详情</h2><strong>${escapeHtml(match.date)} · ${escapeHtml(match.venue||"未填写场地")}</strong></div><div><span class="match-detail-header-badge">${badge}</span>${handArchive?`<button type="button" class="match-detail-header-badge" data-hand-archive-jump style="display:block;margin-top:8px;cursor:pointer">查看${handArchive.hands.length}局胡牌记录 ↓</button>`:""}</div></header>`;
  matchDetailSegmentMatchId=hasSegments?match.matchId:null;
  matchDetailSegmentView="full";
  if(hasSegments){
    const tabs=`<div class="match-detail-segment-tabs" role="tablist" aria-label="场次数据视图">${MATCH_DETAIL_SEGMENT_TABS.map(([key,label])=>`<button type="button" id="matchDetailTab-${key}" role="tab" data-match-detail-view="${key}" aria-selected="${key==="full"}" aria-controls="matchDetailSegmentPanel" tabindex="${key==="full"?"0":"-1"}">${label}</button>`).join("")}</div>`;
    $("#matchModalBody").innerHTML=`${header}${tabs}<div id="matchDetailSegmentPanel" class="match-detail-segment-panel" role="tabpanel" aria-labelledby="matchDetailTab-full" tabindex="0"></div>`;
    setMatchDetailSegmentView("full");
  }else if(matchFormatKey(match)==="split_long"){
    $("#matchModalBody").innerHTML=`${header}<div class="match-detail-segment-panel">${splitSessionPanelHtml(match,"full",{hasSegments:false})}</div>`;
  }else{
    const overview=`<section class="match-detail-overview"><div class="match-detail-section-heading"><div><span>OFFICIAL RESULT</span><h3>全场成绩</h3></div><small>${participants} 位牌手 · 按最终积分排序</small></div>${matchResultStripHtml(played,{detail:true})}</section>`;
    const precise=preciseAvailable
      ?`<section class="record-modal-section match-detail-focus match-detail-matrix-section"><div class="match-detail-section-heading"><div><span>HEAD-TO-HEAD</span><h3>本场精准对位</h3></div></div>${singleMatchMatrixHtml(match)}</section>`
      :`<section class="record-modal-section match-detail-empty"><div class="match-detail-section-heading"><div><span>DATA AVAILABILITY</span><h3>精准对位记录</h3></div></div><p>${firstPreciseMatchId()?`精准对位数据自 ${escapeHtml(firstPreciseMatchId())} 起开始记录。`:"暂无精准对位记录。"}</p></section>`;
    $("#matchModalBody").innerHTML=`${header}${overview}${matchHandArchiveHtml(match,state.recordMatchups??state.matchups??[])}${fullMatchInsightsHtml(match)}${precise}`;
  }
  $("#matchModalBackdrop").hidden=false;document.body.classList.add("modal-open");animateMatchDetails($("#matchModalBackdrop"),{open:true});
}

function filteredMatches(){
  const season=$("#matchSeason").value,type=$("#matchType").value,format=$("#matchFormat").value,q=$("#matchQuery").value.trim().toLowerCase();
  const selected=[...selectedMatchPlayers],mode=$("#matchPlayerMode")?.value||"common",archive=$("#matchArchiveFilter")?.value||"all";
  return [...state.matches].reverse().filter(m=>{
    if(season!=="all"&&m.season!==season)return false;
    if(type!=="all"&&m.matchType!==type)return false;
    if(format!=="all"&&matchFormatKey(m)!==format)return false;
    if(selected.length){
      const participants=m.results.filter(r=>!r.isAbsent&&r.score!=null).map(r=>r.playerId);
      const participantSet=new Set(participants);
      if(!matchesParticipantSelection(participantSet,selected,mode))return false;
    }
    if(archive==="yes"&&!getHandArchive(m))return false;
    if(archive==="no"&&getHandArchive(m))return false;
    if(q&&!`${m.matchId} ${m.date} ${m.venue} ${m.season} ${m.round} 第${m.round}场 ${m.matchType} ${matchTypeLabel(m.matchType)} ${getHandArchive(m)?`第${Number(m.matchId.slice(4))}场 逐局 逐手 胡牌 ${getHandArchive(m).hands.length}局 ${getHandArchive(m).hands.length}手`:""}`.toLowerCase().includes(q))return false;
    return true;
  });
}
function renderMatches(reset=false,{append=false,startIndex=0}={}){
  if(reset)matchLimit=15;
  const rows=filteredMatches();
  const list=$("#matchList"),visible=rows.slice(0,matchLimit);
  if(append&&startIndex>0&&list&&!list.querySelector(".empty"))list.insertAdjacentHTML("beforeend",visible.slice(startIndex).map(matchCard).join(""));
  else list.innerHTML=visible.map(matchCard).join("")||'<div class="empty match-ledger-empty"><span>未找到场次</span><p>没有符合当前筛选条件的场次。</p></div>';
  const precisionStart=firstPreciseMatchId();
  const precisionNote=$("#matchPrecisionStartNote");
  if(precisionNote)precisionNote.textContent=precisionStart?`按时间倒序 · 精准对位自 ${precisionStart} 起可查`:"按时间倒序 · 暂无精准对位记录";
  $("#matchTotalCount").textContent=String((state.matches||[]).length);
  $("#matchResultCount").textContent=`找到 ${rows.length} 场比赛`;
  $("#loadMoreBtn").style.display=rows.length>matchLimit?"block":"none";
  return visible.length;
}
const scheduleMatchSearch=debounceLatest(()=>{if(currentView==="matches")refreshMatches();},140);
function refreshMatches(){
  scheduleMatchSearch.cancel();
  const root=$('.view[data-view="matches"]'),target=$("#matchList");
  transitionMatchContent({target,update:()=>renderMatches(true),onUpdated:()=>animateNumbers(root,{duration:.52})});
}
["matchSeason","matchType","matchFormat","matchPlayerMode","matchArchiveFilter"].forEach(id=>$("#"+id).addEventListener("change",refreshMatches));
$("#matchResetFilters")?.addEventListener("click",()=>{for(const [id,value] of [["matchSeason","all"],["matchType","all"],["matchFormat","all"],["matchPlayerMode","common"],["matchArchiveFilter","all"],["matchQuery",""]])$("#"+id).value=value;selectedMatchPlayers.clear();renderMatchPlayerOptions();syncPremiumDropdowns();refreshMatches();});
$("#matchQuery").addEventListener("input",event=>{if(!event.isComposing)scheduleMatchSearch();});
$("#matchQuery").addEventListener("compositionend",scheduleMatchSearch);
$("#matchQuery").addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.isComposing)refreshMatches();});
$("#matchPlayerTrigger")?.addEventListener("click",()=>{$("#matchPlayerMenu")?.hidden?openMatchPlayerDropdown():closeMatchPlayerDropdown({focusTrigger:true});});
$("#matchPlayerTrigger")?.addEventListener("keydown",event=>{if(!["Enter"," ","ArrowDown","ArrowUp"].includes(event.key))return;event.preventDefault();if($("#matchPlayerMenu")?.hidden)openMatchPlayerDropdown({focus:event.key==="ArrowUp"?"last":"selected"});});
$("#matchPlayerClear")?.addEventListener("click",()=>{selectedMatchPlayers.clear();renderMatchPlayerOptions();refreshMatches();schedulePremiumDropdownPosition();});
document.addEventListener("change",e=>{const checkbox=e.target.closest?.("[data-match-player]");if(!checkbox)return;const id=checkbox.dataset.matchPlayer;if(checkbox.checked)selectedMatchPlayers.add(id);else selectedMatchPlayers.delete(id);updateMatchPlayerTrigger();syncMatchPlayerOptionAccessibility();refreshMatches();});
$("#matchPlayerMenu")?.addEventListener("keydown",event=>{
  if(event.key==="Escape"){event.preventDefault();closeMatchPlayerDropdown({focusTrigger:true});return;}
  const rows=[...$("#matchPlayerMenu").querySelectorAll("[data-match-player]")],index=Math.max(0,rows.indexOf(document.activeElement));
  if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();rows[(index+(event.key==="ArrowDown"?1:-1)+rows.length)%rows.length]?.focus({preventScroll:true});}
  else if(event.key==="Enter"&&document.activeElement?.matches?.("[data-match-player]")){event.preventDefault();document.activeElement.click();}
  else if(event.key==="Tab")closeMatchPlayerDropdown({immediate:true});
});
$("#loadMoreBtn").addEventListener("click",()=>{
  const target=$("#matchList"),startIndex=target?.querySelectorAll(".season-log-entry").length||0;
  matchLimit+=15;
  transitionMatchContent({target,append:true,startIndex,update:()=>renderMatches(false,{append:true,startIndex})});
});
document.addEventListener("click",e=>{const card=e.target.closest("[data-match-id]");if(card&&currentView==="matches")openMatchModal(card.dataset.matchId);});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target?.matches?.("[data-match-id]")&&currentView==="matches")openMatchModal(e.target.dataset.matchId);if(e.key==="Escape"){closeAllPremiumDropdowns({focusTrigger:true});closeMatchModal();closeRecordModal();}});

function initEntry(){
  $("#entryDate").value=new Date().toISOString().slice(0,10);
  $("#entryPlayers").innerHTML=state.players.map(p=>`<div class="entry-player" data-entry-player-row="${p.playerId}">
    <label class="entry-player-select" for="check-${p.playerId}"><input class="entry-check" type="checkbox" id="check-${p.playerId}" data-pid="${p.playerId}" checked><span class="entry-checkmark" aria-hidden="true"></span></label>
    <label class="entry-player-name" for="check-${p.playerId}"><span class="player-cell">${p.name}</span></label>
    <label class="entry-score-field"><span class="entry-sr-only">${p.name}本场得分</span><input class="entry-score" type="number" step="1" inputmode="numeric" data-score="${p.playerId}" placeholder="0" aria-label="${escapeHtml(p.name)}本场得分"></label>
  </div>`).join("");
  renderEntryMatchupMatrix();
  $$(".entry-check, .entry-score").forEach(x=>x.addEventListener("input",()=>{updateEntryMatrixAvailability();validateEntry();}));
  $("#entryType").onchange=()=>{
    const four=$("#entryType").value==="四人局",checks=$$(".entry-check");
    if(four&&checks.filter(x=>x.checked).length!==4)checks.forEach((c,i)=>c.checked=i<4);
    if(!four)checks.forEach(c=>c.checked=true);
    updateEntryMatrixAvailability();validateEntry();
  };
  updateEntryMatrixAvailability();validateEntry();
}
function renderEntryMatchupMatrix(){
  const ps=state.players;
  let html=`<thead><tr><th>攻击方（吃分） ↓</th>${ps.map(p=>`<th data-entry-col="${p.playerId}">${escapeHtml(p.name)}</th>`).join("")}<th>行合计</th><th>本场得分</th></tr></thead><tbody>`;
  ps.forEach(a=>{
    html+=`<tr data-matchup-row="${a.playerId}"><td class="entry-matrix-row-label"><div class="player-cell matchup-player-cell">${matchupPlayerNameHtml(a.name)}</div></td>`;
    ps.forEach(b=>{
      if(a.playerId===b.playerId)html+=`<td class="matchup-diagonal">—</td>`;
      else html+=`<td><input class="matchup-input" type="number" step="1" inputmode="numeric" data-matchup-from="${a.playerId}" data-matchup-to="${b.playerId}" aria-label="${escapeHtml(a.name)} 对 ${escapeHtml(b.name)} 的独立方向对位分"></td>`;
    });
    html+=`<td class="entry-matrix-row-total"><strong data-row-total="${a.playerId}">0</strong></td><td class="entry-matrix-match-score"><strong data-entry-score-view="${a.playerId}">—</strong></td></tr>`;
  });
  $("#entryMatchupMatrix").innerHTML=html+"</tbody>";
  $$(".matchup-input").forEach(input=>{
    input.addEventListener("focus",()=>setEntryMatrixFocus(input,true));
    input.addEventListener("blur",()=>setEntryMatrixFocus(input,false));
    input.addEventListener("input",e=>{
      // 每个方向格完全独立：不再自动修改反向格。
      updateMatchupCellStyle(e.target);validateEntry();
    });
    input.addEventListener("blur",e=>{
      // 0 是合法且需要明确填写的对位结果。
      updateMatchupCellStyle(e.target);validateEntry();
    });
  });
}
function setEntryMatrixFocus(input,focused){
  const table=$("#entryMatchupMatrix");if(!table||!input)return;
  const from=input.dataset.matchupFrom,to=input.dataset.matchupTo;
  table.querySelector(`[data-matchup-row="${from}"]`)?.classList.toggle("is-focus-row",focused);
  table.querySelector(`thead th[data-entry-col="${to}"]`)?.classList.toggle("is-focus-col",focused);
  input.closest("td")?.classList.toggle("is-focus-cell",focused);
}
function updateMatchupCellStyle(input){
  if(!input)return;const v=Number(input.value);
  input.classList.toggle("pos",input.value!==""&&v>0);input.classList.toggle("neg",input.value!==""&&v<0);
}
function updateEntryMatrixAvailability(){
  const selected=new Set(state.players.filter(p=>$("#check-"+p.playerId)?.checked).map(p=>p.playerId));
  $$(".matchup-input").forEach(input=>{
    const enabled=selected.has(input.dataset.matchupFrom)&&selected.has(input.dataset.matchupTo);
    input.disabled=!enabled;
    if(!enabled){input.value="";input.classList.remove("pos","neg");}
  });
  state.players.forEach(p=>{
    const row=$(`[data-matchup-row="${p.playerId}"]`);if(row)row.classList.toggle("is-absent",!selected.has(p.playerId));
  });
}
function entryData(){
  return state.players.map(p=>{
    const raw=$(`[data-score="${p.playerId}"]`).value.trim();
    return {playerId:p.playerId,player:p.name,selected:$("#check-"+p.playerId).checked,score:raw===""?null:Number(raw),raw};
  });
}
function entryMatchupData(){
  const ps=state.players,nets=Object.fromEntries(ps.map(p=>[p.playerId,0])),matchups=[];
  const selected=new Set(ps.filter(p=>$("#check-"+p.playerId)?.checked).map(p=>p.playerId));
  let valid=true,complete=true;
  ps.forEach(a=>ps.forEach(b=>{
    if(a.playerId===b.playerId||!selected.has(a.playerId)||!selected.has(b.playerId))return;
    const input=$(`[data-matchup-from="${a.playerId}"][data-matchup-to="${b.playerId}"]`);
    const raw=input?.value.trim()??"";
    if(raw===""){complete=false;valid=false;return;}
    const value=Number(raw);
    if(!Number.isInteger(value)){valid=false;return;}
    nets[a.playerId]+=value;
    // 0 也保存：这样数据库能明确区分“已填写0”和“没有录入这个方向格”。
    matchups.push({from_player_id:a.playerId,to_player_id:b.playerId,points:value});
  }));
  return {valid,complete,nets,matchups};
}
function validateEntry(){
  const type=$("#entryType").value,required=type==="四人局"?4:5,allRows=entryData(),rows=allRows.filter(x=>x.selected);
  const complete=rows.every(x=>x.raw!==""&&Number.isInteger(x.score)),sum=rows.reduce((a,b)=>a+(Number.isFinite(b.score)?b.score:0),0);
  const basicOk=rows.length===required&&complete&&sum===0;
  const matchup=entryMatchupData();
  const comparisons=allRows.map(x=>{
    const rowTotal=matchup.nets[x.playerId]||0,scoreView=x.selected?(x.raw===""?"—":fmtScore(x.score)):"缺席";
    const rowEl=$(`[data-row-total="${x.playerId}"]`),scoreEl=$(`[data-entry-score-view="${x.playerId}"]`);
    if(rowEl){rowEl.textContent=fmtScore(rowTotal);rowEl.className=scoreClass(rowTotal);}
    if(scoreEl){scoreEl.textContent=scoreView;scoreEl.className=x.selected&&x.raw!==""?scoreClass(x.score):"";}
    const ok=!x.selected?rowTotal===0:(x.raw!==""&&Number.isInteger(x.score)&&rowTotal===x.score);
    return {...x,rowTotal,ok};
  });
  const matchupOk=matchup.valid&&matchup.complete&&comparisons.every(x=>x.ok);
  const ok=basicOk&&matchupOk;
  const el=$("#entryValidation");el.className="validation entry-validation-console "+(ok?"ok":"bad");
  const consoleRows=[
    ["参赛人数",`${rows.length}/${required}`,rows.length===required],
    ["本场得分合计",`${sum>0?"+":""}${sum}`,complete&&sum===0],
    ["方向矩阵",matchup.complete?"已完整填写":"有未填写格",matchup.complete],
    ["对位行和",matchupOk?"全部匹配":"存在不一致",matchupOk]
  ];
  el.innerHTML=`<div class="validation-console-head"><div><span>校验台</span><strong>${ok?"可以保存":"等待完成校验"}</strong></div><b class="${ok?"status-pass":"status-fail"}">${ok?"通过":"待检查"}</b></div><div class="validation-console-grid">${consoleRows.map(([label,value,pass])=>`<div><span>${label}</span><b class="${pass?"is-pass":"is-pending"}">${value}</b></div>`).join("")}</div>`;
  $("#saveMatchBtn")?.classList.toggle("is-ready",ok);
  const commitStatus=$("#entryCommitStatus");
  if(commitStatus){
    const label=commitStatus.querySelector("[data-entry-status-label]"),icon=commitStatus.querySelector("[data-entry-check-icon]");
    if(label)label.textContent=ok?"可以保存":"需要检查";else commitStatus.textContent=ok?"可以保存":"需要检查";
    if(icon)icon.hidden=!ok;
    commitStatus.className=ok?"is-ready":"is-check";
  }
  $("#matchupValidation").className="validation entry-matrix-check "+(matchupOk?"ok":"bad");
  const matrixMessage=!matchup.complete?"还有方向格未填写":!matchup.valid?"方向格须填写整数":comparisons.some(x=>x.selected&&x.raw==="")?"请填写牌手得分以核对方向行和":matchupOk?"矩阵校验通过":"部分方向行合计与本场得分不一致";
  $("#matchupValidation").innerHTML=`<span class="entry-matrix-check-label">矩阵校验</span><strong class="${matchupOk?"status-pass":"status-fail"}">${matrixMessage}</strong>`;
  animateEntryValidation({
    summary:el,
    detail:$("#matchupValidation"),
    readyButton:$("#saveMatchBtn"),
    ready:ok,
    signature:[ok,rows.length,required,complete,sum===0,matchup.complete,matchup.valid,matchupOk,...comparisons.map(x=>`${x.playerId}:${x.selected}:${x.ok}`)].join("|")
  });
  return ok;
}
$("#saveMatchBtn").addEventListener("click",async()=>{
  if(currentRole!=="admin"||!lastCloudSyncAt||cloudSyncError||cloudSyncPromise||entrySaving) return toast("请先完成云端同步再录入");
  if(!validateEntry())return toast("录入校验未通过");
  entrySaving=true;updateCloudSyncStatus();
  const button=$("#saveMatchBtn"); animateIconClick(button.querySelector('[data-motion-icon="save"]'),{kind:"save"}); button.disabled=true; button.querySelector("[data-save-label]")?.replaceChildren(document.createTextNode("正在保存…"));
  try{
    const selected=entryData().filter(x=>x.selected),matchup=entryMatchupData(),season=$("#entrySeason").value,date=$("#entryDate").value;
    if(!date) throw new Error("请选择比赛日期");
    const sourceContext=state.rawSourceContext;
    if(!sourceContext?.nextSourceMatchId)throw new Error("云端场次编号尚未同步");
    const nextRound=sourceContext.nextSourceRoundBySeason?.[season]||1;
    const nextId=sourceContext.nextSourceMatchId;
    const payload={
      id:nextId,season_id:season,round:nextRound,match_date:date,match_type:$("#entryType").value,
      venue:$("#entryVenue").value||"未填写场地",notes:"MOAP云端网页录入 · 精准对位方向矩阵",
      results:state.players.map(p=>{
        const x=selected.find(s=>s.playerId===p.playerId);
        return {player_id:p.playerId,score:x?x.score:null,is_absent:!x};
      }),
      matchups:matchup.matchups
    };
    const {error}=await sb.rpc("create_match_with_results",{p_payload:payload});
    if(error) throw error;
    clearEntry();
    try{await reloadCloudData();showView("overview");toast(`${state.sourceToOfficialMatchId?.[nextId]||nextId} 已保存，精准对位中心已实时更新`);}
    catch(syncError){console.error(syncError);toast("场次已保存，但刷新失败，请重新同步，不要重复提交。");}
  }catch(err){console.error(err);toast("保存失败："+(err.message||String(err)));}
  finally{entrySaving=false;updateCloudSyncStatus();button.disabled=false;button.querySelector("[data-save-label]")?.replaceChildren(document.createTextNode("保存场次与精准对位"));}
});
function clearEntry(){
  $$(".entry-score, .matchup-input").forEach(x=>{x.value="";x.classList.remove("pos","neg");}); $("#entryVenue").value="";
  validateEntry();
}
$("#clearEntryBtn").addEventListener("click",clearEntry);
$("#entryConfirmed81Btn")?.addEventListener("click",()=>{
 if(currentRole!=="admin"||!lastCloudSyncAt||cloudSyncError||cloudSyncPromise||entrySaving)return toast("请先完成云端同步再录入");
 const draft=confirmedMatch81Draft(state.matches);if(!draft)return toast("云端场次未满足第81场录入条件，请重新同步");
 restoreEntryDraft(draft);toast("第81场已填入，核对后点击保存场次与精准对位");
});
async function manualCloudSync(){
  if(entrySaving||cloudSyncPromise)return;
  try{await reloadCloudData();toast("已重新同步 Supabase 云端数据");}
  catch(err){toast("同步失败："+(err.message||String(err)));}
}
$("#resetDemoBtn").addEventListener("click",manualCloudSync);
$("#systemRefreshBtn")?.addEventListener("click",manualCloudSync);

function fmtRivalValue(n){const v=Number(n||0);return rivalMode==="average"?`${v>0?"+":""}${v.toFixed(2)}`:fmtScore(v);}
function fmtRivalEaten(n){const v=Number(n||0);if(!v)return rivalMode==="average"?"0.00":"0";return rivalMode==="average"?`-${v.toFixed(2)}`:`-${Number.isInteger(v)?v:v.toFixed(2)}`;}
function scopedRivalMatches(){return filterMatchesByFormat(state.matches||[],rivalFormat).filter(m=>(rivalSeason==="all"||m.season===rivalSeason)&&(rivalRoster==="all"||String((m.results||[]).filter(r=>!r.isAbsent&&r.score!=null).length)===rivalRoster));}
function activeRivalData(){
  if(rivalFormat==="all"&&rivalSeason==="all"&&rivalRoster==="all")return state;
  return rivalFormatCache.get(state,[rivalFormat,rivalSeason,rivalRoster].join("|"),()=>{
    const matches=scopedRivalMatches();
    const matchIds=new Set(matches.map(match=>match.matchId));
    const rows=(state.matchups||[]).filter(row=>matchIds.has(row.matchId));
    return buildRivalData(state.players||[],matches,rows);
  });
}
function rivalPairGames(a,b){
  return (activeRivalData().rivalHistory?.[a]?.[b]||[]).length;
}
function rivalDisplayMatrix(){
  const data=activeRivalData();
  if(rivalMode==="cumulative")return data.rivalNet||{};
  const out={};
  (state.players||[]).forEach(a=>{out[a.name]={};(state.players||[]).forEach(b=>{
    if(a.playerId===b.playerId){out[a.name][b.name]=null;return;}
    const games=rivalPairGames(a.name,b.name);
    out[a.name][b.name]=games?Number(data.rivalNet?.[a.name]?.[b.name]||0)/games:0;
  });});
  return out;
}
function renderMatrix(target,dataMatrix,clickable=false){
  const names=state.players.map(p=>p.name);
  let html=`<thead><tr><th class="rival-axis-corner"><span>攻击方</span><small>承受方 →</small></th>${names.map(n=>`<th class="rival-col-header" scope="col" data-rival-column="${escapeHtml(n)}">${escapeHtml(n)}</th>`).join("")}</tr></thead><tbody>`;
  names.forEach(a=>{
    html+=`<tr data-rival-row="${escapeHtml(a)}"><th class="rival-row-header" scope="row"><div class="player-cell matchup-player-cell">${matchupPlayerNameHtml(a)}</div></th>`;
    names.forEach(b=>{
      if(a===b)html+=`<td><span class="matrix-cell neutral diagonal" aria-label="不可比较">—</span></td>`;
      else{
        const games=rivalPairGames(a,b);
        if(!games)html+=`<td><span class="matrix-cell neutral empty" aria-label="暂无对位数据">—</span></td>`;
        else{
          const v=Number(dataMatrix?.[a]?.[b]||0),cls=v>0?"pos":v<0?"neg":"neutral";
          const value=fmtRivalValue(v);
          html+=`<td><button type="button" class="matrix-cell ${cls}" aria-pressed="false" aria-label="${escapeHtml(a)} 到 ${escapeHtml(b)}：${value}" ${clickable?`data-rival-a="${escapeHtml(a)}" data-rival-b="${escapeHtml(b)}"`:""}>${value}</button></td>`;
        }
      }
    });
    html+="</tr>";
  });
  target.innerHTML=html+"</tbody>";
}
function rivalSummaryForMode(){
  const data=activeRivalData(),rows=[...(data.rivalSummary||[])];
  if(rivalMode==="cumulative")return rows;
  return rows.map(row=>{
    const name=row.player;
    const matchIds=new Set();
    Object.values(data.rivalHistory?.[name]||{}).forEach(items=>(items||[]).forEach(item=>matchIds.add(item.matchId)));
    const games=matchIds.size;
    return {...row,games,eat:games?Number(row.eat||0)/games:0,eaten:games?Number(row.eaten||0)/games:0,total:games?Number(row.total||0)/games:0};
  });
}
function renderRival(){
  rivalFormat=$("#rivalFormatFilter")?.value||rivalFormat;rivalSeason=$("#rivalSeasonFilter")?.value||rivalSeason;rivalRoster=$("#rivalRosterFilter")?.value||rivalRoster;
  const matrix=rivalDisplayMatrix();
  renderMatrix($("#netMatrix"),matrix,true);
  $("#netMatrix")?.querySelectorAll('[data-rival-a]').forEach(b=>b.addEventListener("click",()=>showRivalDetail(b.dataset.rivalA,b.dataset.rivalB)));
  const data=activeRivalData(),meta=data.rivalryMeta||{startDate:null,trackedMatches:0,entries:0};
  const evidenceNote=$('.view[data-view="rival"] .rival-direction-note small');
  if(evidenceNote){
    const selectedCount=scopedRivalMatches().length;
    evidenceNote.textContent=selectedCount>meta.trackedMatches
      ?`所选 ${selectedCount} 场中仅 ${meta.trackedMatches} 场有精准对位记录；缺失数据不推算。`
      :"点击有数据的方向格查看双方关系；方向矩阵不要求对称。";
  }
  if($("#rivalTrackedMatches"))$("#rivalTrackedMatches").textContent=String(meta.trackedMatches||0).padStart(2,"0");
  $("#rivalKpis").innerHTML=[
    ["统计起点",meta.startDate||"等待首场","早期牌局不参与推算"],
    ["矩阵方向格",meta.entries+" 条","含所有已记录方向"],
    ["非零方向格",`${meta.nonZeroEntries??0} 条`,"方向分不为零"],
    ["当前口径",rivalMode==="average"?"场均":"累计",rivalMode==="average"?"方向净分÷共同记录场次":"方向原始格累计"]
  ].map((x,index)=>`<article class="rival-signal" data-signal-index="${index}"><span>${x[0]}</span><strong>${x[1]}</strong><small>${x[2]}</small></article>`).join("");
  const rows=rivalSummaryForMode();
  $("#rivalSummaryTable").innerHTML=rows.map(r=>{
    const hasData=Object.values(data.rivalHistory?.[r.player]||{}).some(items=>items.length);
    return `<article class="rival-summary-row rival-flow-card" data-rival-summary-player="${escapeHtml(r.player)}"><header><strong>${matchupPlayerNameHtml(r.player)}</strong><small class="rival-flow-role" aria-hidden="true"></small></header><div class="rival-flow-net"><small>净积分</small><b class="${hasData?scoreClass(r.total):"muted"}">${hasData?fmtRivalValue(r.total):"—"}</b></div><dl><div><dt>吃分</dt><dd class="score-pos">${hasData?fmtRivalValue(r.eat):"—"}</dd></div><div><dt>被吃分</dt><dd class="score-neg">${hasData?fmtRivalEaten(r.eaten):"—"}</dd></div></dl></article>`;
  }).join("");
  if(!meta.entries){
    selectedRivalPair=null;syncRivalSelection();$("#rivalDetailCard")?.classList.remove("has-selection");$("#rivalDetail").className="rival-lens-empty";$("#rivalDetail").innerHTML="<span>暂无方向记录</span><p>当前赛制暂无精准对位数据。</p>";
    return;
  }
  if(selectedRivalPair&&!(data.rivalHistory?.[selectedRivalPair[0]]?.[selectedRivalPair[1]]||[]).length)selectedRivalPair=null;
  syncRivalSelection();
  if(selectedRivalPair)showRivalDetail(selectedRivalPair[0],selectedRivalPair[1]);
  else{$("#rivalDetailCard")?.classList.remove("has-selection");$("#rivalDetail").className="rival-lens-empty";$("#rivalDetail").innerHTML="<span>选择对位方向</span><p>选择矩阵中的一个方向，查看双方累计或场均关系。</p>";}
}
function setRivalMode(mode){
  const root=$('.view[data-view="rival"]');
  transitionRivalContent({
    root,
    update:()=>{
      rivalMode=mode==="average"?"average":"cumulative";
      $$('[data-rival-mode]').forEach(btn=>{const active=btn.dataset.rivalMode===rivalMode;btn.classList.toggle('active',active);btn.setAttribute("aria-pressed",String(active));});
      renderRival();
    },
    onUpdated:()=>animateNumbers(root)
  });
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-rival-mode]");if(b)setRivalMode(b.dataset.rivalMode);});
for(const id of ["rivalSeasonFilter","rivalRosterFilter"])$("#"+id)?.addEventListener("change",()=>renderRival());
$("#rivalFormatFilter")?.addEventListener("change",e=>{
  const nextFormat=e.target.value,root=$('.view[data-view="rival"]');
  closeRivalDetailModal();
  transitionRivalContent({root,update:()=>{rivalFormat=nextFormat;renderRival();},onUpdated:()=>animateNumbers(root)});
});
function ensureRivalDetailModal(){
  if($("#rivalDetailModalBackdrop"))return;
  document.body.insertAdjacentHTML("beforeend",`<div class="rival-detail-modal-backdrop" id="rivalDetailModalBackdrop" hidden><section class="rival-detail-modal" role="dialog" aria-modal="true" aria-labelledby="rivalDetailModalTitle"><button type="button" class="rival-detail-modal-close" id="rivalDetailModalClose" aria-label="关闭">×</button><div id="rivalDetailModalBody"></div></section></div>`);
  $("#rivalDetailModalBackdrop").addEventListener("mousedown",e=>{if(e.target.id==="rivalDetailModalBackdrop")closeRivalDetailModal();});
  $("#rivalDetailModalClose").addEventListener("click",closeRivalDetailModal);
}
function closeRivalDetailModal(){
  const modal=$("#rivalDetailModalBackdrop");
  if(modal){modal.hidden=true;document.body.classList.remove("modal-open");}
}
function openRivalDetailModal(a,b){
  ensureRivalDetailModal();
  const data=activeRivalData(),history=data.rivalHistory?.[a]?.[b]||[];
  const reverseHistory=data.rivalHistory?.[b]?.[a]||[];
  const forward=Number(data.rivalNet?.[a]?.[b]||0),reverse=Number(data.rivalNet?.[b]?.[a]||0);
  const summarize=items=>({
    eat:items.reduce((sum,item)=>sum+(item.eatPoints??Math.max(0,Number(item.net))),0),
    eaten:items.reduce((sum,item)=>sum+(item.eatenPoints??Math.max(0,-Number(item.net))),0),
    net:items.reduce((sum,item)=>sum+Number(item.net),0)
  });
  const f=summarize(history),r=summarize(reverseHistory);
  const rows=history.map((item,index)=>`<tr><td>${index+1}</td><td>${escapeHtml(item.matchId)}</td><td>${escapeHtml(item.date)}</td><td>${escapeHtml(item.venue||"—")}</td><td class="${scoreClass(item.net)}">${fmtScore(item.net)}</td></tr>`).join("");
  $("#rivalDetailModalBody").innerHTML=`<header class="rival-detail-modal-header"><div><p>对位分析 / 逐场明细</p><h2 id="rivalDetailModalTitle">${escapeHtml(a)} → ${escapeHtml(b)}</h2><strong>${history.length} 场方向记录 · 累计 ${fmtScore(forward)}</strong></div><span class="record-holder-badge">对位详情</span></header>
    <div class="rival-modal-direction-grid">
      <article class="rival-modal-direction is-forward"><header><span>正向</span><strong>${escapeHtml(a)} → ${escapeHtml(b)}</strong><small>${history.length} 场</small></header><dl><div><dt>净积分</dt><dd class="${scoreClass(forward)}">${fmtScore(forward)}</dd></div><div><dt>吃分</dt><dd class="score-pos">${fmtScore(f.eat)}</dd></div><div><dt>被吃分</dt><dd class="score-neg">${f.eaten?`-${f.eaten}`:"0"}</dd></div></dl></article>
      <article class="rival-modal-direction is-reverse"><header><span>反向</span><strong>${escapeHtml(b)} → ${escapeHtml(a)}</strong><small>${reverseHistory.length} 场</small></header><dl><div><dt>净积分</dt><dd class="${scoreClass(reverse)}">${fmtScore(reverse)}</dd></div><div><dt>吃分</dt><dd class="score-pos">${fmtScore(r.eat)}</dd></div><div><dt>被吃分</dt><dd class="score-neg">${r.eaten?`-${r.eaten}`:"0"}</dd></div></dl></article>
    </div>
    <section class="record-modal-section rival-history-section"><span class="rival-eyebrow">正向记录 · ${escapeHtml(a)} → ${escapeHtml(b)}</span><h3>${escapeHtml(a)} → ${escapeHtml(b)} 场次明细</h3>${history.length?`<div class="table-scroll"><table class="rival-detail-table"><thead><tr><th>#</th><th>场次</th><th>日期</th><th>场地</th><th>方向分</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">这个方向暂时没有对位记录。</div>'}</section>
    <footer class="record-modal-footer">历史方向格沿用原始记录；有正式逐局数据的场次以累计吃分和净对位分别统计。</footer>`;
  $("#rivalDetailModalBackdrop").hidden=false;
  document.body.classList.add("modal-open");
}
function syncRivalSelection(){
  const [a,b]=selectedRivalPair||[];
  const matrix=$("#netMatrix");
  if(matrix){
    const columns=[...matrix.querySelectorAll("[data-rival-column]")];
    matrix.querySelectorAll("[data-rival-row]").forEach(row=>{
      const selected=row.dataset.rivalRow===a;
      row.classList.toggle("is-selected-row",selected);
      [...row.children].forEach((cell,i)=>cell.classList.toggle("is-selected-col",i>0&&columns[i-1]?.dataset.rivalColumn===b));
    });
    columns.forEach(cell=>cell.classList.toggle("is-selected-col",cell.dataset.rivalColumn===b));
    matrix.querySelectorAll("[data-rival-a]").forEach(cell=>{
      const active=cell.dataset.rivalA===a&&cell.dataset.rivalB===b;
      cell.classList.toggle("is-selected",active);cell.setAttribute("aria-pressed",String(active));
    });
  }
  $("#rivalSummaryTable")?.querySelectorAll("[data-rival-summary-player]").forEach(card=>{
    const from=card.dataset.rivalSummaryPlayer===a,to=card.dataset.rivalSummaryPlayer===b;
    card.classList.toggle("is-selected-from",from);card.classList.toggle("is-selected-to",to);
    const label=card.querySelector(".rival-flow-role");if(label)label.textContent=from?"攻击方":to?"承受方":"";
  });
}
function showRivalDetail(a,b){
  selectedRivalPair=[a,b];syncRivalSelection();
  const data=activeRivalData(),history=data.rivalHistory?.[a]?.[b]||[],reverseHistory=data.rivalHistory?.[b]?.[a]||[];
  const forwardRaw=Number(data.rivalNet?.[a]?.[b]||0),reverseRaw=Number(data.rivalNet?.[b]?.[a]||0);
  const forward=rivalMode==="average"&&history.length?forwardRaw/history.length:forwardRaw,reverse=rivalMode==="average"&&reverseHistory.length?reverseRaw/reverseHistory.length:reverseRaw;
  const summarize=items=>({
    eat:items.reduce((sum,item)=>sum+(item.eatPoints??Math.max(0,Number(item.net))),0),
    eaten:items.reduce((sum,item)=>sum+(item.eatenPoints??Math.max(0,-Number(item.net))),0),
    net:items.reduce((sum,item)=>sum+Number(item.net),0)
  });
  let f=summarize(history),r=summarize(reverseHistory);
  if(rivalMode==="average"){if(history.length)f={eat:f.eat/history.length,eaten:f.eaten/history.length,net:f.net/history.length};if(reverseHistory.length)r={eat:r.eat/reverseHistory.length,eaten:r.eaten/reverseHistory.length,net:r.net/reverseHistory.length};}
  const target=$("#rivalDetail");
  const html=`<header class="rival-lens-head"><div><span class="rival-eyebrow">已选方向</span><h3>${escapeHtml(a)} → ${escapeHtml(b)}</h3></div><strong>${rivalMode==="average"?"场均":"累计"}</strong></header>
    <div class="rival-pair-comparison">
      <article class="rival-pair-direction is-forward"><header><span>正向</span><strong>${escapeHtml(a)} → ${escapeHtml(b)}</strong><small>${history.length} 场</small></header><dl><div><dt>净积分</dt><dd class="${scoreClass(forward)}">${fmtRivalValue(forward)}</dd></div><div><dt>吃分</dt><dd class="score-pos">${fmtRivalValue(f.eat)}</dd></div><div><dt>被吃分</dt><dd class="score-neg">${fmtRivalEaten(f.eaten)}</dd></div></dl></article>
      <article class="rival-pair-direction is-reverse"><header><span>反向</span><strong>${escapeHtml(b)} → ${escapeHtml(a)}</strong><small>${reverseHistory.length} 场</small></header><dl><div><dt>净积分</dt><dd class="${scoreClass(reverse)}">${reverseHistory.length?fmtRivalValue(reverse):"—"}</dd></div><div><dt>吃分</dt><dd class="score-pos">${reverseHistory.length?fmtRivalValue(r.eat):"—"}</dd></div><div><dt>被吃分</dt><dd class="score-neg">${reverseHistory.length?fmtRivalEaten(r.eaten):"—"}</dd></div></dl></article>
    </div>
    <p class="rival-direction-disclaimer">历史方向格独立保留；逐局复算场次的净对位正负对称、累计吃分独立。当前显示${rivalMode==="average"?"场均":"累计"}口径。</p>
    <button type="button" class="rival-history-action" data-rival-detail-open="${escapeHtml(`${a}|${b}`)}"><span>查看逐场对位明细 →</span><small>${history.length} 场方向记录</small></button>`;
  transitionRivalDetail({
    target,
    update:()=>{
      $("#rivalDetailCard")?.classList.add("has-selection");
      target.className="rival-detail-content";
      target.innerHTML=html;
      syncRivalSelection();
    },
    onUpdated:()=>animateNumbers(target)
  });
}
document.addEventListener("click",e=>{
  const button=e.target.closest("[data-rival-detail-open]");
  if(!button)return;
  const [a,b]=button.dataset.rivalDetailOpen.split("|");
  openRivalDetailModal(a,b);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeRivalDetailModal();});

function scopeOrder(scope){if(scope==="CAREER")return 999;const month=String(scope).match(/^(\d{4})-(\d{2})$/);if(month)return 1000+Number(month[1])*12+Number(month[2]);const n=Number(String(scope).replace(/\D/g,""));return Number.isFinite(n)?n:500;}
function groupPlayerHonors(honors){
  const catalog=HONOR_CATALOG.filter(item=>OFFICIAL_HONOR_IDS.has(item.honorId));
  const map=new Map(catalog.map(item=>[item.honorId,{honorId:item.honorId,name:safeHonorName(item),awards:[]}]));
  honors.filter(h=>OFFICIAL_HONOR_IDS.has(h.honorId)).forEach(h=>{
    const group=map.get(h.honorId);if(group)group.awards.push(h);
  });
  const catalogOrder=Object.fromEntries(catalog.map((item,index)=>[item.honorId,index]));
  return [...map.values()]
    .map(group=>({...group,awards:group.awards.sort((a,b)=>scopeOrder(a.scope)-scopeOrder(b.scope))}))
    .sort((a,b)=>(catalogOrder[a.honorId]??999)-(catalogOrder[b.honorId]??999));
}
const HONOR_ICON_PATHS={
  H001:'<path d="M10 5.5h12v7.3c0 6.1-2.4 9.2-6 9.2s-6-3.1-6-9.2z"/><path d="M10 8H5.5v3.3c0 4.5 2.5 6.4 6.3 6.4M22 8h4.5v3.3c0 4.5-2.5 6.4-6.3 6.4"/><path d="M16 22v4M11.5 26h9M9.5 29h13"/>',
  H002:'<path d="M16 3.5 27 16 16 28.5 5 16Z"/><path d="m9.5 17 6.5-7 6.5 7"/><path d="m12.5 19 3.5-3.5 3.5 3.5"/>',
  H003:'<path d="m16 3.5 3.7 8 8.8 1.1-6.5 6.1 1.7 8.7L16 23.1l-7.7 4.3 1.7-8.7-6.5-6.1 8.8-1.1z"/><path d="m16 10.3 1.7 4 4.3.4-3.2 3 1 4.2-3.8-2.2-3.8 2.2 1-4.2-3.2-3 4.3-.4z" opacity=".65"/>',
  H004:'<rect x="5" y="6" width="22" height="21" rx="3"/><path d="M10 3v6M22 3v6M5 12h22"/><path d="m16 15 1.5 3 3.5.5-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.5-.5z"/>'
};
function renderHonorIcon(honorId){
  const paths=HONOR_ICON_PATHS[honorId];
  return paths?`<svg class="profile-honor-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g transform="scale(.75)">${paths}</g></svg>`:"";
}
function profileHonorRowHtml(group){
  const earned=group.awards.length>0;
  const scopes=earned?group.awards.map(h=>h.scope==="CAREER"?"生涯":h.honorId==="H004"?monthLabel(h.scope):h.scope).join(" · "):"尚未获得";
  const content=`<span class="profile-honor-name"><span class="profile-honor-title">${renderHonorIcon(group.honorId)}<strong>${escapeHtml(safeHonorName(group))}</strong></span><b>×${group.awards.length}</b></span><span class="profile-honor-seasons">${escapeHtml(scopes)}</span>`;
  if(!earned)return `<div class="profile-honor-row is-unearned" aria-disabled="true">${content}</div>`;
  return `<button type="button" class="profile-honor-row profile-honor-clickable" data-profile-honor="${escapeHtml(group.honorId)}" aria-label="查看${escapeHtml(safeHonorName(group))}荣誉履历">${content}</button>`;
}
function ensureProfileHonorModal(){
  if($("#profileHonorModalBackdrop"))return;
  document.body.insertAdjacentHTML("beforeend",`<div class="honor-modal-backdrop profile-honor-modal-backdrop" id="profileHonorModalBackdrop" hidden><section class="honor-modal profile-honor-modal" role="dialog" aria-modal="true" aria-labelledby="profileHonorModalTitle"><button type="button" class="honor-modal-close" id="profileHonorModalClose" aria-label="关闭">×</button><div id="profileHonorModalBody"></div></section></div>`);
  $("#profileHonorModalBackdrop").addEventListener("mousedown",e=>{if(e.target.id==="profileHonorModalBackdrop")closeProfileHonorModal();});
  $("#profileHonorModalClose").addEventListener("click",closeProfileHonorModal);
}
function closeProfileHonorModal(){
  const backdrop=$("#profileHonorModalBackdrop");if(!backdrop||backdrop.hidden)return;
  backdrop.hidden=true;
  if($("#matchModalBackdrop")?.hidden!==false)document.body.classList.remove("modal-open");
}
function honorWinnerRow(award){
  return (award?.details?.ranking||[]).find(row=>row.playerId===award.ownerPlayerId)||(award?.details?.ranking||[]).find(row=>row.player===award?.details?.winner)||null;
}
function honorStatHtml(label,value,className=""){
  return `<div><span>${escapeHtml(label)}</span><b class="${escapeHtml(className)}">${escapeHtml(value)}</b></div>`;
}
function championRankingHtml(award){
  const rows=award?.details?.ranking||[];
  return `<section class="profile-honor-ranking"><h4>赛季完整排名</h4><div class="profile-honor-ranking-scroll"><table><thead><tr><th>排名</th><th>牌手</th><th>累计总积分</th><th>场均积分</th><th>MVP场次积分</th><th>正分场次积分</th><th>爆发场次积分</th></tr></thead><tbody>${rows.map(row=>{const m=row.metrics||{};return `<tr><td>#${row.rank}</td><td>${escapeHtml(row.player)}</td><td class="${scoreClass(m.total)}">${escapeHtml(fmtScore(m.total||0))}</td><td>${escapeHtml(fmtAvg(m.average||0))}</td><td class="${scoreClass(m.mvpPoints)}">${escapeHtml(fmtScore(m.mvpPoints||0))}</td><td class="${scoreClass(m.positivePoints)}">${escapeHtml(fmtScore(m.positivePoints||0))}</td><td class="${scoreClass(m.explosionPoints)}">${escapeHtml(fmtScore(m.explosionPoints||0))}</td></tr>`}).join("")}</tbody></table></div></section>`;
}
function mvpRankingHtml(award){
  const rows=award?.details?.ranking||[];
  return `<section class="profile-honor-ranking"><h4>赛季完整排名</h4><div class="profile-honor-ranking-scroll"><table class="mvp-ranking-table"><thead><tr><th>排名</th><th>牌手</th><th>累计MVP星数</th><th>MVP次数</th><th>★</th><th>★★</th><th>★★★</th><th>★★★★</th><th>★★★★★</th><th>MVP场次累计积分</th><th>MVP率</th></tr></thead><tbody>${rows.map(row=>{const m=row.metrics||{};return `<tr><td>#${row.rank}</td><td>${escapeHtml(row.player)}</td><td>${Number(m.totalStars||0)}★</td><td>${Number(m.mvpCount||0)}</td><td>${Number(m.oneStar||0)}</td><td>${Number(m.twoStar||0)}</td><td>${Number(m.threeStar||0)}</td><td>${Number(m.fourStar||0)}</td><td>${Number(m.fiveStar||0)}</td><td class="${scoreClass(m.mvpPoints)}">${escapeHtml(fmtScore(m.mvpPoints||0))}</td><td>${escapeHtml(fmtPct(m.mvpRate||0))}</td></tr>`}).join("")}</tbody></table></div></section>`;
}
function profileHonorSeasonCardHtml({award,title,summary,body,isOpen=false}){
  const panelId=`profile-honor-season-${award.honorId||"honor"}-${award.scope||"season"}`.replace(/[^A-Za-z0-9_-]/g,"-");
  return `<article class="profile-honor-season-card ${isOpen?"is-open":""}" data-profile-honor-season><button type="button" class="profile-honor-season-toggle" data-profile-honor-season-toggle aria-expanded="${isOpen?"true":"false"}" aria-controls="${escapeHtml(panelId)}"><span class="profile-honor-season-title"><small>${escapeHtml(award.honorId==="H004"?monthLabel(award.scope):award.scope)}</small><strong>${escapeHtml(title)}</strong></span><b class="profile-honor-season-summary">${escapeHtml(summary)}</b><span class="profile-honor-season-chevron" aria-hidden="true"></span></button><div class="profile-honor-season-collapse" id="${escapeHtml(panelId)}" aria-hidden="${isOpen?"false":"true"}" ${isOpen?"":"inert"}><div class="profile-honor-season-clip"><div class="profile-honor-season-content">${body}</div></div></div></article>`;
}
function championSeasonDetailHtml(award,isOpen=false){
  const row=honorWinnerRow(award),m=row?.metrics||{},tie=award?.details?.tiebreak||{},basis=tie.triggered?(tie.decidedLabel||"全部条件相同"):"累计总积分";
  const winner=award.details?.winner||"—";
  const body=`<div class="profile-honor-winner">获奖者：<strong>${escapeHtml(winner)}</strong> · 赛季排名 #${row?.rank||1}</div><div class="profile-honor-metric-grid champion-metrics">${honorStatHtml("累计总积分",fmtScore(m.total||0),scoreClass(m.total||0))}${honorStatHtml("场均积分",fmtAvg(m.average||0))}${honorStatHtml("MVP场次积分",fmtScore(m.mvpPoints||0),scoreClass(m.mvpPoints||0))}${honorStatHtml("正分场次积分",fmtScore(m.positivePoints||0),scoreClass(m.positivePoints||0))}${honorStatHtml("爆发场次积分",fmtScore(m.explosionPoints||0),scoreClass(m.explosionPoints||0))}</div><div class="profile-honor-decision"><span>同分决胜：<b>${tie.triggered?"已触发":"未触发"}</b></span><span>最终依据：<b>${escapeHtml(basis)}</b></span><p>${escapeHtml(tie.summary||"本赛季由累计总积分直接决出冠军，未触发同分决胜。")}</p></div>${championRankingHtml(award)}<details class="profile-honor-rule"><summary>查看荣誉规则</summary><p>${escapeHtml(award.details?.rule||honorCatalogItem("H001")?.rule||"")}</p></details>`;
  return profileHonorSeasonCardHtml({award,title:honorDisplayName("H001","MOAP赛季总冠军"),summary:winner,body,isOpen});
}
function peakSeasonDetailHtml(award,isOpen=false){
  const rows=award?.details?.ranking||[],winner=honorWinnerRow(award),match=winner?.peakMatch||award?.details?.evidence?.[0]||{};
  const score=Number(winner?.metrics?.peakScore??award.value??0);
  const ranking=`<section class="profile-honor-ranking"><h4>巅峰赛全场排名</h4><div class="profile-honor-ranking-scroll"><table><thead><tr><th>排名</th><th>牌手</th><th>最终积分</th></tr></thead><tbody>${rows.map(row=>`<tr><td>#${row.rank}</td><td>${escapeHtml(row.player)}</td><td class="${scoreClass(row.value)}">${escapeHtml(fmtScore(row.value))}</td></tr>`).join("")}</tbody></table></div></section>`;
  const body=`<div class="profile-honor-winner">获奖者：<strong>${escapeHtml(award.details?.winner||"—")}</strong> · ${escapeHtml(match.matchId||"—")}</div><div class="profile-honor-metric-grid champion-metrics">${honorStatHtml("巅峰赛最终积分",`${fmtScore(score)}分`,scoreClass(score))}${honorStatHtml("场次",match.matchId||"—")}${honorStatHtml("赛季 / 场次",`${match.season||award.scope} · 第${match.round||"—"}场`)}${honorStatHtml("日期",match.date||"—")}${honorStatHtml("场次类型",matchTypeLabel(match.matchType))}${honorStatHtml("场地",match.venue||"—")}${honorStatHtml("最终MVP",match.isMvp?"是":"否")}</div><div class="profile-honor-decision"><p>巅峰赛全场最高分并列时共同获得冠军，不设额外决胜。</p></div>${ranking}<details class="profile-honor-rule"><summary>查看荣誉规则</summary><p>${escapeHtml(award.details?.rule||honorCatalogItem("H002")?.rule||"")}</p></details>`;
  return profileHonorSeasonCardHtml({award,title:"MOAP巅峰赛冠军",summary:`${fmtScore(score)}分`,body,isOpen});
}
function mvpMatchDetailHtml(match){
  const label=[match.matchId,match.round? `第${match.round}场`:""].filter(Boolean).join(" · ");
  return `<div class="profile-mvp-match"><div><strong>${escapeHtml(label||"—")}</strong><span>${escapeHtml(match.date||"—")} · ${escapeHtml(matchTypeLabel(match.matchType))}</span></div><b class="${scoreClass(match.score)}">${escapeHtml(fmtScore(match.score))}</b><em aria-label="${match.starLevel}星">${escapeHtml(match.starText||formatMvpStars(match.starLevel))}</em></div>`;
}
function mvpSeasonDetailHtml(award,isOpen=false){
  const row=honorWinnerRow(award),m=row?.metrics||{},matches=row?.mvpMatches||[],tie=award?.details?.tiebreak||{},basis=tie.triggered?(tie.decidedLabel||"全部条件相同"):"累计MVP星数";
  const stars=`${Number(m.totalStars||0)}★`;
  const body=`<div class="profile-honor-winner">获奖者：<strong>${escapeHtml(award.details?.winner||"—")}</strong> · 赛季排名 #${row?.rank||1}</div><div class="profile-honor-metric-grid mvp-star-metrics">${honorStatHtml("累计MVP星数",stars)}${honorStatHtml("MVP次数",`${Number(m.mvpCount||0)}次`)}${honorStatHtml("★",`${Number(m.oneStar||0)}次`)}${honorStatHtml("★★",`${Number(m.twoStar||0)}次`)}${honorStatHtml("★★★",`${Number(m.threeStar||0)}次`)}${honorStatHtml("★★★★",`${Number(m.fourStar||0)}次`)}${honorStatHtml("★★★★★",`${Number(m.fiveStar||0)}次`)}${honorStatHtml("MVP场次累计积分",fmtScore(m.mvpPoints||0),scoreClass(m.mvpPoints||0))}${honorStatHtml("MVP率",fmtPct(m.mvpRate||0))}</div><div class="profile-honor-decision"><span>同星决胜：<b>${tie.triggered?"已触发":"未触发"}</b></span><span>最终依据：<b>${escapeHtml(basis)}</b></span><p>${escapeHtml(tie.summary||"本赛季由累计MVP星数直接决出年度最有价值牌手，未触发同星决胜。")}</p></div>${mvpRankingHtml(award)}<section class="profile-mvp-matches"><h4>每场MVP明细</h4>${matches.map(mvpMatchDetailHtml).join("")||'<div class="empty compact">暂无MVP明细</div>'}</section><details class="profile-honor-rule"><summary>查看荣誉规则</summary><p>${escapeHtml(award.details?.rule||honorCatalogItem("H003")?.rule||"")}</p></details>`;
  return profileHonorSeasonCardHtml({award,title:"MOAP年度最有价值牌手",summary:stars,body,isOpen});
}
function monthlyHonorRankingHtml(award){
  const rows=award?.details?.ranking||[];
  return `<section class="profile-honor-ranking"><h4>当月有效月资格排名</h4><div class="profile-honor-ranking-scroll"><table><thead><tr><th>排名</th><th>牌手</th><th>有效场次</th><th>MVP星效</th><th>累计星数</th><th>MVP次数</th><th>MVP场次累计积分</th><th>场均积分</th></tr></thead><tbody>${rows.map(row=>{const m=row.metrics||{};return `<tr><td>#${row.rank}</td><td>${escapeHtml(row.player)}</td><td>${Number(m.games||0)}</td><td>${Number(m.starEfficiency||0).toFixed(2)}</td><td>${Number(m.totalStars||0)}★</td><td>${Number(m.mvpCount||0)}</td><td>${escapeHtml(fmtScore(m.mvpPoints||0))}</td><td>${escapeHtml(fmtAvg(m.average))}</td></tr>`}).join("")}</tbody></table></div></section>`;
}
function monthlyHonorDetailHtml(award,isOpen=false){
  const row=honorWinnerRow(award),m=row?.metrics||{},matches=row?.mvpMatches||[],tie=award?.details?.tiebreak||{};
  const body=`<div class="profile-honor-winner">获奖者：<strong>${escapeHtml(award.details?.winner||"—")}</strong> · ${escapeHtml(monthLabel(award.scope))}</div><div class="profile-honor-metric-grid mvp-star-metrics">${honorStatHtml("MVP星效",`${Number(m.starEfficiency||0).toFixed(2)}星/场`)}${honorStatHtml("有效参赛场次",`${Number(m.games||0)}场`)}${honorStatHtml("MVP累计星数",`${Number(m.totalStars||0)}★`)}${honorStatHtml("MVP次数",`${Number(m.mvpCount||0)}次`)}${honorStatHtml("MVP场次累计积分",fmtScore(m.mvpPoints||0),scoreClass(m.mvpPoints||0))}${honorStatHtml("场均积分",fmtAvg(m.average))}</div><div class="profile-honor-decision"><span>同分决胜：<b>${tie.triggered?"已触发":"未触发"}</b></span><span>最终依据：<b>${escapeHtml(tie.decidedLabel||"MVP星效")}</b></span><p>${escapeHtml(tie.summary||"由MVP星效直接决出月最佳牌手。")}</p></div>${monthlyHonorRankingHtml(award)}<section class="profile-mvp-matches"><h4>当月MVP明细</h4>${matches.map(mvpMatchDetailHtml).join("")||'<div class="empty compact">当月暂无MVP记录</div>'}</section><details class="profile-honor-rule"><summary>查看荣誉规则</summary><p>${escapeHtml(award.details?.rule||honorCatalogItem("H004")?.rule||"")}</p></details>`;
  return profileHonorSeasonCardHtml({award,title:"MOAP月最佳牌手",summary:`${Number(m.starEfficiency||0).toFixed(2)}星/场`,body,isOpen});
}
function openProfileHonorModal(honorId){
  const group=groupPlayerHonors(state.honors[currentPlayer]||[]).find(item=>item.honorId===honorId);
  if(!group?.awards?.length)return;
  ensureProfileHonorModal();
  const player=state.players.find(item=>item.playerId===currentPlayer);
  const seasonSummary=group.awards.map(award=>award.honorId==="H003"?`${award.scope} · ${Number(honorWinnerRow(award)?.metrics?.totalStars||0)}★`:award.honorId==="H004"?`${monthLabel(award.scope)} · ${Number(honorWinnerRow(award)?.metrics?.starEfficiency||0).toFixed(2)}星/场`:award.scope).join(" · ");
  $("#profileHonorModalBody").innerHTML=`<header class="profile-honor-modal-header"><p>${escapeHtml(player?.name||"牌手")} · 荣誉履历</p><h2 id="profileHonorModalTitle">${escapeHtml(safeHonorName(group))}</h2><strong>生涯获得 ${group.awards.length} 次</strong><small>${escapeHtml(seasonSummary)}</small></header><div class="profile-honor-season-list">${group.awards.map((award,index)=>{const isLatest=index===group.awards.length-1;return award.honorId==="H001"?championSeasonDetailHtml(award,isLatest):award.honorId==="H002"?peakSeasonDetailHtml(award,isLatest):award.honorId==="H003"?mvpSeasonDetailHtml(award,isLatest):monthlyHonorDetailHtml(award,isLatest)}).join("")}</div>`;
  const backdrop=$("#profileHonorModalBackdrop");backdrop.hidden=false;document.body.classList.add("modal-open");
  const panel=backdrop.querySelector(".profile-honor-modal");if(panel)panel.scrollTop=0;
}
function setProfileHonorSeasonOpen(card,isOpen){
  const toggle=card?.querySelector("[data-profile-honor-season-toggle]"),panel=card?.querySelector(".profile-honor-season-collapse");
  if(!card||!toggle||!panel)return;
  if(panel._profileHonorTransitionEnd)panel.removeEventListener("transitionend",panel._profileHonorTransitionEnd);
  const currentHeight=panel.getBoundingClientRect().height;
  panel.style.height=`${currentHeight}px`;
  panel.getBoundingClientRect();
  if(isOpen)panel.removeAttribute("inert");
  card.classList.toggle("is-open",isOpen);
  toggle.setAttribute("aria-expanded",isOpen?"true":"false");
  panel.setAttribute("aria-hidden",isOpen?"false":"true");
  if(!isOpen)panel.setAttribute("inert","");
  if(prefersReducedMotion()){
    panel.style.height=isOpen?"auto":"0px";
    return;
  }
  panel.style.height=`${isOpen?panel.scrollHeight:0}px`;
  const finish=event=>{
    if(event.target!==panel||event.propertyName!=="height")return;
    panel.removeEventListener("transitionend",finish);
    panel._profileHonorTransitionEnd=null;
    panel.style.height=card.classList.contains("is-open")?"auto":"0px";
  };
  panel._profileHonorTransitionEnd=finish;
  panel.addEventListener("transitionend",finish);
}
document.addEventListener("click",e=>{
  const toggle=e.target.closest("[data-profile-honor-season-toggle]");
  if(toggle){
    const card=toggle.closest("[data-profile-honor-season]");
    setProfileHonorSeasonOpen(card,!card?.classList.contains("is-open"));
    return;
  }
  const trigger=e.target.closest("[data-profile-honor]");if(trigger)openProfileHonorModal(trigger.dataset.profileHonor);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeProfileHonorModal();});
function renderGoatRows(sel,limit=5){
  const rows=[...(state.goat||[])].sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||b.goatIndex-a.goatIndex).slice(0,limit);
  $(sel).innerHTML=rows.map(r=>{
    const b=r.breakdown||{};
    const change=Number(r.indexChange||0);
    const changeText=change>0?`+${change.toFixed(1)}`:change<0?change.toFixed(1):"—";
    return `<div class="goat-row goat-row-v2" data-rank-movement="${Number(r.movement||0)}"><span class="rank ${r.rank===1?"top":""}">${r.rank==null?"—":String(r.rank).padStart(2,"0")}</span><div><div class="goat-row-title"><button type="button" class="goat-detail-trigger" data-goat-detail="${escapeHtml(r.playerId)}" aria-haspopup="dialog" title="查看评分明细">${escapeHtml(r.player)} <span aria-hidden="true">↗</span></button><span class="muted">${escapeHtml(r.evaluation?.label||"")}</span></div><div class="goat-breakdown-mini"><span>竞技 ${Number(b.performance?.score||0).toFixed(1)}</span><span>MVP ${Number(b.mvp?.score||0).toFixed(1)}</span><span>荣誉 ${Number(b.honors?.score||0).toFixed(1)}</span><span>纪录 ${Number(b.records?.score||0).toFixed(1)}</span><span>稳定 ${Number(b.stability?.score||0).toFixed(1)}</span></div><div class="bar"><i style="width:${Math.max(3,Math.min(100,Number(r.goatIndex||0)))}%"></i></div></div><div class="goat-score-v2"><span>指数</span><b>${Number(r.goatIndex||0).toFixed(1)}</b><small class="${change>0?"score-pos":change<0?"score-neg":""}">${changeText}</small></div></div>`;
  }).join("")||'<div class="empty">暂无GOAT评分</div>';
}
const goatDialog=$("#goatDetailDialog");
let goatDialogTrigger=null;
document.addEventListener("click",event=>{
  const scope=event.target.closest("[data-ability-scope]");
  if(scope){abilityScope=scope.dataset.abilityScope;const root=$("#playerAbilityProfile");renderAbilityProfile(root,state,currentPlayer,abilityScope);[...root.querySelectorAll("[data-ability-scope]")].find(b=>b.dataset.abilityScope===abilityScope)?.focus({preventScroll:true});return;}
  const trigger=event.target.closest("[data-goat-detail]");
  if(!trigger||!goatDialog)return;
  const row=state.goat?.find(r=>r.playerId===trigger.dataset.goatDetail);
  if(!row)return;
  $("#goatDetailTitle").textContent=row.player+" · GOAT 评分明细";
  $("#goatDetailBody").innerHTML=goatDetailsHtml(row,state.goatMethodology);
  goatDialogTrigger=trigger;
  if(!goatDialog.open)goatDialog.showModal();
  goatDialog.scrollTop=0;
});
$("#goatDetailClose")?.addEventListener("click",()=>goatDialog?.close());
goatDialog?.addEventListener("click",event=>{if(event.target===goatDialog){const rect=goatDialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)goatDialog.close();}});
goatDialog?.addEventListener("close",()=>{goatDialogTrigger?.focus({preventScroll:true});goatDialogTrigger=null;});
function renderSystem(){
  const systemLabels={
    PASS:"通过",FAIL:"异常","CHECK WARNINGS":"需要检查",
    "LIVE DATA VERIFIED":"实时数据已验证",
    "v10.1 LTS Official":"v10.1 长期维护",
    "Official LTS Release":"长期维护版本",
    "OFFICIAL VERIFIED":"已验证",
    "Official Feature Release":"功能版本",
    "Official Match Normalization":"规范牌局校验",
    "official matches.id":"规范牌局 · 场次编号",
    "official match_results.id":"规范牌局成绩 · 成绩编号",
    "award_results":"荣誉结果记录",
    "match_results.player_id":"牌局成绩 · 牌手关联",
    "matches.season_id":"牌局 · 赛季字段",
    "match_results.score/is_absent":"牌局成绩 · 得分与缺席状态",
    "match_results→matches":"成绩记录 → 牌局记录",
    "matches.matchId":"牌局 · 场次编号",
    "season + round":"赛季与轮次",
    "match.results.score":"牌局成绩 · 得分",
    "match.results.playerId":"牌局成绩 · 牌手关联",
    "MVP score = max score":"MVP 得分等于本场最高分",
    "matchup_transfers：方向格可为正/负/0，A→B 与 B→A 独立":"精准对位记录 · 方向格可为正、负或零，双向独立",
    "只累计该牌手作为行方向(from_player_id)的所有格":"只累计该牌手作为攻击方的方向格",
    "Results.ResultID":"牌局成绩 · 成绩编号",
    "Matches.MatchID":"牌局 · 场次编号",
    "Award_Engine_Registry":"荣誉登记记录",
    "Results.PlayerID":"牌局成绩 · 牌手关联",
    "Results.Season":"牌局成绩 · 赛季字段",
    "Results.Score/IsAbsent":"牌局成绩 · 得分与缺席状态",
    "Results→Matches":"成绩记录 → 牌局记录",
    "ResultID 唯一性":"牌局成绩编号唯一",
    "Matches 表 MatchID 唯一性":"场次编号唯一",
    "Registry HonorID 唯一性":"荣誉编号唯一",
    "缺失 PlayerID":"成绩关联牌手缺失",
    "缺失 Season":"牌局赛季缺失",
    "非缺席但缺失 Score":"有效牌手成绩缺失",
    "Result MatchID 未登记":"成绩关联牌局缺失",
    "Result MatchID 未在 Matches 登记":"成绩关联牌局缺失",
    "Rule_Book 与 Registry 缺口":"荣誉规则与登记记录不一致",
    "牌局成绩 ResultID 唯一性":"牌局成绩编号唯一",
    "牌局 MatchID 唯一性":"场次编号唯一",
    "正式比赛编号连续":"场次编号连续",
    "正式比赛编号唯一":"场次编号唯一",
    "正式赛季轮次连续":"赛季轮次连续",
    "正式成绩与对位外键有效":"牌局成绩与对位关联有效",
    "比赛ID唯一性":"牌局 ID 唯一性",
    "精准对位行和对应比赛总分":"精准对位行和对应牌局总分",
    "缺失PlayerID":"成绩关联牌手缺失"
  };
  const present=value=>{
    if(value===undefined||value===null||value==="")return "—";
    const source=String(value);
    const display=Object.hasOwn(systemLabels,source)?systemLabels[source]:source;
    return escapeHtml(display.replaceAll("MOAP Official","MOAP").replaceAll("官方荣誉","荣誉").replaceAll("联盟","历史").replaceAll("正式比赛","牌局"));
  };
  const version=state.version||{};
  const meta=state.meta||{};
  const checks=Array.isArray(state.healthChecks)?state.healthChecks:[];
  const passCount=checks.filter(check=>check?.result==="PASS").length;
  const totalChecks=checks.length;
  const healthScore=meta.healthScore;
  const healthScoreNumber=Number(healthScore);
  const healthValue=healthScore===undefined||healthScore===null||healthScore===""?"—":`${present(healthScore)}%`;
  const healthVerified=totalChecks>0&&healthScoreNumber===100;
  const matchesCount=Array.isArray(state.matches)?state.matches.length:0;
  const resultCount=meta.results===undefined||meta.results===null||meta.results===""?"—":`${present(meta.results)} 条牌局成绩`;
  $("#systemHealthValue").textContent=healthValue;
  $("#systemHealthStatus").textContent=healthVerified?"已验证":"需要检查";
  $("#systemHealthValue").className=healthVerified?"is-verified":"is-review";
  $("#systemHealthStatus").className=healthVerified?"is-verified":"is-review";
  $("#systemKpis").innerHTML=[
    ["系统版本",present(version.version),"数据平台版本","version"],
    ["数据认证",present(version.certification),`公式校验：${present(version.formulaIntegrity)}`,"certification"],
    ["牌局数据",`${matchesCount} 场`,resultCount,"dataset"],
    ["审计通过",`${passCount} / ${totalChecks}`,totalChecks===0?"暂无审计数据":passCount===totalChecks?"全部检查通过":`存在 ${totalChecks-passCount} 项异常`,"integrity"]
  ].map(([label,value,metaText,kind])=>`<div class="system-signal" data-signal="${kind}"><span class="system-signal-label">${label}</span><strong class="system-signal-value">${value}</strong><small class="system-signal-meta">${metaText}</small></div>`).join("");
  const healthList=$("#healthList");
  healthList.innerHTML=checks.length?checks.map((health,index)=>{
    const details=Array.isArray(health?.details)?health.details:[];
    const result=health?.result;
    const resultClass=result==="PASS"?"is-pass":"is-issue";
    const foundNumber=Number(health?.found);
    const foundText=Number.isFinite(foundNumber)?`${foundNumber} 项异常`:"—";
    const detailMarkup=details.length?`<div class="system-audit-details"><span>异常详情</span><ul>${details.map(item=>`<li>${present(item)}</li>`).join("")}</ul></div>`:"";
    return `<article class="system-audit-row ${resultClass}" data-check-index="${index}"><div class="system-audit-row-main"><div class="system-audit-row-title"><span class="system-audit-id">${present(health?.id)}</span><strong>${present(health?.item)}</strong></div><div class="system-audit-result ${resultClass}">${result==="PASS"?iconSvg("audit-check","system-audit-check-icon"):""}<span>${present(result)}</span></div><p class="system-audit-evidence">${present(health?.evidence)}</p><small class="system-audit-found">${foundText}</small>${detailMarkup}</div></article>`;
  }).join(""):"<div class=\"system-audit-empty\"><strong>暂无可用审计检查</strong><span>暂无可用数据检查</span></div>";
  $("#systemAuditPassCount").textContent=`${passCount} / ${totalChecks} 通过`;
  const auditHolder=$("#systemHandAudit");if(auditHolder){try{const audit=buildHandAudit(currentHandCatalog()),c=audit.counts;const rows=[["收录场次",c.matches+"场"],["正式成绩已关联",audit.linked+"场"],["正式结算已关联",audit.verified+"场"],["累计局数",c.hands+"局"],["胡牌局数",c.winHands+"局"],["胡牌人次",c.wins+"次"],["自摸",c.self+"次"],["点炮胡",c.discard+"次"],["流局",c.draw+"局"],["一炮双响",c.double+"局"],["实际吃分",c.eat+"分"],["花牌事件",audit.flowerEvents+"次"],["花牌总张数",audit.flowerCards+"张"]];auditHolder.innerHTML='<dl class="system-manifest">'+rows.map(([label,value])=>'<div class="system-manifest-row"><dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(value)+'</dd></div>').join("")+'</dl><div class="system-audit-list">'+audit.checks.map(check=>'<article class="system-audit-row '+(check.ok?"is-pass":"is-issue")+'"><div class="system-audit-row-main"><strong>'+escapeHtml(check.label)+'</strong><div class="system-audit-result '+(check.ok?"is-pass":"is-issue")+'">'+(check.ok?"通过":"需要检查")+'</div></div></article>').join("")+'</div>'+audit.issues.map(i=>'<p class="muted">'+escapeHtml(i.id+"："+i.reason)+'</p>').join("");}catch(error){auditHolder.textContent="逐局专项审计无法完成："+String(error.message||error);}}
  $("#versionInfo").innerHTML=[
    ["发布日期",version.releaseDate],["发布阶段",version.releaseStage],["当前状态",version.currentStatus],
    ["GOAT 模型",state.goatMethodology||"GOAT 五维固定评分模型"]
  ].map(([label,value])=>`<div class="system-manifest-row"><dt>${label}</dt><dd>${present(value)}</dd></div>`).join("");
}

$("#exportBtn").addEventListener("click",()=>{
  animateIconClick($("#exportBtn [data-motion-icon='download']"),{kind:"download"});
  const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json;charset=utf-8"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="MOAP_cloud_data.json";a.click();URL.revokeObjectURL(a.href);
  toast("当前云端数据快照已导出");
});



function initImmersiveBackground(){
  const bg=$("#ambientBackground");
  if(!bg||bg.dataset.ready==="1")return;
  bg.dataset.ready="1";
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const lowCpu=Number(navigator.hardwareConcurrency||8)<=4;
  const lowMemory=Number(navigator.deviceMemory||8)<=4;
  if(reduced||lowCpu||lowMemory){
    document.documentElement.classList.add("ambient-reduced");
  }
  if(lowCpu||lowMemory)document.documentElement.classList.add("motion-lite");
}

function boot(){
  initImmersiveBackground();
  initAnimationSystem();
  initNav(); populateSelects(); initEntry(); initPremiumDropdownSystem();
  showView("overview",{immediate:true});appBooted=true;
}

async function start(){
  const gate=document.querySelector("#authGate");
  if(gate) gate.hidden=true;
  document.querySelector("#appShell").hidden=false;

  // 先显示认证基线快照，再同步 Supabase 实时数据。
  // 即使网络、API Key 或 RLS 出错，页面也不会再变成空白数据。
  if(!appBooted)boot();
  const snapshot = state;
  void monthlyHonorReady.then(() => {
    if (!monthlyHonorSupport || state !== snapshot) return;
    const system = mergeMonthlyHonorSystem({ honors: snapshot.honors, board: snapshot.honorBoard }, snapshot.players, snapshot.matches);
    snapshot.honorBoard = system.board;
    monthlyBriefCache.clear();seasonHonorCache.clear();
    if (renderedViews.has("overview")) {renderOverviewSeasonHonors();renderMonthlyReport();}
  });

  const badge=document.querySelector("#accountBadge");
  if(!MOAP_CONFIG.supabaseUrl || !MOAP_CONFIG.supabaseKey){
    currentRole="readonly";cloudSyncError=new Error("缺少云端配置");updateCloudSyncStatus();
    if(badge){badge.hidden=false;badge.textContent=`认证基线模式 · 缺少云端配置 · ${CERTIFIED_BASELINE_LABEL}`;}
    const entryStatus=$("#entryConnectionStatus"),entryNote=$("#entryConnectionNote");
    if(entryStatus)entryStatus.textContent="基线数据";
    if(entryNote)entryNote.textContent=`当前使用${CERTIFIED_BASELINE_LABEL}`;
    initNav();
    toast(`缺少 Supabase 配置，当前显示${CERTIFIED_BASELINE_LABEL}。`);
    return;
  }

  try{
    await reloadCloudData();
    updateCloudSyncStatus();
  }catch(err){
    console.error(err);
    currentRole="readonly";
    if(badge){badge.hidden=false;badge.textContent=`认证基线模式 · 同步失败 · ${CERTIFIED_BASELINE_LABEL}`;}
    document.querySelector("#healthBadge").textContent=`云端同步失败 · ${CERTIFIED_BASELINE_LABEL}`;
    const entryStatus=$("#entryConnectionStatus"),entryNote=$("#entryConnectionNote");
    if(entryStatus)entryStatus.textContent="未连接";
    if(entryNote)entryNote.textContent=`当前使用${CERTIFIED_BASELINE_LABEL}`;
    initNav();
    if(currentView==="entry") currentView="overview";
    showView(currentView);
    toast(`云端同步失败，当前显示${CERTIFIED_BASELINE_LABEL}：${err.message||String(err)}`);
  }
}
start();
