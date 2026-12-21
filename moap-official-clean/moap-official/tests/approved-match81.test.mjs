import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {calculateHandSettlement} from "../hand-settlement.js";
import {approvedHandMatch,applyApprovedLateMatches,confirmedMatch81Draft} from "../approved-match66.js";
import {buildHandCatalog,analyzeHands} from "../hand-analysis-engine.js";
import {getHandArchive,matchHandArchiveHtml} from "../match-hands.js";
import {readFileSync} from "node:fs";
const id="MOAP0081",a=HAND_ARCHIVES[id],scores={P002:20,P003:91,P004:-47,P005:-64},net=[[0,-6,13,13],[6,0,46,39],[-13,-46,0,12],[-13,-39,-12,0]];
const match={id,status:"official",season_id:"S3",match_date:"2026-12-11",match_type:"四人局"};
const db={matches:[match],results:[{match_id:id,player_id:"P001",score:null,is_absent:true},...Object.entries(scores).map(([player_id,score])=>({match_id:id,player_id,score,is_absent:false}))],matchups:a.officialDirections.map(r=>({match_id:id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points}))};
test("match 81 full approved source ledger",()=>{
 const c=calculateHandSettlement(a),approved=approvedHandMatch(id);
 assert.equal(a.date,"2026-12-11");assert.deepEqual(approved.scores,scores);assert.equal(c.balancedHands,37);assert.ok(c.complete&&c.conservation);assert.equal(c.directions.totalEat,339);assert.equal(c.directions.totalEaten,339);
 assert.deepEqual(c.ids.map(p=>c.ids.map(q=>p===q?0:c.directions.net.get(p+"|"+q))),net);
 assert.equal(c.hands.flatMap(h=>h.transfers).reduce((s,e)=>s+e.points,0),385);
 assert.equal(c.hands[0].breakdown.find(e=>e.kind==="胡牌").totalFans,18);
 assert.equal(c.hands[7].breakdown.find(e=>e.kind==="胡牌").totalFans,7);
 assert.equal(c.hands[24].breakdown.find(e=>e.kind==="单点杠").points,1);
 assert.equal(c.hands[33].breakdown.find(e=>e.kind==="胡牌").totalFans,3);
 assert.equal(c.hands[35].breakdown.find(e=>e.kind==="胡牌").totalFans,13);
 assert.equal(a.calibrations.length,0);assert.deepEqual(Object.fromEntries(c.ids.map(id=>[id,c.hands.reduce((n,h)=>n+h.scores[id],0)])),scores);
 assert.deepEqual(c.hands.map(h=>h.breakdown.find(e=>e.kind==="胡牌")?.totalFans??0),[18,2,4,2,4,8,2,7,4,8,4,3,3,3,9,3,2,4,2,2,3,3,2,5,0,3,2,4,6,4,3,5,3,3,3,13,3]);
 const additions=a.events.flatMap((es,i)=>es.filter(e=>e.audit?.includes("用户授权杠牌配平")).map(e=>[i+1,e.kind,e.recipient,e.payer]));assert.deepEqual(additions,[[10,"单点杠","P002","P003"],[26,"单点杠","P002","P003"],[30,"单点杠","P005","P003"]]);
 assert.deepEqual(a.hands.filter(h=>h.outcome==="draw").map(h=>h.number),[25]);assert.equal(a.hands[27].raw,"陈丰一个全明杠 流局");assert.equal(a.hands[27].winnerId,"P002");assert.equal(a.hands[27].discarderId,"P004");assert.ok(a.events[27].find(e=>e.kind==="胡牌").audit.includes("用户授权胡牌配平"));
 assert.equal(a.hands[4].raw,"韬骏点陈丰清龙");assert.equal(a.hands[29].raw,"阿鬼四朵花 陈丰一个全明杠 阿鬼点升哥小清对对胡");
});
test("cloud result linking is guarded, idempotent, and does not create a match",()=>{
 const snap=JSON.stringify(db),next=applyApprovedLateMatches(db);
 assert.equal(JSON.stringify(db),snap);assert.ok(next.matches[0].approvedHandSettlement);assert.equal(next.matches[0].venue,"拾贰茶铺（SM店）");assert.equal(match.venue,undefined);
 assert.equal(next.results.find(r=>r.is_mvp).player_id,"P003");assert.equal(next.matchups.length,12);
 assert.deepEqual(applyApprovedLateMatches(next),next);
 const prior={...db,results:db.results.map(r=>r.is_absent?r:{...r,score:a.priorConfirmedScores[r.player_id]}),matchups:a.priorConfirmedDirections.map(r=>({match_id:id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points}))};assert.deepEqual(applyApprovedLateMatches(prior),next);
 for(const changed of [{match_date:"2026-12-12"},{season_id:"S4"},{match_type:"五人局"},{status:"draft"}]){
  assert.equal(applyApprovedLateMatches({...db,matches:[{...match,...changed}]}).matches[0].approvedHandSettlement,undefined);
 }
 assert.equal(applyApprovedLateMatches({...db,matchups:[]}).matches[0].approvedHandSettlement,undefined);assert.equal(applyApprovedLateMatches({...db,matchups:[]}).matches[0].venue,undefined);
 assert.equal(applyApprovedLateMatches({matches:[],results:[],matchups:[]}).matches.length,0);
});
test("new technical archive counts only after exact cloud settlement is verified",()=>{
 const rows=Object.keys(HAND_ARCHIVES).filter(id=>id!=="MOAP0082").map(matchId=>({matchId,season:"S3",date:matchId===id?a.date:"2026-11-30",status:"official",isSplitSession:matchId==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(matchId).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
 const source=buildHandCatalog(rows),model=analyzeHands(source.catalog);assert.equal(source.issues.length,0);assert.equal(source.catalog.length,16);
 assert.deepEqual(model.counts,{matches:16,hands:561,winHands:503,wins:506,self:291,discard:215,draw:58,double:3,gross:6441,eat:5389,eaten:5389,adjustment:0});
 assert.deepEqual(model.players.map(p=>[p.id,p.hands,p.wins,p.net]),[["P001",488,89,51],["P002",333,96,207],["P003",513,128,56],["P004",481,125,91],["P005",429,68,-405]]);
 for(const changed of [{date:"2026-12-12"},{approvedHandSettlement:false},{status:"draft"}])assert.equal(buildHandCatalog([{...rows.find(r=>r.matchId===id),...changed}]).catalog.length,15);
 assert.equal(buildHandCatalog([]).catalog.length,15);
 const m=rows.find(r=>r.matchId===id),html=matchHandArchiveHtml(m,approvedHandMatch(id).netDirections.map(r=>({...r,matchId:id})));
 assert.equal((html.match(/data-hand-number=/g)||[]).length,37);
 assert.equal((html.match(/class="hand-player-settlement"/g)||[]).length,148);
 assert.equal(getHandArchive({...m,date:"2026-12-12"}),null);
});
test("one-click confirmed entry is available only after 80 synchronized prior official matches",()=>{
 const matches=Array.from({length:80},(_,i)=>({matchId:"MOAP"+String(i+1).padStart(4,"0"),season:"S3",date:"2026-11-30",status:"official"}));
 const draft=confirmedMatch81Draft(matches);assert.equal(draft.date,a.date);assert.equal(draft.type,"四人局");assert.equal(draft.venue,"拾贰茶铺（SM店）");assert.equal(draft.checked.P001,false);assert.equal(draft.scores.P001,"");assert.equal(draft.scores.P003,"91");assert.equal(Object.keys(draft.cells).length,12);
 assert.equal(draft.cells["P003|P004"],"46");assert.equal(draft.cells["P002|P004"],"13");assert.equal(draft.cells["P004|P003"],"-46");
 assert.equal(confirmedMatch81Draft(matches.slice(0,-1)),null);
 assert.equal(confirmedMatch81Draft([...matches,{matchId:id,date:a.date,status:"official",season:"S3"}]),null);
 assert.equal(confirmedMatch81Draft(matches.map((m,i)=>i===79?{...m,date:a.date}:m)),null);
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8"),html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.ok(app.includes("restoreEntryDraft(draft);toast("));assert.ok(html.includes('id="entryConfirmed81Btn"'));assert.ok(app.includes('sb.rpc("create_match_with_results"'));
});

test("all archived wins respect fart hand and seven-pairs restrictions",()=>{
 for(const archive of Object.values(HAND_ARCHIVES)){const c=calculateHandSettlement(archive);assert.ok(c.complete,archive.matchId);for(const h of c.hands)for(const e of h.breakdown.filter(e=>e.kind==="胡牌")){const names=e.fans.map(f=>f.name.replace(/（副番）|\\(副番\\)/g,""));assert.ok(!(e.method==="discard"&&names.includes("屁胡")),archive.matchId+" "+h.number);assert.ok(!(names.includes("七小对")&&names.includes("门前清")),archive.matchId+" "+h.number);}}
 const invalid=structuredClone(a);invalid.events[4].find(e=>e.kind==="胡牌").fans=[{name:"屁胡",fans:1}];assert.ok(calculateHandSettlement(invalid).issues.some(x=>x.includes("屁胡仅允许自摸")));
 const invalid2=structuredClone(a);invalid2.events[5].find(e=>e.kind==="胡牌").fans.push({name:"门前清",fans:1});assert.ok(calculateHandSettlement(invalid2).issues.some(x=>x.includes("七小对不另计门前清")));
});
