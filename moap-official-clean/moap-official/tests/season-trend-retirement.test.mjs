import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("records center retains ranking and record query but no season chart",()=>{
 const html=src("index.html"),app=src("app.js");
 assert.match(html,/id="dataLeaderboardBody"/);
 assert.match(html,/id="recordTableBody"/);
 assert.doesNotMatch(html,/recordsSeasonTrend|recordsSeasonChart|season-trend-module/);
 assert.doesNotMatch(app,/renderRecordsSeasonTrend|seasonTrendCache|buildSeasonTrend|recordsSeasonTrend/);
 assert.doesNotMatch(src("season-race.js"),/function renderChart|function buildSeasonTrend/);
 assert.doesNotMatch(src("season-race.css"),/season-trend-module|race-chart/);
});
test("overview honors, monthly brief, personal trajectory and shared round logic remain",()=>{
 const html=src("index.html");
 assert.match(html,/id="overviewSeasonHonors"/);
 assert.match(html,/id="monthlyReport"/);
 assert.match(html,/id="trendChart"/);
 assert.match(src("records-engine.js"),/export function buildRoundHistory/);
 assert.match(src("season-race.js"),/export function seasonHonorSummaryHtml/);
});
