import test from "node:test";
import assert from "node:assert/strict";
import {buildHandCatalog,analyzeHands,selectHandCatalog,HAND_CHANNELS,analyzeFanPatterns,buildHandTrend} from "../hand-analysis-engine.js";
import {handAnalysisHtml} from "../hand-analysis.js";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {approvedHandMatch} from "../approved-match66.js";
const matches=Object.keys(HAND_ARCHIVES).map(id=>({matchId:id,season:"S3",status:"official",isSplitSession:id==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(id).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
const source=buildHandCatalog(matches),model=analyzeHands(source.catalog);
test("15 matches, 524 hands and official audit totals",()=>{
 assert.equal(source.issues.length,0);assert.ok(source.catalog.every(x=>x.verified));assert.deepEqual(model.counts,{matches:15,hands:524,winHands:467,wins:470,self:275,discard:195,draw:57,double:3,gross:6055,eat:5051,eaten:5051,adjustment:1});
 assert.deepEqual(model.players.map(p=>[p.id,p.hands,p.wins,p.net]),[["P001",488,89,51],["P002",296,84,187],["P003",476,117,-34],["P004",444,117,137],["P005",392,63,-341]]);
});
test("main fans count once and raw categories reconcile",()=>{
 assert.equal(model.main.reduce((s,p)=>s+p.count,0),470);
 assert.equal(model.players.reduce((s,p)=>s+p.hands,0),524*4);
 for(const p of model.players){assert.equal(HAND_CHANNELS.reduce((s,k)=>s+p.channels[k].income-p.channels[k].expense,0),p.net);assert.equal(p.eat-p.eaten,p.net);}
 assert.equal(Object.values(model.pairs).reduce((s,p)=>s+p.discard,0),195);
 assert.equal(Object.values(model.pairs).reduce((s,p)=>s+p.joint,0),524*12);
});
test("peak match only, four/five split, empty filters and no fake metadata",()=>{
 assert.equal(analyzeHands(source.catalog,{format:"split_long"}).counts.hands,71);
 assert.equal(analyzeHands(source.catalog,{roster:"4"}).counts.hands+analyzeHands(source.catalog,{roster:"5"}).counts.hands,524);
 assert.equal(analyzeHands(source.catalog,{match:"MOAP0080"}).counts.hands,33);
 assert.equal(analyzeHands(source.catalog,{season:"none"}).counts.hands,0);
 assert.ok(buildHandCatalog([]).catalog.every(x=>!x.linked&&!x.verified));
 assert.ok(buildHandCatalog([{...matches[0],results:[]}]).catalog.every(x=>!x.linked));
});
test("four tabs render real data, record links and empty state",()=>{
 for(const tab of ["overview","fans","deep","records"]){
  const html=handAnalysisHtml(source,{tab});assert.ok(html.includes("524手"));assert.ok(html.includes("data-ha-tab"));assert.ok(!html.includes("NaN"));assert.ok(!html.includes("undefined"));
  assert.ok(handAnalysisHtml(source,{tab,match:"unknown"}).includes("暂无有效逐手档案"));
 }
 assert.ok(handAnalysisHtml(source,{tab:"records"}).includes("data-ha-jump"));
 assert.ok(handAnalysisHtml(source,{tab:"deep"}).includes("data-ha-pair-a"));
 assert.ok(model.rankRecords("winRate").every(r=>Number(r.label.match(/\d+/)[0])>=15));
});

test("absent player never inherits all-player patterns; waterfall reconciles",()=>{
 const html=handAnalysisHtml(source,{tab:"fans",match:"MOAP0080",player:"P002"});
 assert.ok(html.includes("陈丰未参与当前范围"));assert.ok(!html.includes("主番牌型分布"));
 assert.ok(handAnalysisHtml(source,{tab:"deep",player:"P001"}).includes("ha-waterfall"));
 const duplicate={...matches[0],results:matches[0].results.map(r=>({...r,playerId:matches[0].results[0].playerId}))};
 assert.ok(buildHandCatalog([duplicate]).catalog.every(x=>!x.linked));
});

test("discard hand rate distinguishes three double wins from payout events",()=>{
 assert.equal(model.players.reduce((s,p)=>s+p.discardHands,0),192);
 const g=model.players.find(p=>p.id==="P003"),s=model.players.find(p=>p.id==="P005");
 assert.equal(g.discards,38);assert.equal(g.discardHands,36);assert.equal(g.discardRate,36/476);
 assert.equal(s.discards,44);assert.equal(s.discardHands,43);assert.equal(s.discardRate,43/392);
 for(const p of model.players){assert.ok(Math.abs(p.per100Net-p.net/p.hands*100)<1e-10);assert.equal(p.winNet+p.kongNet+p.flowerNet+p.adjustmentNet,p.net);}
});
test("pattern queries and fan bands conserve all win events",()=>{
 const q=analyzeFanPatterns(model);assert.equal(q.rows.length,470);assert.equal(q.bands.reduce((s,b)=>s+b.count,0),470);
 assert.equal(analyzeFanPatterns(model,"屁胡").rows.length,182);
 assert.equal(analyzeFanPatterns(model,"自摸","side").rows.length,275);
 assert.equal(analyzeFanPatterns(model,"all","main","P002").rows.length,84);
 assert.ok(q.grouped.every(p=>p.count===p.self+p.discard));
});
test("all 15 trends reconcile hand scores, sitting out and independent calibration",()=>{
 for(const match of source.catalog){const t=buildHandTrend(match);assert.equal(t.points.length,match.calc.hands.length+1);for(const r of t.summaries){assert.equal(r.final+r.adjustment,r.official);assert.equal(r.official,match.calc.totals[r.id]);assert.equal(r.comeback,r.final-r.low);assert.equal(r.lastFive,r.final-t.points[Math.max(0,t.points.length-6)].totals[r.id]);}for(let i=1;i<t.points.length;i++){const p=t.points[i];if(p.sitOutId)assert.equal(p.totals[p.sitOutId],t.points[i-1].totals[p.sitOutId]);}}
 const t=model.trends.MOAP0073;assert.equal(t.summaries.find(x=>x.id==="P002").adjustment,1);assert.equal(t.summaries.find(x=>x.id==="P003").adjustment,-1);
});
test("23 record types, ties and real discard-hand rates",()=>{
 assert.equal(Object.keys(model.records).length,23);
 assert.deepEqual(model.rankRecords("double","all",1).map(r=>r.rank),[1,1,1]);
 assert.equal(model.rankRecords("double","all",5).length,3);
 for(const r of model.records.singleDiscardLoss){const match=source.catalog.find(m=>m.id===r.matchId);assert.equal(r.value,match.calc.hands[r.hand-1].breakdown.filter(e=>e.kind==="胡牌"&&e.label==="点炮胡"&&e.payers.includes(r.id)).reduce((n,e)=>n+e.unit,0));}
});
test("optimized UI renders scope, unique sort columns, pagination, heatmap and trend",()=>{
 const overview=handAnalysisHtml(source,{tab:"overview"});const header=overview.match(/<thead><tr>.*?<\/tr><\/thead>/)[0];
 assert.equal((header.match(/>胡牌率/g)||[]).length,1);assert.ok(overview.includes("当前筛选：15场 · 524手"));assert.ok(overview.includes("data-ha-reset"));
 const fans=handAnalysisHtml(source,{tab:"fans",pattern:"屁胡"});assert.ok(fans.includes("共 182 条匹配胡牌记录"));assert.ok(fans.includes("data-ha-page-key"));
 const deep=handAnalysisHtml(source,{tab:"deep",match:"MOAP0073"});assert.ok(deep.includes("逐手积分走势"));assert.ok(deep.includes("ha-trend-hit"));assert.ok(deep.includes("独立调整"));
 assert.ok(!handAnalysisHtml(source,{tab:"deep",match:"MOAP0080"}).includes("ha-color-6"));
 assert.ok(handAnalysisHtml(source,{tab:"deep",match:"MOAP0080",player:"P002"}).includes("陈丰未参与当前范围"));
 assert.ok(handAnalysisHtml(source,{tab:"records",recordGroup:"swing"}).includes("单场最大逆转幅度"));
});
