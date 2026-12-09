import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,cp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,dirname} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {execFileSync} from "node:child_process";
test("production build ships the complete archive module graph",async()=>{
 const root=dirname(dirname(fileURLToPath(import.meta.url)));
 const tmp=await mkdtemp(join(tmpdir(),"moap-build-"));
 try{
  await cp(root,tmp,{recursive:true,filter:src=>!["dist","node_modules",".git"].includes(src.split(/[\\/]/).at(-1))});
  execFileSync(process.execPath,["build.mjs"],{cwd:tmp,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:"https://example.invalid",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"test-only"},stdio:"pipe"});
  const archiveText=await readFile(join(tmp,"dist","match-hand-archive.js"),"utf8");
  const version=JSON.parse(await readFile(join(tmp,"package.json"),"utf8")).version;
  assert.ok(archiveText.includes("./match-72-73-data.js?v="+version));
  const {HAND_ARCHIVES}=await import(pathToFileURL(join(tmp,"dist","match-hand-archive.js")).href);
  assert.equal(HAND_ARCHIVES.MOAP0072.hands.length,33);
  assert.equal(HAND_ARCHIVES.MOAP0073.hands.length,71);
  assert.ok(archiveText.includes("./match-74-80-data.js?v="+version));
  assert.equal(Object.entries(HAND_ARCHIVES).filter(([id])=>id>="MOAP0074"&&id<="MOAP0080").reduce((n,[,a])=>n+a.hands.length,0),223);
  const {approvedMatch72,approvedMatch73,approvedLateMatch}=await import(pathToFileURL(join(tmp,"dist","approved-match66.js")).href);
  assert.equal(approvedMatch72().scores.P002,36);
  assert.equal(approvedMatch73().scores.P004,119);
  assert.equal(approvedLateMatch("MOAP0080").scores.P005,-39);
  const {buildHandCatalog,analyzeHands}=await import(pathToFileURL(join(tmp,"dist","hand-analysis-engine.js")).href);
  const {handAnalysisHtml,personalHandSummaryHtml}=await import(pathToFileURL(join(tmp,"dist","hand-analysis.js")).href);
  const source=buildHandCatalog([]);assert.equal(analyzeHands(source.catalog).counts.hands,524);
  assert.ok(handAnalysisHtml(source,{tab:"fans"}).includes("番种图鉴"));
  assert.ok(handAnalysisHtml(source,{tab:"deep",match:"MOAP0073"}).includes("逐局积分走势"));
  assert.equal(analyzeHands(source.catalog).winEvents.length,470);
  assert.ok(personalHandSummaryHtml(source,"P001").includes("488局"));
  assert.ok(handAnalysisHtml(source,{tab:"fans"}).includes("牌型达成图鉴"));
  assert.ok((await readFile(join(tmp,"dist","index.html"),"utf8")).includes("/hand-analysis.css?v="+version));
  assert.ok((await readFile(join(tmp,"dist","app.js"),"utf8")).includes("./hand-analysis.js?v="+version));
 }finally{await rm(tmp,{recursive:true,force:true});}
});
