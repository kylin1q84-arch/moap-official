import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedLateMatch,applyApprovedLateMatches} from "../approved-match66.js";
import {matchHandArchiveHtml} from "../match-hands.js";
const expected={"74":[27,260,296,[[0,15,18,32],[-15,0,3,-8],[-18,-3,0,-6],[-32,8,6,0]]],"75":[23,264,304,[[0,-24,-10,-9,-7],[24,0,25,28,18],[10,-25,0,-2,-15],[9,-28,2,0,-8],[7,-18,15,8,0]]],"76":[29,313,369,[[0,-2,11,2,15],[2,0,3,1,2],[-11,-3,0,5,0],[-2,-1,-5,0,-2],[-15,-2,0,2,0]]],"77":[38,362,438,[[0,4,-14,25,29],[-4,0,-8,10,11],[14,8,0,14,30],[-25,-10,-14,0,1],[-29,-11,-30,-1,0]]],"78":[36,392,474,[[0,-35,11,-23],[35,0,29,19],[-11,-29,0,-27],[23,-19,27,0]]],"79":[37,294,370,[[0,4,1,-4,-4],[-4,0,1,-14,0],[-1,-1,0,-24,1],[4,14,24,0,-11],[4,0,-1,11,0]]],"80":[33,298,402,[[0,-18,8,8],[18,0,17,19],[-8,-17,0,12],[-8,-19,-12,0]]]};
for(const [n,[count,eat,gross,net]] of Object.entries(expected)){
 test("approved match "+n+" ledger, cards, guarded idempotent correction",()=>{
  const id="MOAP"+n.padStart(4,"0"),a=HAND_ARCHIVES[id],c=calculateHandSettlement(a),approved=approvedLateMatch(id);
  assert.equal(c.balancedHands,count);assert.equal(c.directions.totalEat,eat);assert.equal(c.hands.flatMap(h=>h.transfers).reduce((s,e)=>s+e.points,0),gross);
  assert.ok(c.conservation&&c.complete);assert.deepEqual(c.ids.map(p=>c.ids.map(q=>p===q?0:c.directions.net.get(p+"|"+q))),net);
  const html=matchHandArchiveHtml({matchId:id,results:[]},[]);assert.equal((html.match(/data-hand-number=/g)||[]).length,count);assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,4*count);
  const db={matches:[{id,status:"official"}],results:Object.entries(a.officialScores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false})),matchups:a.officialDirections.map(r=>({match_id:id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points}))};
  const snap=JSON.stringify(db),next=applyApprovedLateMatches(db);assert.equal(JSON.stringify(db),snap);assert.ok(next.matches[0].approvedHandSettlement);assert.deepEqual(applyApprovedLateMatches(next),next);assert.deepEqual(Object.fromEntries(next.results.map(r=>[r.player_id,r.score])),approved.scores);
  assert.equal(applyApprovedLateMatches({...db,matchups:[]}).matches[0].approvedHandSettlement,undefined);
 });
}
test("confirmed amendments retain raw evidence and no invented calibration in 79/80",()=>{
 const a=HAND_ARCHIVES;assert.equal(a.MOAP0074.hands[9].wins.length,2);assert.equal(a.MOAP0079.hands[3].wins.length,2);
 assert.ok(a.MOAP0076.events[16].some(e=>e.audit));assert.equal(a.MOAP0078.events[26].filter(e=>e.audit).length,2);
 for(const id of ["MOAP0079","MOAP0080"]){assert.equal(a[id].calibrations.length,0);assert.ok(a[id].events.flat().every(e=>!e.audit));}
});
