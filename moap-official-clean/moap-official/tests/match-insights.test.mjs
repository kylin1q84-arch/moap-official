import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildMatchInsights,matchRecordEvents,matchInsightsHtml} from "../match-insights.js";
import {CERTIFIED_SNAPSHOT} from "../certified-data.js";
const players=["A","B","C","D"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
const game=(id,round,scores,status="official")=>({matchId:id,season:"S1",round,date:"2024-04-"+String(round).padStart(2,"0"),matchType:"四人局",status,results:scores.map((score,i)=>({playerId:players[i].playerId,player:players[i].name,score,isAbsent:score==null,isMvp:score===Math.max(...scores)}))});
test("match insights reuse record definitions and retain zero, ties and direction",()=>{
 const m=game("M1",1,[80,0,-40,-40]);
 const rows=[{matchId:"M1",fromPlayerId:"A",toPlayerId:"C",points:60},{matchId:"M1",fromPlayerId:"A",toPlayerId:"D",points:60},{matchId:"M1",fromPlayerId:"C",toPlayerId:"A",points:-45}];
 const a=buildMatchInsights(m,rows,true);
 assert.equal(a.positive,2);assert.equal(a.negative,2);assert.equal(a.explosion.length,1);assert.equal(a.soloWin.length,0);
 assert.equal(a.bigWin.length,1);assert.equal(a.maxEat.length,2);assert.equal(a.maxEaten[0].points,-45);
 assert.equal(buildMatchInsights(m,rows,false).maxEat.length,0);
 assert.match(matchInsightsHtml(a,[]),/本场没有新增、打破或追平历史纪录/);
});
test("historical record events never include subsequent or draft matches",()=>{
 const m1=game("M1",1,[80,-20,-30,-30]),m2=game("M2",2,[100,-20,-30,-50]),draft=game("D",3,[200,-50,-50,-100],"draft");
 const a=matchRecordEvents(players,[m1],"M1");
 assert.ok(a.length>0);
 assert.deepEqual(matchRecordEvents(players,[draft,m2,m1],"M1"),a);
 assert.equal(matchRecordEvents(players,[m1,draft],"D"),null);
 assert.ok(matchRecordEvents(players,[m1,m2],"M2").some(e=>e.type==="打破"));
});
test("certified archive has historical match events and safe structured display",()=>{
 const {players,matches}=CERTIFIED_SNAPSHOT;
 const m=matches.at(-1);
 assert.ok(Array.isArray(matchRecordEvents(players,matches,m.matchId)));
 assert.match(matchInsightsHtml(buildMatchInsights(m),[]),/本场数据亮点/);
});
test("dashboard recap retired; match analysis lives in full-match detail only",()=>{
 const source=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
 assert.doesNotMatch(source("index.html"),/latestAiRecap|overview-editorial-recap/);
 assert.doesNotMatch(source("app.js"),/latestAiRecap|buildDetailedLatestRecap|latestRecapHtml/);
 assert.match(source("app.js"),/view==="full"\?fullMatchInsightsHtml\(match\)/);
 assert.match(source("app.js"),/hasDetail=true/);
 assert.match(source("build.mjs"),/'match-insights.js'/);
});
