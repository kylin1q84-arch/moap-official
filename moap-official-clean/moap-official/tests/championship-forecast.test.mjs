import test from "node:test";
import assert from "node:assert/strict";
import { forecastSeason, championshipLeaders, compareChampionship } from "../championship-forecast.js";
import { forecastPanelHtml } from "../championship-forecast-ui.js";
import { calculateHonorSystem } from "../analytics-engine.js";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
import { normalizeGoatSnapshot } from "../goat-production.js";
const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
function match(i,scores,season="S3",type="五人局",status="official",extra={}){
 const max=Math.max(...scores.filter(s=>s!=null));
 return {matchId:"M"+i,season,round:i,date:"2026-11-"+String(i).padStart(2,"0"),matchType:type,status,results:players.map((p,j)=>({playerId:p.playerId,player:p.name,score:scores[j],isAbsent:scores[j]==null,isMvp:scores[j]!=null&&scores[j]===max})),...extra};
}
const matches=Array.from({length:8},(_,i)=>match(i+1,i%2?[40,-20,-10,-10,null]:[-10,40,-10,-10,-10],"S3",i%2?"四人局":"五人局"));
const state={players,seasons:[{id:"S3",status:"active"}],matches};
test("reproducible joint draws, zero sum, expected attendance, probability accounting",()=>{
 const a=forecastSeason(state,"S3",{remaining:5,trials:400}),b=forecastSeason(state,"S3",{remaining:5,trials:400});
 assert.deepEqual(a,b);
 assert.equal(a.status,"ok");assert.equal(a.sampleInfo.career,8);
 assert.ok(Math.abs(a.rows.reduce((s,r)=>s+r.winRate,0)+a.pendingRate-1)<1e-9);
 assert.ok(Math.abs(a.rows.reduce((s,r)=>s+r.expectedTotal,0))<1e-9);
 assert.ok(a.rows.reduce((s,r)=>s+r.expectedPlayed,0)>=20);
 assert.ok(a.rows.reduce((s,r)=>s+r.expectedPlayed,0)<=25);
 assert.ok(a.rows.every(r=>r.low<=r.high&&r.winRate>=0&&r.winRate<=1));
});
test("format-specific samples, closed season, invalid vectors and insufficient history",()=>{
 assert.equal(forecastSeason(state,"S3",{format:"four",remaining:5}).status,"insufficient");
 assert.equal(forecastSeason({...state,seasons:[{id:"S3",status:"closed"}]},"S3").status,"closed");
 assert.equal(forecastSeason({...state,matches:[...matches,match(9,[1,2,3,4,5])]},"S3").status,"invalid");
 const extended={...state,matches:[...matches,match(9,[40,-20,-10,-10,null],"S3","四人局")]};
 const four=forecastSeason(extended,"S3",{remaining:3,format:"four",trials:100});
 assert.equal(four.status,"ok");assert.equal(four.rows.find(r=>r.playerId==="E").expectedPlayed,0);
 assert.equal(four.rows.reduce((s,r)=>s+r.expectedPlayed,0),12);
});
test("zero remaining games matches official H001; completely tied results stay pending",()=>{
 const result=forecastSeason(state,"S3",{remaining:0});
 const expected=calculateHonorSystem(players,matches).board.find(r=>r.scope==="S3"&&r.honorId==="H001");
 assert.deepEqual(result.rows.filter(r=>r.winRate===1).map(r=>r.player),expected.winners);
 const tied={...state,matches:[match(1,[0,0,0,0,0])]};
 const t=forecastSeason(tied,"S3",{remaining:0});
 assert.equal(t.pendingRate,1);assert.ok(t.rows.every(r=>r.winRate===0));
});
test("H001 comparison follows average, MVP, positive and explosion tie-break order",()=>{
 const a={total:100,games:5,mvpTotal:50,positiveTotal:120,explosionTotal:70};
 for(const b of [{...a,total:99},{...a,games:6},{...a,mvpTotal:49},{...a,positiveTotal:119},{...a,explosionTotal:69}])assert.equal(compareChampionship(a,b),-1);
 assert.equal(championshipLeaders([a,{...a}]).length,2);
});
test("canonical historical snapshot can be simulated without rewriting scores",()=>{
 const games=normalizeGoatSnapshot(CERTIFIED_SNAPSHOT.matches);
 const snapshot={...CERTIFIED_SNAPSHOT,goatMatches:games,seasons:[{id:"S3",status:"active"}]};
 const result=forecastSeason(snapshot,"S3",{remaining:5,trials:200});
 assert.equal(result.status,"ok");
 assert.equal(result.rows.length,5);
 assert.ok(result.sampleInfo.career>=5);
 assert.match(forecastPanelHtml(snapshot,"S3"),/默认假设还剩5场/);
});
test("peak results count in current totals but not future sample pool; draft is ignored",()=>{
 const extra=match(9,[100,-25,-25,-25,-25],"S3","五人局","official",{isSplitSession:true});
 const result=forecastSeason({...state,matches:[...matches,extra,match(10,[100,-25,-25,-25,-25],"S3","五人局","draft")]},"S3",{remaining:0});
 assert.equal(result.completed,9);assert.equal(result.sampleInfo.career,8);
 assert.equal(result.rows.find(r=>r.playerId==="A").total,220);
});
