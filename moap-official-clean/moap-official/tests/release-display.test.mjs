import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("public system audit displays current release and synchronization, not historical change notes",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8"),html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const release=app.match(/const MOAP_RELEASE = Object\.freeze\(\{[\s\S]*?\}\);/)[0];
 assert.ok(release.includes('releaseStage:"正式维护版"'));
 assert.ok(release.includes('currentStatus:"正式运行"'));
 assert.ok(!/第\d+场|单点杠|补录/.test(release));
 const display=app.match(/\$\("#versionInfo"\)\.innerHTML=\[[\s\S]*?\]\s*\.map/)[0];
 for(const label of ["发布日期","发布阶段","当前状态","GOAT 模型"])assert.ok(display.includes(label));
 assert.ok(!display.includes("version.note"));assert.ok(!display.includes("版本说明"));
 assert.ok(html.includes("当前版本与同步"));
 for(const id of ["systemKpis","healthList","systemHandAudit","versionInfo","cloudSyncStatus","lastCloudSync","systemRefreshBtn"])assert.ok(html.includes('id="'+id+'"'));
});
