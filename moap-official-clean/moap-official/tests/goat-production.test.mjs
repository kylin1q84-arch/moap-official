import test from "node:test";
import assert from "node:assert/strict";
import { buildProductionGoat, normalizeGoatSnapshot } from "../goat-production.js";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
test("production adapter normalizes the old snapshot, preserves five components and provides UI fields",()=>{
 const matches=normalizeGoatSnapshot(CERTIFIED_SNAPSHOT.matches);
 assert.equal(matches.length,64);
 assert.equal(matches.filter(m=>m.isSplitSession).length,1);
 const result=buildProductionGoat(CERTIFIED_SNAPSHOT.players,matches);
 assert.equal(result.rows.length,5);
 for(const row of result.rows){
   assert.deepEqual(Object.keys(row.breakdown),["performance","mvp","honors","records","stability"]);
   assert.ok(row.evaluation.label);
   assert.equal(row.indexChange,0);
 }
 const next=buildProductionGoat(CERTIFIED_SNAPSHOT.players,matches,{}, {},result.rows);
 assert.ok(next.rows.every(r=>r.indexChange===0&&r.movement===0));
});
test("nonofficial matches cannot affect production score or rank",()=>{
 const matches=normalizeGoatSnapshot(CERTIFIED_SNAPSHOT.matches);
 const baseline=buildProductionGoat(CERTIFIED_SNAPSHOT.players,matches).rows;
 const altered=buildProductionGoat(CERTIFIED_SNAPSHOT.players,[...matches,{...matches.at(-1),matchId:"DRAFT",status:"draft"}]).rows;
 assert.deepEqual(altered.map(r=>[r.playerId,r.goatIndex,r.rank]),baseline.map(r=>[r.playerId,r.goatIndex,r.rank]));
});
