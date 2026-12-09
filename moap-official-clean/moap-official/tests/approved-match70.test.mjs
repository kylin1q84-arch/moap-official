import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedMatch70,applyApprovedMatch70} from "../approved-match66.js";
import {matchHandArchiveHtml,verifyHandArchive,summarizeHands} from "../match-hands.js";
test("match 70: all 33 hands independently reconcile to original scores and all 12 net direction cells",()=>{
 const a=HAND_ARCHIVES.MOAP0070,c=calculateHandSettlement(a);
 assert.equal(c.complete,true);assert.equal(c.conservation,true);assert.equal(c.balancedHands,33);
 assert.deepEqual(c.totals,{P001:44,P002:-27,P003:1,P004:-18});
 assert.equal(c.hands.flatMap(h=>h.breakdown).reduce((s,e)=>s+e.points,0),419);
 assert.equal(c.directions.totalEat,351);assert.equal(c.directions.totalEaten,351);
 assert.deepEqual(c.hands.map(h=>c.ids.map(id=>h.scores[id])),[[2,-4,3,-1],[1,-3,1,1],[-3,-3,-3,9],[-4,12,-4,-4],[-5,-5,3,7],[-4,0,8,-4],[-5,7,-1,-1],[-3,5,1,-3],[-9,-2,9,2],[-4,-3,10,-3],[-1,3,2,-4],[-3,9,-4,-2],[-3,-3,-3,9],[-5,3,-5,7],[8,-4,0,-4],[0,-3,3,0],[-6,14,-6,-2],[-3,-3,-3,9],[26,-10,-10,-6],[-4,-4,4,4],[-3,1,-3,5],[72,-24,-24,-24],[-2,-2,6,-2],[0,0,0,0],[-6,-6,18,-6],[3,0,2,-5],[-2,-2,-2,6],[0,0,3,-3],[-2,-2,2,2],[-3,3,0,0],[7,-2,-3,-2],[-3,5,-3,1],[8,-4,0,-4]]);
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:c.directions.eat.get(x+"|"+y))),[[0,46,41,42],[27,0,21,20],[30,28,0,26],[28,21,21,0]]);
 assert.equal(a.officialDirections.length,12);assert.ok(a.officialDirections.every(r=>c.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points));
 assert.ok(a.hands.every(h=>!h.raw.includes("；")));
 const win=n=>c.hands[n-1].breakdown.find(e=>e.kind==="胡牌");
 assert.deepEqual(win(4).fans.map(f=>[f.name,f.fans]),[["屁胡",1],["自摸",1],["花上胡",1]]);
 assert.deepEqual(win(13).fans.map(f=>[f.name,f.fans]),[["花龙",2],["自摸",1]]);
 assert.equal(win(31),undefined);assert.equal(a.hands[30].outcome,"draw");
 assert.equal(win(22).points,75);
 assert.deepEqual(summarizeHands(a).counts,{total:33,draw:4,win:29,pending:0,self:21,discard:8});
 assert.deepEqual(summarizeHands(a).players.map(p=>[p.playerId,p.wins,p.self,p.discardWins,p.discards]),[["P001",5,4,1,3],["P002",8,7,1,3],["P003",8,3,5,0],["P004",8,7,1,2]]);
});
test("match 70: no result rows change; full cards render even with legacy cloud rows or a score mismatch",()=>{
 const a=HAND_ARCHIVES.MOAP0070,id=a.matchId;
 const original={matches:[{id,status:"official"},{id:"MOAP0069",status:"official"}],results:[...Object.entries(a.officialScores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false,is_mvp:player_id==="P001"})),{match_id:id,player_id:"P005",score:null,is_absent:true}],matchups:[{match_id:"MOAP0069",points:10}]};
 const before=JSON.stringify(original),fixed=applyApprovedMatch70(original),approved=approvedMatch70();
 assert.equal(JSON.stringify(original),before);assert.equal(fixed.results,original.results);
 assert.equal(fixed.matches[0].approvedHandSettlement,true);assert.equal(fixed.matchups.length,13);
 assert.deepEqual(applyApprovedMatch70(fixed),fixed);
 const match={matchId:id,date:a.date,approvedHandSettlement:true,results:fixed.results.map(r=>({playerId:r.player_id,score:r.score,isAbsent:r.is_absent}))};
 const rows=approved.netDirections.map(r=>({...r,matchId:id}));
 assert.equal(verifyHandArchive(match,rows).settlementVerified,true);
 const legacy=a.officialDirections.map(r=>({...r,matchId:id}));
 for(const [m,r] of [[match,rows],[{...match,approvedHandSettlement:false},legacy],[match,[]],[{...match,approvedHandSettlement:false,results:match.results.map((r,i)=>i===0?{...r,score:45}:r)},legacy]]){
  const html=matchHandArchiveHtml(m,r);
  assert.equal((html.match(/class="hand-log-card has-settlement"/g)||[]).length,33);
  assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,132);
  assert.equal((html.match(/class="hand-player-card"/g)||[]).length,4);
  assert.ok(html.includes("33局完整记录"));assert.ok(!html.includes("场外"));assert.ok(!html.includes("三色同顺"));
  assert.match(html,/十三幺 24番/);assert.match(html,/花龙 2番/);
  if(!verifyHandArchive(m,r).settlementVerified)assert.match(html,/逐局档案已复核/);
 }
 const wrong={...original,results:original.results.map((r,i)=>i===0?{...r,score:999}:r)};
 assert.equal(applyApprovedMatch70(wrong),wrong);
});