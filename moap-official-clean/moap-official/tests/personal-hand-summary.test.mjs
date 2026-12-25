import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {approvedHandMatch} from "../approved-match66.js";
import {buildHandCatalog,analyzeHands} from "../hand-analysis-engine.js";
import {personalHandSummaryHtml} from "../hand-analysis.js";
const rows=Object.keys(HAND_ARCHIVES).sort().map(matchId=>({matchId,season:"S3",date:HAND_ARCHIVES[matchId].date??"2026-12-20",status:"official",isSplitSession:matchId==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(matchId).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
const source=buildHandCatalog(rows),model=analyzeHands(source.catalog);
test("personal summary shows six indicators, five exact comparison ranks and four working destinations",()=>{
 for(const p of model.players){
  const html=personalHandSummaryHtml(source,p.id);
  assert.ok(html.includes("覆盖 "+p.matches+"场 · "+p.hands+"局"));
  assert.equal((html.match(/<article>/g)||[]).length,6);
  assert.ok(html.includes("样本量"));
  const expected=["winRate","selfRate","discardRate","avgFans","per100Net"].map(k=>{const sample=model.players.filter(q=>Number.isFinite(q[k]));return [1+sample.filter(q=>k==="discardRate"?q[k]<p[k]:q[k]>p[k]).length,sample.length]});
  assert.deepEqual([...html.matchAll(/aria-label="同口径有效样本第(\d+)名，共(\d+)名"/g)].map(m=>[+m[1],+m[2]]),expected);
  assert.deepEqual([...html.matchAll(/data-ha-personal-tab="([^"]+)"/g)].map(m=>m[1]),["overview","fans","deep","records"]);
  assert.equal((html.match(/data-ha-personal="/g)||[]).length,4);
  assert.ok(html.includes(p.per100Net>0?'class="score-pos"':'class="score-neg"'));
  assert.ok(!/undefined|NaN/.test(html));
 }
 const ghost=personalHandSummaryHtml(source,"P003");assert.ok(ghost.includes("550局"));assert.ok(ghost.includes("24.00%"));assert.ok(ghost.includes("8.73%"));assert.ok(ghost.includes("+6.91"));
 assert.ok(personalHandSummaryHtml(source,"missing").includes("暂无"));
 assert.equal(model.counts.hands,598);assert.equal(model.counts.wins,536);
});
test("compact personal layouts are scoped; season filters have no last-cell span",()=>{
 const css=readFileSync(new URL("../style.css",import.meta.url),"utf8"),ha=readFileSync(new URL("../hand-analysis.css",import.meta.url),"utf8"),app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.match(ha,/\.ha-personal-profile \.ha-personal-kpis\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(ha,/\.ha-personal-links\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(css,/\.player-season-filters>label\{grid-column:auto/);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const order=["playerHeader","profileHonorList","playerSeasonTable","trendChart","playerHandProfileContent"].map(id=>html.indexOf('id="'+id+'"'));
 assert.ok(order.every((index,i)=>index>=0&&(!i||index>order[i-1])));
 assert.ok(!html.includes('id="playerAbilityProfile"'));
 assert.match(css,/\.player-trend-stage\{margin-bottom:24px!important/);
 assert.ok(app.includes('button.dataset.haPersonalTab||"fans"'));
});
