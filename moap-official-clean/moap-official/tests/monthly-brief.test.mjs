import test from "node:test";
import assert from "node:assert/strict";
import { buildMonthlyBrief } from "../monthly-brief.js";
import { buildProductionGoat } from "../goat-production.js";
const players=["A","B","C","D"].map(id=>({playerId:id,name:id,joinSeason:"S1"}));
const match=(id,date,score=30,status="official",season="S1")=>({matchId:id,date,season,round:Number(id.slice(1)),matchType:"四人局",status,results:players.map((p,i)=>({playerId:p.playerId,score:i===0?score:-score/3,isMvp:i===0,isAbsent:false}))});
const before=Array.from({length:19},(_,i)=>match("M"+(i+1),"2026-01-"+String(i+1).padStart(2,"0")));
const during=[match("M20","2026-02-01"),match("M21","2026-02-02",60)];
const future=match("M22","2026-03-01",90);
const honors={A:[{honorId:"H004",scope:"2026-01",status:"OFFICIAL_AWARDED"},{honorId:"H004",scope:"2026-02",status:"OFFICIAL_AWARDED"},{honorId:"H004",scope:"2026-03",status:"OFFICIAL_AWARDED"},{honorId:"H004",scope:"2026-02",status:"PENDING_CONFIRMATION"}]};
test("monthly points and historical GOAT exclude future and draft matches",()=>{
 const brief=buildMonthlyBrief(players,[future,...during,...before,match("M99","2026-02-03",300,"draft")],honors,"2026-02");
 assert.equal(brief.matchCount,2);
 assert.equal(brief.standings[0].total,90);
 const a=brief.goatRows.find(r=>r.playerId==="A");
 const start=buildProductionGoat(players,before,{A:honors.A.slice(0,1)}).rows.find(r=>r.playerId==="A");
 const end=buildProductionGoat(players,[...before,...during],{A:honors.A.slice(0,2)}).rows.find(r=>r.playerId==="A");
 assert.equal(a.startIndex,start.goatIndex);assert.equal(a.endIndex,end.goatIndex);
 assert.equal(a.startRank,null);assert.equal(a.endRank,1);
 assert.equal(a.change,Number((end.goatIndex-start.goatIndex).toFixed(1)));
 assert.ok(brief.events.every(e=>e.date.startsWith("2026-02")));
 assert.ok(brief.events.some(e=>e.matchId==="M21"&&e.type==="打破"));
});
test("first month has no fictional opening score and empty months return null",()=>{
 const brief=buildMonthlyBrief(players,before,honors,"2026-01");
 assert.ok(brief.goatRows.every(r=>r.startIndex===null&&r.change===null&&r.startRank===null));
 assert.equal(buildMonthlyBrief(players,before,honors,"2026-02"),null);
 assert.equal(buildMonthlyBrief(players,before,honors,""),null);
});
test("months spanning seasons preserve separate season rank changes and inactive players",()=>{
 const roster=[...players,{playerId:"E",name:"E",joinSeason:"S2"}];
 const brief=buildMonthlyBrief(roster,[...during,match("M22","2026-02-03",30,"official","S2")],{},"2026-02");
 assert.deepEqual(brief.seasons,["S1","S2"]);
 assert.equal(brief.standings.at(-1).playerId,"E");
 assert.equal(brief.standings.at(-1).rank,null);
 assert.equal(brief.standings.at(-1).average,null);
 assert.equal(brief.standings[0].seasonChanges.length,2);
});
