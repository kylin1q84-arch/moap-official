import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {approvedHandMatch} from "../approved-match66.js";
import {buildHandCatalog,analyzeHands,buildHandAudit,buildFanAtlas} from "../hand-analysis-engine.js";
import {handAnalysisHtml} from "../hand-analysis.js";
const rows=Object.keys(HAND_ARCHIVES).sort().map(matchId=>({matchId,season:"S3",date:HAND_ARCHIVES[matchId].date??"2026-12-20",status:"official",isSplitSession:matchId==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(matchId).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
const source=buildHandCatalog(rows),model=analyzeHands(source.catalog),audit=buildHandAudit(source);
test("full approved baseline 66–82: all 598 hands and 1225 events reconcile",()=>{
 assert.equal(source.catalog.length,17);assert.equal(source.issues.length,0);assert.equal(source.syncIssues.length,0);
 assert.equal(audit.status,"verified");assert.equal(audit.expected,17);assert.equal(audit.verified,17);assert.ok(audit.checks.every(c=>c.ok));
 assert.deepEqual(model.counts,{matches:17,hands:598,winHands:533,wins:536,self:302,discard:234,draw:65,double:3,gross:6777,eat:5653,eaten:5653,adjustment:0});
 assert.deepEqual(audit.flowers,[116,29,6,1,0]);assert.equal(audit.flowerEvents,152);assert.equal(audit.flowerCards,652);
 assert.deepEqual(model.players.map(p=>[p.id,p.hands,p.wins,p.self,p.discardWins,p.discardHands,p.discards,p.fanSum,p.highWins,p.eat,p.eaten,p.winNet,p.kongFlowerNet,p.net]),[
 ["P001",525,97,55,42,48,48,516,25,1312,1255,159,-102,57],["P002",370,106,77,29,36,36,360,7,1019,792,221,6,227],["P003",550,132,62,70,48,50,552,13,1329,1291,-13,51,38],["P004",518,133,83,50,49,49,454,11,1249,1166,-8,91,83],["P005",429,68,25,43,50,51,311,12,744,1149,-359,-46,-405]]);
 let cells=0,scores=0,events=0;
 for(const {id,calc,roster} of source.catalog){const approved=approvedHandMatch(id);assert.equal(calc.balancedHands,calc.hands.length);
  const independent={};for(const h of calc.hands){events+=h.breakdown.length;const active=roster.filter(p=>p!==h.sitOutId),net={};for(const e of h.breakdown){const unit=e.kind==="胡牌"?e.fans.reduce((s,f)=>s+f.fans,0):e.kind==="明杠"?e.count:e.kind==="暗杠"?e.count*2:e.kind==="花牌"?e.count-3:1;const payers=e.kind==="胡牌"&&e.label==="点炮胡"?[e.payers[0]]:e.kind==="单点杠"?[e.payer]:active.filter(p=>p!==e.recipient);for(const payer of payers){const a=e.recipient+"|"+payer,b=payer+"|"+e.recipient;net[a]=(net[a]??0)+unit;net[b]=(net[b]??0)-unit;}}for(const [key,value] of Object.entries(net))if(value>0)independent[key]=(independent[key]??0)+value;}
  for(const p of roster){scores++;assert.equal(calc.hands.reduce((s,h)=>s+h.scores[p],0),approved.scores[p]);for(const q of roster.filter(q=>q!==p)){cells++;const a=independent[p+"|"+q]??0,b=independent[q+"|"+p]??0,target=approved.netDirections.find(d=>d.fromPlayerId===p&&d.toPlayerId===q);assert.equal(a,target.eatPoints);assert.equal(a-b,target.points);}}}
 assert.equal(cells,252);assert.equal(scores,74);assert.equal(events,1225);
 assert.equal(buildFanAtlas(model).reduce((s,p)=>s+p.count,0),536);
 for(const [key,p] of Object.entries(model.pairs)){const [a,b]=key.split("|"),q=model.pairs[b+"|"+a];assert.equal(p.joint,q.joint);assert.ok(p.winNet===-q.winNet&&p.winDiff===-q.winDiff&&p.per100Net===-q.per100Net);}
 for(const tab of ["overview","fans","deep","records"]){const html=handAnalysisHtml(source,{tab});assert.ok(html.includes("17/17"));assert.ok(html.includes("598局"));assert.ok(!html.includes("NaN"));assert.ok(!html.includes("undefined"));}
});
test("missing cloud data never reports complete, and excluded matches show exact reason",()=>{
 const empty=buildHandCatalog([]),ea=buildHandAudit(empty);assert.equal(ea.status,"pending");assert.ok(ea.archiveOk);assert.equal(ea.verified,0);assert.equal(empty.catalog.length,15);assert.equal(empty.syncIssues.length,17);assert.equal(ea.checks.filter(c=>!c.ok).length,2);
 const missing=buildHandCatalog(rows.filter(r=>r.matchId!=="MOAP0082")),ma=buildHandAudit(missing);assert.equal(ma.status,"pending");assert.equal(ma.counts.matches,16);assert.deepEqual(missing.syncIssues,[{id:"MOAP0082",reason:"当前载入数据缺少正式比赛",status:"excluded"}]);
 assert.ok(handAnalysisHtml(missing).includes("MOAP0082"));assert.ok(handAnalysisHtml(missing).includes("未纳入统计"));assert.ok(handAnalysisHtml(missing).includes("16/17"));
 const wrong=buildHandCatalog(rows.map(r=>r.matchId==="MOAP0079"?{...r,results:r.results.map(x=>({...x,score:x.score+1})),approvedHandSettlement:false}:r)),wa=buildHandAudit(wrong);
 assert.equal(wa.status,"pending");assert.equal(wa.counts.matches,17);assert.equal(wa.verified,16);assert.deepEqual(wrong.syncIssues,[{id:"MOAP0079",reason:"参赛名单或正式积分与档案不符",status:"standalone"}]);assert.ok(handAnalysisHtml(wrong).includes("独立档案展示"));
 const bad=buildHandCatalog(rows.map(r=>r.matchId==="MOAP0082"?{...r,approvedHandSettlement:false}:r));assert.equal(bad.catalog.length,16);assert.match(bad.syncIssues[0].reason,/对位尚未关联/);
 const dupe=buildHandCatalog([...rows,rows[0]]);assert.equal(dupe.syncIssues[0].reason,"正式场次编号重复");
 const corrupted=structuredClone(HAND_ARCHIVES);corrupted.MOAP0082.events.pop();const invalid=buildHandCatalog(rows,corrupted);assert.equal(buildHandAudit(invalid).status,"error");assert.equal(invalid.issues[0].id,"MOAP0082");
});
