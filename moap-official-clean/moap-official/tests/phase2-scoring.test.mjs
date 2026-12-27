import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calculateOvr, OVR_DIMENSIONS } from "../analytics-engine.js";
import { buildProductionGoat } from "../goat-production.js";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
import { buildGoatSeasonHistory, goatDetailsHtml, ovrEvidenceHtml, renderAbilityProfile, profileBriefHtml, rankedPlayerNameHtml, initPlayerInk } from "../scoring-transparency.js";
test("application and transparency module parse",()=>{
 for(const file of ["../app.js","../scoring-transparency.js","../season-race.js"])execFileSync(process.execPath,["--check",fileURLToPath(new URL(file,import.meta.url))]);
});
test("OVR original formula is unchanged and its evidence reproduces the composite",()=>{
 const anchors=(v,a)=>{if(v<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++){const [x,y]=a[i-1],[xx,yy]=a[i];if(v<=xx)return y+(yy-y)*(v-x)/(xx-x);}return a.at(-1)[1];};
 const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
 for(let n=1;n<=35;n++){
   const scores=Array.from({length:n},(_,i)=>(i*37+n*11)%181-85);
   const entries=scores.map((score,i)=>({score,matchType:i%2?"四人局":"五人局",isMvp:score>45}));
   const positive=scores.filter(x=>x>=0),explosions=scores.filter(x=>x>=50),mvps=entries.filter(x=>x.isMvp);
   const expected=entries.reduce((s,e)=>s+1/(e.matchType==="四人局"?4:5),0);
   const stars=mean(mvps.map(e=>e.score>=100?5:e.score>=80?4:e.score>=65?3:e.score>=50?2:1));
   const raw=[
    anchors(mean(scores),[[-30,0],[-10,.25],[0,.5],[10,.85],[25,1]]),
    .6*anchors(positive.length/n,[[.2,0],[.5,.65],[.7,.9],[.85,1]])+.4*anchors(mean(positive),[[0,0],[20,.5],[40,.85],[60,1]]),
    .6*anchors(mvps.length/expected,[[0,0],[1,.65],[1.5,.9],[2,1]])+.4*anchors(stars,[[0,0],[1,.35],[2,.6],[3,.85],[5,1]]),
    (2/3)*anchors(explosions.length/n,[[0,0],[.05,.4],[.1,.7],[.2,1]])+(1/3)*anchors(mean(explosions),[[0,0],[50,.5],[75,.8],[100,1]]),
    .6*anchors(scores.filter(x=>x<=-40).length/n,[[0,1],[.1,.85],[.25,.4],[.5,0]])+.4*anchors(Math.sqrt(mean(scores.map(x=>Math.min(0,x)**2))),[[0,1],[10,.85],[25,.45],[50,0]])
   ];
   const adjusted=raw.map(v=>100*Math.max(0,Math.min(1,.5+Math.min(1,n/10)*(v-.5))));
   const composite=OVR_DIMENSIONS.reduce((sum,[,,weight],i)=>sum+adjusted[i]*weight/100,0);
   const result=calculateOvr(entries),e=result.ovrEvidence;
   assert.equal(result.rating,Math.round(50+49*composite/100));
   assert.equal(result.composite,Number(composite.toFixed(2)));
   assert.ok(Math.abs(e.composite-composite)<1e-10);
   OVR_DIMENSIONS.forEach(([,key],i)=>assert.equal(result.dimensionScores[key],Number(adjusted[i].toFixed(1))));
   assert.equal(e.reliability,Math.min(1,n/10));
   assert.match(ovrEvidenceHtml(result),/固定锚点/);
 }
});
const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
const matches=Array.from({length:22},(_,i)=>({matchId:"M"+(i+1),season:i<11?"S1":"S2",round:i%11+1,date:"2026-"+(i<11?"01":"02")+"-"+String(i%11+1).padStart(2,"0"),matchType:"五人局",status:"official",results:players.map((p,j)=>({playerId:p.playerId,score:[40,-10,-10,-10,-10][j],isMvp:j===0,isAbsent:false}))}));
test("GOAT previous breakdown and chronological season cutoffs use production score",()=>{
 const first=buildProductionGoat(players,matches.slice(0,11)).rows;
 const previous=buildProductionGoat(players,matches.slice(0,-1)).rows;
 const current=buildProductionGoat(players,matches,{}, {},previous);
 const state={players,goatMatches:matches,goat:current.rows,honors:{}};
 const row=current.rows.find(r=>r.playerId==="A");
 assert.deepEqual(row.previousBreakdown,previous.find(r=>r.playerId==="A").breakdown);
 assert.match(goatDetailsHtml(row,current.methodology),/距满分/);
 const detail=goatDetailsHtml(row,current.methodology,state);
 assert.match(detail,/GOAT 生涯指数轨迹/);
 assert.match(detail,/<dt>单场相对得分<\/dt>/);
 assert.doesNotMatch(detail,/得分得分/);
 assert.match(detail,/暂定指数/);
 assert.ok(detail.includes(">"+row.goatIndex.toFixed(1)+"</b>"));
 const series=buildGoatSeasonHistory(state);
 assert.equal(series[0].rows.find(r=>r.playerId==="A").index,first.find(r=>r.playerId==="A").goatIndex);
 assert.equal(series[0].rows.find(r=>r.playerId==="A").rank,null);
 assert.equal(series[1].rows.find(r=>r.playerId==="A").index,row.goatIndex);
});
test("ability profile includes actual scope score and handles empty scope",()=>{
 const rating=calculateOvr(matches.map(m=>({...m.results[0],matchType:m.matchType})));
 const career={...rating,overallRating:rating.rating,seasonHistory:[]};
 const state={players,matches,goatMatches:[],goat:[],statusCenter:{rankings:[{playerId:"A",career}]}};
 const root={innerHTML:""};
 renderAbilityProfile(root,state,"A");
 assert.doesNotMatch(root.innerHTML,/ability-radar|GOAT 生涯指数轨迹/);
 assert.match(root.innerHTML,/生涯 OVR/);
 assert.match(root.innerHTML,/查看原始指标、评分锚点与加权过程/);
 assert.match(root.innerHTML,/相对优势/);
 assert.match(root.innerHTML,/相对短板/);
 renderAbilityProfile(root,state,"A","S1");assert.match(root.innerHTML,/暂无有效参赛数据/);
});

test("profile shows one player's career and comparison, then opens the scoped OVR evidence",()=>{
 const sample=calculateOvr(matches.map(m=>({...m.results[0],matchType:m.matchType})));
 const a={...sample,season:"S1",rating:79,dimensionScores:{scoring:53.8,quality:59,mvpImpact:59.6,bigStage:65.8,stability:75}};
 const b={...sample,season:"S2",rating:85,dimensionScores:{scoring:72.8,quality:61.7,mvpImpact:72.3,bigStage:83,stability:69.3}};
 const career={...sample,overallRating:83,games:76,total:330,seasonHistory:[b,a]};
 const state={players,matches,goat:[{playerId:"A",goatIndex:66.5,rank:3}],statusCenter:{rankings:[
   {playerId:"B",career:{...career,overallRating:59,games:62,total:-1503,seasonHistory:[]}},
   {playerId:"A",career}
 ]}};
 const brief=profileBriefHtml(state,"A");
 assert.match(brief,/data-score-light="gold" data-roll-key="profile-ovr-A">83</);
 assert.match(brief,/data-score-light="jade" data-roll-key="profile-goat-A">66\.5</);
 assert.equal(brief.match(/data-score-light=/g).length,2);
 for(const value of ["76 场","+330 分",">83<",">66.5<","S2 较 S1 +6 分","得分表现、爆发能力提升","稳定性下降"])assert.ok(brief.includes(value),value);
 assert.deepEqual([...brief.matchAll(/data-ovr-scope="([^"]+)"/g)].map(m=>m[1]),["all","S1","S2"]);
 assert.doesNotMatch(brief,/ability-radar|<meter|GOAT 生涯指数轨迹|加权过程|data-ovr-player="B"/);
 const second=profileBriefHtml(state,"B");
 assert.equal(second.match(/data-score-light=/g).length,1);
 assert.doesNotMatch(second,/profile-goat-|profile-ovr-A/);
 assert.deepEqual(players.map(({playerId})=>{
   const html=profileBriefHtml(state,playerId);
   return [...html.matchAll(/data-name-shine="profile">([^<]+)</g)].map(m=>m[1]);
 }),[["A"],["B"],["C"],["D"],["E"]]);
 assert.match(second,/-1503 分/);
 assert.doesNotMatch(second,/66\.5|\+330 分|data-ovr-player="A"|S2 较 S1/);
 const root={};
 renderAbilityProfile(root,state,"A","S2");
 assert.match(root.innerHTML,/data-ability-scope="S2" aria-pressed="true"/);
 assert.match(root.innerHTML,/S2 OVR/);
 assert.match(root.innerHTML,/较 S1 的评分变化/);
 assert.match(root.innerHTML,/\+19\.0/);
 assert.match(root.innerHTML,/-5\.7/);
 assert.doesNotMatch(root.innerHTML,/NaN|undefined|ability-radar/);
 b.provisional=true;b.sampleGames=4;
 const provisional=profileBriefHtml(state,"A");
 assert.match(provisional,/4 场，OVR 暂定/);
 assert.doesNotMatch(provisional,/较 S1|提升|下降/);
});

test("GOAT and OVR sheets scroll only the body below a separate, stationary close button",async()=>{
 const {readFile}=await import("node:fs/promises");
 const [html,css,app]=await Promise.all(["index.html","scoring-transparency.css","app.js"].map(file=>readFile(new URL("../"+file,import.meta.url),"utf8")));
 const dialog=html.match(/<dialog [^>]*id="goatDetailDialog"[\s\S]*?<\/dialog>/)[0];
 assert.match(dialog,/<header[^>]*>[\s\S]*?id="goatDetailClose"[\s\S]*?<\/header>\s*<div id="goatDetailBody"[^>]*tabindex="0" autofocus/);
 assert.match(css,/\.goat-detail-dialog\[open\]\{display:flex;flex-direction:column/);
 assert.match(css,/\.goat-detail-dialog\{[^}]*overflow:hidden/);
 assert.match(css,/\.goat-detail-header\{[^}]*flex:none/);
 assert.doesNotMatch(css,/\.goat-detail-header\{[^}]*position:sticky/);
 assert.match(css,/#goatDetailBody\{[^}]*min-height:0;[^}]*overflow-y:auto;overscroll-behavior-y:contain/);
 assert.match(css,/html:has\(#goatDetailDialog\[open\]\)\{overflow:hidden/);
 assert.equal((app.match(/scoreBody\.scrollTop=0/g)||[]).length,2);
 assert.doesNotMatch(app,/scoreDialog\.scrollTop/);
});

test("name effects follow rank, including shared first, never player identity or placeholders",()=>{
 const a={player:"甲",rank:1}, b={player:"乙",rank:2};
 for(const place of ["goat","goat-rank","status"]){
   const leaders=()=>[a,b].filter(row=>rankedPlayerNameHtml(row,place).includes(`data-name-shine="${place}"`));
   a.rank=1; b.rank=2;
   assert.deepEqual(leaders(),[a]);
   b.rank=1;
   assert.deepEqual(leaders(),[a,b]);
   a.rank=2;
   assert.deepEqual(leaders(),[b]);
   assert.equal(rankedPlayerNameHtml({player:"丙",rank:null},place),"丙");
   assert.equal(rankedPlayerNameHtml({rank:1},place),"—");
 }
 assert.equal(rankedPlayerNameHtml(b,"ordinary"),"乙");
 assert.equal(rankedPlayerNameHtml({rank:1,player:"<甲&乙>"},"status"),'<span data-name-shine="status">&lt;甲&amp;乙&gt;</span>');
});

test("profile and GOAT headings use confirmed lettering while the GOAT list keeps text",()=>{
 const roster=[...CERTIFIED_SNAPSHOT.players].reverse();
 const state={players:roster,matches:[]};
 for(const {playerId,name} of roster){
   const row={playerId,player:name,rank:1};
   const ink=`data-player-ink="${playerId}"`;
   const profile=profileBriefHtml(state,playerId);
   assert.equal(profile.match(/data-player-ink=/g)?.length,1);
   assert.ok(profile.includes(`<h3><span ${ink} data-name-shine="profile">${name}</span></h3>`));
   assert.ok(rankedPlayerNameHtml(row,"goat").includes(`${ink} data-name-shine="goat">${name}</span>`));
   assert.equal(rankedPlayerNameHtml(row,"goat-rank"),`<span data-name-shine="goat-rank">${name}</span>`);
   assert.equal(rankedPlayerNameHtml({...row,rank:2},"goat"),name);
 }
});

test("only the status leader gets jade lettering as each player takes first place",()=>{
 const roster=CERTIFIED_SNAPSHOT.players;
 for(let first=0;first<roster.length;first++){
   roster.forEach(({playerId,name},i)=>{
     const rank=(i-first+roster.length)%roster.length+1;
     const html=rankedPlayerNameHtml({playerId,player:name,rank},"status");
     assert.equal(html,i===first
       ? `<span data-player-ink="${playerId}" data-name-shine="status">${name}</span>`
       : name);
   });
 }
});

test("new, renamed and mismatched players keep their own escaped text",()=>{
 for(const [playerId,name] of [["P006","陈丰"],["P001","陈丰"],["P002","<新&名>"]]){
   const profile=profileBriefHtml({players:[{playerId,name}],matches:[]},playerId);
   const hero=rankedPlayerNameHtml({playerId,player:name,rank:1},"goat");
   const status=rankedPlayerNameHtml({playerId,player:name,rank:1},"status");
   for(const html of [profile,hero,status]){
     assert.doesNotMatch(html,/data-player-ink|<新&名>/);
     assert.ok(html.includes(name==="陈丰"?"陈丰":"&lt;新&amp;名&gt;"));
   }
 }
});

test("the text fallback remains until the approved sheet has loaded at the expected size",()=>{
 const changes=[];
 const root={style:{setProperty:(key,value)=>changes.push([key,value])},classList:{add:key=>changes.push(key)}};
 const sheet={};
 initPlayerInk(root,sheet);
 assert.match(sheet.src,/\/assets\/player-ink-v1\.webp$/);
 assert.deepEqual(changes,[]);
 Object.assign(sheet,{naturalWidth:10,naturalHeight:15});
 sheet.onload();
 assert.deepEqual(changes,[]);
 Object.assign(sheet,{naturalWidth:1024,naturalHeight:1536});
 sheet.onload();
 assert.deepEqual(changes,[["--player-ink-sheet",`url("${sheet.src}")`],"player-ink-ready"]);
});
