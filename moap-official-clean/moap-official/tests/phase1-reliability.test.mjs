import test from "node:test";
import assert from "node:assert/strict";
import { fetchAllRows,resolveEntryRole } from "../cloud-read.js";
import { validateMoapData } from "../data-validation.js";
import { RELEASE_VERSION } from "../release.js";
import { validateSplitSession } from "../official-match-normalization.js";
const fixture=Array.from({length:1627},(_,i)=>({id:i+1}));
function fake(rows,cap=1000,{duplicate=false,change=false,missing=false}={}){
 return {from:()=>({select:()=>({order:()=>({range:async(start,end)=>({data:missing&&start?[]:rows.slice(duplicate&&start?start-1:start,Math.min(end+1,start+cap)),count:rows.length+(change&&start?1:0),error:null})})})})};
}
test("pagination reads beyond default limit and honors smaller server cap",async()=>{assert.deepEqual(await fetchAllRows(fake(fixture,200),"matches"),fixture);assert.deepEqual(await fetchAllRows(fake([]),"matches"),[]);});
test("pagination rejects duplicate keys, count changes and early truncation",async()=>{for(const options of [{duplicate:true},{change:true},{missing:true}])await assert.rejects(fetchAllRows(fake(fixture,200,options),"matches"));});
test("permission never follows a successful anonymous read",async()=>{
 const client=(user,role)=>({auth:{getUser:async()=>({data:{user}})},rpc:async()=>({data:role})});
 assert.equal(await resolveEntryRole(client(null,true)),"readonly");
 assert.equal(await resolveEntryRole(client({is_anonymous:true},true)),"readonly");
 assert.equal(await resolveEntryRole(client({id:"u",user_metadata:{role:"admin"}},false)),"readonly");
 assert.equal(await resolveEntryRole(client({id:"u"},true)),"admin");
});
const players=[1,2,3,4,5].map(i=>({playerId:"P"+i}));
const match={matchId:"M1",season:"S1",round:1,date:"2026-01-01",matchType:"四人局",results:players.map((p,i)=>({...p,score:i===4?null:0,isAbsent:i===4,isMvp:i<4}))};
const matrix=players.slice(0,4).flatMap(p=>players.slice(0,4).filter(q=>p!==q).map(q=>({matchId:"M1",fromPlayerId:p.playerId,toPlayerId:q.playerId,points:0})));
const check=(m,rows,id)=>validateMoapData(players,[m],rows).checks.find(x=>x.id===id).result;
test("null, blank and nonnumeric active scores fail DV008",()=>{for(const score of [null,"","  ",NaN,Infinity,false])assert.equal(check({...match,results:match.results.map((r,i)=>i===0?{...r,score}:r)},[],"DV008"),"FAIL");assert.equal(check(match,matrix,"DV008"),"PASS");});
test("valid zero directions pass, missing or absent-player directions fail",()=>{assert.equal(validateMoapData(players,[match],matrix).isValid,true);assert.equal(check(match,matrix.slice(1),"DV012"),"FAIL");assert.equal(check(match,[...matrix,{matchId:"M1",fromPlayerId:"P5",toPlayerId:"P1",points:0}],"DV010"),"FAIL");assert.equal(check(match,[...matrix,{matchId:"M1",fromPlayerId:"P5",toPlayerId:"P1",points:0}],"DV012"),"FAIL");assert.equal(check(match,matrix.map((r,i)=>i===0?{...r,points:null}:r),"DV010"),"FAIL");});
test("release version is explicit",()=>assert.equal(RELEASE_VERSION,"5.0.9"));

test("permission endpoint outage leaves public browsing read-only",async()=>{assert.equal(await resolveEntryRole({auth:{getUser:async()=>{throw Error("offline")}}}),"readonly");});
test("split source refuses missing active score or empty directional cells",()=>{
 const config={firstHalfId:"MOAP0001",secondHalfId:"MOAP0002",expectedSeason:"S1",expectedDate:"2026-01-01",matrixEvidence:"required"};
 const ids=[config.firstHalfId,config.secondHalfId],matches=ids.map(id=>({id,match_date:config.expectedDate,season_id:"S1",match_type:"四人局"})),roster=["A","B","C","D"];
 const scores=[30,10,-10,-30],results=ids.flatMap(match_id=>roster.map((player_id,i)=>({match_id,player_id,score:scores[i],is_absent:false})));
 const matchups=ids.flatMap(match_id=>roster.flatMap((from_player_id,i)=>roster.filter(to=>to!==from_player_id).map(to_player_id=>({match_id,from_player_id,to_player_id,points:scores[i]/3}))));
 // Integer rows with known zero cells and exact row totals.
 for(const id of ids)for(let i=0;i<roster.length;i++){const row=matchups.filter(x=>x.match_id===id&&x.from_player_id===roster[i]);row.forEach((x,j)=>x.points=j===0?scores[i]:0);}
 const byId=new Map(matches.map(m=>[m.id,m])),db={matches,results,matchups};
 assert.equal(validateSplitSession(config,db,byId).valid,true);
 assert.equal(validateSplitSession(config,{...db,results:results.map((r,i)=>i===0?{...r,score:null}:r)},byId).valid,false);
 const zero=matchups.findIndex(x=>x.points===0);
 assert.equal(validateSplitSession(config,{...db,matchups:matchups.map((r,i)=>i===zero?{...r,points:null}:r)},byId).valid,false);
});
