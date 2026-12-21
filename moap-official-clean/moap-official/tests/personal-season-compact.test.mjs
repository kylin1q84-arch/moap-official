import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CERTIFIED_SNAPSHOT} from "../certified-data.js";
import {buildGroupedDataLeaderboard,RECORD_RANKING_GROUPS,scoredSeasonIds} from "../records-engine.js";
const read=n=>readFileSync(new URL("../"+n,import.meta.url),"utf8");
const app=read("app.js"),css=read("style.css"),html=read("index.html");
const block=app.slice(app.indexOf("function groupedRankingFields("),app.indexOf("function dataLeaderboardMobileHtml("))+"\n"+app.slice(app.indexOf("function playerSeasonFields("),app.indexOf("function renderPlayerSeasonData("));
const fmtScore=n=>(n>0?"+":"")+Number(n).toFixed(Number.isInteger(Number(n))?0:2),fmtAvg=n=>n==null?"—":Number(n).toFixed(2),fmtPct=n=>n==null?"—":(n*100).toFixed(2)+"%",scoreClass=n=>n>=0?"score-pos":"score-neg";
const escapeHtml=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
const deps={fmtScore,fmtAvg,fmtPct,scoreClass,escapeHtml};
const f=new Function(...Object.keys(deps),block+"\nreturn {playerSeasonFields,splitPersonalSeasonMetrics,personalSeasonSummaryHtml};")(...Object.values(deps));
const key=(s,l)=>s+"-"+l;
test("every personal season group and rank option preserves every canonical metric exactly once",()=>{
 const {players,matches}=CERTIFIED_SNAPSHOT;
 let count=0;
 for(const scope of [...scoredSeasonIds(matches),"all"])for(const [group,options] of Object.entries(RECORD_RANKING_GROUPS))for(const [sort,sortLabel] of options){
  const rows=buildGroupedDataLeaderboard(players,matches,{season:scope,type:"all",group,sort});
  for(const row of rows){
   const fields=f.playerSeasonFields(row,group,sort,scope),parts=f.splitPersonalSeasonMetrics(fields,group);
   assert.equal(parts.primary,fields[0]);assert.ok(parts.visible.length<=4);
   const reconstructed=[parts.primary,...parts.visible,...parts.detail,...parts.extras];
   assert.equal(reconstructed.length,fields.length);
   assert.equal(new Set(reconstructed).size,fields.length);
   for(const field of fields)assert.ok(reconstructed.includes(field));
   const output=f.personalSeasonSummaryHtml({scope,label:scope,row,fields,rankedCount:rows.filter(r=>r.rank!=null).length},group,sortLabel,key);
   assert.equal((output.match(/data-animation-key=/g)||[]).length,fields.length);
   for(const [label,value] of fields){assert.ok(output.includes('data-animation-key="'+escapeHtml(key(scope,label))+'">'+escapeHtml(value)+"</b>"));}
   assert.ok(!/undefined|NaN/.test(output));assert.ok(!/<details[^>]*\sopen(?:\s|>)/.test(output));
   if(scope==="all")assert.ok(output.includes("生涯合计"));
   if(parts.detail.length||parts.extras.length)assert.ok(output.includes("查看详细数据"));
   if(group==="mvp")assert.ok(output.includes("MVP星级分布"));
   if(group==="explosion")assert.ok(output.includes("爆发档位分布"));
   count++;
  }
 }
 assert.ok(count>100);
});
test("points preview keeps sample, average, best and worst; details and no-data state are explicit",()=>{
 const fields=[["累计积分","+69"],["场均积分","2.65"],["有效场次",26],["最高累计积分","+133"],["最低累计积分","-59"],["累计距上一名","+43"],["场均距榜首","5.35"],["累计排名较上一轮","—"],["单场最高积分","+101"],["单场最低积分","-44"]];
 const parts=f.splitPersonalSeasonMetrics(fields,"points");
 assert.deepEqual(parts.visible.map(x=>x[0]),["场均积分","有效场次","单场最高积分","单场最低积分"]);
 assert.equal(parts.detail.length,5);
 const output=f.personalSeasonSummaryHtml({scope:"S1",label:"S1",row:{rank:3},fields,rankedCount:5},"points","累计积分",key);
 assert.ok(output.includes("查看详细数据 <small>5项"));
 assert.ok(output.includes("#3"));assert.ok(output.includes("+69"));
 assert.ok(f.personalSeasonSummaryHtml({scope:"S1",label:"S1",row:null,fields:[],rankedCount:0},"points","累计积分",key).includes("暂无参赛数据"));
});
test("mobile season filters explicitly clear old last-child span and keep desktop table",()=>{
 assert.doesNotMatch(css,/\.player-season-filters\s+label:last-child\s*\{grid-column:1\/-1/);
 assert.match(css,/\.player-season-filters>label:last-child\{grid-column:auto;grid-row:auto/);
 assert.match(css,/\.player-season-data-card \.player-season-filters\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
 assert.match(html,/<details class="player-season-method-details"><summary>统计口径<\/summary><p class="player-season-method" id="playerSeasonMetricNote"/);
 assert.ok(html.includes('id="playerSeasonTable"'));assert.ok(html.includes('id="playerSeasonCards"'));
 assert.ok(app.includes("const rows=sharedGroupedRankingRows(scope,playerSeasonMatchType,playerSeasonFormat,group,sort)"));
});
