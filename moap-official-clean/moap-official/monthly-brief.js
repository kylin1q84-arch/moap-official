import { buildProductionGoat } from "./goat-production.js?v=calibrated-20261201";
import { buildExtendedRecordView, buildDataLeaderboard } from "./records-engine.js?v=season-race-2";

const monthOf = match => String(match.date||"").slice(0,7);
const compareMatch = (a,b)=>String(a.date).localeCompare(String(b.date))||Number(a.round||0)-Number(b.round||0)||String(a.matchId).localeCompare(String(b.matchId));
const played = r => r && !r.isAbsent && r.score!=null && Number.isFinite(Number(r.score));
const eq=(a,b)=>Math.abs(a-b)<1e-9;

export function buildMonthlyBrief(players,matches,honors,month,matchups=[]){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return null;
  const ordered=[...matches].filter(m=>(m.status==null||m.status==="official")&&/^\d{4}-\d{2}-\d{2}$/.test(String(m.date))).sort(compareMatch);
  const before=ordered.filter(m=>monthOf(m)<month);
  const during=ordered.filter(m=>monthOf(m)===month);
  if(!during.length)return null;
  const through=[...before,...during];
  const honorSubset=inclusive=>Object.fromEntries(players.map(p=>[p.playerId,(honors?.[p.playerId]||[]).filter(h=>h.honorId==="H004"&&h.status==="OFFICIAL_AWARDED"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(h.scope)&&(inclusive?h.scope<=month:h.scope<month))]));
  const start=buildProductionGoat(players,before,honorSubset(false)).rows;
  const end=buildProductionGoat(players,through,honorSubset(true)).rows;
  const startBy=new Map(start.map(r=>[r.playerId,r]));
  const goatRows=end.map(r=>{
    const a=startBy.get(r.playerId);
    const initial=a?.games>0?a.goatIndex:null,final=r.games>0?r.goatIndex:null;
    return {playerId:r.playerId,player:r.player,startIndex:initial,endIndex:final,change:initial!=null&&final!=null?Number((final-initial).toFixed(1)):null,startRank:a?.rank??null,endRank:r.rank??null,startGames:a?.games||0,endGames:r.games};
  });
  const seasons=[...new Set(during.map(m=>m.season).filter(Boolean))];
  const rankMap=(list,season)=>new Map(buildDataLeaderboard(players,list,{season,metric:"seasonTotal"}).filter(r=>r.games>0).map(r=>[r.playerId,r.rank]));
  const seasonRanks=seasons.map(season=>({season,before:rankMap(before,season),after:rankMap(through,season)}));
  const standings=players.map(p=>{
    const scores=during.flatMap(m=>(m.results||[]).filter(r=>r.playerId===p.playerId&&played(r)).map(r=>Number(r.score)));
    const total=scores.reduce((a,b)=>a+b,0);
    return {playerId:p.playerId,player:p.name,games:scores.length,total,average:scores.length?total/scores.length:null,seasonChanges:seasonRanks.map(s=>({season:s.season,before:s.before.get(p.playerId)??null,after:s.after.get(p.playerId)??null}))};
  }).sort((a,b)=>Number(b.games>0)-Number(a.games>0)||b.total-a.total||(b.average??0)-(a.average??0)||a.playerId.localeCompare(b.playerId));
  let last=null,rank=0;
  standings.forEach((r,i)=>{if(!r.games){r.rank=null;return;}if(!last||!eq(r.total,last.total)||!eq(r.average,last.average))rank=i+1;r.rank=rank;last=r;});
  const events=[];
  let prev=buildExtendedRecordView(players,before,{matchups});
  for(let i=0;i<during.length;i++){
    const match=during[i],next=buildExtendedRecordView(players,[...before,...during.slice(0,i+1)],{matchups});
    for(const section of ["single","continuous"]){
      for(const record of next[section]||[]){
        if(record.value==null)continue;
        const touched=(record.ranking||[]).filter(row=>row.rank===1&&(row.evidence||[]).some(e=>e.matchId===match.matchId));
        if(!touched.length)continue;
        const previous=(prev[section]||[]).find(r=>r.id===record.id),pv=previous?.value==null?null:Number(previous.value),cv=Number(record.value);
        const improved=pv==null||(record.direction==="asc"?cv<pv-1e-9:cv>pv+1e-9);
        const oldHolders=new Set(previous?.holderNames||[]);
        const newHolders=touched.filter(r=>!oldHolders.has(r.player));
        const tied=pv!=null&&eq(cv,pv)&&newHolders.length>0;
        if(!improved&&!tied)continue;
        events.push({date:match.date,matchId:match.matchId,type:pv==null?"新创造":improved?"打破":"追平",name:record.name,players:[...new Set((improved?touched:newHolders).map(r=>r.player))].join(" / "),value:record.displayValue});
      }
    }
    prev=next;
  }
  return {month,matchCount:during.length,standings,goatRows,events,seasons,lastDate:during.at(-1).date};
}
