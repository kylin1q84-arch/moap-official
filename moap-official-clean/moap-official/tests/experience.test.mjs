import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {transitionView,animateNavIndicator,initSilkBackground,scoreRollPlan,animateScoreDigits} from "../animations.js";
import {createDatasetCache,groupByMatchId,debounceLatest} from "../experience-runtime.js";
import {requestForecast,forecastPanelHtml} from "../championship-forecast-ui.js";
import {forecastSeason} from "../championship-forecast.js";

test("bounded dataset cache memoizes null, evicts oldest, resets across sync and never stores errors",()=>{
 const cache=createDatasetCache(2),a={},b={};let calls=0;
 const compute=()=>{calls++;return null;};
 assert.equal(cache.get(a,"x",compute),null);
 assert.equal(cache.get(a,"x",compute),null);assert.equal(calls,1);
 cache.get(a,"y",()=>1);cache.get(a,"z",()=>2);
 cache.get(a,"x",compute);assert.equal(calls,2);
 cache.get(b,"x",compute);assert.equal(calls,3);
 assert.throws(()=>cache.get(b,"fail",()=>{throw Error("x");}));
 assert.equal(cache.get(b,"fail",()=>42),42);
 cache.clear();cache.get(b,"x",compute);assert.equal(calls,4);
});
test("match index preserves original rows and order",()=>{
 const rows=[{matchId:"a",points:1},{matchId:"b",points:2},{matchId:"a",points:3}];
 const index=groupByMatchId(rows);
 assert.deepEqual(index.get("a"),[rows[0],rows[2]]);
 assert.equal(index.get("b")[0],rows[1]);assert.equal(index.get("c"),undefined);
});
test("debounced typing only triggers latest input, and navigation can cancel",async()=>{
 const seen=[],run=debounceLatest(x=>seen.push(x),10);
 run("a");run("ab");run("abc");assert.equal(run.pending(),true);
 await new Promise(r=>setTimeout(r,50));assert.deepEqual(seen,["abc"]);
 assert.equal(run.pending(),false);run("cancel");run.cancel();
 await new Promise(r=>setTimeout(r,30));assert.deepEqual(seen,["abc"]);
});
const players=["A","B","C","D","E"].map(playerId=>({playerId,name:playerId,joinSeason:"S1"}));
function source(){
 return {players,seasons:[{id:"S3",status:"active"}],matches:Array.from({length:6},(_,i)=>({matchId:"M"+i,season:"S3",round:i+1,date:"2026-11-01",matchType:"五人局",status:"official",results:players.map((p,j)=>({playerId:p.playerId,score:j===i%5?40:-10,isMvp:j===i%5,isAbsent:false}))}))};
}
const opts={remaining:5,format:"mixed"};
test("worker result agrees with original simulation; switching source cannot reuse stale cache",async()=>{
 const previous=globalThis.Worker;let starts=0,stops=0;
 globalThis.Worker=class {
  constructor(){starts++;}
  postMessage({state,season,options}){queueMicrotask(()=>this.onmessage({data:{ok:true,result:forecastSeason(state,season,options)}}));}
  terminate(){stops++;}
 };
 try{
  const s=source(),expected=forecastSeason(s,"S3",opts);
  assert.deepEqual(await requestForecast(s,"S3",opts),expected);
  assert.deepEqual(await requestForecast(s,"S3",opts),expected);
  assert.equal(starts,1);assert.equal(stops,1);
  await requestForecast(source(),"S3",opts);assert.equal(starts,2);
 }finally{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous;}
});
test("abort terminates worker without calculating stale results, blocked worker falls back",async()=>{
 const previous=globalThis.Worker;let stopped=0;
 globalThis.Worker=class {postMessage(){} terminate(){stopped++;}};
 try{
  const controller=new AbortController(),s=source(),task=requestForecast(s,"S3",opts,{signal:controller.signal});
  controller.abort();await assert.rejects(task,{name:"AbortError"});assert.equal(stopped,1);
  globalThis.Worker=class {constructor(){throw Error("blocked");}};
  assert.deepEqual(await requestForecast(s,"S3",opts),forecastSeason(s,"S3",opts));
  assert.match(forecastPanelHtml(s,"S3",{...opts,result:{status:"loading"}}),/正在模拟/);
 }finally{if(previous===undefined)delete globalThis.Worker;else globalThis.Worker=previous;}
});
test("updated browser modules parse",()=>{
 for(const file of ["../app.js","../animations.js","../season-race.js","../championship-forecast-ui.js","../championship-forecast-worker.js"]){
  execFileSync(process.execPath,["--check",fileURLToPath(new URL(file,import.meta.url))]);
 }
});


test("only changed places roll, using the signed direction and preserving precision",()=>{
 const changed=(a,b)=>scoreRollPlan(a,b).digits.filter(([from,to])=>from!==to);
 assert.deepEqual(changed("77.0","81.0"),[["7","8"],["7","1"]]);
 assert.deepEqual(changed("96","86"),[["9","8"]]);
 assert.deepEqual(changed("109","9"),[["1",""],["0",""]]);
 assert.deepEqual(changed("9.10","19.15"),[["","1"],["0","5"]]);
 assert.equal(scoreRollPlan("-15","-9").direction,1);
 assert.equal(scoreRollPlan("+3","-1").direction,-1);
 for(const value of ["+290 分","19 星","65.3","0","-12.50"]){
   const {sign,digits,unit}=scoreRollPlan(undefined,value);
   assert.equal(sign+digits.map(([,to])=>to).join("")+unit,value);
   assert.equal(scoreRollPlan(value,value),null);
 }
 for(const placeholder of ["—","— 分","S3","第 82 场","14 / 8","NaN",""])assert.equal(scoreRollPlan("0",placeholder),null);
});

test("digit motion keeps real text during updates, isolates players and cannot restore a stale score",t=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document;
 t.after(()=>{
   if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
   if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
 });
 let reduced=false;
 const runs=[];
 class Cell{
   dataset={};parts=[];
   append(part){this.parts.push(part);}
   replaceChildren(...parts){this.parts=parts;}
   contains(part){return this.parts.includes(part);}
   get textContent(){return this.parts.map(p=>typeof p==="string"?p:p.textContent).join("");}
   set textContent(text){this.parts=[text];}
   get childElementCount(){return this.parts.filter(p=>p instanceof Cell).length;}
   setAttribute(){}
   hasAttribute(key){return key==="data-roll-enter"&&this.enter;}
   animate(frames,options){const run={frames,options};runs.push(run);return run;}
 }
 globalThis.window={matchMedia:q=>({matches:reduced&&q.includes("reduced-motion")})};
 globalThis.document={hidden:false,documentElement:{classList:{contains:()=>false}},createElement:()=>new Cell()};
 const render=(rollKey,text,rollFrom,enter=false)=>{
   const el=new Cell();el.dataset={rollKey,rollFrom};el.textContent=text;el.enter=enter;
   animateScoreDigits({querySelectorAll:()=>[el]});
   assert.equal(el.textContent,text);
   return el;
 };
 const first=render("status-A","86","96");
 assert.equal(first.dataset.rolling,"down");
 assert.equal(runs.length,1);
 assert.equal(runs[0].options.duration,420);
 assert.equal(first.parts[1].parts[1].dataset.outgoing,"9");
 assert.equal(render("status-B","87").childElementCount,0);
 const next=render("status-A","87","96");
 assert.equal(next.dataset.rolling,"up");
 assert.equal(runs.length,2);
 first.textContent="98";
 runs[0].onfinish();
 assert.equal(first.textContent,"98");
 runs[1].oncancel();
 assert.equal(next.textContent,"87");
 assert.equal(next.childElementCount,0);
 assert.equal(render("status-A","87","96").childElementCount,0);
 assert.equal(render("match-one","+23",undefined,true).childElementCount,2);
 reduced=true;
 assert.equal(render("status-A","75").childElementCount,0);
 reduced=false;
 globalThis.document.hidden=true;
 assert.equal(render("status-A","43").childElementCount,0);
 globalThis.document.hidden=false;
 assert.equal(render("status-A","43").childElementCount,0);
});

function navFixture(t){
  const original=globalThis.window;
  let reduced=false;
  globalThis.window={matchMedia:()=>({matches:reduced})};
  t.after(()=>{if(original===undefined)delete globalThis.window;else globalThis.window=original;});
  function node(){
    const flags=new Set();
    return {style:{},flags,removeAttribute:key=>flags.delete(key),
      toggleAttribute:(key,on)=>on?flags.add(key):flags.delete(key)};
  }
  return {node,setReduced:value=>{reduced=value;}};
}

test("navigation commits in click order and leaves only the last page animated",t=>{
  const {node,setReduced}=navFixture(t);
  const pages=Array.from({length:9},node);
  let active=pages[0];
  const log=[];
  function go(i,animate,immediate=false){
    const incoming=pages[i];
    transitionView({outgoing:active,incoming,immediate,
      swap(){active=incoming;log.push(i);},
      onEntered(){assert.equal(active,incoming);log.push("entered");}});
    assert.equal(active,incoming);
    assert.deepEqual(pages.map(p=>p.flags.has("data-arrival")),pages.map(p=>p===incoming&&animate));
  }
  go(0,false,true);
  for(let i=1;i<9;i++)go(i,true);
  go(0,true);go(3,true);go(0,true);
  go(0,false);
  go(5,false,true);
  setReduced(true);go(6,false);
  assert.deepEqual(log,[0,1,2,3,4,5,6,7,8,0,3,0,0,5,6].flatMap(i=>[i,"entered"]));
});

test("sidebar marker honors measured positions, hidden layout and reduced motion",t=>{
  const {node,setReduced}=navFixture(t),indicator=node();
  const nav={querySelector:()=>indicator};
  function select(offsetTop,offsetHeight,immediate=false){
    animateNavIndicator(nav,{offsetTop,offsetHeight},{immediate});
  }
  select(18,41);
  assert.equal(indicator.flags.has("data-travel"),false);
  select(286,43);
  assert.equal(indicator.flags.has("data-travel"),true);
  assert.equal(indicator.style.height,"43px");
  select(0,0);
  assert.equal(indicator.style.transform,"translateY(286px)");
  select(227,41,true);
  assert.equal(indicator.flags.has("data-travel"),false);
  setReduced(true);select(115,41);
  assert.equal(indicator.style.transform,"translateY(115px)");
  assert.equal(indicator.flags.has("data-travel"),false);
});

function silkFixture(t,{lite=false,reduce=false}={}){
  const events={},queue=new Map(),positions=[];
  let handle=0;
  const listen=(name,listener)=>{events[name]=listener;};
  const media={matches:reduce,addEventListener:listen};
  const doc={hidden:false,addEventListener:listen};
  const env={
    window:{matchMedia:()=>media,addEventListener:listen},document:doc,
    requestAnimationFrame(fn){queue.set(++handle,fn);return handle;},
    cancelAnimationFrame(key){queue.delete(key);}
  };
  for(const [name,value] of Object.entries(env)){
    const prev=globalThis[name];
    globalThis[name]=value;
    t.after(()=>{if(prev===undefined)delete globalThis[name];else globalThis[name]=prev;});
  }
  const canvas={clientWidth:1920,clientHeight:1080,getContext:()=>ctx};
  const gradient=()=>({addColorStop(){}});
  const ctx={canvas,createLinearGradient:gradient,createRadialGradient:gradient,
    clearRect(){positions.push([]);},translate(x,y){positions.at(-1).push([x,y]);},
    save(){},restore(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},bezierCurveTo(){},
    closePath(){},fill(){},fillRect(){}};
  function tick(){
    assert.equal(queue.size,1);
    const [[key,fn]]=queue;
    queue.delete(key);
    fn(performance.now()+100);
  }
  initSilkBackground(canvas,{lite});
  return {canvas,doc,media,events,queue,positions,tick};
}

test("background progresses independently of navigation and resumes from the same phase",t=>{
  const {doc,events,queue,positions,tick}=silkFixture(t);
  tick();
  assert.notDeepEqual(positions[0],positions[1]);
  transitionView({outgoing:{removeAttribute(){}},incoming:{toggleAttribute(){}},swap(){}});
  assert.equal(positions.length,2);
  doc.hidden=true;events.visibilitychange();
  assert.equal(queue.size,0);
  doc.hidden=false;events.visibilitychange();
  assert.deepEqual(positions[2],positions[1]);
  tick();
  assert.notDeepEqual(positions[3],positions[2]);
});

test("background respects live motion preferences and bounds portrait and desktop buffers",t=>{
  const {canvas,events,media,queue,tick}=silkFixture(t,{reduce:true});
  assert.equal(queue.size,0);
  assert.deepEqual([canvas.width,canvas.height],[576,324]);
  canvas.clientWidth=390;canvas.clientHeight=844;events.resize();
  assert.deepEqual([canvas.width,canvas.height],[185,400]);
  assert.equal(queue.size,0);
  media.matches=false;events.change();events.resize();events.resize();
  tick();
  media.matches=true;events.change();
  assert.equal(queue.size,0);
});

test("lite devices still show silk and missing canvas support falls back to CSS",t=>{
  const {canvas,tick}=silkFixture(t,{lite:true});
  assert.equal(canvas.width,320);
  tick();
  assert.doesNotThrow(()=>initSilkBackground({getContext:()=>null}));
});
