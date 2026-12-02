import test from "node:test";
import assert from "node:assert/strict";
import {fetchAllRows} from "../cloud-pagination.js";
import {validateMoapData} from "../data-validation.js";
const mock=(rows,cap=500,override)=>({from(){return {select(){return this},order(){return this},async range(start,end){return override?.(start,end)??{data:rows.slice(start,Math.min(end+1,start+cap)),count:rows.length,error:null}}}}});
test("pagination reads over 1000 rows despite a smaller server cap",async()=>{
  const rows=Array.from({length:1203},(_,id)=>({id}));
  assert.deepEqual(await fetchAllRows(mock(rows,125),"test",["id"]),rows);
});
test("pagination handles empty tables",async()=>assert.deepEqual(await fetchAllRows(mock([]),"test",["id"]),[]));
test("pagination refuses changing counts and duplicate keys",async()=>{
  await assert.rejects(fetchAllRows(mock([],1,(start)=>({data:[{id:start}],count:start?3:2})),"test",["id"]),/count changed/);
  await assert.rejects(fetchAllRows(mock([],1,()=>({data:[{id:1}],count:2})),"test",["id"]),/duplicate/);
});
test("pagination refuses premature empty response",async()=>await assert.rejects(fetchAllRows(mock([],1,()=>({data:[],count:2})),"test",["id"]),/incomplete/));
const players=["A","B","C","D","E"].map(playerId=>({playerId}));
const match={matchId:"M1",season:"S1",round:1,date:"2026-12-02",matchType:"四人局",results:players.map(({playerId},i)=>({playerId,isAbsent:i===4,score:i===4?null:0,isMvp:i!==4}))};
const cells=players.slice(0,4).flatMap(a=>players.slice(0,4).filter(b=>a!==b).map(b=>({matchId:"M1",fromPlayerId:a.playerId,toPlayerId:b.playerId,points:0})));
const check=(matches,rows,id)=>validateMoapData(players,matches,rows).checks.find(c=>c.id===id).result;
test("DV008 rejects null, undefined, empty, whitespace and boolean but accepts zero",()=>{
  for(const score of [null,undefined,"","  ",false,NaN,Infinity]){
    const bad={...match,results:match.results.map((r,i)=>i===0?{...r,score}:r)};
    assert.equal(check([bad],cells,"DV008"),"FAIL");
  }
  assert.equal(check([match],cells,"DV008"),"PASS");
  assert.equal(check([match],cells,"DV012"),"PASS");
});
test("extra absent-player direction cells fail even when all twelve active cells exist",()=>{
  const bad=[...cells,{matchId:"M1",fromPlayerId:"E",toPlayerId:"A",points:0}];
  assert.equal(check([match],bad,"DV010"),"FAIL");
  assert.equal(check([match],bad,"DV012"),"FAIL");
});
test("missing or blank points cannot masquerade as explicit zero",()=>{
  assert.equal(check([match],cells.map((r,i)=>i? r:{...r,points:null}),"DV010"),"FAIL");
});
