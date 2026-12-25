import test from "node:test";
import assert from "node:assert/strict";
import { animatePlayerCenterEntry, transitionPlayerProfile } from "../animations.js";
import { gsap } from "../motion-runtime.js";

// Both responsive layouts are mounted even though only one is visible.
// Exercise the shipped GSAP callbacks without a browser or real-time sleeps.
class Layer {
  autoAlpha=1;
  y=0;
  clearProps="";
}
function profile(mobile) {
  const layer=new Layer();
  const table=[], cards=[];
  const layout=cells=>{
    const row=new Layer();
    row.getClientRects=()=>mobile===(cells===cards)?[{}]:[];
    return {querySelectorAll:selector=>selector==="[data-player-number]"?cells:[row]};
  };
  const roots={"#playerSeasonTable":layout(table),"#playerSeasonCards":layout(cards),".player-season-data-card":layer};
  const root={querySelector:s=>roots[s]||null,querySelectorAll:()=>[]};
  function render(score,games) {
    for(const cells of [table,cards]){
      cells.forEach(cell=>{cell.isConnected=false;});
      cells.length=0;
      for(const [metric,textContent] of [["累计积分",score],["有效场次",games]]){
        cells.push({textContent,dataset:{animationKey:"player-season-all-points-"+metric},closest:()=>null,isConnected:true});
      }
    }
  }
  return {root,render,values:()=>[table,cards].map(cells=>cells.map(c=>c.textContent))};
}

function setup(t,mobile=false) {
  globalThis.Element=Layer;
  globalThis.window={matchMedia:query=>({matches:mobile&&query.includes("max-width")})};
  globalThis.document={documentElement:{classList:{contains:()=>false}}};
  t.after(()=>{
    gsap.globalTimeline.clear();
    gsap.ticker.sleep();
    delete globalThis.Element;
    delete globalThis.window;
    delete globalThis.document;
  });
  return profile(mobile);
}

for(const mobile of [false,true])test(`profile entry and switches preserve both layouts with ${mobile?"cards":"table"} visible`, t=>{
  const {root,render,values}=setup(t,mobile);
  const players=[["+485","81"],["+605","64"],["-1503","62"],["+330","76"],["+83","82"]];
  for(const [i,stats] of players.entries()){
    if(i===0){render(...stats);animatePlayerCenterEntry(root);}
    else transitionPlayerProfile({root,update:()=>render(...stats)});
    assert.deepEqual(values(),[stats,stats]);
    gsap.globalTimeline.getChildren().forEach(animation=>animation.progress(1));
    assert.deepEqual(values(),[stats,stats]);
  }
});

test("rapid player changes commit immediately and interrupted effects cannot replay a selection", t=>{
  const {root,render,values}=setup(t);
  const commits=[];
  for(const stats of [["+605","64"],["-1503","62"],["+485","81"]]){
    transitionPlayerProfile({root,update:()=>{commits.push(stats[0]);render(...stats);}});
    assert.deepEqual(values(),[stats,stats]);
  }
  gsap.globalTimeline.getChildren().forEach(animation=>animation.progress(1));
  assert.deepEqual(commits,["+605","-1503","+485"]);
  assert.deepEqual(values(),[["+485","81"],["+485","81"]]);
});
