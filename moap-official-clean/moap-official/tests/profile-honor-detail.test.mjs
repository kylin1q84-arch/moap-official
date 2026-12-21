import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8"),css=readFileSync(new URL("../style.css",import.meta.url),"utf8");
const block=app.slice(app.indexOf("function honorWinnerRow("),app.indexOf("function openProfileHonorModal("));
const escapeHtml=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
const fmtScore=n=>(n>0?"+":"")+Number(n).toFixed(0),fmtAvg=n=>Number(n).toFixed(2),fmtPct=n=>(100*n).toFixed(2)+"%",scoreClass=n=>n>=0?"score-pos":"score-neg",honorCatalogItem=()=>({rule:"规则内容"}),honorDisplayName=(id,fallback)=>fallback,matchTypeLabel=v=>v,formatMvpStars=n=>"★".repeat(n),monthLabel=v=>v;
const deps={escapeHtml,fmtScore,fmtAvg,fmtPct,scoreClass,honorCatalogItem,honorDisplayName,matchTypeLabel,formatMvpStars,monthLabel};
const render=new Function(...Object.keys(deps),block+"\nreturn {championSeasonDetailHtml,peakSeasonDetailHtml,mvpSeasonDetailHtml};")(...Object.values(deps));
const scores=[119,45,-9,-55,-100],names=["吴韬骏","陈丰","陈毓圣","陈荣升","罗海泓"];
const rows=scores.map((v,i)=>({rank:i+1,player:names[i],playerId:"P00"+(i+1),value:v,metrics:{peakScore:v,total:v,average:v/10,mvpPoints:v+30,positivePoints:v+100,explosionPoints:50,totalStars:19-i,mvpCount:8-i,oneStar:3,twoStar:2,threeStar:1,fourStar:1,fiveStar:1,mvpRate:.3},peakMatch:{matchId:"MOAP0073",round:26,date:"2026-10-05",season:"S3",matchType:"五人轮换场",venue:"拾贰茶铺（SM店）",isMvp:i===0},mvpMatches:[{matchId:"MOAP0073",round:26,date:"2026-10-05",matchType:"五人轮换场",score:119,starLevel:5}]}));
const award=(id,ranking=rows)=>({honorId:id,scope:"S3",ownerPlayerId:"P001",value:119,details:{winner:names[0],ranking,tiebreak:{triggered:true,decidedLabel:"MVP总次数",summary:"同分决胜原文"},rule:"正式评选规则"}});
const table=html=>html.match(/<table>[\s\S]*?<\/table>/)[0];
const headers=html=>[...table(html).matchAll(/<th scope="col">([^<]+)<\/th>/g)].map(m=>m[1]);
test("peak honor preserves all five signed scores, four metadata tiles and actual MVP flag",()=>{
 const html=render.peakSeasonDetailHtml(award("H002"),true);
 assert.deepEqual(headers(html),["排名","牌手","积分","标识"]);
 assert.equal((table(html).match(/<th scope="row">/g)||[]).length,5);
 for(const [i,v] of scores.entries()){assert.ok(table(html).includes(names[i]));assert.ok(table(html).includes(fmtScore(v)));}
 assert.equal((table(html).match(/>MVP<\/span>/g)||[]).length,1);
 assert.match(html,/profile-honor-season-summary">\+119分/);
 const grid=html.match(/class="profile-honor-compact-grid">([\s\S]*?)<\/div><details/)[1];
 assert.equal((grid.match(/<span>/g)||[]).length,4);
 for(const label of ["赛季 / 场次","日期","场次类型","场地"])assert.ok(grid.includes(label));
 assert.ok(html.includes("全场MVP"));assert.ok(html.includes("正式评选规则"));
 assert.ok(html.includes("最高分并列时共同获得冠军"));
 const tied=structuredClone(rows);tied[1].rank=1;tied[1].value=119;tied[1].peakMatch.isMvp=false;
 const tieHtml=table(render.peakSeasonDetailHtml(award("H002",tied)));
 assert.equal((tieHtml.match(/class="is-champion"/g)||[]).length,2);assert.equal((tieHtml.match(/>MVP<\/span>/g)||[]).length,1);
});
test("season champion and MVP compact ranks retain every decision metric and evidence",()=>{
 const champion=render.championSeasonDetailHtml(award("H001"),true),mvp=render.mvpSeasonDetailHtml(award("H003"),true);
 assert.deepEqual(headers(champion),["排名","牌手","总积分","场均"]);assert.deepEqual(headers(mvp),["排名","牌手","MVP星数","次数"]);
 for(const label of ["MVP场次积分","正分场次积分","爆发场次积分"])assert.ok(champion.includes(label));
 for(const label of ["MVP星级分布","MVP场次累计积分","MVP率","每场MVP明细","MVP总次数","同分决胜原文"])assert.ok(mvp.includes(label));
 for(let i=1;i<=5;i++)assert.ok(mvp.includes(i+"星MVP"));
 for(const html of [champion,mvp]){assert.ok(html.includes("查看完整评选数据"));assert.ok(html.includes("正式评选规则"));assert.ok(!/<details[^>]*\sopen(?:\s|>)/.test(html));assert.ok(!/undefined|NaN/.test(html));assert.equal((table(html).match(/<th scope="row">/g)||[]).length,5);}
 assert.match(css,/\.profile-honor-ranking \.profile-honor-compact-ranking table\{width:100%;min-width:0;table-layout:fixed\}/);
 assert.match(css,/\.profile-honor-compact-grid>div:last-child:nth-child\(odd\)\{grid-column:1\/-1\}/);
});
