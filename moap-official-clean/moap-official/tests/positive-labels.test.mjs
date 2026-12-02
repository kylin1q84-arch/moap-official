import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

test("all first-party website modules use the unified positive-score display terminology",()=>{
 const root=fileURLToPath(new URL("../",import.meta.url));
 const oldLabel="\u975e\u8d1f\u5206";
 const files=readdirSync(root).filter(name=>/\.(js|html|css)$/.test(name)&&!/^(gsap|CSSPlugin)/.test(name));
 for(const name of files)assert.ok(!readFileSync(join(root,name),"utf8").includes(oldLabel),name+" contains an obsolete display label");
 const goat=readFileSync(join(root,"goat-engine-v3.js"),"utf8");
 assert.match(goat,/正分率10（0分计入正分）/);
 assert.match(goat,/played\.filter\(row => row\.score >= 0\)/);
 const details=readFileSync(join(root,"scoring-transparency.js"),"utf8");
 assert.match(details,/"正分率","nonNegativeScore",10/);
 assert.match(details,/"正分率",pct\(p\.nonNegativeRate\)/);
});
