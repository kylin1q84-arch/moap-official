import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedMatch72,approvedMatch73,applyApprovedMatch73} from "../approved-match66.js";
import {matchHandArchiveHtml,summarizeHands} from "../match-hands.js";
test("72 approved ledger",()=>{const c=calculateHandSettlement(HAND_ARCHIVES.MOAP0072);assert.equal(c.balancedHands,33);assert.equal(c.directions.totalEat,289);assert.deepEqual(approvedMatch72().scores,{P001:-5,P002:36,P003:10,P005:-41});});
test("73 independent halves and full ledger",()=>{const a=HAND_ARCHIVES.MOAP0073;assert.deepEqual(approvedMatch73().scores,{P001:-100,P002:45,P003:-9,P004:119,P005:-55});for(const [key,n,eat] of [["first_half",40,383],["second_half",31,281]]){const x=a.segments[key],c=calculateHandSettlement(x);assert.equal(c.balancedHands,n);assert.equal(c.directions.totalEat,eat);assert.ok(c.conservation);assert.deepEqual(c.totals,x.officialScores);assert.ok(x.officialDirections.every(r=>c.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points));}assert.equal(a.segments.first_half.hands[8].wins.length,2);assert.equal(a.segments.first_half.calibrations.length,0);assert.equal(a.segments.second_half.events[23].at(-1).audit,"用户指定的人工校准，非原始记录");assert.ok(a.segments.first_half.hands[0].raw.includes("三色同顺"));assert.equal(calculateHandSettlement(a).directions.totalEat,664);});
test("complete cards for 72 and 73 including halves",()=>{for(const [matchId,n,view] of [["MOAP0072",33,"full"],["MOAP0073",71,"full"],["MOAP0073",40,"first_half"],["MOAP0073",31,"second_half"]]){const html=matchHandArchiveHtml({matchId,results:[]},[],view);assert.equal((html.match(/data-hand-number=/g)||[]).length,n);assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,n*4);}});

test("restored peak result updates guarded old cloud scores and half directions; idempotent and rejects unrecognized evidence",()=>{
 const a=HAND_ARCHIVES.MOAP0073,id=a.matchId;
 const results=scores=>Object.entries(scores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false}));
 const directions=rows=>rows.map(r=>({match_id:id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points}));
 const db={matches:[{id,status:"official",isSplitSession:true,sourceMatchIds:["MOAP0074","MOAP0075"]}],results:results(a.priorConfirmedScores),matchups:directions(a.priorConfirmedDirections)};
 const segments=Object.entries(a.segments).map(([segment_key,x])=>({match_id:id,segment_key,results:results(x.priorConfirmedScores??x.officialScores),matchups:directions(x.priorConfirmedDirections??x.officialDirections)}));
 const invalid=structuredClone(segments);invalid[1].matchups[0].points+=1;const before=JSON.stringify(invalid);assert.equal(applyApprovedMatch73(db,invalid),db);assert.equal(JSON.stringify(invalid),before);
 const result=applyApprovedMatch73(db,segments);assert.ok(result.matches[0].approvedHandSettlement);assert.deepEqual(Object.fromEntries(result.results.map(r=>[r.player_id,r.score])),a.officialScores);assert.deepEqual(Object.fromEntries(segments[0].results.map(r=>[r.player_id,r.score])),a.segments.first_half.officialScores);assert.equal(result.results.find(r=>r.is_mvp).player_id,"P004");assert.equal(segments[0].matchups.find(r=>r.from_player_id==="P001"&&r.to_player_id==="P002").points,-27);assert.deepEqual(applyApprovedMatch73(result,segments),result);
});

test("user-approved extra public kong offsets the restored first hand without altering source notes or net directions",()=>{
 const a=HAND_ARCHIVES.MOAP0073,first=a.segments.first_half,c=calculateHandSettlement(first),h=c.hands[24],extra=h.breakdown.find(e=>e.kind==="明杠"&&e.recipient==="P001");
 assert.equal(h.sitOutId,"P003");assert.equal(h.raw,"韬骏两个全明杠，老罗四朵花，流局，阿鬼场外");assert.equal(extra.count,1);assert.equal(extra.points,3);assert.deepEqual(extra.payers,["P002","P004","P005"]);assert.ok(extra.audit.includes("非原始接龙"));assert.ok(h.balance===0);assert.deepEqual(first.officialScores,first.priorConfirmedScores);assert.deepEqual(first.officialDirections,first.priorConfirmedDirections);assert.deepEqual(a.officialScores,a.priorConfirmedScores);assert.deepEqual(a.officialDirections,a.priorConfirmedDirections);assert.equal(c.hands[0].breakdown.find(e=>e.kind==="胡牌").totalFans,4);const html=matchHandArchiveHtml({matchId:a.matchId,results:[]},[],"first_half");assert.ok(!html.includes("暂归上半场第25局"));assert.ok(!html.includes("用户指定补录"));assert.ok(html.includes("罗海泓 · 明杠×1"));
});

test("user-approved first-half hand 11 kong replaces the independent point without changing confirmed scores",()=>{
 const a=HAND_ARCHIVES.MOAP0073,first=a.segments.first_half,c=calculateHandSettlement(first),full=calculateHandSettlement(a),h=c.hands[10];
 assert.equal(h.sitOutId,"P004");assert.equal(h.raw,"老罗一个全明杠，阿鬼一个全明杠，陈丰一个全明杠，流局，韬骏场外");assert.equal(first.hands[10].wins.length,0);const e=h.breakdown.filter(e=>e.kind==="单点杠");assert.equal(e.length,1);assert.equal(e[0].recipient,"P002");assert.deepEqual(e[0].payers,["P003"]);assert.equal(e[0].points,1);assert.ok(e[0].audit.includes("非原始接龙"));assert.equal(h.balance,0);assert.equal(first.calibrations.length,0);assert.equal(a.calibrations.length,0);
 for(const [archive,calc] of [[first,c],[a,full]]){assert.deepEqual(Object.fromEntries(calc.ids.map(id=>[id,calc.hands.reduce((sum,h)=>sum+h.scores[id],0)])),archive.officialScores);assert.ok(archive.officialDirections.every(r=>calc.directions.net.get(r.fromPlayerId+"|"+r.toPlayerId)===r.points));}
});
