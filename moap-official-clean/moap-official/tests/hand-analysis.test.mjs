import test from "node:test";
import assert from "node:assert/strict";
import {buildHandCatalog,analyzeHands,selectHandCatalog,HAND_CHANNELS} from "../hand-analysis-engine.js";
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
