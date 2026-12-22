import { isPeakMatch } from "./match-format.js";
// User-confirmed S3 closure on 2026-12-21; MOAP0082 is the final official match.
export const S3_CLOSURE=Object.freeze({date:"2026-12-21",lastMatchId:"MOAP0082",firstMatch:48,lastMatch:82});
export const S3_END_NOT_BEFORE=S3_CLOSURE.date;
export function beijingDate(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return values.year+"-"+values.month+"-"+values.day;
}
const finalScores={P001:6,P002:20,P003:-18,P004:-8};
const activeResults=m=>(m?.results||[]).filter(r=>!r.isAbsent&&r.score!=null);
export function isS3SettlementReady(matches=[]){
 const season=matches.filter(m=>m.season==="S3");
 const expected=Array.from({length:S3_CLOSURE.lastMatch-S3_CLOSURE.firstMatch+1},(_,i)=>"MOAP"+String(i+S3_CLOSURE.firstMatch).padStart(4,"0"));
 if(season.length!==expected.length||new Set(season.map(m=>m.matchId)).size!==expected.length||!expected.every(id=>season.some(m=>m.matchId===id)))return false;
 if(!season.every(m=>{const rows=activeResults(m);return m.status==="official"&&[4,5].includes(rows.length)&&new Set(rows.map(r=>r.playerId)).size===rows.length&&rows.every(r=>Number.isInteger(r.score))&&rows.reduce((s,r)=>s+r.score,0)===0&&m.date&&m.date<=S3_CLOSURE.date;}))return false;
 const last=season.find(m=>m.matchId===S3_CLOSURE.lastMatchId),rows=activeResults(last);
 return last?.approvedHandSettlement===true&&rows.length===4&&rows.every(r=>Object.hasOwn(finalScores,r.playerId)&&finalScores[r.playerId]===r.score);
}
export function normalizeSeasonStatuses(declared=[],matches=[],{today=beijingDate(),baseline=false}={}){
 const byId=new Map(declared.filter(s=>s?.id).map(s=>[s.id,s]));
 const ids=[...new Set([...byId.keys(),...matches.map(m=>m.season).filter(Boolean)])].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
 return ids.map(id=>{
   const raw=byId.get(id),sourceStatus=raw?.status??null,sourceEndDate=raw?.end_date??raw?.endDate??null;
   let status=sourceStatus||(baseline&&["S1","S2"].includes(id)?"closed":"unknown"),statusNote="",settlementReady;
   if(id==="S3"){
     const closed=today>=S3_CLOSURE.date;
     status=closed?"closed":"active";
     settlementReady=closed&&isS3SettlementReady(matches);
     statusNote=!closed?"赛季荣誉为实时暂列。":settlementReady?"2026-12-21确认赛季结束，第82场为最终场次，正式荣誉按完整成绩结算。":"赛季已于2026-12-21正式结束，等待第82场及全部正式场次同步核验后颁发赛季荣誉。";
   }
   return {...raw,id,name:raw?.name||id,status,sourceStatus,sourceEndDate,endDate:id==="S3"?S3_CLOSURE.date:sourceEndDate,statusNote,...(id==="S3"?{settlementReady,closingMatchId:S3_CLOSURE.lastMatchId}:{})};
 });
}

// Keep the live leaderboard, but only settle awards earned at this cutoff.
// An active or unknown season can only award its one completed peak match.
export function settleSeasonHonors(system, seasons, matches, fullArchive = matches) {
  const byId = new Map(seasons.map(season => [season.id, season]));
  const visible = new Set(matches.map(m => m.matchId));
  const incomplete = new Set(fullArchive.filter(m => !visible.has(m.matchId)).map(m => m.season));
  const peaks = new Map();
  for (const m of matches.filter(isPeakMatch)) {
    const scores = (m.results || []).filter(r => !r.isAbsent);
    const complete = (m.status == null || m.status === "official") &&
      [4,5].includes(scores.length) && new Set(scores.map(r => r.playerId)).size === scores.length &&
      scores.every(r => Number.isInteger(r.score)) && scores.reduce((sum,r) => sum + r.score, 0) === 0;
    peaks.set(m.season, !peaks.has(m.season) && complete);
  }
  function status({scope, honorId}) {
    if (honorId === "H002") return peaks.get(scope) ? "SETTLED" : "PROVISIONAL";
    const season = byId.get(scope);
    if (season?.status !== "closed" || incomplete.has(scope)) return "PROVISIONAL";
    return season.settlementReady === false ? "PENDING_SYNC" : "SETTLED";
  }
  return {
    ...system,
    honors: Object.fromEntries(Object.entries(system.honors).map(([id, rows]) =>
      [id, rows.filter(row => status(row) === "SETTLED")])),
    board: system.board.map(row => ({...row, settlementStatus: status(row)}))
  };
}

export function entrySeasonId(seasons, preferred) {
  const active = seasons.filter(s => s.status === "active");
  return active.find(s => s.id === preferred)?.id ?? active.at(-1)?.id ?? "";
}
