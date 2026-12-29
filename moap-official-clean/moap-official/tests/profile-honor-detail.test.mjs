import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {HONOR_CATALOG,OFFICIAL_HONOR_IDS} from "../honor-details.js";
import {honorTrophyHtml,honorTrophyName} from "../honor-trophy.js";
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
const galleryBlock=app.slice(app.indexOf("function scopeOrder("),app.indexOf("function ensureProfileHonorModal("))+
  app.slice(app.indexOf("function honorWinnerRow("),app.indexOf("function honorStatHtml("));
const gallery=new Function("HONOR_CATALOG","OFFICIAL_HONOR_IDS","safeHonorName","escapeHtml","fmtScore","honorTrophyHtml","honorTrophyName",
  galleryBlock+"\nreturn {groupPlayerHonors,profileHonorRowHtml,honorSummaryHtml};"
)(HONOR_CATALOG,OFFICIAL_HONOR_IDS,item=>item.name,escapeHtml,fmtScore,honorTrophyHtml,honorTrophyName);
test("honor gallery keeps official order and shows the selected player's results by season",()=>{
 const groups=gallery.groupPlayerHonors([
   {honorId:"H003",scope:"S3",ownerPlayerId:"P001",details:{ranking:[
      {playerId:"P003",metrics:{totalStars:12}},{playerId:"P001",metrics:{totalStars:19}}]}},
   {honorId:"H001",scope:"S2",value:268},
   {honorId:"H003",scope:"S2",value:11},
   {honorId:"H002",scope:"S2",details:{winner:"罗海泓",ranking:[
      {player:"其他",metrics:{peakScore:5}},{player:"罗海泓",metrics:{peakScore:62}}]}},
   {honorId:"H004",scope:"2026-01",value:55}
 ]);
 const summary=gallery.honorSummaryHtml(2,groups).replace(/<[^>]*>/g," ").trim().replace(/\s+/g," ");
 assert.equal(summary,"荣誉排名 #2 3 类荣誉 生涯累计 4 次");
 assert.deepEqual(groups.map(g=>g.honorId),["H001","H002","H003"]);
 const html=groups.map(gallery.profileHonorRowHtml);
 assert.match(html[0],/赛季总冠军.*×1.*S2.*\+268 分/);
 assert.match(html[1],/巅峰赛冠军.*×1.*S2.*\+62 分/);
 assert.match(html[2],/赛季 MVP.*×2.*S2.*11 星.*S3.*19 星/);
 html.forEach((row,i)=>{
   assert.ok(row.includes('data-profile-honor="'+groups[i].honorId+'"'));
   assert.ok(row.includes('data-trophy="'+groups[i].honorId+'"'));
   assert.ok(row.includes('aria-haspopup="dialog"'));
 });
});
test("empty honors never open a dialog or carry across seasons or players",()=>{
 const empty=gallery.groupPlayerHonors([]);
 const markup=empty.map(gallery.profileHonorRowHtml).join("");
 assert.equal((markup.match(/尚未获得/g)||[]).length,3);
 assert.doesNotMatch(markup,/data-profile-honor=|<button|×0|undefined/);
 const one=gallery.groupPlayerHonors([{honorId:"H003",scope:"S4<img>",value:null}]);
 const html=one.map(gallery.profileHonorRowHtml).join("");
 assert.equal((html.match(/data-profile-honor=/g)||[]).length,1);
 assert.match(html,/S4&lt;img&gt;/);
 assert.doesNotMatch(html,/NaN|undefined|0 星|<img>/);
 assert.match(gallery.honorSummaryHtml(4,one),/<b>1<\/b> 类荣誉.*生涯累计 <b>1<\/b>/);
});
test("the archive shares the page background and the standard award count highlight",()=>{
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const title=html.match(/<h3 id="profileHonorTitle">([\s\S]*?)<\/h3>/)?.[1]||"";
 assert.equal(title,"荣誉档案");
 assert.doesNotMatch(css+html,/honor-(brocade|calligraphy)|--feather-[xy]/);
 assert.match(css,/\.profile-honors-home\s*\{[^}]*background:\s*transparent/);
 const rows=gallery.groupPlayerHonors([award("H001")]).map(gallery.profileHonorRowHtml);
 assert.match(rows[0],/data-score-light="award">×1</);
 assert.doesNotMatch(rows[1]+rows[2],/data-score-light/);
});
test("cup inscriptions use their own lettering, including on locked trophies and in accessible labels",()=>{
 const names={H001:"大三元 · 三元杯",H002:"幺鸡登顶 · 幺鸡杯",H003:"四风拱星 · 四喜杯"};
 const groups=gallery.groupPlayerHonors([...OFFICIAL_HONOR_IDS].map(id=>award(id)));
 for(const group of groups){
   const name=names[group.honorId];
   assert.equal(honorTrophyName(group.honorId),name);
   for(const earned of [true,false]){
     const figure=honorTrophyHtml(group.honorId,earned);
     assert.equal(figure.replace(/<[^>]*>/g,"").trim(),name);
     assert.ok(figure.includes('class="trophy-inscription"'));
     assert.doesNotMatch(figure,/data-player-ink|data-name-shine/);
   }
   const label=gallery.profileHonorRowHtml(group).match(/aria-label="([^"]+)"/)[1];
   assert.ok(label.includes(name));
 }
 assert.equal(honorTrophyName("H004"),"");
 assert.match(css,/\.trophy-inscription\s*\{[^}]*"MOAP Inscription"/);
 const font=readFileSync(new URL("../assets/honors/moap-inscription.woff",import.meta.url));
 assert.equal(font.toString("ascii",0,4),"wOFF");
});
test("the earned awards use the approved artworks, muted loops and matching poster frames",()=>{
 const art={
   H001:["three-dragons-satin","three-dragons-satin-turn",560],
   H002:["one-bamboo-satin","one-bamboo-satin-turn",448],
   H003:["four-winds","four-winds-orbit",560]
 };
 assert.doesNotMatch(css,/\.trophy-art\s*\{[^}]*mask:\s*var\(--trophy-mask\)/);
 assert.match(css,/\[data-trophy="H003"\] \.trophy-art img\s*\{[^}]*mask:\s*var\(--trophy-mask\)/);
 assert.doesNotMatch(css,/\[data-trophy="H00[12]"\] \.trophy-art img\s*\{[^}]*(?:width:|mask:)/);
 assert.match(css,/\[data-trophy="H002"\] \.trophy-art\{[^}]*width:80%/);
 const groups=gallery.groupPlayerHonors([...OFFICIAL_HONOR_IDS].map(id=>award(id)));
 for(const group of groups){
   const row=gallery.profileHonorRowHtml(group);
   const [poster,animation,width]=art[group.honorId];
   const base="./assets/honors/"+poster;
   const videoBase="./assets/honors/"+animation;
   const frame=readFileSync(new URL("."+base+".webp",import.meta.url));
   const loop=readFileSync(new URL("."+videoBase+".mp4",import.meta.url));
   const hd=readFileSync(new URL("."+videoBase+"-60.mp4",import.meta.url));
   assert.ok(row.includes('data-hd="'+videoBase+'-60.mp4"'));
   assert.ok(hd.indexOf("moov")>0 && hd.indexOf("moov")<hd.indexOf("mdat"));
   const hdAvc=hd.indexOf("avc1",hd.indexOf("stsd"));
   assert.ok(hdAvc>0);
   assert.equal(hd.readUInt16BE(hdAvc+28),width*3);
   assert.equal(hd.readUInt16BE(hdAvc+30),840);
   for(const [clip,fps] of [[loop,40],[hd,60]]){
     const clock=clip.indexOf("mdhd"),sizes=clip.indexOf("stsz");
     assert.ok(clock>0 && sizes>0);
     assert.equal(clip.readUInt32BE(clock+20)/clip.readUInt32BE(clock+16),8);
     assert.equal(clip.readUInt32BE(sizes+12),8*fps);
   }
   const rule=css.match(new RegExp('\\[data-trophy="'+group.honorId+'"\\]\\s*\\{([^}]*)\\}'))?.[1];
   if(group.honorId==="H003"){
     const mask=readFileSync(new URL("."+base+"-mask.svg",import.meta.url),"utf8");
     assert.ok(rule?.includes('url("'+base+'-mask.svg")'),group.honorId+" mask");
     assert.match(mask,/fill-rule="evenodd"/);
     assert.ok((mask.match(/M\d/g)||[]).length>=3,"preserve inner openings");
     assert.doesNotMatch(mask,/<(?:image|rect|script)\b/);
   }else{
     assert.ok(!rule?.includes("--trophy-mask"));
     assert.equal(frame.toString("ascii",12,16),"VP8X");
     assert.ok(frame[20]&0x10,"satin poster must have its own transparency");
     assert.equal(frame.readUIntLE(24,3)+1,width*1.5);
     assert.equal(frame.readUIntLE(27,3)+1,840);
   }
   assert.ok(row.includes('data-alpha="split"></video><canvas width="'+width+'" height="560"></canvas>'));
   assert.doesNotMatch(row,/trophy-glint|trophy-light|cup-ascent/);
   const avc=loop.indexOf("avc1",loop.indexOf("stsd"));
   assert.ok(avc>0);
   assert.equal(loop.readUInt16BE(avc+28),width*2);
   assert.equal(loop.readUInt16BE(avc+30),560);
   assert.equal(frame.toString("ascii",8,12),"WEBP");
   assert.equal(loop.toString("ascii",4,8),"ftyp");
   assert.ok(loop.indexOf("moov")>0 && loop.indexOf("moov")<loop.indexOf("mdat"));
   assert.ok(row.includes('<img src="'+base+'.webp" alt=""'));
   assert.ok(row.includes('<video data-motion="'+videoBase+'.mp4" muted loop playsinline preload="none"'));
   assert.doesNotMatch(row,/<video[^>]*?\ssrc=|autoplay/);
   const empty=gallery.profileHonorRowHtml({...group,awards:[]});
   assert.ok(empty.includes(base+".webp"));
   assert.match(empty,/<span class="trophy-art"><img [^>]+><\/span>/);
   assert.doesNotMatch(empty,/<video|<canvas|\.mp4|trophy-light|trophy-glint/);
 }
 assert.ok(css.includes("prefers-reduced-motion:reduce"));
 assert.ok(css.includes(".trophy-art video.is-playing"));
});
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
