import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {comparePlayers,preparePlayerComparison,comparisonRow} from "../player-compare.js";
import {calculateOvr,OVR_DIMENSIONS} from "../analytics-engine.js";
import {CERTIFIED_SNAPSHOT} from "../certified-data.js";
const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
function game(matchId,round,scores,peak=false){
 return {matchId,round,season:"S1",date:"2025-01-"+String(round).padStart(2,"0"),matchType:scores.filter(v=>v!=null).length===4?"四人局":"五人局",isSplitSession:peak,results:scores.map((score,i)=>({playerId:players[i].playerId,score,isAbsent:score==null,isMvp:score!=null&&score===Math.max(...scores.filter(v=>v!=null))}))};
}
const g=game("M1",1,[50,-25,-15,-10,null]);
const g2=game("M2",2,[-60,15,15,15,15],true);
const g3=game("M3",3,[0,0,0,0,null]);
const rows=[[40,-10,20],[-30,-5,10],[5,-30,10],[-5,15,-20]].flatMap((cells,i)=>[0,1,2,3].filter(j=>j!==i).map((j,k)=>({matchId:"M1",fromPlayerId:players[i].playerId,toPlayerId:players[j].playerId,points:cells[k]})));
const data={players,matches:[g,g2,g3],matchups:rows,goat:[{playerId:"A",goatIndex:82,rank:1},{playerId:"B",goatIndex:76,rank:2}],seasons:[{id:"S1",status:"active"}],honors:{A:[{honorId:"H001",scope:"S1"},{honorId:"H003",scope:"S1"},{honorId:"H002",scope:"S1"},{honorId:"H004",scope:"2025-01",status:"OFFICIAL_AWARDED"}]}};
test("scopes reuse the same fixed-anchor OVR, advanced indicators and sample counts",()=>{
 const index=preparePlayerComparison(data);
 const all=comparePlayers(index,"A","B");
 const four=comparePlayers(index,"A","B","all",{type:"four",format:"regular"});
 assert.equal(all.performance[0].games,3);
 assert.equal(four.performance[0].games,2);
 assert.equal(four.shared.games,2);
 assert.equal(four.ability[0].rating,calculateOvr([{score:50,isMvp:true,matchType:"四人局"},{score:0,isMvp:true,matchType:"四人局"}]).rating);
 assert.ok(four.ability[0].provisional);
 assert.equal(all.advanced[0].soloWinRate,1/3);
 assert.equal(all.advanced[0].soloLossRate,1/3);
 assert.equal(all.advanced[0].explosionRate,1/3);
 assert.equal(all.advanced[0].starEfficiency,1);
 assert.equal(four.advanced[0].dominanceAverage,100/3);
 const peak=comparePlayers(index,"A","B","S1",{type:"five",format:"split_long"});
 assert.equal(peak.shared.games,1);
 assert.equal(peak.precise.games,0);
 assert.deepEqual(peak.goat,all.goat);
 assert.deepEqual(peak.honors,all.honors);
 assert.deepEqual(all.honors.map(h=>h.seasons[0]),[[],["S1"],[]]);
 assert.deepEqual(all.monthlyHonors,[["2025-01"],[]]);
 const empty=comparePlayers(index,"A","B","S1",{type:"four",format:"split_long"});
 assert.equal(empty.ability[0].rating,null);
 assert.equal(empty.advanced[0].explosionRate,null);
 assert.equal(empty.shared.games,0);
 assert.equal(empty.honorGames[0],3);
});
test("directional comparisons require the full verified matrix and never infer inverse",()=>{
 const all=comparePlayers(preparePlayerComparison(data),"A","B");
 assert.equal(all.shared.games,3);
 assert.equal(all.precise.games,1);
 assert.deepEqual(all.precise.sides,[{eat:40,eaten:0,net:40,average:40},{eat:0,eaten:30,net:-30,average:-30}]);
 assert.deepEqual(all.precise.first,{date:"2025-01-01",matchId:"M1"});
 const swapped=comparePlayers(preparePlayerComparison(data),"B","A");
 assert.deepEqual(swapped.precise.sides,all.precise.sides.toReversed());
 assert.equal(swapped.shared.difference,0-all.shared.difference);
 const invalid=comparePlayers(preparePlayerComparison({...data,matchups:rows.slice(1)}),"A","B");
 assert.equal(invalid.precise.games,0);
 assert.equal(invalid.precise.sides[0].average,null);
});
test("existing OVR is reused for unfiltered scope, small scopes recompute, null samples remain null",()=>{
 const base=calculateOvr([{score:50,isMvp:true,matchType:"四人局"},{score:-60,isMvp:false,matchType:"五人局"},{score:0,isMvp:true,matchType:"四人局"}]);
 const index=preparePlayerComparison({...data,statusCenter:{rankings:[{playerId:"A",career:base}]}});
 assert.equal(comparePlayers(index,"A","B").ability[0],base);
 const four=comparePlayers(index,"A","B","all",{type:"four"});
 assert.equal(four.ability[0].sampleGames,2);
 assert.ok(OVR_DIMENSIONS.every(([,key])=>Number.isFinite(four.ability[0].dimensionScores[key])));
 assert.equal(comparisonRow("独输率",[.2,.1],String,[],"lower").lead,-1);
 assert.equal(comparisonRow("积分",[-5,-20],String).lead,1);
 assert.equal(comparisonRow("空样本",[null,5],String).lead,0);
});
test("every certified pair has a valid scoped OVR and unchanged GOAT; duplicate trajectories not rendered",()=>{
 const index=preparePlayerComparison(CERTIFIED_SNAPSHOT);
 const ids=[...index.roster.keys()];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  const m=comparePlayers(index,ids[i],ids[j],"all",{includeTrajectory:false});
  assert.deepEqual(m.trajectory,[]);
  assert.ok(m.ability.every(a=>a.rating==null||(a.rating>=50&&a.rating<=99)));
  assert.equal(m.precise.games,0);
 }
 const source=readFileSync(new URL("../player-compare.js",import.meta.url),"utf8");
 assert.doesNotMatch(source,/生涯轨迹对比|function renderTrajectory|function renderAnalysis/);
 assert.match(source,/五维能力对比/);
 assert.match(source,/data-pc="precise"/);
 assert.match(source,/details class="pc-archive"/);
});

test("annual peak honor is not awarded for a draft or duplicate match in an active season",()=>{
 const draft={...data,matches:[g,{...g2,status:"draft"},g3]};
 const duplicate={...data,matches:[g,g2,g3,{...g2,matchId:"M4"}]};
 for(const source of [draft,duplicate]){
  const m=comparePlayers(preparePlayerComparison(source),"A","B");
  assert.deepEqual(m.honors.find(h=>h.honorId==="H002").seasons[0],[]);
 }
});
