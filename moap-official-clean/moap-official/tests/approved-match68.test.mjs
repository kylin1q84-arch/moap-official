import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedMatch68,applyApprovedMatch68} from "../approved-match66.js";
import {getHandArchive,matchHandArchiveHtml,summarizeHands,verifyHandArchive} from "../match-hands.js";

test("match 68: all 33 hands reconcile to original gross credits and approved net scores",()=>{
 const a=HAND_ARCHIVES.MOAP0068,c=calculateHandSettlement(a);
 assert.equal(a.hands.length,33);
 assert.equal(c.complete,true);assert.equal(c.conservation,true);assert.equal(c.balancedHands,33);
 assert.deepEqual(c.totals,{P001:18,P003:27,P004:7,P005:-52});
 assert.equal(c.balance,0);
 assert.equal(c.hands.flatMap(h=>h.breakdown).reduce((s,e)=>s+e.points,0),357);
 const handScores=[
 [1,-1,-4,4],[-5,8,-4,1],[-3,8,1,-6],[2,2,2,-6],[4,0,0,-4],[-1,2,-1,0],[2,-2,-2,2],[4,1,-3,-2],[-3,-3,9,-3],[-1,-3,-1,5],[-3,5,-3,1],[0,-3,3,0],[-5,-1,7,-1],[-8,12,-4,0],[-9,11,-1,-1],[-1,6,-1,-4],[-3,0,0,3],[27,-9,-9,-9],[-2,-2,6,-2],[9,-3,-3,-3],[-2,-2,6,-2],[9,-7,1,-3],[-4,12,-4,-4],[6,-2,-2,-2],[3,-1,-1,-1],[-4,-1,6,-1],[-1,-1,2,0],[-4,0,0,4],[-1,6,-4,-1],[-3,1,5,-3],[-5,-1,11,-5],[4,0,0,-4],[15,-5,-5,-5]
 ];
 assert.deepEqual(c.hands.map(h=>c.ids.map(id=>h.scores[id])),handScores);
 assert.equal(c.directions.totalEat,277);assert.equal(c.directions.totalEaten,277);
 assert.deepEqual(c.directions.players.map(p=>[p.id,p.eat,p.eaten,p.net]),[
  ["P001",91,73,18],["P003",85,58,27],["P004",67,60,7],["P005",34,86,-52]
 ]);
 const d=c.directions.net;
 assert.deepEqual(c.ids.map(x=>c.ids.map(y=>x===y?0:d.get(x+"|"+y))),[
  [0,1,-2,19],[-1,0,4,24],[2,-4,0,9],[-19,-24,-9,0]
 ]);
 const fifteenth=c.hands[14];
 assert.deepEqual(fifteenth.scores,{P001:-9,P003:11,P004:-1,P005:-1});
 const win=fifteenth.breakdown.find(e=>e.kind==="胡牌");
 assert.equal(win.totalFans,5);assert.equal(win.points,15);assert.equal(win.payers.length,3);
 assert.equal(fifteenth.breakdown.filter(e=>e.recipient==="P003").reduce((s,e)=>s+e.points,0),18);
 const s=summarizeHands(a);
 assert.deepEqual(s.counts,{total:33,draw:1,win:32,pending:0,self:13,discard:19});
 assert.ok(s.players.every(p=>p.hands===33&&p.sitOut===0));
 assert.deepEqual(s.players.map(p=>[p.playerId,p.wins,p.self,p.discardWins]),[
  ["P001",8,4,4],["P003",11,4,7],["P004",10,5,5],["P005",3,0,3]
 ]);
 const approved=approvedMatch68();
 assert.deepEqual(approved.scores,{P001:18,P003:27,P004:7,P005:-52});
});

test("match 68: screenshot values are retained and differences are independently calculated",()=>{
 const a=HAND_ARCHIVES.MOAP0068;
 assert.deepEqual(a.officialScores,{P001:17,P003:28,P004:7,P005:-52});
 assert.deepEqual(a.officialEatSummary,{P001:{eat:17,eaten:0,net:17},P003:{eat:30,eaten:2,net:28},P004:{eat:13,eaten:6,net:7},P005:{eat:0,eaten:52,net:-52}});
 assert.equal(a.officialDirections.length,12);
});

test("match 68: correction is guarded, idempotent, and preserves the absent player and other matches",()=>{
 const a=HAND_ARCHIVES.MOAP0068,id=a.matchId;
 const original={
  matches:[{id,status:"official"},{id:"MOAP0069",status:"official"}],
  results:[
   ...Object.entries(a.officialScores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false})),
   {match_id:id,player_id:"P002",score:null,is_absent:true},
   {match_id:"MOAP0069",player_id:"P001",score:42,is_absent:false}
  ],
  matchups:[]
 };
 const before=JSON.stringify(original),fixed=applyApprovedMatch68(original),approved=approvedMatch68();
 assert.equal(JSON.stringify(original),before);
 assert.equal(fixed.matches[0].approvedHandSettlement,true);
 assert.deepEqual(fixed.results.slice(0,4).map(r=>r.score),[18,27,7,-52]);
 assert.equal(fixed.results[4].score,null);assert.equal(fixed.results[5].score,42);
 assert.equal(fixed.results[0].is_mvp,false);assert.equal(fixed.results[1].is_mvp,true);
 assert.equal(fixed.matchups.length,12);
 assert.deepEqual(applyApprovedMatch68(fixed),fixed);
 const match={matchId:id,approvedHandSettlement:true,results:fixed.results.slice(0,5).map(r=>({playerId:r.player_id,score:r.score,isAbsent:r.is_absent}))};
 const rows=approved.netDirections.map(r=>({...r,matchId:id}));
 assert.equal(verifyHandArchive(match,rows).settlementVerified,true);
 const html=matchHandArchiveHtml(match,rows);
 assert.equal((html.match(/class="hand-log-card has-settlement"/g)||[]).length,33);
 assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,132);
 assert.equal((html.match(/class="hand-player-card"/g)||[]).length,4);
 assert.ok(html.includes("33手完整记录"));assert.ok(!html.includes("场外"));assert.ok(!html.includes("待核对"));assert.ok(!html.includes("陈丰"));
 const fifteenth=html.match(/<article class="hand-log-card has-settlement" data-hand-number="15">([\s\S]*?)<\/article>/)?.[1]||"";
 assert.ok(fifteenth.includes("陈毓圣 · 自摸"));
 assert.ok(fifteenth.includes("混一色 3番"));
 assert.ok(fifteenth.includes("碰碰胡（副番） 1番"));
 assert.ok(fifteenth.includes("自摸 1番"));
 const wrong={...original,results:original.results.map((r,i)=>i===0?{...r,score:999}:r)};
 assert.equal(applyApprovedMatch68(wrong),wrong);
});
