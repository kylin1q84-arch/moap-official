import test from "node:test";
import assert from "node:assert/strict";
import {normalizeSeasonStatuses,beijingDate} from "../season-status.js";
import {buildSeasonRace} from "../season-race.js";
import {forecastSeason} from "../championship-forecast.js";
import {calculateHonorSystem} from "../analytics-engine.js";
const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
const matches=Array.from({length:6},(_,i)=>({matchId:"M"+i,season:"S3",round:i+1,date:"2026-07-16",matchType:"五人局",status:"official",results:players.map((p,j)=>({playerId:p.playerId,player:p.name,score:j===0?40:-10,isAbsent:false,isMvp:j===0}))}));
const old=[{id:"S1",status:"closed"},{id:"S2",status:"closed"},{id:"S3",status:"closed",end_date:"2026-07-16"},{id:"S4",status:"active"}];
test("S3 is active in December despite stale seeded closure, and forecast is available",()=>{
 const seasons=normalizeSeasonStatuses(old,matches,{today:"2026-12-02"});
 const s3=seasons.find(s=>s.id==="S3");
 assert.equal(s3.status,"active");assert.equal(s3.endDate,"2026-12-31");assert.equal(s3.sourceStatus,"closed");
 const honorBoard=calculateHonorSystem(players,matches).board;
 const state={players,matches,seasons,honorBoard};
 const model=buildSeasonRace(state,"S3");
 assert.equal(model.season.status,"active");
 assert.equal(model.honors.find(h=>h.honorId==="H001").status,"实时暂列");
 assert.equal(forecastSeason(state,"S3",{remaining:5,trials:30}).status,"ok");
 assert.equal(seasons.find(s=>s.id==="S2").status,"closed");
});
test("December 31 is inclusive, and closure requires a corrected date",()=>{
 const correct=[{id:"S3",status:"closed",end_date:"2026-12-31"}];
 for(const today of ["2026-12-02","2026-12-31"])assert.equal(normalizeSeasonStatuses(correct,matches,{today})[0].status,"active");
 assert.equal(normalizeSeasonStatuses(correct,matches,{today:"2027-01-01"})[0].status,"closed");
 assert.equal(normalizeSeasonStatuses(old,matches,{today:"2027-01-01"}).find(s=>s.id==="S3").status,"active");
 assert.equal(normalizeSeasonStatuses([{id:"S3",status:"active",end_date:"2026-12-31"}],matches,{today:"2027-01-01"})[0].status,"active");
 assert.equal(beijingDate(new Date("2026-12-31T16:00:00Z")),"2027-01-01");
});
test("certified baseline synthesizes historical season metadata without prematurely closing unknown seasons",()=>{
 const rows=normalizeSeasonStatuses([],["S1","S2","S3","S5"].map(season=>({season})),{today:"2026-12-02",baseline:true});
 assert.deepEqual(rows.map(s=>[s.id,s.status]),[["S1","closed"],["S2","closed"],["S3","active"],["S5","unknown"]]);
});
