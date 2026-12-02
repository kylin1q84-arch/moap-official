import { eligiblePlayers } from "./analytics-engine.js";
import { isPeakMatch } from "./match-format.js";
const EPS=1e-9;
const seasonNo=s=>Number(String(s).replace(/\D/g,""))||0;
const order=(a,b)=>String(a.date).localeCompare(String(b.date))||seasonNo(a.season)-seasonNo(b.season)||Number(a.round)-Number(b.round)||String(a.matchId).localeCompare(String(b.matchId));
const official=m=>m.status==null||m.status==="official";
const valid=r=>r&&!r.isAbsent&&r.score!=null&&String(r.score).trim()!==""&&Number.isFinite(Number(r.score));
export const FORECAST_TRIALS=6000;
export const FORECAST_MIN_SAMPLES=5;
export const FORECAST_HORIZONS=[0,1,3,5,10,15,20,30];
export const FORECAST_FORMATS=["mixed","four","five"];
// H001 exact comparison, including unresolved complete ties (never use player ID as tiebreak).
const criteria=r=>[r.total,r.games?r.total/r.games:0,r.mvpTotal,r.positiveTotal,r.explosionTotal];
export function compareChampionship(a,b){
 const x=criteria(a),y=criteria(b);
 for(let i=0;i<x.length;i++)if(Math.abs(x[i]-y[i])>EPS)return x[i]>y[i]?-1:1;
 return 0;
}
export function championshipLeaders(rows){
 const eligible=rows.filter(r=>r.games>0).sort(compareChampionship);
 return eligible.length?eligible.filter(r=>compareChampionship(r,eligible[0])===0):[];
}
function blank(p){return {playerId:p.playerId,player:p.name,games:0,total:0,mvpTotal:0,positiveTotal:0,explosionTotal:0};}
function apply(rows,vector){
 for(let i=0;i<vector.length;i++){
  const r=vector[i];if(!r)continue;
  const target=rows[i];target.games++;target.total+=r.score;
  if(r.isMvp)target.mvpTotal+=r.score;
  if(r.score>=0)target.positiveTotal+=r.score;
  if(r.score>=50)target.explosionTotal+=r.score;
 }
}
function readVector(match,roster){
 const by=new Map();
 for(const r of match.results||[]){
  if(by.has(r.playerId))return null;
  by.set(r.playerId,r);
  if(!r.isAbsent&&!valid(r))return null;
  if(valid(r)&&!roster.some(p=>p.playerId===r.playerId))return null;
 }
 const vector=roster.map(p=>{const r=by.get(p.playerId);return valid(r)?{score:Number(r.score),isMvp:!!r.isMvp}:null;});
 const active=vector.filter(Boolean),expected=match.matchType==="四人局"?4:match.matchType==="五人局"?5:0;
 if(!expected||active.length!==expected||Math.abs(active.reduce((s,r)=>s+r.score,0))>EPS)return null;
 const max=Math.max(...active.map(r=>r.score));
 if(active.some(r=>r.isMvp!==(Math.abs(r.score-max)<=EPS)))return null;
 return {vector,format:expected===4?"four":"five",match};
}
function rng(seed){
 let x=seed>>>0||1;
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
}
function stableSeed(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function quantile(sorted,q){if(!sorted.length)return null;const i=(sorted.length-1)*q,l=Math.floor(i),u=Math.ceil(i);return sorted[l]+(sorted[u]-sorted[l])*(i-l);}
export function forecastSeason(state,seasonId,{remaining=5,format="mixed",trials=FORECAST_TRIALS,seed}={}){
 if(!FORECAST_HORIZONS.includes(remaining)||!FORECAST_FORMATS.includes(format)||!Number.isInteger(trials)||trials<1||trials>20000)throw Error("Invalid forecast options");
 const season=(state.seasons||[]).find(s=>s.id===seasonId);
 const roster=eligiblePlayers(state.players||[],seasonId);
 const matches=[...(state.goatMatches??state.matches??[])].filter(m=>official(m)&&seasonNo(m.season)<=seasonNo(seasonId)).sort(order);
 const seasonMatches=matches.filter(m=>m.season===seasonId);
 const base=roster.map(blank),currentVectors=seasonMatches.map(m=>readVector(m,roster));
 const asOf=seasonMatches.at(-1)?.date??null;
 const meta={seasonId,remaining,format,trials,asOf,completed:seasonMatches.length};
 if(season?.status==="closed")return {...meta,status:"closed"};
 if(season?.status!=="active")return {...meta,status:"inactive"};
 if(!seasonMatches.length||roster.length<4)return {...meta,status:"insufficient"};
 if(currentVectors.some(v=>!v))return {...meta,status:"invalid"};
 currentVectors.forEach(v=>apply(base,v.vector));
 const currentLeaders=championshipLeaders(base);
 const leader=currentLeaders[0],topTotal=leader?.total??0;
 // Draw complete historical match vectors, not independent player scores.
 // Pool overlap is intentional: current-season and recent observations get extra weight.
 const all=matches.filter(m=>!isPeakMatch(m)).map(m=>readVector(m,roster)).filter(v=>v&&(format==="mixed"||format===v.format));
 const current=all.filter(v=>v.match.season===seasonId);
 const recent=current.slice(-5);
 const pools=[{key:"career",weight:.2,rows:all},{key:"season",weight:.5,rows:current},{key:"recent",weight:.3,rows:recent}].filter(p=>p.rows.length);
 const weightSum=pools.reduce((s,p)=>s+p.weight,0);
 const sampleInfo={career:all.length,season:current.length,recent:recent.length,four:all.filter(v=>v.format==="four").length,five:all.filter(v=>v.format==="five").length,weights:Object.fromEntries(pools.map(p=>[p.key,p.weight/weightSum]))};
 if(remaining>0&&all.length<FORECAST_MIN_SAMPLES)return {...meta,status:"insufficient",sampleInfo};
 const random=rng(seed??stableSeed(JSON.stringify([seasonId,remaining,format,base,all.map(v=>[v.match.matchId,v.vector])])));
 function draw(){
  let n=random()*weightSum;let pool=pools.at(-1);
  for(const p of pools){n-=p.weight;if(n<0){pool=p;break;}}
  return pool.rows[Math.floor(random()*pool.rows.length)].vector;
 }
 const accum=base.map(()=>({wins:0,totals:[],rankSum:0,playedSum:0,top3:0}));
 let pending=0;
 const count=remaining===0?1:trials;
 for(let n=0;n<count;n++){
  const rows=base.map(r=>({...r}));
  for(let g=0;g<remaining;g++)apply(rows,draw());
  const leaders=championshipLeaders(rows);
  if(leaders.length===1)accum[rows.indexOf(leaders[0])].wins++;else pending++;
  const ordered=rows.filter(r=>r.games>0).sort(compareChampionship);
  for(let i=0;i<rows.length;i++){
   const r=rows[i],a=accum[i];a.totals.push(r.total);a.playedSum+=r.games-base[i].games;
   if(r.games){const rank=1+ordered.filter(x=>compareChampionship(x,r)<0).length;a.rankSum+=rank;if(rank<=3)a.top3++;}
  }
 }
 const rows=base.map((r,i)=>{
  const a=accum[i],sorted=a.totals.sort((x,y)=>x-y),gap=Math.max(0,topTotal-r.total);
  const bestRival=base.filter(x=>x.playerId!==r.playerId).sort((x,y)=>y.total-x.total)[0];
  return {...r,gap,winRate:a.wins/count,wins:a.wins,top3Rate:a.top3/count,expectedTotal:a.totals.reduce((s,v)=>s+v,0)/count,
   low:quantile(sorted,.1),high:quantile(sorted,.9),expectedPlayed:a.playedSum/count,
   // Net points relative to the strongest current rival, not absolute own points.
   netTarget:bestRival?Math.floor(bestRival.total-r.total)+1:null,
   requiredPerGame:remaining&&bestRival?Math.max(0,Math.floor(bestRival.total-r.total)+1)/remaining:null,
   rival:bestRival?.player??null};
 }).sort((a,b)=>b.winRate-a.winRate||compareChampionship(a,b)||String(a.playerId).localeCompare(String(b.playerId)));
 return {...meta,status:"ok",trials:count,rows,pendingRate:pending/count,currentLeaders:currentLeaders.map(r=>r.player),sampleInfo};
}
