import test from "node:test";
import assert from "node:assert/strict";
import {normalizeSeasonStatuses,beijingDate,isS3SettlementReady,settleSeasonHonors} from "../season-status.js";
import {buildSeasonRace} from "../season-race.js";
import {forecastSeason} from "../championship-forecast.js";
import {calculateHonorSystem} from "../analytics-engine.js";
const players=["P001","P002","P003","P004","P005"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
const matches=Array.from({length:35},(_,i)=>({matchId:"MOAP"+String(i+48).padStart(4,"0"),season:"S3",round:i+1,date:i===34?"2026-12-20":"2026-07-16",matchType:i===34?"四人局":"五人局",status:"official",approvedHandSettlement:i===34,results:players.map((p,j)=>({playerId:p.playerId,player:p.name,score:i===34?[6,20,-18,-8,null][j]:[40,-10,-10,-10,-10][j],isAbsent:i===34&&j===4,isMvp:i===34?j===1:j===0}))}));
const old=[{id:"S1",status:"closed"},{id:"S2",status:"closed"},{id:"S3",status:"closed",end_date:"2026-07-16"},{id:"S4",status:"active"}];
test("before user-authorized closing date S3 remains active despite stale seeded closure",()=>{
 const seasons=normalizeSeasonStatuses(old,matches,{today:"2026-12-02"}),s3=seasons.find(s=>s.id==="S3");
 assert.equal(s3.status,"active");assert.equal(s3.endDate,"2026-12-21");assert.equal(s3.sourceStatus,"closed");
 const honorBoard=calculateHonorSystem(players,matches).board,state={players,matches,seasons,honorBoard};
 assert.equal(buildSeasonRace(state,"S3").honors.find(h=>h.honorId==="H001").status,"实时暂列");
 assert.equal(forecastSeason(state,"S3",{remaining:5,trials:30}).status,"ok");
 assert.equal(seasons.find(s=>s.id==="S2").status,"closed");
});
test("explicit S3 closure settles full verified archive, not stale or wrong final scores",()=>{
 assert.ok(isS3SettlementReady(matches));
 for(const today of ["2026-12-21","2027-01-01"]){
  const seasons=normalizeSeasonStatuses(old,matches,{today}),s3=seasons.find(s=>s.id==="S3");
  assert.equal(s3.status,"closed");assert.equal(s3.endDate,"2026-12-21");assert.equal(s3.settlementReady,true);
  const core=calculateHonorSystem(players,matches),honorBoard=settleSeasonHonors(core,seasons,matches).board,state={players,matches,seasons,honorBoard};
  assert.equal(buildSeasonRace(state,"S3").honors.find(h=>h.honorId==="H001").status,"正式获奖");
  assert.equal(buildSeasonRace(state,"S3").honors.find(h=>h.honorId==="H003").status,"正式获奖");
  assert.equal(forecastSeason(state,"S3",{remaining:5,trials:30}).status,"closed");
 }
 for(const incomplete of [matches.slice(0,-1),matches.map((m,i)=>i===34?{...m,approvedHandSettlement:false}:m),matches.map((m,i)=>i===34?{...m,results:m.results.map(r=>r.playerId==="P001"?{...r,score:7}:r)}:m)]){
  const seasons=normalizeSeasonStatuses(old,incomplete,{today:"2026-12-21"}),s3=seasons.find(s=>s.id==="S3"),core=calculateHonorSystem(players,incomplete),gated=settleSeasonHonors(core,seasons,incomplete);
  assert.equal(s3.status,"closed");assert.equal(s3.settlementReady,false);
  assert.ok(Object.values(gated.honors).flat().every(a=>a.scope!=="S3"||a.honorId==="H002"));
  assert.equal(buildSeasonRace({players,matches:incomplete,seasons,honorBoard:gated.board},"S3").honors.find(h=>h.honorId==="H001").status,"待同步核验");
 }
 assert.equal(beijingDate(new Date("2026-12-20T16:00:00Z")),"2026-12-21");
});
test("baseline synthesizes historical season metadata without falsely awarding from stale data",()=>{
 const rows=normalizeSeasonStatuses([],["S1","S2","S3","S5"].map(season=>({season})),{today:"2026-12-21",baseline:true});
 assert.deepEqual(rows.map(s=>[s.id,s.status]),[["S1","closed"],["S2","closed"],["S3","closed"],["S5","unknown"]]);assert.equal(rows[2].settlementReady,false);
});
