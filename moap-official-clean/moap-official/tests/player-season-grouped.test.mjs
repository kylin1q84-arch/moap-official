import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CERTIFIED_SNAPSHOT} from "../certified-data.js";
import {buildGroupedDataLeaderboard,RECORD_RANKING_GROUPS,recordRankingSort,scoredSeasonIds} from "../records-engine.js";
import {filterMatchesByFormat} from "../match-format.js";
const source=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("both personal season and records renderers share one ranking query and field catalog",()=>{
 const app=source("app.js"),html=source("index.html");
 assert.match(app,/const rows=sharedGroupedRankingRows\(dataSeason,dataMatchType,dataFormat,dataMetric,dataSort\)/);
 assert.match(app,/const rows=sharedGroupedRankingRows\(scope,playerSeasonMatchType,playerSeasonFormat,group,sort\)/);
 assert.match(app,/const fields=groupedRankingFields\(row,group,sort,scope\)/);
 assert.match(app,/sortSel\.value=playerSeasonSort|sortSel\.value=sort/);
 const options=id=>[...html.match(new RegExp('<select id="'+id+'">([\\s\\S]*?)</select>'))[1].matchAll(/<option value="([^"]+)">/g)].map(m=>m[1]);
 assert.deepEqual(options("playerSeasonMetric"),options("dataMetricFilter"));
 assert.deepEqual(options("playerSeasonMetric"),Object.keys(RECORD_RANKING_GROUPS));
 assert.match(html,/id="playerSeasonSort"/);
 assert.doesNotMatch(app,/function playerSeasonCardFields|function playerSeasonDataRow|playerSeasonCache/);
});
test("all season scopes and formats use canonical ranks, zero-star exclusions and mutually exclusive explosion bins",()=>{
 const {players,matches}=CERTIFIED_SNAPSHOT;
 for(const season of [...scoredSeasonIds(matches),"all"])for(const format of ["all","regular","split_long"])for(const type of ["all","four","five"]){
  const selected=filterMatchesByFormat(matches,format);
  for(const [group,options] of Object.entries(RECORD_RANKING_GROUPS))for(const [sort] of options){
   assert.equal(recordRankingSort(group,sort),sort);
   const rows=buildGroupedDataLeaderboard(players,selected,{season,type,group,sort});
   for(const row of rows){
    assert.ok(row.games>0);
    if(group==="mvp"){
     assert.equal(row.oneStar+row.twoStar+row.threeStar+row.fourStar+row.fiveStar,row.mvp.count);
     assert.equal(row.totalStars,row.oneStar+2*row.twoStar+3*row.threeStar+4*row.fourStar+5*row.fiveStar);
     if(sort==="stars"&&!row.mvp.count)assert.equal(row.rank,null);
    }
    if(group==="explosion")assert.equal(Object.values(row.explosionBins).reduce((a,b)=>a+b,0),row.explosion.count);
   }
  }
 }
});
