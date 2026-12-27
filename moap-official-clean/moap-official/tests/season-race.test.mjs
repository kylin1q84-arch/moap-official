import assert from "node:assert/strict";
import test from "node:test";
import { CERTIFIED_SNAPSHOT } from "../certified-data.js";
import { aggregateMvpStars, calculateHonorSystem, getMvpStarLevel, calculateOvr, buildSeasonRatings, buildCurrentSeasonRatings, buildMoapStatusCenter } from "../analytics-engine.js";
import { buildDataLeaderboard, buildUnifiedDataLeaderboard, buildGroupedDataLeaderboard, RECORD_RANKING_GROUPS, recordRankingSort, scoredSeasonIds } from "../records-engine.js";
import { buildSeasonRace, seasonChoices, startedRaceSeasons, currentCompetitionSeason, seasonHonorSummaryHtml } from "../season-race.js";
import { honorTrophyHtml } from "../honor-trophy.js";

const players = [
  { playerId: "A", name: "甲", joinSeason: "S1" },
  { playerId: "B", name: "乙", joinSeason: "S1" },
  { playerId: "C", name: "丙", joinSeason: "S2" },
  { playerId: "D", name: "丁", joinSeason: "S1" },
  { playerId: "E", name: "戊", joinSeason: "S1" },
];
const score = (playerId, score, options = {}) => ({ playerId, score, isAbsent: false, isMvp: false, ...options });
const game = (matchId, season, date, round, results, options = {}) => ({
  matchId, season, date, round, matchType: "五人局", results, ...options,
});
const matches = [
  game("M03", "S1", "2025-01-04", 2, [score("A", -5), score("B", 5), score("D", 0)]),
  game("M02", "S1", "2025-01-02", 1, [score("A", 10), score("B", -10), score("E", 99, { isAbsent: true })]),
  game("M01", "S1", "2025-01-02", 1, [score("A", 0), score("B", 0), score("D", null, { isMvp: true })]),
  game("M04", "S1", "2025-01-07", 3, [score("A", null), score("B", -50, { isAbsent: true })]),
  game("M05", "S2", "2026-01-02", 1, [score("A", 100, { isMvp: true }), score("B", 80, { isMvp: true })]),
  game("M06", "S2", "2026-01-05", 2, [score("A", -10), score("B", 20, { isMvp: true }), score("C", -10)]),
  game("M07", "S2", "2026-01-06", 3, [score("B", 20), score("C", 20)], { isSplitSession: true }),
  game("M08", "S3", "2027-01-02", 1, [score("A", null), score("B", 50, { isAbsent: true })]),
];
const seasons = [{ id: "S4", status: "draft" }, { id: "S1", status: "closed" }, { id: "S2", status: "active" }];
const honorBoard = calculateHonorSystem(players, matches).board;
const input = { players, matches, seasons, honorBoard };
const standing = rows => rows.map(row => [row.playerId, row.rank, row.total]);

test("season choices merge archive and declared seasons without hard-coded IDs", () => {
  assert.deepEqual(seasonChoices(input).map(s => s.id), ["S1", "S2", "S3", "S4"]);
  assert.equal(seasonChoices(input)[1].status, "active");
});

test("public season filters exclude empty seasons and reveal them after the first valid score", () => {
  const future = { ...input, seasons: seasons.map(season => season.id === "S4" ? { ...season, status: "active" } : season) };
  assert.deepEqual(scoredSeasonIds(future.matches), ["S1", "S2"]);
  assert.deepEqual(startedRaceSeasons(future).map(season => season.id), ["S1", "S2"]);
  const firstGame = game("future", "S4", "2027-01-04", 1, [score("A", 0)]);
  const started = { ...future, matches: [...matches, firstGame] };
  assert.deepEqual(scoredSeasonIds(started.matches), ["S1", "S2", "S4"]);
  assert.deepEqual(startedRaceSeasons(started).at(-1), { id: "S4", status: "active" });
  assert.deepEqual(startedRaceSeasons({ seasons: future.seasons }), []);
});

test("scope excludes unplayed, absent, and null scores and includes zero", () => {
  const s1 = buildSeasonRace(input, "S1"), s2 = buildSeasonRace(input, "S2");
  assert.equal(s1.completed, 3);
  assert.equal(s1.participants, 3);
  assert.deepEqual(standing(s1.boards.seasonTotal), [["A", 1, 5], ["D", 2, 0], ["B", 3, -5]]);
  assert.deepEqual(s1.boards.nonNegativeRate.map(row => [row.playerId, row.positive.count, row.games, row.positive.rate]),
    [["D", 1, 1, 1], ["A", 2, 3, 2 / 3], ["B", 2, 3, 2 / 3]]);
  assert.deepEqual(s1.boards.average.map(row => [row.playerId, row.average]), [["A", 5 / 3], ["D", 0], ["B", -5 / 3]]);
  assert.equal(s2.participants, 3);
  assert.equal(s2.boards.seasonTotal.find(row => row.playerId === "C").total, 10);
});

test("same-round games are combined once and late entrants start at their first valid game", () => {
  const { history, boards } = buildSeasonRace(input, "S1");
  assert.deepEqual(history.map(frame => [frame.round, frame.matchIds]), [[1, ["M01", "M02"]], [2, ["M03"]]]);
  assert.deepEqual(standing(history[0].rows), [["A", 1, 10], ["B", 2, -10]]);
  assert.deepEqual(standing(history[1].rows), standing(boards.seasonTotal));
  assert.deepEqual(boards.seasonTotal.map(r => [r.playerId, r.previousRank, r.gap]), [["A", 1, null], ["D", null, 5], ["B", 2, 5]]);
});

test("rank history and cumulative leaderboard share tied ranks and leave rank gaps", () => {
  const final = game("tie", "S1", "2025-02-01", 4, [score("A", -5), score("B", -1)]);
  const result = buildSeasonRace({ ...input, matches: [...matches, final] }, "S1");
  assert.deepEqual(standing(result.boards.seasonTotal), [["A", 1, 0], ["D", 1, 0], ["B", 3, -6]]);
  assert.deepEqual(standing(result.history.at(-1).rows), standing(result.boards.seasonTotal));
  assert.deepEqual(result.boards.average.map(row => [row.playerId, row.rank]), [["A", 1], ["D", 1], ["B", 3]]);
});

test("MVP stars and same-star resolution come directly from the official H003 ranking", () => {
  assert.deepEqual([49,50,64,65,79,80,99,100].map(getMvpStarLevel), [1,2,2,3,3,4,4,5]);
  const result = buildSeasonRace(input, "S2");
  const mvp = honorBoard.find(row => row.scope === "S2" && row.honorId === "H003");
  const expected = mvp.details.ranking.map(row => ({ playerId: row.playerId, player: row.player, rank: row.rank, ...row.metrics }));
  assert.deepEqual(result.boards.mvpStars, expected);
  assert.deepEqual(expected.map(row => [row.playerId, row.rank, row.totalStars]), [["B", 1, 5], ["A", 2, 5]]);
  const entries = result.boards.seasonTotal.find(row => row.playerId === "B").entries;
  assert.equal(aggregateMvpStars(entries).totalStars, expected[0].totalStars);
  assert.match(result.honors[2].gapText, /MVP总次数/);
});

test("three awards preserve source rank, status, and leaders across open and closed seasons", () => {
  for (const id of ["S1", "S2"]) {
    const result = buildSeasonRace(input, id);
    assert.deepEqual(result.honors.map(row => row.honorId), ["H001", "H002", "H003"]);
    for (const item of result.honors) {
      const source = honorBoard.find(row => row.scope === id && row.honorId === item.honorId);
      assert.deepEqual(item.ranking, source.details.ranking);
      assert.deepEqual(item.leaders, source.winners);
      if (source.winners.length) assert.equal(item.status, id === "S1" || item.honorId === "H002" ? "正式获奖" : "实时暂列");
      assert.equal(item.rule, source.details.rule);
    }
  }
  const peak = buildSeasonRace(input, "S2").honors[1];
  assert.deepEqual(peak.leaders, ["乙", "丙"]);
  assert.deepEqual(peak.ranking.map(row => row.rank), [1, 1]);
});

test("missing peak and empty seasons distinguish waiting from an unawarded closed season", () => {
  const closed = buildSeasonRace(input, "S1").honors[1];
  assert.equal(closed.status, "本赛季不颁发");
  const open = { ...input, seasons: seasons.map(season => season.id === "S1" ? { ...season, status: "active" } : season) };
  assert.equal(buildSeasonRace(open, "S1").honors[1].status, "等待比赛");
  for (const id of ["S3", "S4"]) {
    const empty = buildSeasonRace(input, id);
    assert.equal(empty.completed, 0);
    assert.equal(empty.participants, 0);
    assert.deepEqual(empty.history, []);
    assert.ok(Object.values(empty.boards).every(rows => !rows.length));
    assert.ok(empty.honors.every(row => row.status === "等待比赛"));
  }
});

test("true deadlock stays pending and never becomes a formal winner", () => {
  const games = [game("tie", "S2", "2026-01-02", 1, [score("A", 80, { isMvp: true }), score("B", 80, { isMvp: true })])];
  const { board } = calculateHonorSystem(players, games);
  const result = buildSeasonRace({ players, matches: games, seasons: [{ id: "S2", status: "closed" }], honorBoard: board }, "S2");
  assert.deepEqual(result.boards.mvpStars.map(row => row.rank), [1, 1]);
  assert.equal(result.honors[2].status, "待定");
  assert.deepEqual(board.find(row => row.honorId === "H003").winners, []);
});

test("all five certified players keep existing per-season points, games, rates and official results", () => {
  const { players, matches } = CERTIFIED_SNAPSHOT;
  const computed = calculateHonorSystem(players, matches);
  const original = JSON.stringify({ players, matches, board: computed.board });
  for (const season of computed.seasons) {
    const model = buildSeasonRace({ players, matches, honorBoard: computed.board }, season);
    const legacy = buildDataLeaderboard(players, matches, { season, metric: "points" });
    assert.equal(model.participants, legacy.length);
    for (const row of legacy) {
      const actual = model.boards.seasonTotal.find(item => item.playerId === row.playerId);
      assert.deepEqual([actual.total, actual.games, actual.average, actual.positive], [row.total, row.games, row.average, row.positive]);
    }
    assert.deepEqual(standing(model.history.at(-1).rows), standing(model.boards.seasonTotal));
    for (const item of model.honors) {
      const source = computed.board.find(row => row.scope === season && row.honorId === item.honorId);
      assert.deepEqual(item.ranking, source.details.ranking);
      assert.deepEqual(item.leaders, source.winners.length ? source.winners : source.status === "PENDING_TIEBREAK"
        ? source.details.ranking.filter(row => row.rank === 1).map(row => row.player) : []);
    }
  }
  assert.equal(JSON.stringify({ players, matches, board: computed.board }), original);
});

test("unified record rankings preserve the four former season boards including tie rules and round gaps",()=>{
  for(const season of ["S1","S2"]){
    const model=buildSeasonRace(input,season);
    for(const metric of ["points","average","mvpStars","nonNegativeRate"]){
      const rows=buildUnifiedDataLeaderboard(players,matches,{season,metric});
      const previous=model.boards[metric==="points"?"seasonTotal":metric];
      const key=metric==="mvpStars"?"totalStars":metric==="average"?"average":"total";
      assert.deepEqual(rows.map(r=>[r.playerId,r.rank,r[key]]),previous.map(r=>[r.playerId,r.rank,r[key]]));
      if(metric==="points")assert.deepEqual(rows.map(r=>[r.gap,r.previousRank]),previous.map(r=>[r.gap,r.previousRank]));
    }
  }
});
test("cross-season and type-filtered MVP stars honor the official same-star rule without changing awards",()=>{
  const snapshot=JSON.stringify(honorBoard);
  const all=buildUnifiedDataLeaderboard(players,matches,{metric:"mvpStars"});
  assert.deepEqual(all.map(r=>[r.playerId,r.rank,r.totalStars]),[["B",1,5],["A",2,5]]);
  const mixed=[...matches,game("FOUR","S2","2026-02-01",4,[score("C",100,{isMvp:true})],{matchType:"四人局"})];
  const filtered=buildUnifiedDataLeaderboard(players,mixed,{season:"S2",type:"four",metric:"mvpStars"});
  assert.deepEqual(filtered.map(r=>[r.playerId,r.rank,r.totalStars]),[["C",1,5]]);
  assert.deepEqual(buildUnifiedDataLeaderboard(players,mixed,{season:"S1",type:"four",metric:"mvpStars"}),[]);
  assert.equal(JSON.stringify(honorBoard),snapshot);
});
test("unplayed trailing round cannot alter previous-round rank, and all-season total omits round comparison",()=>{
  const baseline=buildUnifiedDataLeaderboard(players,matches,{season:"S1",metric:"points"});
  const clean=buildUnifiedDataLeaderboard(players,matches.filter(m=>m.matchId!=="M04"),{season:"S1",metric:"points"});
  assert.deepEqual(baseline,clean);
  assert.ok(buildUnifiedDataLeaderboard(players,matches,{metric:"points"}).every(r=>r.hasRoundComparison===false&&r.previousRank===null));
});
test("old data-type rankings remain unchanged",()=>{
  for(const metric of ["mvp","positive","negative","soloWin","soloLoss","explosion","explosionTier"]){
    assert.deepEqual(buildUnifiedDataLeaderboard(players,matches,{season:"S2",metric}),buildDataLeaderboard(players,matches,{season:"S2",metric}));
  }
});

test("seven categories with fifteen valid sort choices share the same fields",()=>{
 assert.equal(Object.keys(RECORD_RANKING_GROUPS).length,7);
 assert.equal(Object.values(RECORD_RANKING_GROUPS).flat().length,15);
 assert.equal(recordRankingSort("mvp","average"),"stars");
 assert.equal(recordRankingSort("points","stars"),"total");
 for(const [group,options] of Object.entries(RECORD_RANKING_GROUPS)){
   const rows=options.map(([sort])=>buildGroupedDataLeaderboard(players,matches,{group,sort}));
   const snapshot=rs=>rs.map(({rank,...row})=>row).sort((a,b)=>a.playerId.localeCompare(b.playerId));
   for(const rs of rows)assert.deepEqual(snapshot(rs),snapshot(rows[0]));
 }
});
test("existing ranking orders and H003 ties are preserved in grouped queries",()=>{
 for(const season of ["all","S1","S2"]){
   const cases=[["points","total","points"],["points","average","average"],["mvp","stars","mvpStars"],["mvp","count","mvp"],["positive","rate","nonNegativeRate"],["positive","count","positive"],["negative","count","negative"],["soloWin","count","soloWin"],["soloLoss","count","soloLoss"],["explosion","count","explosionTier"]];
   for(const [group,sort,metric] of cases){
     const grouped=buildGroupedDataLeaderboard(players,matches,{season,group,sort}).filter(r=>r.rank!=null);
     const legacy=buildUnifiedDataLeaderboard(players,matches,{season,metric});
     assert.deepEqual(grouped.map(r=>[r.playerId,r.rank]),legacy.map(r=>[r.playerId,r.rank]));
   }
 }
});
test("rate modes use valid played games and preserve all underlying statistics",()=>{
 for(const group of ["mvp","positive","negative","soloWin","soloLoss","explosion"]){
   const rows=buildGroupedDataLeaderboard(players,matches,{group,sort:"rate"});
   for(let i=0;i<rows.length;i++){
     const r=rows[i];assert.equal(r[group].rate,r[group].count/r.games);
     if(i)assert.ok(rows[i-1][group].rate>=r[group].rate);
   }
 }
 const stars=buildGroupedDataLeaderboard(players,matches,{group:"mvp",sort:"stars"});
 assert.ok(stars.every(r=>r.totalStars===r.oneStar+2*r.twoStar+3*r.threeStar+4*r.fourStar+5*r.fiveStar));
 assert.ok(stars.filter(r=>r.mvp.count===0).every(r=>r.rank===null&&r.totalStars===0));
 const explosion=buildGroupedDataLeaderboard(players,matches,{group:"explosion",sort:"rate"});
 assert.ok(explosion.every(r=>Object.values(r.explosionBins).reduce((a,b)=>a+b,0)===r.explosion.count));
});

test("OVR same scope and fixed five dimensions independent of roster and honors",()=>{
 const data=CERTIFIED_SNAPSHOT,{players,matches}=data, honors=calculateHonorSystem(players,matches).honors;
 const status=buildMoapStatusCenter(players,matches,honors),without=buildMoapStatusCenter(players,matches,{});
 for(const r of status.rankings){
   const c=r.career,other=without.rankings.find(x=>x.playerId===r.playerId);
   assert.equal(c.overallRating,other.career.overallRating);
   assert.deepEqual(c.dimensionScores,other.career.dimensionScores);
   const latest=c.seasonHistory.find(s=>s.season===status.currentSeasonRating.season);
   assert.equal(latest?.rating,r.seasonPerformance?.rating);
   assert.deepEqual(latest?.dimensionScores,r.seasonPerformance?.dimensionScores);
   assert.ok(c.overallRating>=50&&c.overallRating<=99);
 }
 const all=buildCurrentSeasonRatings(players,matches), single=buildCurrentSeasonRatings([players[0]],matches);
 assert.equal(single.rows[0].rating,all.rows.find(r=>r.playerId===players[0].playerId).rating);
});
test("OVR equal per-game performances have equal mature ratings, no counting reward",()=>{
 const entries=Array.from({length:10},(_,i)=>({score:i%2===0?60:-30,isMvp:i%2===0,matchType:"五人局"}));
 const a=calculateOvr(entries),b=calculateOvr([...entries,...entries]);
 assert.equal(a.rating,b.rating);assert.deepEqual(a.dimensionScores,b.dimensionScores);
 const provisional=calculateOvr(entries.slice(0,2));assert.equal(provisional.provisional,true);
 assert.ok(Math.abs(provisional.rating-75)<Math.abs(a.rating-75));
 assert.equal(calculateOvr([]).rating,null);
 assert.equal(calculateOvr([{score:null},{score:99,isAbsent:true}]).rating,null);
});
test("OVR opportunity and star quality, crash and positive volatility are evaluated as designed",()=>{
 const base=Array.from({length:10},(_,i)=>({score:i===0?60:0,isMvp:i===0,matchType:"五人局"}));
 const four=base.map(e=>({...e,matchType:"四人局"}));
 assert.ok(calculateOvr(base).mvpEfficiency>calculateOvr(four).mvpEfficiency);
 const star=base.map((e,i)=>({...e,score:i===0?100:e.score}));
 assert.ok(calculateOvr(star).dimensionScores.mvpImpact>calculateOvr(base).dimensionScores.mvpImpact);
 assert.equal(calculateOvr(star).dimensionScores.stability,calculateOvr(base).dimensionScores.stability);
 const crash=base.map((e,i)=>({...e,score:i===1?-50:e.score}));
 assert.ok(calculateOvr(crash).dimensionScores.stability<calculateOvr(base).dimensionScores.stability);
});
test("season OVR excludes empty future seasons and does not change archived ratings",()=>{
 const prior=buildSeasonRatings(players,matches,"S1");
 const more=[...matches,game("later","S9","2030-01-01",1,[score("A",null)])];
 assert.deepEqual(buildSeasonRatings(players,more,"S1"),prior);
 assert.equal(buildCurrentSeasonRatings(players,more).season,"S2");
});

test("dashboard selects an active scored season, not a future empty season",()=>{
 assert.equal(currentCompetitionSeason(input).id,"S2");
 const closed={...input,seasons:seasons.map(s=>({...s,status:"closed"}))};
 assert.equal(currentCompetitionSeason(closed).id,"S2");
 assert.equal(currentCompetitionSeason({players:[],matches:[],seasons}),null);
 const html=seasonHonorSummaryHtml(buildSeasonRace(input,"S2"));
 assert.equal((html.match(/class="season-honor-card"/g)||[]).length,3);
 assert.match(html,/实时暂列/);
 assert.match(html,/评选规则与前三名/);
});


test("the season board shares the archive trophies and only animates confirmed awards",()=>{
 const live=buildSeasonRace(input,"S2");
 const board=seasonHonorSummaryHtml(live);
 const peak=live.honors.find(h=>h.honorId==="H002");
 assert.equal(peak.leaders.length,2);
 assert.equal(board.match(/data-trophy=/g).length,3);
 assert.equal(board.match(/data-motion=/g).length,1);
 for(const id of ["H001","H002","H003"]){
   assert.ok(board.includes(honorTrophyHtml(id,id==="H002")));
 }
 const final=buildSeasonRace({...input,seasons:[{id:"S2",status:"closed"}]},"S2");
 const settled=seasonHonorSummaryHtml(final);
 assert.equal(settled.match(/data-motion=/g).length,3);
 assert.equal(settled.match(/<details class="race-rules">/g).length,3);
 assert.match(settled,/data-season-honor-player="B"/);
 assert.doesNotMatch(settled,/is-unearned|autoplay/);
 for(const tone of ["pending","waiting","closed"]){
   peak.tone=tone;
   const html=seasonHonorSummaryHtml(live);
   assert.equal(html.match(/is-unearned/g).length,3);
   assert.doesNotMatch(html,/<video|data-motion=/);
 }
 assert.equal(honorTrophyHtml("H004"),"");
 assert.doesNotMatch(seasonHonorSummaryHtml(null),/data-trophy=/);
});

test("annual peak award is final while other seasonal honors remain live; regular matches never change it",()=>{
 const current=buildSeasonRace(input,"S2");
 const peak=current.honors.find(r=>r.honorId==="H002");
 assert.equal(peak.status,"正式获奖");
 assert.equal(peak.tone,"official");
 assert.deepEqual(peak.leaders,["乙","丙"]);
 assert.match(peak.note,/M07/);
 assert.match(seasonHonorSummaryHtml(current),/最终|比赛结果与评选规则/);
 assert.equal(current.honors[0].tone,"live");
 assert.equal(current.honors[2].tone,"live");
 const extra=[...matches,game("later","S2","2026-01-20",4,[score("A",100,{isMvp:true}),score("B",-50),score("C",-50)])];
 const after=buildSeasonRace({...input,matches:extra,honorBoard:calculateHonorSystem(players,extra).board},"S2").honors[1];
 assert.deepEqual(after.leaders,peak.leaders);
 assert.equal(after.status,"正式获奖");
 const draft=matches.map(m=>m.matchId==="M07"?{...m,status:"draft"}:m);
 const pending=buildSeasonRace({...input,matches:draft,honorBoard:calculateHonorSystem(players,draft).board},"S2").honors[1];
 assert.notEqual(pending.tone,"official");
 assert.deepEqual(pending.leaders,[]);
 const multiple=[...matches,game("extraPeak","S2","2026-02-01",6,[score("A",40),score("B",-40)],{isSplitSession:true})];
 const conflict=buildSeasonRace({...input,matches:multiple,honorBoard:calculateHonorSystem(players,multiple).board},"S2").honors[1];
 assert.equal(conflict.tone,"pending");
 assert.deepEqual(conflict.leaders,[]);
});

test("honor name effects are reserved for confirmed winners, including a shared peak title",()=>{
 const model=buildSeasonRace(input,"S2");
 const names=()=>[...seasonHonorSummaryHtml(model).matchAll(/data-name-shine="([^"]+)">([^<]+)</g)].map(m=>m.slice(1));
 assert.deepEqual(names(),[["H002","乙"],["H002","丙"]]);
 model.honors[1].tone="pending";
 assert.deepEqual(names(),[]);
 model.honors=model.honors.reverse().map(h=>({...h,tone:"official",leaders:["<甲>"]}));
 assert.deepEqual(names(),[["H003","&lt;甲&gt;"],["H002","&lt;甲&gt;"],["H001","&lt;甲&gt;"]]);
 model.honors[0].leaders=[];
 model.honors[1].leaders=["—"];
 model.honors[2].tone="waiting";
 assert.deepEqual(names(),[]);
});

test("only confirmed honor names get matching lettering, including both winners of a shared peak title",()=>{
 const ids={A:"P001",B:"P002",C:"P004",D:"P003",E:"P005"};
 const roster=players.map(p=>({...p,playerId:ids[p.playerId],name:CERTIFIED_SNAPSHOT.players.find(real=>real.playerId===ids[p.playerId]).name}));
 const games=matches.map(m=>({...m,results:m.results.map(r=>({...r,playerId:ids[r.playerId]}))}));
 const data={players:roster,matches:games,seasons,honorBoard:calculateHonorSystem(roster,games).board};
 const ink=model=>[...seasonHonorSummaryHtml(model).matchAll(/data-player-ink="([^"]+)" data-name-shine="([^"]+)">([^<]+)</g)].map(m=>m.slice(1));
 const live=buildSeasonRace(data,"S2");
 assert.deepEqual([...seasonHonorSummaryHtml(live).matchAll(/data-score-light="award" data-roll-key="([^"]+)"/g)].map(m=>m[1]),["award-S2-H002"]);
 assert.deepEqual(ink(live),[["P002","H002","陈丰"],["P004","H002","吴韬骏"]]);
 const final=buildSeasonRace({...data,seasons:[{id:"S2",status:"closed"}]},"S2");
 assert.equal(seasonHonorSummaryHtml(final).match(/data-score-light="award"/g).length,3);
 assert.deepEqual(new Set(ink(final).map(([,honor])=>honor)),new Set(["H001","H002","H003"]));
 assert.equal(ink(final).length,final.honors.reduce((sum,h)=>sum+h.leaders.length,0));
 for(const detail of seasonHonorSummaryHtml(final).matchAll(/<(?:details|p)\b[^>]*>[\s\S]*?<\/(?:details|p)>/g)){
   assert.doesNotMatch(detail[0],/data-player-ink|data-roll-key|data-score-light/);
 }
 const peak=live.honors.find(h=>h.honorId==="H002");
 peak.winnerIds=[...peak.winnerIds].reverse();
 assert.deepEqual(ink(live),[]);
 assert.match(seasonHonorSummaryHtml(live),/陈丰/);
 peak.winnerIds.reverse();
 peak.tone="pending";
 assert.deepEqual(ink(live),[]);
});
