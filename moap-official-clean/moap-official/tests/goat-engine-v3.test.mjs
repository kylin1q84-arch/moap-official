import assert from "node:assert/strict";
import test from "node:test";
import { buildGoatV3System, GOAT_V3_POLICY, calibratedShare, goatTier } from "../goat-engine-v3.js";

const players = [{playerId:"A",name:"甲",joinSeason:"S1"},{playerId:"B",name:"乙",joinSeason:"S1"}];
const match = (id, scores, type="四人局") => ({
  matchId:id, date:"2026-01-01", season:"S1", round:Number(id.replace(/\D/g,""))||1,
  matchType:type, status:"official",
  results:scores.map(([playerId,score,isMvp=false,isAbsent=false])=>({playerId,score,isMvp,isAbsent}))
});
const emptyRecords = {views:{all:{all:{single:[],continuous:[]}}}};
const run = (matches, honors={}, records=emptyRecords, roster=players) => buildGoatV3System(roster,matches,honors,records).rows;
const award = (honorId, scope, status) => ({honorId,scope,...(status?{status}:{})});

test("the fixed honor weights use the approved hierarchy",()=>{
  assert.equal(GOAT_V3_POLICY.honors.H001,1);
  assert.equal(GOAT_V3_POLICY.honors.H003,1);
  assert.equal(GOAT_V3_POLICY.honors.H002,.5);
  assert.equal(GOAT_V3_POLICY.honors.H004,undefined);
  const honors={
    A:[
      {honorId:"H001",scope:"S1"},{honorId:"H003",scope:"S1"},
      {honorId:"H002",scope:"S1"},{honorId:"H004",scope:"2026-01",status:"OFFICIAL_AWARDED"},
      {honorId:"H004",scope:"2026-01",status:"OFFICIAL_AWARDED"},
      {honorId:"H004",scope:"2026-02",status:"PENDING_CONFIRMATION"}
    ]
  };
  const [row]=run([],honors,emptyRecords,[players[0]]);
  assert.equal(row.honorRaw.H001,1);
  assert.equal(row.honorRaw.H003,1);
  assert.equal(row.honorRaw.H002,1);
  assert.equal(row.honorRaw.H004,undefined);
  assert.equal(row.honorRaw.weightedValue,2.5);
  assert.equal(row.breakdown.honors.score,10);
});

test("fixed scores do not change when an unrelated player is added",()=>{
  const matches=Array.from({length:20},(_,i)=>match("M"+(i+1),[["A",30],["B",-30],["C",0],["D",0]]));
  const base=run(matches,{},emptyRecords,[players[0]]);
  const expanded=run(matches,{},emptyRecords,[...players,{playerId:"Z",name:"新牌手",joinSeason:"S1"}]);
  assert.equal(base[0].goatIndex,expanded.find(row=>row.playerId==="A").goatIndex);
});

test("four-player and five-player finish percentiles use each match roster size",()=>{
  const matches=[
    match("M1",[["A",40],["B",10],["C",-20],["D",-30]],"四人局"),
    match("M2",[["A",40],["B",10],["C",-10],["D",-20],["E",-20]],"五人局")
  ];
  const roster=[...players,{playerId:"C",name:"丙",joinSeason:"S1"},{playerId:"D",name:"丁",joinSeason:"S1"},{playerId:"E",name:"戊",joinSeason:"S1"}];
  const [row]=run(matches,{},emptyRecords,[roster[0]]);
  assert.equal(row.performanceRaw.finishPercentile,1);
  assert.equal(row.stabilityRaw.fourGames,1);
  assert.equal(row.stabilityRaw.fiveGames,1);
  assert.equal(row.stabilityRaw.formatAdaptabilityScore,2.5);
});

test("absence is excluded from performance but included in attendance denominator",()=>{
  const matches=Array.from({length:20},(_,i)=>match("M"+(i+1),[["A",10],["B",-10],["C",null,false,true]]));
  const [row]=run(matches,{},emptyRecords,[{playerId:"A",name:"甲",joinSeason:"S1"}]);
  assert.equal(row.games,20);
  assert.equal(row.scheduledGames,20);
  assert.equal(row.stabilityRaw.attendanceRate,1);
});

test("MVP opportunity is adjusted by the number of actual participants and star quality",()=>{
  const matches=Array.from({length:20},(_,i)=>match("M"+(i+1),[["A",100,true],["B",-50],["C",-25],["D",-25]]));
  const [row]=run(matches,{},emptyRecords,[players[0]]);
  assert.equal(row.mvpRaw.expectedMvps,5);
  assert.equal(row.mvpRaw.actualMvps,20);
  assert.equal(row.mvpRaw.opportunityScore,10);
  assert.equal(row.mvpRaw.starQualityScore,5);
  assert.equal(row.breakdown.mvp.score,15);
});

test("historical records apply S/A/B weights, exclude negative records, and cap at ten",()=>{
  const records={views:{all:{all:{single:[
    {id:"HIST_SINGLE_HIGH",name:"S",value:100,holders:[{playerId:"A"}]},
    {id:"HIST_MVP_HIGH",name:"A",value:10,holders:[{playerId:"A"}]},
    {id:"HIST_OTHER",name:"B",value:1,holders:[{playerId:"A"}]},
    {id:"HIST_SINGLE_LOW",name:"negative",value:-100,holders:[{playerId:"A"}]}
  ],continuous:[]}}}};
  const [row]=run([],{},records,[players[0]]);
  assert.equal(row.recordRaw.S,1);
  assert.equal(row.recordRaw.A,1);
  assert.equal(row.recordRaw.B,1);
  assert.equal(row.breakdown.records.score,6);
  const capped=run([],{}, {views:{all:{all:{single:["HIST_SINGLE_HIGH","HIST_MVP_STREAK","HIST_MVP_STAGE_POINTS","HIST_MVP_HIGH"].map(id=>({id,value:100,holders:[{playerId:"A"}]})),continuous:[]}}}},[players[0]])[0];
  assert.equal(capped.breakdown.records.score,10);
});

test("twenty games are required for a formal GOAT rank",()=>{
  const short=Array.from({length:19},(_,i)=>match("M"+(i+1),[["A",10],["B",-10]]));
  const full=[...short,match("M20",[["A",10],["B",-10]])];
  assert.equal(run(short)[0].rank,null);
  assert.equal(run(short)[0].rankStatus,"暂定指数");
  assert.equal(run(full)[0].rank,1);
  assert.equal(run(full)[0].rankStatus,"正式排名");
});

test("season count, cross-season stability and format adaptability use documented neutral handling",()=>{
  const oneSeason=Array.from({length:20},(_,i)=>match("M"+(i+1),[["A",20],["B",-20]],"四人局"));
  const [row]=run(oneSeason,{},emptyRecords,[{playerId:"A",name:"甲",joinSeason:"S1"}]);
  assert.equal(row.stabilityRaw.validSeasons,1);
  assert.equal(row.stabilityRaw.seasonCountScore,1);
  assert.equal(row.stabilityRaw.crossSeasonScore,2.5);
  assert.equal(row.stabilityRaw.formatAdaptabilityScore,2.5);
});

test("retired monthly honors have no weight; two H002 equal one major honor",()=>{
  const monthlyAwards=Array.from({length:10},(_,i)=>award("H004",`2026-${String(i+1).padStart(2,"0")}`,"OFFICIAL_AWARDED"));
  const roster=[
    {playerId:"A",name:"甲",joinSeason:"S1"},
    {playerId:"B",name:"乙",joinSeason:"S1"},
    {playerId:"C",name:"丙",joinSeason:"S1"},
    {playerId:"D",name:"丁",joinSeason:"S1"}
  ];
  const rows=run([],{
    A:monthlyAwards,
    B:[award("H001","S1")],
    C:[award("H003","S1")],
    D:[award("H002","S1"),award("H002","S2")]
  },emptyRecords,roster);
  for(const row of rows){
    assert.equal(row.honorRaw.weightedValue,row.playerId==="A"?0:1);
    assert.equal(row.breakdown.honors.score,row.playerId==="A"?0:4);
  }
});

test("fixed calibration anchors, monotonicity and endpoints",()=>{
 assert.equal(calibratedShare(0),0);
 assert.equal(calibratedShare(.5),.75);
 assert.equal(calibratedShare(.75),.95);
 assert.equal(calibratedShare(1),1);
 assert.equal(calibratedShare(-1),0);
 assert.equal(calibratedShare(2),1);
 let prev=0;
 for(let i=0;i<=1000;i++){const score=calibratedShare(i/1000);assert.ok(score>=prev);assert.ok(score<=1);prev=score;}
});
test("honor conversion preserves ratios and caps at 20 without a rank bonus",()=>{
 const [row]=run([], {A:Array.from({length:6},(_,i)=>award("H001","S"+(i+1)))},emptyRecords,[players[0]]);
 assert.equal(row.breakdown.honors.score,20);
 assert.equal(row.honorRaw.weightedValue,6);
 assert.equal(row.rank,null);
});
test("no games and no MVPs do not generate calibrated performance or MVP points",()=>{
 const [row]=run([],{},emptyRecords,[players[0]]);
 assert.equal(row.breakdown.performance.score,0);
 assert.equal(row.breakdown.mvp.score,0);
 assert.equal(row.tier,"暂定指数");
});
test("historical score categories have fixed boundaries",()=>{
 for(const [score,label] of [[49.9,"普通牌手"],[50,"主力牌手"],[60,"优秀牌手"],[70,"全明星级牌手"],[80,"历史顶级牌手"],[85,"历史巨星"],[90,"历史统治级"],[95,"历史传奇"],[100,"历史传奇"]])assert.equal(goatTier(score),label);
});
