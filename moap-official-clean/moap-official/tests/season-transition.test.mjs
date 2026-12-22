import test from "node:test";
import assert from "node:assert/strict";
import { calculateHonorSystem } from "../analytics-engine.js";
import { buildProductionGoat } from "../goat-production.js";
import { buildMonthlyBrief } from "../monthly-brief.js";
import { buildSeasonRace } from "../season-race.js";
import { beijingDate, entrySeasonId, settleSeasonHonors } from "../season-status.js";
import { matchesArchiveQuery } from "../experience-runtime.js";
import { correctSourceData } from "../source-data-corrections.js";
import { normalizeOfficialMatchArchive } from "../official-match-normalization.js";

const players = Array.from({length:5}, (_,i) => {
  const playerId = "P00"+(i+1);
  return {playerId,name:playerId,joinSeason:"S1"};
});
const first = {
  matchId:"MOAP0083",season:"S4",round:1,date:"2027-01-03",status:"official",matchType:"五人局",
  results:players.map(({playerId,name},i) => ({playerId,player:name,score:i===4?60:-15,isAbsent:false,isMvp:i===4}))
};
const next = {...first,matchId:"MOAP0084",round:2,date:"2027-02-01"};
const active = [{id:"S4",status:"active"}], closed = [{id:"S4",status:"closed"}];
const honors = (matches, seasons=active, archive=matches) =>
  settleSeasonHonors(calculateHonorSystem(players,matches),seasons,matches,archive);
const leader = (matches,seasons,archive=matches) =>
  buildProductionGoat(players,matches,{}, {}, [],seasons,archive).rows.find(r => r.playerId==="P005");

test("S4 first match shows the leaders but does not award two titles or add 8 GOAT points",()=>{
  for (const seasons of [active, [{id:"S4",status:"unknown"}], []]) {
    const system = honors([first],seasons);
    assert.deepEqual(system.honors.P005,[]);
    const race = buildSeasonRace({players,matches:[first],seasons,honorBoard:system.board},"S4");
    for (const row of race.honors.filter(h=>h.honorId!=="H002")) {
      assert.equal(row.status,"实时暂列");
      assert.deepEqual(row.leaders,["P005"]);
    }
    assert.equal(leader([first],seasons).honorRaw.score,0);
  }
  const settled = leader([first],closed).honorRaw;
  assert.equal(settled.officialHonorCount,2);
  assert.equal(settled.score,8);
  assert.deepEqual(honors([first],closed).honors.P005.map(h=>h.honorId),["H001","H003"]);
});

test("the sole complete official peak match settles independently of the regular season",()=>{
  const peak = {...first,isSplitSession:true};
  assert.deepEqual(honors([peak]).honors.P005.map(h=>h.honorId),["H002"]);
  assert.deepEqual(honors([peak,{...next,isSplitSession:true}]).honors.P005,[]);
  for (const invalid of [{...peak,status:"draft"},{...peak,status:"void"},
      {...peak,results:peak.results.slice(1)}, {...peak,results:[peak.results[4]]}]) {
    assert.deepEqual(honors([invalid]).honors.P005,[]);
  }
});

test("a closed season cannot retroactively award honors before its last match in a monthly report",()=>{
  const all = [first,next];
  assert.deepEqual(honors([first],closed,all).honors.P005,[]);
  const january = buildMonthlyBrief(players,all,{},"2027-01",[],closed).goatRows.find(r=>r.playerId==="P005");
  const february = buildMonthlyBrief(players,all,{},"2027-02",[],closed).goatRows.find(r=>r.playerId==="P005");
  assert.equal(january.endIndex,leader([first],active).goatIndex);
  assert.equal(february.startIndex,january.endIndex);
  assert.equal(february.endIndex,leader(all,closed).goatIndex);
  assert.equal(leader([first],closed,all).honorRaw.score,0);
});

test("entry uses Beijing dates, retains only open seasons and disables entry if none is open",()=>{
  const seasons = [{id:"S3",status:"closed"},...active,{id:"S5",status:"unknown"}];
  assert.equal(entrySeasonId(seasons,"S3"),"S4");
  assert.equal(entrySeasonId(seasons),"S4");
  assert.equal(entrySeasonId(closed,"S4"),"");
  assert.equal(beijingDate(new Date("2026-12-31T15:59:59Z")),"2026-12-31");
  assert.equal(beijingDate(new Date("2026-12-31T16:00:00Z")),"2027-01-01");
});

test("a source round occupied by a historical correction is not reused for the first displayed S4 game",()=>{
  const raw = [{id:"MOAP0076",season_id:"S4",round:1,match_date:"2026-10-12"}];
  const normalize = matches => normalizeOfficialMatchArchive(correctSourceData({matches}),{sourceMatches:matches});
  const {db,rawSourceContext} = normalize(raw);
  assert.equal(db.matches[0].season_id,"S3");
  assert.equal(rawSourceContext.nextSourceRoundBySeason.S4,2);
  const replay = normalize([...raw,{id:"MOAP0085",season_id:"S4",round:2,match_date:first.date}]);
  assert.equal(replay.db.matches[1].round,1);
  assert.equal(replay.rawSourceContext.nextSourceRoundBySeason.S4,3);
  assert.equal(raw[0].season_id,"S4");
});

test("search distinguishes all 82 global match numbers from season rounds, dates and keywords",()=>{
  const ledger = Array.from({length:82},(_,i)=>({
    matchId:"MOAP"+String(i+1).padStart(4,"0"),season:i<47?"S2":"S3",
    round:i<47?i+1:i-46,date:"2026-07-30",venue:"测试茶铺"
  }));
  const search = q=>ledger.filter(m=>matchesArchiveQuery(m,q,null,"四人场"));
  for (const [index,match] of ledger.entries()) {
    for (const query of ["第"+(index+1)+"场",String(index+1),match.matchId.toLowerCase()])
      assert.deepEqual(search(query),[match],query);
  }
  assert.deepEqual(search("S3 第18场"),[ledger[64]]);
  assert.deepEqual(search("第83场"),[]);
  for (const q of ["2026","07-30","茶铺","四人场"]) assert.equal(search(q).length,82);
});
