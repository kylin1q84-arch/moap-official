import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedMatch69,applyApprovedMatch69} from "../approved-match66.js";
import {matchHandArchiveHtml,verifyHandArchive,summarizeHands} from "../match-hands.js";
test("match 69: all 31 hands, gross credits, net and gross directional matrices reconcile",()=>{
 const a=HAND_ARCHIVES.MOAP0069,c=calculateHandSettlement(a);
 assert.equal(c.complete,true);assert.equal(c.conservation,true);assert.equal(c.balancedHands,31);
 assert.deepEqual(c.totals,{P001:63,P003:-22,P004:-2,P005:-39});
 assert.equal(c.hands.flatMap(h=>h.breakdown).reduce((s,e)=>s+e.points,0),337);
 assert.equal(c.directions.totalEat,297);assert.equal(c.directions.totalEaten,297);
 assert.deepEqual(c.hands.map(h=>c.ids.map(id=>h.scores[id])),[[1,1,1,-3],[0,5,-5,0],[-4,-1,3,2],[12,-8,4,-8],[16,-6,-5,-5],[-3,-3,-3,9],[0,0,0,0],[11,-5,-1,-5],[-3,1,-3,5],[3,7,-1,-9],[-3,0,0,3],[-1,-1,-1,3],[-11,25,-3,-11],[6,-6,0,0],[0,2,-1,-1],[-2,-2,6,-2],[-9,-9,-9,27],[9,-7,-1,-1],[2,-2,2,-2],[-4,1,1,2],[-2,-2,6,-2],[-1,3,-1,-1],[3,2,-4,-1],[14,-5,-5,-4],[3,-1,7,-9],[-4,12,-4,-4],[8,0,-8,0],[-2,-2,6,-2],[19,0,0,-19],[5,-7,3,-1],[0,-14,14,0]]);
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:c.directions.net.get(x+"|"+y))),[[0,28,15,20],[-28,0,-7,13],[-15,7,0,6],[-20,-13,-6,0]]);
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:c.directions.eat.get(x+"|"+y))),[[0,43,27,43],[15,0,21,27],[12,28,0,25],[23,14,19,0]]);
 const diffs=a.officialDirections.filter(r=>r.points!==c.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId));
 assert.deepEqual(diffs.map(r=>[r.fromPlayerId,r.toPlayerId,r.points]),[["P005","P003",-6],["P005","P004",-13]]);
 for(const n of [10,25]) {
  assert.ok(a.hands[n-1].raw.includes("一色三步高"));
  assert.ok(a.hands[n-1].pattern.includes("一色三节高"));
  const w=c.hands[n-1].breakdown.find(e=>e.kind==="胡牌");
  assert.equal(w.totalFans,8);assert.equal(w.fans[0].name,"一色三节高");assert.equal(w.fans[0].fans,6);
 }
 assert.equal(c.hands[30].breakdown.find(e=>e.kind==="胡牌").totalFans,14);
 assert.deepEqual(summarizeHands(a).counts,{total:31,draw:4,win:27,pending:0,self:11,discard:16});
 assert.ok(summarizeHands(a).players.every(p=>p.hands===31&&p.sitOut===0));
});
test("match 69: result rows remain identical, corrected directions and all 31 cards render",()=>{
 const a=HAND_ARCHIVES.MOAP0069,id=a.matchId;
 const original={matches:[{id,status:"official"},{id:"MOAP0068",status:"official"}],results:[...Object.entries(a.officialScores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false,is_mvp:player_id==="P001"})),{match_id:id,player_id:"P002",score:null,is_absent:true}],matchups:[{match_id:"MOAP0068",points:10}]};
 const before=JSON.stringify(original),fixed=applyApprovedMatch69(original),approved=approvedMatch69();
 assert.equal(JSON.stringify(original),before);assert.equal(fixed.results,original.results);
 assert.equal(fixed.matches[0].approvedHandSettlement,true);assert.equal(fixed.matchups.length,13);
 assert.deepEqual(applyApprovedMatch69(fixed),fixed);
 const match={matchId:id,approvedHandSettlement:true,results:fixed.results.map(r=>({playerId:r.player_id,score:r.score,isAbsent:r.is_absent}))};
 const rows=approved.netDirections.map(r=>({...r,matchId:id}));
 assert.equal(verifyHandArchive(match,rows).settlementVerified,true);
 const html=matchHandArchiveHtml(match,rows);
 assert.equal((html.match(/class="hand-log-card has-settlement"/g)||[]).length,31);
 assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,124);
 assert.equal((html.match(/class="hand-player-card"/g)||[]).length,4);
 assert.ok(html.includes("31局完整记录"));assert.ok(!html.includes("场外"));assert.ok(!html.includes("待核对"));assert.ok(!html.includes("一色三步高"));assert.equal((html.match(/一色三节高 6番/g)||[]).length,2);
 const wrong={...original,results:original.results.map((r,i)=>i===0?{...r,score:999}:r)};
 assert.equal(applyApprovedMatch69(wrong),wrong);
});
test("match 69: approved source cards remain complete when live reconciliation is absent or differs",()=>{
 const a=HAND_ARCHIVES.MOAP0069,id=a.matchId;
 const results=Object.entries(a.officialScores).map(([playerId,score])=>({playerId,score,isAbsent:false}));
 const match={matchId:id,results,approvedHandSettlement:false};
 const legacyRows=a.officialDirections.map(r=>({...r,matchId:id}));
 const mismatched={...match,results:results.map(r=>r.playerId==="P005"?{...r,score:-35}:r)};
 for(const [m,rows] of [[match,[]],[match,legacyRows],[mismatched,legacyRows],[{...match,approvedHandSettlement:true},[]]]){
  const before=JSON.stringify({m,rows});
  assert.equal(verifyHandArchive(m,rows).settlementVerified,false);
  const html=matchHandArchiveHtml(m,rows);
  assert.equal((html.match(/class="hand-log-card has-settlement"/g)||[]).length,31);
  assert.equal((html.match(/class="hand-log-section hand-log-breakdown"/g)||[]).length,31);
  assert.equal((html.match(/class="hand-log-section hand-log-result"/g)||[]).length,31);
  assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,124);
  assert.match(html,/逐局档案已复核/);
  assert.match(html,/云端/);
  const first=html.split('data-hand-number="1"')[1].split('data-hand-number="2"')[0];
  assert.equal((first.match(/明杠×1<\/strong>/g)||[]).length,3);
  assert.equal(JSON.stringify({m,rows}),before);
 }
 assert.match(matchHandArchiveHtml(mismatched,legacyRows),/云端成绩与档案不一致/);
});
