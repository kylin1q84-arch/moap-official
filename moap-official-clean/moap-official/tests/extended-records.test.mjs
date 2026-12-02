import test from "node:test";
import assert from "node:assert/strict";
import {buildRecordCenter,buildExtendedRecordCenter,buildExtendedRecordView,completeDirectionRows} from "../records-engine.js";
import {buildProductionGoat} from "../goat-production.js";
import {buildGoatV3System} from "../goat-engine-v3.js";
import {matchRecordEvents} from "../match-insights.js";
import {CERTIFIED_SNAPSHOT} from "../certified-data.js";

const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
const game=(matchId,round,scores,season="S1",extra={})=>({matchId,round,season,date:"2025-01-"+String(round).padStart(2,"0"),matchType:scores.filter(n=>n!=null).length===4?"四人局":"五人局",status:"official",results:scores.map((score,i)=>({playerId:players[i].playerId,player:players[i].name,score,isAbsent:score==null,isMvp:score!=null&&score===Math.max(...scores.filter(n=>n!=null))})),...extra});
const g=game("M1",1,[50,-25,-15,-10,null]);
const matrix=[[40,-10,20],[-30,-5,10],[5,-30,10],[-5,15,-20]];
const rows=matrix.flatMap((cells,i)=>[0,1,2,3].filter(j=>j!==i).map((j,k)=>({matchId:"M1",fromPlayerId:players[i].playerId,toPlayerId:players[j].playerId,points:cells[k]})));
const get=(view,id)=>[...view.single,...view.continuous].find(r=>r.id===id);
test("visible catalog contains exactly 11 single and 15 continuous records; legacy 18 stays intact",()=>{
 const old=buildRecordCenter(players,[g]).views.all.all;
 const next=buildExtendedRecordCenter(players,[g],rows).views.all.all;
 assert.equal(old.single.length,7);assert.equal(old.continuous.length,11);
 assert.equal(next.single.length,11);assert.equal(next.continuous.length,15);
 assert.equal(get(next,"HIST_MVP_HIGH"),undefined);assert.ok(get(old,"HIST_MVP_HIGH"));
 assert.equal(get(next,"HIST_MAX_LEAD").name,"单场最大统治分差");
 assert.equal(get(next,"HIST_POS_STAGE_POINTS").name,"连续正分阶段最高积分");
 const extra=[...next.single,...next.continuous].filter(r=>r.id.startsWith("EXT_"));
 assert.equal(extra.length,9);assert.ok(extra.every(r=>r.goatEligible===false));
 for(const r of [...next.single,...next.continuous].filter(r=>r.id.startsWith("HIST_")))assert.deepEqual(r.ranking,get(old,r.id).ranking);
});
test("direction records use independent rows, retain opponent and scope, reject corrupt cells",()=>{
 assert.ok(completeDirectionRows(g,rows));
 const v=buildExtendedRecordView(players,[g],{matchups:rows});
 assert.equal(get(v,"EXT_MAX_EAT").value,60);
 assert.equal(get(v,"EXT_MAX_EATEN").value,35);
 assert.equal(get(v,"EXT_MAX_SINGLE_EAT").value,40);
 assert.equal(get(v,"EXT_MAX_SINGLE_EATEN").value,30);
 assert.equal(get(v,"EXT_MAX_SINGLE_EAT").evidence[0].recordOpponent,"B");
 assert.equal(get(v,"EXT_MAX_EAT").evidence[0].score,50);
 assert.match(get(v,"EXT_MAX_EAT").rule,/2025-01-01（M1）/);
 for(const invalid of [rows.slice(1),[...rows.slice(1),rows[1]],rows.map((r,i)=>i===0?{...r,points:null}:r),rows.map((r,i)=>i===0?{...r,points:41}:r),rows.map((r,i)=>i===0?{...r,toPlayerId:"E"}:r),[...rows,{...rows[0],points:null}]]){
  assert.equal(completeDirectionRows(g,invalid),null);
  assert.equal(get(buildExtendedRecordView(players,[g],{matchups:invalid}),"EXT_MAX_EAT").value,null);
 }
 assert.equal(get(buildExtendedRecordView(players,[g],{type:"five",matchups:rows}),"EXT_MAX_EAT").value,null);
});
test("solo-loss and non-MVP streaks ignore absences; big-win threshold is inclusive",()=>{
 const games=[game("L1",1,[-60,20,20,20,null]),game("A2",2,[null,30,-10,-10,-10]),game("L3",3,[-75,25,25,25,null]),game("W4",4,[75,-25,-25,-25,null]),game("W5",5,[90,-30,-30,-30,null])];
 const v=buildExtendedRecordView(players,games);
 assert.equal(get(v,"EXT_SOLO_LOSS_LOW").value,-75);
 assert.equal(get(v,"EXT_SOLO_LOSS_STREAK").value,2);
 assert.equal(get(v,"EXT_SOLO_LOSS_POINTS").value,-135);
 assert.equal(get(v,"EXT_BIG_WIN_STREAK").value,2);
 assert.equal(get(v,"EXT_NO_MVP_STREAK").ranking.find(r=>r.playerId==="A").value,2);
 assert.deepEqual(get(v,"EXT_SOLO_LOSS_POINTS").evidence.map(e=>e.matchId),["L1","L3"]);
});
test("GOAT continues to use legacy record catalog; historic direction events honor cutoff",()=>{
 const {players,matches}=CERTIFIED_SNAPSHOT;
 const legacy=buildRecordCenter(players,matches),extended=buildExtendedRecordCenter(players,matches,[]);
 const old=buildProductionGoat(players,matches,{},legacy).rows;
 const next=buildProductionGoat(players,matches,{},extended).rows;
 assert.deepEqual(next,old);
 const events=matchRecordEvents([{playerId:"A",name:"A"},{playerId:"B",name:"B"},{playerId:"C",name:"C"},{playerId:"D",name:"D"}],[g],"M1",rows);
 assert.ok(events.some(e=>e.name==="单场最大吃分"&&e.type==="新创造"));
 assert.ok(!events.some(e=>e.name==="单场MVP最高积分"));
});

test("GOAT engine itself excludes extensions even when passed a combined record catalog",()=>{
 const legacy=buildRecordCenter(players,[g]);
 const expanded=buildExtendedRecordView(players,[g],{matchups:rows});
 const original=legacy.views.all.all;
 const mixed={views:{all:{all:{
  single:[...original.single,...expanded.single.filter(r=>r.goatEligible===false)],
  continuous:[...original.continuous,...expanded.continuous.filter(r=>r.goatEligible===false)]
 }}}};
 assert.deepEqual(buildGoatV3System(players,[g],{},mixed).rows,buildGoatV3System(players,[g],{},legacy).rows);
});
