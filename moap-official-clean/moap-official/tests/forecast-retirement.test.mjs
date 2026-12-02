import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("season competition exposes only the three official analysis tabs",()=>{
 const race=source("season-race.js");
 const tabs=race.match(/const tabs = \[([\s\S]*?)\n\];/)[1];
 assert.deepEqual([...tabs.matchAll(/\["([^"]+)",\s*"[^"]+"\]/g)].map(m=>m[1]),["overview","honors","trend"]);
 assert.doesNotMatch(race,/forecast|争冠预测/i);
 assert.match(race,/if \(selection\?\.tab\) tab = tabs\.some/);
});
test("retired forecast scripts and stylesheet are excluded from the production build",()=>{
 for(const file of ["index.html","build.mjs","app.js","experience.css"])assert.doesNotMatch(source(file),/championship-forecast|\.forecast-|forecastPanelHtml|requestForecast/);
});
