import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { calculateOvr, OVR_DIMENSIONS } from "../analytics-engine.js";
import { buildProductionGoat } from "../goat-production.js";
import { buildGoatSeasonHistory, goatDetailsHtml, ovrEvidenceHtml, renderAbilityProfile } from "../scoring-transparency.js";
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
 assert.match(root.innerHTML,/ability-radar-shape/);assert.match(root.innerHTML,/生涯 OVR/);
 renderAbilityProfile(root,state,"A","S1");assert.match(root.innerHTML,/暂无有效参赛数据/);
});
