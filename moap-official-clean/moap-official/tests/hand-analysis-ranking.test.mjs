import test from "node:test";
import assert from "node:assert/strict";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {approvedHandMatch} from "../approved-match66.js";
import {buildHandCatalog,analyzeHands} from "../hand-analysis-engine.js";
import {handAnalysisHtml,DEFAULT_HAND_FILTERS,HAND_METRIC_GROUP_DEFAULTS} from "../hand-analysis.js";
const matches=Object.keys(HAND_ARCHIVES).sort().map(matchId=>({matchId,season:"S3",date:HAND_ARCHIVES[matchId].date??"2026-12-20",status:"official",isSplitSession:matchId==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(matchId).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
const source=buildHandCatalog(matches),model=analyzeHands(source.catalog);
const ranking=filters=>handAnalysisHtml(source,filters).match(/<div class="ha-table-wrap ha-ranking-scroll"[^>]*><table>[\s\S]*?<\/table><\/div>/)[0];
const columns=html=>[...html.matchAll(/data-ha-sort="([^"]+)"/g)].map(m=>m[1]);
const first=html=>html.match(/<tbody><tr><td><span[^>]*>1<\/span>([^<]+)/)[1];
test("three focused groups, no redundant comprehensive leaderboard",()=>{
 const html=handAnalysisHtml(source);assert.equal(DEFAULT_HAND_FILTERS.metricGroup,"attack");assert.equal(DEFAULT_HAND_FILTERS.metric,"winRate");
 assert.deepEqual([...html.matchAll(/data-ha-metric-group="([^"]+)"/g)].map(m=>m[1]),["attack","defense","efficiency"]);
 assert.deepEqual(HAND_METRIC_GROUP_DEFAULTS,{attack:"winRate",defense:"discardRate",efficiency:"per100Net"});
 assert.ok(html.includes("横向滑动查看更多指标"));assert.ok(html.includes("个人技术画像"));
 const groups={attack:["hands","wins","winRate","self","selfRate","discardWins","avgFans","highRate","avgWin"],defense:["hands","discardHands","discardRate","discards","discardLoss","avgLoss","selfLoss","highDiscards","per100DiscardLoss"],efficiency:["hands","net","per100Net","eat","eaten","winNet","kongFlowerNet","per100Win","per100KongFlower"]};
 for(const [metricGroup,expected] of Object.entries(groups)){const html=ranking({metricGroup,metric:HAND_METRIC_GROUP_DEFAULTS[metricGroup]});assert.deepEqual(columns(html),expected);assert.ok(html.includes('class="ha-highlight"'));assert.ok(!html.includes("undefined"));assert.ok(!html.includes("NaN"));}
 assert.deepEqual(columns(ranking({metricGroup:"core"})),groups.attack);
});
test("default ranking uses normalized rates and every header can sort without altering totals",()=>{
 assert.equal(first(ranking({})),"陈丰");
 assert.equal(first(ranking({metricGroup:"defense",metric:"discardRate"})),"陈毓圣");
 assert.equal(first(ranking({metricGroup:"efficiency",metric:"per100Net"})),"陈丰");
 assert.equal(first(ranking({metricGroup:"attack",metric:"wins"})),"吴韬骏");
 assert.equal(first(ranking({metricGroup:"attack",metric:"avgFans"})),"罗海泓");
 assert.match(ranking({metricGroup:"defense",metric:"discardRate"}),/aria-sort="ascending"><button[^>]+data-ha-sort="discardRate"/);
 assert.match(ranking({metricGroup:"efficiency",metric:"per100Net"}),/aria-sort="descending"><button[^>]+data-ha-sort="per100Net"/);
 for(const metricGroup of Object.keys(HAND_METRIC_GROUP_DEFAULTS)){for(const metric of columns(ranking({metricGroup,metric:HAND_METRIC_GROUP_DEFAULTS[metricGroup]}))){const html=ranking({metricGroup,metric});assert.match(html,new RegExp('aria-sort="(?:ascending|descending)"><button[^>]+data-ha-sort="'+metric+'"'));}}
 assert.equal(model.counts.hands,598);assert.equal(model.counts.wins,536);assert.equal(model.counts.eat,5653);
});
