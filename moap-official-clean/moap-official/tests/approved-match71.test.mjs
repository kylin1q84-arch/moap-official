import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedMatch71,applyApprovedMatch71} from "../approved-match66.js";
import {matchHandArchiveHtml,verifyHandArchive,summarizeHands} from "../match-hands.js";
test("match 71: all 33 independently calculated hands reconcile after source correction",()=>{
 const a=HAND_ARCHIVES.MOAP0071,c=calculateHandSettlement(a);
 assert.equal(c.complete,true,JSON.stringify(c.issues));assert.equal(c.conservation,true);assert.equal(c.balancedHands,33);
 assert.deepEqual(c.totals,{P001:-52,P003:9,P004:31,P005:12});
 assert.equal(c.hands.flatMap(h=>h.breakdown).reduce((s,e)=>s+e.points,0),367);
 assert.equal(c.directions.totalEat,305);assert.equal(c.directions.totalEaten,305);
 assert.deepEqual(c.hands.map(h=>c.ids.map(id=>h.scores[id])),[[-2,-6,-2,10],[-2,6,-2,-2],[14,-6,-6,-2],[3,-5,3,-1],[3,-2,-1,0],[-3,-3,5,1],[-1,6,-4,-1],[-6,14,-6,-2],[-4,4,4,-4],[-3,-3,9,-3],[0,-3,3,0],[4,-4,4,-4],[-3,0,0,3],[-6,14,-2,-6],[-3,-3,5,1],[-4,10,-3,-3],[4,-4,-2,2],[-3,-3,9,-3],[0,-3,3,0],[-10,2,-10,18],[-3,-3,9,-3],[-3,1,5,-3],[-4,-4,-4,12],[-5,-1,3,3],[-8,-8,20,-4],[-1,-1,-1,3],[8,-4,0,-4],[1,1,-3,1],[-3,-1,2,2],[-8,20,-4,-8],[-6,0,6,0],[3,-1,-4,2],[-1,-1,-5,7]]);
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:c.directions.eat.get(x+"|"+y))),[[0,22,10,11],[31,0,31,24],[38,35,0,28],[26,20,29,0]]);
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:c.directions.net.get(x+"|"+y))),[[0,-9,-28,-15],[9,0,-4,4],[28,4,0,-1],[15,-4,1,0]]);
 assert.equal(a.officialDirections.filter(r=>r.points!==c.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)).length,4);
 assert.match(a.hands[2].raw,/老罗\+18/);
 assert.equal(c.hands[2].breakdown.find(e=>e.kind==="胡牌").points,15);
 assert.deepEqual(c.hands[20].breakdown.find(e=>e.kind==="胡牌").fans.map(f=>[f.name,f.fans]),[["屁胡",1],["门前清",1],["自摸",1]]);
 assert.deepEqual(summarizeHands(a).counts,{total:33,draw:7,win:26,pending:0,self:17,discard:9});
});
test("match 71: guarded correction and complete 33 cards with or without cloud reconciliation",()=>{
 const a=HAND_ARCHIVES.MOAP0071,id=a.matchId;
 const original={matches:[{id,status:"official"},{id:"MOAP0070",status:"official"}],results:[...Object.entries(a.officialScores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false})),{match_id:id,player_id:"P002",score:null,is_absent:true},{match_id:"MOAP0070",player_id:"P001",score:44}],matchups:[{match_id:"MOAP0070",points:10}]};
 const before=JSON.stringify(original),fixed=applyApprovedMatch71(original),approved=approvedMatch71();
 assert.equal(JSON.stringify(original),before);assert.deepEqual(fixed.results.slice(0,4).map(r=>r.score),[-52,9,31,12]);
 assert.equal(fixed.results[4].score,null);assert.equal(fixed.results[5].score,44);assert.equal(fixed.matches[0].approvedHandSettlement,true);assert.equal(fixed.matchups.length,13);
 assert.deepEqual(applyApprovedMatch71(fixed),fixed);
 const toMatch=(db,flag)=>({matchId:id,approvedHandSettlement:flag,results:db.results.filter(r=>r.match_id===id).map(r=>({playerId:r.player_id,score:r.score,isAbsent:r.is_absent}))});
 const m=toMatch(fixed,true),rows=approved.netDirections.map(r=>({...r,matchId:id}));
 assert.equal(verifyHandArchive(m,rows).settlementVerified,true);
 for(const [match,r] of [[m,rows],[toMatch(original,false),a.officialDirections.map(r=>({...r,matchId:id}))],[m,[]]]){
  const html=matchHandArchiveHtml(match,r);
  assert.equal((html.match(/class="hand-log-card has-settlement"/g)||[]).length,33);
  assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,132);
  assert.equal((html.match(/class="hand-player-card"/g)||[]).length,4);
  assert.ok(html.includes("33手完整记录"));assert.ok(!html.includes("场外"));
  if(!verifyHandArchive(match,r).settlementVerified)assert.match(html,/逐手档案已复核/);
 }
 const wrong={...original,results:original.results.map((r,i)=>i===0?{...r,score:999}:r)};
 assert.equal(applyApprovedMatch71(wrong),wrong);
});