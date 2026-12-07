import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement,compareHandSettlement} from "../hand-settlement.js";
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
 assert.deepEqual(calculateHandSettlement(archive).hands.filter(h=>h.confirmed).map(h=>h.number),[1,10,13,14,15]);
});
test("detail displays trial failure and exact comparison rather than pretending success",()=>{
 const match={matchId:archive.matchId,date:archive.date,matchType:"五人局",results:Object.entries(archive.officialScores).map(([playerId,score])=>({playerId,score,isAbsent:false}))};
 const rows=archive.officialDirections.map(r=>({...r,matchId:match.matchId}));
 const html=matchHandArchiveHtml(match,rows);
 assert.match(html,/试算未通过/);
 assert.match(html,/15\/20/);
 assert.match(html,/3\/5/);
 assert.match(html,/30手积分流水/);
 assert.match(html,/14（已确认）/);
 assert.match(html,/陈荣升\+5、吴韬骏-7、陈毓圣\+3、陈丰-1/);
 assert.ok(!html.includes("两种均未确认"));
 assert.match(html,/不从正式对位反推/);
 assert.match(html,/方向格与截图一致 20\/20/);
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
