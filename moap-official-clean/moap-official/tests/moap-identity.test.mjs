import test from "node:test";
import assert from "node:assert/strict";
import { canonicalizeMatchIds } from "../match-id.js";
import { calculateHonorSystem, rankMvpStarLeaderboard } from "../analytics-engine.js";

const players=[
  {playerId:"P1",name:"甲",joinSeason:"S1"},
  {playerId:"P2",name:"乙",joinSeason:"S1"}
];
const match=(id,round,a,b,extra={})=>({
  matchId:id,season:"S1",round,date:`2024-01-${String(round).padStart(2,"0")}`,
  matchType:"五人局",venue:"测试场地",
  results:[{playerId:"P1",player:"甲",score:a,isMvp:a>b,isAbsent:false},
    {playerId:"P2",player:"乙",score:b,isMvp:b>a,isAbsent:false}],...extra
});

test("canonical IDs preserve source joins without an old-prefix alias",()=>{
  const raw={matches:[{id:"LEGACY0042"}],results:[{match_id:"LEGACY0042"}],
    absences:[{match_id:"LEGACY0042"}],matchups:[{match_id:"LEGACY0042"}],
    segments:[{sourceMatchId:"LEGACY0042"}]};
  const data=canonicalizeMatchIds(raw);
  assert.equal(data.matches[0].id,"MOAP0042");
  assert.equal(data.results[0].match_id,"MOAP0042");
  assert.equal(data.absences[0].match_id,"MOAP0042");
  assert.equal(data.matchups[0].match_id,"MOAP0042");
  assert.equal(data.segments[0].sourceMatchId,"MOAP0042");
});

test("H002 ignores a higher regular-match score",()=>{
  const system=calculateHonorSystem(players,[match("MOAP0001",1,200,-200),
    match("MOAP0005",5,20,80)]);
  const award=system.board.find(row=>row.honorId==="H002");
  assert.deepEqual(award.winners,["乙"]);
  assert.equal(award.value,80);
  assert.equal(award.details.evidence[0].matchId,"MOAP0005");
});

test("H002 reads full-match results, not a higher first-half score",()=>{
  const peak=match("MOAP0005",5,20,50,{isSplitSession:true,
    segmentEvidence:[{key:"first_half",scores:[100,0]}]});
  const award=calculateHonorSystem(players,[peak]).board.find(row=>row.honorId==="H002");
  assert.deepEqual(award.winners,["乙"]);
  assert.equal(award.value,50);
});

test("H002 permits ties and never silently picks from multiple peak matches",()=>{
  const tied=calculateHonorSystem(players,[match("MOAP0005",5,40,40)]);
  assert.deepEqual(tied.board.find(row=>row.honorId==="H002").winners,["甲","乙"]);
  const multiple=calculateHonorSystem(players,[
    match("MOAP0005",5,40,20),match("MOAP0006",6,30,10,{isSplitSession:true})
  ]);
  assert.equal(multiple.board.find(row=>row.honorId==="H002").status,"DATA_ISSUE");
  assert.equal(multiple.board.find(row=>row.honorId==="H002").winners.length,0);
  assert.equal(multiple.issues[0].code,"MULTIPLE_PEAK_MATCHES");
});

test("H001 and H003 retain their independent criteria",()=>{
  const system=calculateHonorSystem(players,[match("MOAP0001",1,30,-30),
    match("MOAP0005",5,10,20)]);
  assert.deepEqual(system.board.find(row=>row.honorId==="H001").winners,["甲"]);
  assert.deepEqual(system.board.find(row=>row.honorId==="H003").winners,["甲"]);
});

test("H003 compares stars, MVP count, MVP points, then MVP rate; star tiers are descriptive only",()=>{
 const scoresA=[100,100,100,100],scoresB=[80,80,80,80,80];
 const entries=scores=>scores.map(score=>({score,isMvp:true}));
 const rows=(a,b,ga=a.length,gb=b.length)=>[{playerId:"P1",games:ga,entries:entries(a)},{playerId:"P2",games:gb,entries:entries(b)}];
 let rank=rankMvpStarLeaderboard(rows(scoresA,scoresB));
 assert.deepEqual(rank.map(r=>[r.playerId,r.mvpStars,r.mvps,r.rank]),[["P2",20,5,1],["P1",20,4,2]]);
 assert.equal(rank[1].fiveStarMvps,4);assert.equal(rank[0].fourPlusMvps,5);
 assert.equal(rankMvpStarLeaderboard(rows([100,49],[79,79]))[0].playerId,"P2");
 assert.equal(rankMvpStarLeaderboard(rows([100],[100],2,1))[0].playerId,"P2");
 assert.deepEqual(rankMvpStarLeaderboard(rows([100],[100])).map(r=>r.rank),[1,1]);
 const games=[...scoresA.map(score=>[score,-score]),...scoresB.map(score=>[-score,score])].map(([a,b],i)=>match("MOAP"+String(i+10).padStart(4,"0"),i+1,a,b));
 const award=calculateHonorSystem(players,games).board.find(r=>r.honorId==="H003");
 assert.deepEqual(award.winners,["乙"]);assert.equal(award.value,20);assert.equal(award.details.tiebreak.decidedBy,"mvps");
 assert.deepEqual(award.details.formula.map(x=>x.指标),["累计MVP星数","MVP总次数","MVP场次累计积分","MVP率"]);
 assert.equal(award.details.ranking.find(r=>r.playerId==="P1").metrics.fiveStar,4);
 const tied=calculateHonorSystem(players,[match("MOAP0010",1,100,-100),match("MOAP0011",2,-100,100)]).board.find(r=>r.honorId==="H003");
 assert.equal(tied.status,"PENDING_TIEBREAK");assert.deepEqual(tied.winners,[]);
});
