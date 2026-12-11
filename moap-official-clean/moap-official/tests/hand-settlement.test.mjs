import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement,compareHandSettlement,accumulateHandDirections,REGISTERED_FAN_VALUES} from "../hand-settlement.js";
import {matchHandArchiveHtml} from "../match-hands.js";
const archive=HAND_ARCHIVES.MOAP0066;
test("independent provisional ledger has thirty balanced hands and preserves every official target",()=>{
 const before=JSON.stringify(archive),calc=calculateHandSettlement(archive);
 assert.equal(calc.hands.length,30);
 assert.equal(calc.balancedHands,30);
 assert.equal(calc.complete,true);
 assert.equal(calc.balance,0);
 assert.deepEqual(Object.values(calc.totals),[37,-25,1,-13,0]);
 for(const h of calc.hands){assert.equal(h.scores[h.sitOutId],0);assert.equal(h.balance,0);assert.ok(h.transfers.every(e=>e.payer!==h.sitOutId&&e.recipient!==h.sitOutId));}
 const a=compareHandSettlement(calc,archive.officialScores,archive.officialDirections);
 assert.equal(a.scoreMatches,3);
 assert.equal(a.cellMatches,15);
 assert.equal(a.asymmetricPairs.length,4);
 assert.equal(a.ready,false);
 assert.equal(JSON.stringify(archive),before);
});
test("comparison is independent of target points and explicitly retains direction deltas",()=>{
 const calc=calculateHandSettlement(archive);
 const modified={...archive,officialScores:{...archive.officialScores,P001:999},officialDirections:archive.officialDirections.map(r=>({...r,points:999}))};
 const other=calculateHandSettlement(modified);
 assert.deepEqual(other.totals,calc.totals);
 assert.deepEqual([...other.matrix],[...calc.matrix]);
 const result=compareHandSettlement(calc,archive.officialScores,archive.officialDirections);
 assert.deepEqual(result.cells.filter(r=>r.difference!==0).map(r=>[r.from,r.to,r.computed,r.official]),[["P001","P005",7,6],["P004","P001",-1,2],["P004","P003",-4,-7],["P005","P001",-7,-8],["P005","P003",0,2]]);
 assert.equal(result.ready,false);
});
test("hand 14 confirmed public gang and direct win match user-confirmed actual settlement",()=>{
 const h=calculateHandSettlement(archive).hands[13];
 assert.equal(h.raw,"阿鬼明杠，升哥点韬骏大清，老罗场外；阿鬼+3，升哥+6");
 assert.deepEqual(h.scores,{P001:0,P002:-1,P003:3,P004:-7,P005:5});
 assert.equal(h.transfers.length,4);
 assert.equal(h.confirmed,true);
 assert.deepEqual(h.transfers.map(e=>[e.payer,e.recipient,e.points]),[["P002","P003",1],["P004","P003",1],["P005","P003",1],["P004","P005",6]]);
 assert.deepEqual(calculateHandSettlement(archive).hands.filter(h=>h.confirmed).map(h=>h.number),[1,3,10,13,14,15,28]);
});
test("unapproved record cards do not present trial points as official",()=>{
 const match={matchId:archive.matchId,date:archive.date,matchType:"五人局",results:Object.entries(archive.officialScores).map(([playerId,score])=>({playerId,score,isAbsent:false}))};
 const rows=archive.officialDirections.map(r=>({...r,matchId:match.matchId}));
 const html=matchHandArchiveHtml(match,rows);
 assert.match(html,/逐局积分尚未通过正式核验/);
 assert.ok(!html.includes("本局净积分"));
 assert.equal((html.match(/data-hand-number=/g)||[]).length,30);
});

test("hand 10 confirmed six-flower award is three points per active opponent",()=>{
 const h=calculateHandSettlement(archive).hands[9];
 const flowers=h.transfers.filter(e=>e.kind==="花牌（已确认）");
 assert.deepEqual(flowers.map(e=>[e.payer,e.recipient,e.points]),[["P001","P004",3],["P002","P004",3],["P003","P004",3]]);
 assert.equal(h.scores.P005,0);
 assert.deepEqual(h.scores,{P001:12,P002:-8,P003:-8,P004:4,P005:0});
 assert.equal(h.confirmed,true);
 assert.deepEqual(h.transfers.filter(e=>e.kind==="自摸（已确认）").map(e=>[e.payer,e.recipient,e.points]),[["P002","P001",5],["P003","P001",5],["P004","P001",5]]);
});

test("confirmed hand 1 concealed kong settles even on a draw",()=>{
 const h=calculateHandSettlement(archive).hands[0];
 assert.equal(h.confirmed,true);
 assert.deepEqual(h.scores,{P001:-2,P002:0,P003:-2,P004:6,P005:-2});
 assert.deepEqual(h.transfers.map(e=>[e.payer,e.recipient,e.points,e.kind]),[["P001","P004",2,"暗杠（已确认）"],["P003","P004",2,"暗杠（已确认）"],["P005","P004",2,"暗杠（已确认）"]]);
});

test("confirmed hands 13 and 15 split public and direct awards correctly",()=>{
 const calc=calculateHandSettlement(archive),a=calc.hands[12],b=calc.hands[14];
 assert.equal(a.confirmed,true);assert.equal(b.confirmed,true);
 assert.deepEqual(a.scores,{P001:11,P002:2,P003:-2,P004:0,P005:-11});
 assert.deepEqual(b.scores,{P001:0,P002:-2,P003:-1,P004:3,P005:0});
 assert.deepEqual(a.transfers.filter(e=>e.kind==="单点胡（已确认）").map(e=>[e.payer,e.recipient,e.points]),[["P005","P001",9]]);
 assert.deepEqual(b.transfers.filter(e=>e.kind==="单点杠（已确认）").map(e=>[e.payer,e.recipient,e.points]),[["P002","P001",1]]);
 assert.equal(calc.hands[25].confirmed,false);
});

test("same hand offsets reciprocal events; different hands retain independent eating",()=>{
 const ids=["a","b","c"], hands=[{number:1,sitOutId:"c",transfers:[{payer:"b",recipient:"a",points:3},{payer:"a",recipient:"b",points:1}]},{number:2,sitOutId:"c",transfers:[{payer:"a",recipient:"b",points:1}]}];
 const d=accumulateHandDirections(ids,hands);
 assert.equal(d.eat.get("a|b"),2);assert.equal(d.eat.get("b|a"),1);
 assert.equal(d.net.get("a|b"),1);assert.equal(d.net.get("b|a"),-1);
 assert.equal(d.totalEat,3);assert.equal(d.totalEaten,3);
 assert.equal(d.players.find(p=>p.id==="c").eat,0);
});
test("match 66 gross matrix and net matrix conserve points independently; signed historical targets not comparable",()=>{
 const c=calculateHandSettlement(archive), d=c.directions;
 assert.deepEqual(d.players.map(p=>[p.eat,p.eaten,p.net]),[[87,50,37],[44,69,-25],[60,59,1],[48,61,-13],[72,72,0]]);
 assert.equal(d.totalEat,311);assert.equal(d.totalEaten,311);assert.equal(c.conservation,true);
 const a=compareHandSettlement(c,archive.officialScores,archive.officialDirections);
 assert.equal(a.comparable,false);assert.equal(a.eatMatches,null);assert.equal(a.ready,false);
 const gross=a.eatCells.map(r=>({fromPlayerId:r.from,toPlayerId:r.to,points:r.computed}));
 const same=compareHandSettlement(c,archive.officialScores,archive.officialDirections,gross);
 assert.equal(same.comparable,true);assert.equal(same.eatMatches,20);assert.equal(same.ready,false);
 assert.equal(compareHandSettlement(c,archive.officialScores,archive.officialDirections,archive.officialDirections).comparable,false);
});

test("hand 28 confirmed missing public kong is separate from eight-fan self draw, totals unchanged",()=>{
 const h=calculateHandSettlement(archive).hands[27];
 assert.equal(h.confirmed,true);
 assert.deepEqual(h.scores,{P001:-9,P002:-9,P003:-9,P004:0,P005:27});
 assert.equal(h.transfers.length,6);
 assert.equal(h.transfers.filter(e=>e.kind==="明杠（补录确认）").reduce((n,e)=>n+e.points,0),3);
 assert.equal(h.transfers.filter(e=>e.kind==="清一色自摸杠上开花（已确认）").reduce((n,e)=>n+e.points,0),24);
});

test("all thirty structured scoring breakdowns reproduce each player's signed score and original gross annotations",()=>{
 const c=calculateHandSettlement(archive);
 assert.equal(c.complete,true);
 assert.equal(c.hands.filter(h=>h.breakdown.some(e=>e.kind==="胡牌")).length,25);
 for(const h of c.hands){
  for(const id of c.ids){
   const total=h.breakdown.reduce((n,e)=>n+(e.recipient===id?e.points:0)-(e.payers.includes(id)?e.unit:0),0);
   assert.equal(total,h.scores[id]);
  }
  for(const e of h.breakdown){
   assert.equal(e.points,e.unit*e.payers.length);
   assert.ok(!e.payers.includes(h.sitOutId)&&e.recipient!==h.sitOutId);
   if(e.kind==="胡牌")assert.equal(e.totalFans,e.fans.reduce((n,f)=>n+f.fans,0));
  }
 }
 assert.deepEqual(c.hands[27].breakdown.map(e=>[e.kind,e.points]),[["胡牌",24],["明杠",3]]);
 assert.deepEqual(c.hands[1].breakdown.map(e=>[e.kind,e.points]),[["胡牌",6],["明杠",3],["暗杠",6]]);
 const altered={...archive,hands:archive.hands.map(h=>h.number===28?{...h,raw:h.raw.replace("+27","+30")}:h)};
 assert.equal(calculateHandSettlement(altered).complete,false);
 assert.deepEqual(calculateHandSettlement(altered).totals,c.totals);
});

test("hand 3 user confirmed fart hand and self draw are not inferred",()=>{
 const h=calculateHandSettlement(archive).hands[2];
 assert.equal(h.confirmed,true);
 assert.deepEqual(h.breakdown[0].fans.map(f=>[f.name,f.fans,f.inferred]),[["屁胡",1,false],["门前清",1,false],["自摸",1,false]]);
 assert.deepEqual(h.scores,{P001:-3,P002:0,P003:-3,P004:-3,P005:9});
});

test("V5.12.3 three-color straight: 2-fan discard and 3-fan self draw with self fan; incorrect fan value rejected",()=>{
 assert.equal(REGISTERED_FAN_VALUES["三色同顺"],2);
 const fixture=structuredClone(HAND_ARCHIVES.MOAP0074),recipient="P001",payer="P002";
 fixture.events[0]=[{kind:"胡牌",recipient,method:"discard",payer,fans:[{name:"三色同顺",fans:2}]}];
 let calc=calculateHandSettlement(fixture),event=calc.hands[0].breakdown[0];assert.equal(event.totalFans,2);assert.equal(event.points,2);assert.equal(calc.hands[0].scores[payer],-2);assert.equal(calc.hands[0].balance,0);
 fixture.events[0]=[{kind:"胡牌",recipient,method:"self",fans:[{name:"三色同顺",fans:2},{name:"自摸",fans:1}]}];
 calc=calculateHandSettlement(fixture);event=calc.hands[0].breakdown[0];assert.equal(event.totalFans,3);assert.equal(event.points,9);assert.equal(calc.hands[0].balance,0);
 fixture.events[0][0].fans[0].fans=3;calc=calculateHandSettlement(fixture);assert.equal(calc.complete,false);assert.ok(calc.hands[0].issues.includes("三色同顺必须按2番结算"));
});
