import test from "node:test";
import assert from "node:assert/strict";
import {buildHandCatalog,analyzeHands,selectHandCatalog,HAND_CHANNELS,analyzeFanPatterns,buildHandTrend,buildFanAtlas,filterFanArchive,buildTechnicalHistory,buildTechnicalProfile,kongFlowerEvents,buildHandAudit} from "../hand-analysis-engine.js";
import {handAnalysisHtml,personalHandSummaryHtml} from "../hand-analysis.js";
import {HAND_ARCHIVES} from "../match-hand-archive.js";
import {approvedHandMatch} from "../approved-match66.js";
const matches=Object.keys(HAND_ARCHIVES).filter(id=>!["MOAP0081","MOAP0082"].includes(id)).map(id=>({matchId:id,season:"S3",status:"official",isSplitSession:id==="MOAP0073",approvedHandSettlement:true,results:Object.entries(approvedHandMatch(id).scores).map(([playerId,score])=>({playerId,score,isAbsent:false}))}));
const source=buildHandCatalog(matches),model=analyzeHands(source.catalog);
test("15 matches, 524 hands and official audit totals",()=>{
 assert.equal(source.issues.length,0);assert.ok(source.catalog.every(x=>x.verified));assert.deepEqual(model.counts,{matches:15,hands:524,winHands:467,wins:470,self:275,discard:195,draw:57,double:3,gross:6056,eat:5050,eaten:5050,adjustment:0});
 assert.deepEqual(model.players.map(p=>[p.id,p.hands,p.wins,p.net]),[["P001",488,89,51],["P002",296,84,187],["P003",476,117,-35],["P004",444,117,138],["P005",392,63,-341]]);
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
  const html=handAnalysisHtml(source,{tab});assert.ok(html.includes("524局"));assert.ok(html.includes("data-ha-tab"));assert.ok(!html.includes("NaN"));assert.ok(!html.includes("undefined"));
  assert.ok(handAnalysisHtml(source,{tab,match:"unknown"}).includes("暂无有效逐局档案"));
 }
 assert.ok(handAnalysisHtml(source,{tab:"records"}).includes("data-ha-jump"));
 assert.ok(handAnalysisHtml(source,{tab:"deep"}).includes("data-ha-pair-a"));
 assert.ok(model.rankRecords("winRate").every(r=>Number(r.label.match(/\d+/)[0])>=15));
});

test("only overview counters roll, keyed by metric across filters, never tables or drill-downs",()=>{
 const keys=filters=>{
   const html=handAnalysisHtml(source,filters);
   for(const table of html.matchAll(/<table[\s\S]*?<\/table>/g))assert.doesNotMatch(table[0],/data-roll-key/);
   return [...html.matchAll(/data-roll-key="analysis-([^"]+)"/g)].map(m=>m[1]);
 };
 const labels=["收录场次","累计局数","胡牌局数","胡牌人次","实际吃分","自摸","点炮胡","流局"];
 assert.deepEqual(keys({tab:"overview"}),labels);
 assert.deepEqual(keys({tab:"overview",match:"MOAP0080"}),labels);
 for(const tab of ["fans","deep","records"])assert.deepEqual(keys({tab}),[]);
});

test("absent player never inherits all-player patterns; waterfall reconciles",()=>{
 const html=handAnalysisHtml(source,{tab:"fans",match:"MOAP0080",player:"P002"});
 assert.ok(html.includes("陈丰未参与当前范围"));assert.ok(!html.includes("主番牌型分布"));
 assert.ok(handAnalysisHtml(source,{tab:"deep",player:"P001"}).includes("双人胡牌关系"));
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
 assert.equal(analyzeFanPatterns(model,"屁胡").rows.length,181);
 assert.equal(analyzeFanPatterns(model,"自摸","side").rows.length,275);
 assert.equal(analyzeFanPatterns(model,"all","main","P002").rows.length,84);
 assert.ok(q.grouped.every(p=>p.count===p.self+p.discard));
});
test("all 15 trends reconcile hand scores, sitting out and independent calibration",()=>{
 for(const match of source.catalog){const t=buildHandTrend(match);assert.equal(t.points.length,match.calc.hands.length+1);for(const r of t.summaries){assert.equal(r.final+r.adjustment,r.official);assert.equal(r.official,match.calc.totals[r.id]);assert.equal(r.comeback,r.final-r.low);assert.equal(r.lastFive,r.final-t.points[Math.max(0,t.points.length-6)].totals[r.id]);}for(let i=1;i<t.points.length;i++){const p=t.points[i];if(p.sitOutId)assert.equal(p.totals[p.sitOutId],t.points[i-1].totals[p.sitOutId]);}}
 const t=model.trends.MOAP0073;assert.ok(t.summaries.every(x=>x.adjustment===0&&x.final===x.official));
});
test("31 record types, ties and real discard-hand rates",()=>{
 assert.equal(Object.keys(model.records).length,31);
 assert.deepEqual(model.rankRecords("double","all",1).map(r=>r.rank),[1,1,1]);
 assert.equal(model.rankRecords("double","all",5).length,3);
 for(const r of model.records.singleDiscardLoss){const match=source.catalog.find(m=>m.id===r.matchId);assert.equal(r.value,match.calc.hands[r.hand-1].breakdown.filter(e=>e.kind==="胡牌"&&e.label==="点炮胡"&&e.payers.includes(r.id)).reduce((n,e)=>n+e.unit,0));}
});
test("optimized UI renders scope, unique sort columns, pagination, heatmap and trend",()=>{
 const overview=handAnalysisHtml(source,{tab:"overview"});const header=overview.match(/<thead><tr>.*?<\/tr><\/thead>/)[0];
 assert.equal((header.match(/>胡牌率/g)||[]).length,1);assert.ok(overview.includes("当前筛选：15场 · 524局"));assert.ok(overview.includes("data-ha-reset"));
 const fans=handAnalysisHtml(source,{tab:"fans",pattern:"屁胡"});assert.ok(fans.includes("共 181 条匹配胡牌记录"));assert.ok(fans.includes("data-ha-page-key"));
 const deep=handAnalysisHtml(source,{tab:"deep",match:"MOAP0073"});assert.ok(deep.includes("双人胡牌关系"));assert.ok(deep.includes("胡牌专项对位"));
 assert.ok(!handAnalysisHtml(source,{tab:"deep",match:"MOAP0080"}).includes("ha-color-6"));
 assert.ok(handAnalysisHtml(source,{tab:"deep",match:"MOAP0080",player:"P002"}).includes("未参与当前范围"));
 assert.ok(handAnalysisHtml(source,{tab:"records",recordGroup:"swing"}).includes("单场最大积分回升"));
});

test("official player names are shared across analysis and configurable by stable player ID",()=>{
 for(const tab of ["overview","fans","deep","records"]){
  const html=handAnalysisHtml(source,{tab});assert.ok(html.includes("罗海泓"));assert.ok(html.includes("陈毓圣"));assert.ok(html.includes("吴韬骏"));assert.ok(html.includes("陈荣升"));
  assert.ok(!/老罗|阿鬼|升哥/.test(html));
 }
 const renamed=buildHandCatalog(matches,undefined,[{playerId:"P001",name:"正式姓名测试"}]);
 assert.ok(handAnalysisHtml(renamed).includes("正式姓名测试"));
 assert.equal(analyzeHands(renamed.catalog).players.find(p=>p.id==="P001").net,51);
 assert.ok(personalHandSummaryHtml(source,"P001").includes("488局"));
 assert.ok(personalHandSummaryHtml(source,"P001").includes("data-ha-personal"));
 assert.ok(personalHandSummaryHtml(source,"missing").includes("暂无"));
});
test("pair net and per100 rates reconcile all paired win payments",()=>{
 let total=0;
 for(const [key,p] of Object.entries(model.pairs)){
  const [a,b]=key.split("|"),q=model.pairs[b+"|"+a];
  assert.equal(p.joint,q.joint);assert.equal(p.winNet,-q.winNet||0);assert.equal(p.winDiff,-q.winDiff||0);
  assert.equal(p.winNet,p.discardPoints+p.selfPoints-q.discardPoints-q.selfPoints);
  assert.equal(p.discardRate,p.discard/p.joint);assert.equal(p.per100Net,100*p.winNet/p.joint);total+=p.winNet;
 }
 assert.equal(total,0);
 assert.ok(handAnalysisHtml(source,{tab:"deep",deepGroup:"pair",matrix:"rate"}).includes("对位点炮率"));
});
test("trend drawdown and genuine first-place comeback use chronological evidence",()=>{
 for(const [id,t] of Object.entries(model.trends))for(const p of t.summaries){
  let d=0;for(let i=0;i<t.points.length;i++)for(let j=i;j<t.points.length;j++)d=Math.max(d,t.points[i].totals[p.id]-t.points[j].totals[p.id]);
  assert.equal(p.drawdown,d);
  const top=Math.max(...t.summaries.map(x=>x.official));
  assert.equal(p.reversal,p.official===top?Math.max(...t.points.map(q=>Math.max(...Object.values(q.totals))-q.totals[p.id])):0);
 }
 assert.equal(model.trends.MOAP0073.splitAt,40);
 assert.equal(model.rankRecords("reversal","all",1)[0].value,67);
 assert.equal(model.rankRecords("drawdown","all",1)[0].value,129);

});
test("atlas drilldowns, filtered samples and source ledger remain intact",()=>{
 const html=handAnalysisHtml(source,{tab:"fans",player:"P004",pattern:"屁胡"});
 assert.ok(html.includes("牌型达成图鉴"));assert.ok(html.includes('class="ha-atlas-summary"'));assert.ok(html.includes('class="ha-atlas-table"'));assert.ok(html.includes("最高频主番"));assert.ok(html.includes('data-ha-pattern-player="P004"'));assert.ok(html.includes("共 68 条匹配胡牌记录"));assert.ok(html.includes("个人样本"));
 assert.ok(HAND_ARCHIVES.MOAP0080.hands[0].raw.includes("升哥"));
 const p=handAnalysisHtml(source,{tab:"fans",match:"MOAP0080",player:"P002"});assert.ok(p.includes("陈丰未参与当前范围"));
});

test("金钩钩 terminology is canonical without changing raw source or scoring",()=>{
 const q=analyzeFanPatterns(model,"金钩钩","side"),legacy=analyzeFanPatterns(model,"单钓将","side");
 assert.equal(q.rows.length,26);assert.deepEqual(q,legacy);
 assert.deepEqual(q.grouped.map(p=>[p.id,p.count]),[["P003",11],["P001",5],["P004",5],["P002",4],["P005",1]]);
 assert.equal(q.rows.reduce((s,r)=>s+r.income,0),240);
 assert.ok(model.side.some(p=>p.name==="金钩钩"&&p.count===26&&p.points===26));
 assert.ok(!model.side.some(p=>p.name==="单钓将"));
 for(const m of source.catalog)for(const h of m.calc.hands)for(const e of h.breakdown)for(const f of e.fans??[])assert.ok(!f.name.includes("单钓将"));
 assert.ok(Object.values(HAND_ARCHIVES).some(a=>a.hands.some(h=>h.raw.includes("单钓将"))));
 for(const pattern of ["金钩钩","单钓将"]){const html=handAnalysisHtml(source,{tab:"fans",patternMode:"side",pattern});assert.ok(html.includes("共 26 条匹配胡牌记录"));assert.ok(!html.includes("单钓将"));}
});
test("atlas uses a common scale across rows and shows active drilldown",()=>{
 const html=handAnalysisHtml(source,{tab:"fans",player:"P004",pattern:"屁胡",atlasMetric:"share"});
 assert.ok(html.includes("0–100%尺度"));assert.ok(html.includes("合计次数"));
 const button=html.match(/<button[^>]+aria-pressed="true"[^>]+data-ha-pattern="屁胡"[^>]+data-ha-pattern-player="P004"[^>]*>[\s\S]*?<\/button>/)?.[0];
 assert.ok(button);assert.ok(button.includes("width:58.1%"));assert.ok(button.includes("58.12%"));
 const count=handAnalysisHtml(source,{tab:"fans",atlasMetric:"count"});
 const row=count.match(/<button[^>]+data-ha-pattern="屁胡"[^>]+data-ha-pattern-player="P004"[^>]*>[\s\S]*?<\/button>/)?.[0];
 assert.ok(row.includes("width:100.0%"));
});

test("main and side atlases reconcile counts and linked receipts independently",()=>{
 const main=buildFanAtlas(model),side=buildFanAtlas(model,"side");
 assert.equal(main.length,17);assert.equal(main.filter(r=>r.count>0).length,17);assert.equal(side.length,11);
 assert.equal(main.reduce((s,r)=>s+r.count,0),470);
 assert.equal(main.reduce((s,r)=>s+r.points,0),3800);
 assert.deepEqual(main.reduce((a,r)=>(a[r.category]=(a[r.category]??0)+1,a),{}),{common:5,high:4,special:8});
 for(const mode of ["main","side"])for(const r of buildFanAtlas(model,mode)){
  const q=analyzeFanPatterns(model,r.name,mode);
  assert.equal(r.count,q.rows.length);assert.equal(r.points,q.rows.reduce((s,e)=>s+e.income,0));
  for(const p of q.grouped){assert.equal(r.players[p.id]?.count??0,p.count);assert.equal(r.players[p.id]?.points??0,p.income);}
 }
 const html=handAnalysisHtml(source,{tab:"fans",atlasMode:"side",atlasMetric:"points"});
 assert.ok(html.includes("副番达成矩阵"));assert.ok(html.includes("副番关联收益不可跨行相加"));assert.ok(html.includes('data-ha-pattern="金钩钩"'));assert.ok(html.includes("is-leading"));assert.ok(!html.includes("单钓将"));
});
test("archive conditions intersect and high wins remain distinct from patterns",()=>{
 const all=analyzeFanPatterns(model).rows;
 assert.equal(filterFanArchive(all,{archiveScope:"high"}).length,61);
 assert.equal(filterFanArchive(all,{archiveScope:"high",archiveMethod:"点炮胡"}).length,41);
 const q=filterFanArchive(all,{archiveBand:"8-11",archivePayer:"P005"});
 assert.deepEqual(q,all.filter(r=>r.value>=8&&r.value<=11&&r.method==="点炮胡"&&r.payers.includes("P005")));
 assert.equal(filterFanArchive(all,{archiveMethod:"自摸",archivePayer:"P005"}).length,0);
 const html=handAnalysisHtml(source,{tab:"fans",archiveScope:"high",archiveMethod:"点炮胡"});
 assert.ok(html.includes("共 41 条匹配胡牌记录"));assert.ok(html.includes("牌型原始匹配 470 条"));
 const unavailable=handAnalysisHtml(source,{tab:"fans",pattern:"不存在的牌型"});
 assert.ok(unavailable.includes("当前无记录"));assert.ok(unavailable.includes("共 0 条匹配胡牌记录"));
});
test("fan page has three sections, one archive, coverage and sticky jump controls",()=>{
 const html=handAnalysisHtml(source,{tab:"fans"});
 for(const id of ["summary","special","archive"])assert.ok(html.includes('id="ha-fan-'+id+'"'));
 assert.equal((html.match(/data-ha-filter="archiveScope"/g)||[]).length,1);
 assert.ok(html.includes("主番覆盖率"));assert.ok(html.includes("13 / 17"));assert.ok(html.includes("76.47%"));
 assert.ok(html.includes('data-ha-scroll="filters"'));
 assert.ok(!html.includes("主番牌型分布"));
 const risk=handAnalysisHtml(source,{tab:"records",recordTone:"risk"});
 assert.ok(risk.includes("单局最低净积分"));assert.ok(risk.includes("单场最大回撤"));assert.ok(!risk.includes("单次最高番数"));
 const neutral=handAnalysisHtml(source,{tab:"records",recordTone:"neutral"});
 assert.ok(neutral.includes("一炮双响"));assert.ok(!neutral.includes("连续未胡牌"));
});

test("display vocabulary uses sessions and rounds without altering ledger totals",()=>{
 for(const tab of ["overview","fans","deep","records"]){
  const html=handAnalysisHtml(source,{tab,player:"P001"});
  assert.ok(html.includes("524局"));
  assert.ok(html.includes("488局"));
  assert.ok(!/逐手|手数|单手|每百手|第\d+手|\d+手/.test(html));
 }
 const deep=handAnalysisHtml(source,{tab:"deep",match:"MOAP0073"});
 assert.ok(deep.includes("双人胡牌关系"));assert.ok(deep.includes("胡牌专项对位"));
 assert.equal(model.counts.hands,524);assert.equal(model.counts.wins,470);assert.equal(model.counts.eat,5050);
});

test("technical rolling history uses actual round denominators and preserves official totals",()=>{
 const history=buildTechnicalHistory(source.catalog,"P002",5);
 assert.equal(history.length,15);
 assert.equal(history[0].window,1);
 assert.equal(history.at(-1).window,5);
 const recent=analyzeHands(source.catalog.slice(-5)).players.find(p=>p.id==="P002");
 assert.deepEqual(history.at(-1).player,recent);
 assert.equal(buildTechnicalHistory(source.catalog,"P002",1).at(-1).player,null);
 assert.equal(buildTechnicalProfile(source.catalog,"P001").hands,488);
 assert.ok(buildTechnicalProfile(source.catalog,"P001").volatility>=0);
 assert.equal(buildTechnicalProfile(source.catalog,"missing"),null);
 assert.equal(model.counts.eat,5050);
});
test("V5.11 profile, recent comparison, simplified deep analysis and compact atlas render",()=>{
 const overview=handAnalysisHtml(source);
 for(const label of ["个人技术画像","近期表现对比","胡牌局数","实际吃分","自摸占比"])assert.ok(overview.includes(label),label);
 const deep=handAnalysisHtml(source,{tab:"deep",match:"MOAP0080"});assert.ok(deep.includes("胡牌专项对位"));
 const atlas=handAnalysisHtml(source,{tab:"fans",atlasView:"single",atlasPlayer:"P004",archiveSort:"income"});
 assert.ok(atlas.includes("ha-atlas-single"));assert.ok(atlas.includes('data-ha-pattern-player="P004"'));assert.ok(!atlas.includes('data-ha-pattern-player="P001"'));
 const all=handAnalysisHtml(source,{tab:"fans"});
 assert.ok(all.includes('data-ha-pattern-player="P001"'));
 for(const html of [overview,deep,atlas])assert.ok(!/NaN|undefined/.test(html));
});

test("new efficiency records use verified sample thresholds and reconcile individual sessions",()=>{
 for(const [key,metric] of [["matchSelfShare","selfRate"],["matchAvgFans","avgFans"],["matchPer100Net","per100Net"],["matchPer100Win","per100Win"],["matchPer100KongFlower","per100KongFlower"]]){
  assert.ok(model.records[key].length>0);
  for(const r of model.records[key]){
   const p=analyzeHands(source.catalog,{match:r.matchId}).players.find(p=>p.id===r.id);
   assert.ok(Math.abs(r.value-p[metric])<1e-10);
   assert.ok(key==="matchSelfShare"||key==="matchAvgFans"?p.wins>=5:p.hands>=15);
  }
 }
 for(const r of model.records.endWinDrought){
  const m=source.catalog.find(m=>m.id===r.matchId),h=m.calc.hands[r.hand-1];
  assert.ok(h.breakdown.some(e=>e.kind==="胡牌"&&e.recipient===r.id));
  let n=0;for(let i=r.hand-2;i>=0;i--){const q=m.calc.hands[i];if(q.sitOutId===r.id)continue;if(q.breakdown.some(e=>e.kind==="胡牌"&&e.recipient===r.id))break;n++;}
  assert.equal(r.value,n);
 }
 assert.ok(handAnalysisHtml(source,{tab:"records",recordGroup:"efficiency"}).includes("单场最高每百局净积分"));
});

test("V5.11.1 keeps only win matchup analysis and preserves records",()=>{
 for(const group of ["all","income","pair","technical","trend"]){const html=handAnalysisHtml(source,{tab:"deep",deepGroup:group});for(const removed of ["跨场技术趋势","逐局积分走势","领先者变化","净收益效率","积分来源与去向","净积分形成","深度分析","data-ha-deep-group","data-ha-trend-hand","ha-waterfall"])assert.ok(!html.includes(removed),removed);assert.ok(html.includes("胡牌专项对位"));assert.ok(html.includes("双人胡牌关系"));assert.ok(html.includes('data-ha-tab="deep" aria-pressed="true">胡牌对位'));}
 assert.equal(Object.keys(model.records).length,31);assert.equal(model.counts.hands,524);assert.equal(model.counts.eat,5050);
});

test("V5.11.4 pattern ranking hides trivial shares for all patterns and retains selected pattern shares",()=>{
 const rankTable=(filters)=>{const html=handAnalysisHtml(source,{tab:"fans",...filters});const start=html.indexOf("牌型专项榜"),end=html.indexOf("个人牌型画像",start);assert.ok(start>=0&&end>start);const table=html.slice(start,end).match(/<table>[\s\S]*?<\/table>/);assert.ok(table);return table[0];};
 for(const mode of ["main","side"]){const all=rankTable({pattern:"all",patternMode:mode});assert.ok(!all.includes("个人胡牌占比"));assert.ok(!all.includes("个人牌型占比"));assert.ok(!all.includes("个人副番占比"));assert.ok(!all.includes("100.00%"));assert.equal((all.match(/<th scope="col">/g)||[]).length,6);assert.equal((all.match(/<td>/g)||[]).length,30);}
 for(const [mode,pattern,label] of [["main","屁胡","个人牌型占比"],["side","金钩钩","个人副番占比"]]){const selected=rankTable({pattern,patternMode:mode});assert.ok(selected.includes(label));assert.equal((selected.match(/<th scope="col">/g)||[]).length,7);assert.equal((selected.match(/<td>/g)||[]).length,35);for(const r of analyzeFanPatterns(model,pattern,mode).grouped){assert.ok(selected.includes("<td>"+(r.share*100).toFixed(2)+"%</td>"));}}
 const personal=rankTable({pattern:"all",player:"P001"});assert.equal((personal.match(/<td>/g)||[]).length,6);assert.ok(!personal.includes("100.00%"));
 assert.equal(model.counts.wins,470);assert.equal(model.counts.eat,5050);
});

test("V5.11.5 kong and flower breakdown reconciles confirmed settlement events",()=>{
 const expected={P001:[350,429,127,29,20,7,2,0,0],P002:[220,220,88,21,18,2,1,0,0],P003:[407,389,155,36,27,8,0,1,0],P004:[434,349,125,29,23,3,3,0,0],P005:[311,335,97,23,18,5,0,0,0]};
 for(const p of model.players){assert.deepEqual([p.kongIncome,p.kongExpense,p.flowers,p.channels["花牌"].count,...[4,5,6,7,8].map(n=>p.flowerCounts[n])],expected[p.id]);assert.equal(p.kongIncome-p.kongExpense,p.kongNet);assert.equal(Object.values(p.flowerCounts).reduce((n,c)=>n+c,0),p.channels["花牌"].count);assert.equal(Object.entries(p.flowerCounts).reduce((n,[k,c])=>n+Number(k)*c,0),p.flowers);}
 assert.equal(model.players.reduce((n,p)=>n+p.flowers,0),592);assert.equal(model.players.reduce((n,p)=>n+p.channels["花牌"].count,0),138);assert.deepEqual([4,5,6,7,8].map(k=>model.players.reduce((n,p)=>n+p.flowerCounts[k],0)),[106,25,6,1,0]);
 for(const match of source.catalog){const filtered=analyzeHands(source.catalog,{match:match.id});for(const p of filtered.players){const events=match.calc.hands.flatMap(h=>h.breakdown).filter(e=>e.kind==="花牌"&&e.recipient===p.id);for(const size of [4,5,6,7,8])assert.equal(p.flowerCounts[size],events.filter(e=>e.count===size).length);}}
 const html=handAnalysisHtml(source,{tab:"overview"});for(const label of ["杠花专项表现","杠牌收益统计","杠牌总收益","杠牌支出","花牌专项统计","花牌总张数","花牌事件次数","花牌×4","花牌×5","花牌×6","花牌×7","花牌×8","花牌总收益","花牌净收益","每百局杠花净收益","138次","592张"])assert.ok(html.includes(label),label);
 assert.ok(!html.includes("朵花"));assert.equal(model.counts.eat,5050);assert.equal(model.counts.gross,6056);
});

import {matchesParticipantSelection,fastestStatusRise} from "../experience-runtime.js";
test("V5.12.0 inclusive and exact match selection, no fictitious rank rise",()=>{
 const players=["P001","P002","P003","P004"];assert.ok(matchesParticipantSelection(players,["P001","P002"]));assert.ok(!matchesParticipantSelection(players,["P001","P002"],"exact"));assert.ok(matchesParticipantSelection(players,players,"exact"));assert.ok(matchesParticipantSelection(players,["P001"],"exact"));assert.ok(!matchesParticipantSelection(players,["P005"]));assert.equal(fastestStatusRise([{movement:0,indexChange:9},{movement:-1,indexChange:2}]),null);assert.equal(fastestStatusRise([{movement:1,indexChange:2},{movement:2,indexChange:-1}]).movement,2);
});
test("V5.12.0 detailed event evidence and independent technical audit",()=>{
 const audit=buildHandAudit(source);assert.ok(audit.localChecks.every(c=>c.ok));assert.equal(audit.status,"pending");assert.equal(audit.expected,17);assert.equal(audit.verified,15);assert.deepEqual(audit.flowers,[106,25,6,1,0]);assert.equal(audit.flowerCards,592);assert.equal(audit.flowerEvents,138);assert.equal(audit.counts.hands,524);assert.equal(buildHandAudit({catalog:[],issues:[]}).checks[0].ok,false);
 for(const p of model.players){for(const n of [4,5,6,7,8])assert.equal(kongFlowerEvents(model,{player:p.id,kind:"flower:"+n}).length,p.flowerCounts[n]);for(const [kind,key] of [["明杠","全明杠"],["暗杠","暗杠"],["单点杠","单点杠"]])assert.equal(kongFlowerEvents(model,{player:p.id,kind}).reduce((n,e)=>n+e.count,0),p.channels[key].count);}
 const overview=handAnalysisHtml(source,{tab:"overview",eventPlayer:"P003",eventKind:"flower:7",recentWindow:"10"});assert.ok(overview.includes("共 1 条结算事件"));assert.ok(overview.includes("花牌×7"));assert.ok(overview.includes("花牌支出"));assert.ok(overview.includes("近10场局数"));assert.ok(overview.includes('data-ha-event-kind="flower:7"'));
 const x=model.pairs["P001|P003"];const pair=handAnalysisHtml(source,{tab:"deep",pairA:"P001",pairB:"P003",pairDirection:"ab"});assert.ok(pair.includes("共 "+x.discard+" 条点炮胡记录"));assert.ok(pair.includes("双人点炮胡明细"));assert.ok(personalHandSummaryHtml(source,"P001").includes('data-ha-personal-tab="deep"'));
});

test("V5.12.1 compact flower tables keep each label aligned with its data and share the same sort",()=>{
 const html=handAnalysisHtml(source,{tab:"overview",flowerSort:"cards"});
 const section=html.slice(html.indexOf("<h4>花牌专项统计</h4>"),html.indexOf("<h4>杠花综合效率</h4>"));
 const tables=[...section.matchAll(/<table>[\s\S]*?<\/table>/g)].map(x=>x[0]);assert.equal(tables.length,2);
 const read=(t,tag)=>[...t.matchAll(new RegExp("<"+tag+"(?: [^>]*)?>([\\s\\S]*?)</"+tag+">","g"))].map(x=>x[1].replace(/<[^>]+>/g,""));
 assert.deepEqual(read(tables[0],"th"),["牌手","花牌×4","花牌×5","花牌×6","花牌×7","花牌×8"]);
 assert.deepEqual(read(tables[1],"th"),["牌手","花牌总张数","花牌事件次数","花牌总收益","花牌支出","花牌净收益"]);
 const ordered=[...model.players].sort((a,b)=>b.flowers-a.flowers||a.id.localeCompare(b.id));
 for(const [index,t] of tables.entries()){const rows=[...t.matchAll(/<tbody>[\s\S]*?<\/tbody>/g)][0][0].match(/<tr>[\s\S]*?<\/tr>/g);assert.equal(rows.length,ordered.length);for(const [i,row] of rows.entries()){const p=ordered[i],cells=read(row,"td");assert.equal(cells.length,6);assert.equal(cells[0],source.names[p.id]);const expected=index===0?[4,5,6,7,8].map(n=>p.flowerCounts[n]):[p.flowers,p.channels["花牌"].count,p.channels["花牌"].income,p.channels["花牌"].expense,p.flowerNet];assert.deepEqual(cells.slice(1).map(Number),expected);}}
 assert.ok(section.includes("ha-flower-compact ha-flower-distribution"));assert.ok(section.includes("ha-flower-compact ha-flower-income"));assert.ok(section.includes('data-ha-event-kind="flower:7"'));assert.equal(model.counts.eat,5050);
});

test("V5.12.3 restores two actual three-color straight wins without changing hand counts",()=>{
 const row=buildFanAtlas(model).find(r=>r.name==="三色同顺");assert.equal(row.count,2);assert.equal(row.points,21);assert.equal(row.maxBaseFans,2);assert.equal(row.category,"common");
 assert.deepEqual(analyzeFanPatterns(model,"三色同顺").rows.map(r=>[r.matchId,r.hand,r.id,r.value,r.income]),[["MOAP0073",1,"P001",4,12],["MOAP0070",4,"P002",3,9]]);assert.equal(analyzeFanPatterns(model,"三色同顺","side").rows.length,0);
 assert.equal(model.main.length,17);assert.equal(model.counts.wins,470);
 const html=handAnalysisHtml(source,{tab:"fans",pattern:"三色同顺",atlasCategory:"common"});assert.ok(html.includes('data-ha-pattern="三色同顺"'));assert.ok(html.includes('value="三色同顺"'));assert.ok(html.includes("共 2 条匹配胡牌记录"));assert.ok(html.includes("17种"));
 const self=source.catalog.find(m=>m.id==="MOAP0070").calc.hands[3].breakdown.find(e=>e.kind==="胡牌");assert.deepEqual(self.fans.map(f=>f.name),["三色同顺","自摸"]);assert.equal(self.totalFans,3);assert.equal(self.points,9);
 const peak=source.catalog.find(m=>m.id==="MOAP0073").calc.hands[0].breakdown.find(e=>e.kind==="胡牌");assert.equal(peak.totalFans,4);assert.equal(peak.points,12);assert.ok(peak.fans.some(f=>f.name==="三色同顺"));
});
