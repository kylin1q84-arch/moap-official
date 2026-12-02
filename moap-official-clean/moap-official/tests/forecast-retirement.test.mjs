import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("the retired forecast remains absent after season-page consolidation",()=>{
 const race=source("season-race.js");
 assert.doesNotMatch(race,/forecast|争冠预测/i);
 assert.doesNotMatch(race,/createSeasonRace|race-tabs/);
});
test("retired forecast scripts and stylesheet are excluded from the production build",()=>{
 for(const file of ["index.html","build.mjs","app.js","experience.css"])assert.doesNotMatch(source(file),/championship-forecast|\.forecast-|forecastPanelHtml|requestForecast/);
});
