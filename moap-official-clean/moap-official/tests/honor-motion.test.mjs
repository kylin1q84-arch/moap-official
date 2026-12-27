import test from "node:test";
import assert from "node:assert/strict";

test("trophy playback follows visibility, overlay, motion preference and player lifecycle",async t=>{
  const nodeListeners={},query={matches:false,addEventListener(type,fn){this.update=fn;}};
  const observed=new Set(), attached=[];
  let intersection,overlay=false,overlayChange;
  const globals={
    window:{matchMedia:()=>query},
    document:{hidden:false,body:{classList:{contains:()=>overlay}},
      addEventListener:(type,fn)=>{nodeListeners[type]=fn;},querySelectorAll:()=>attached},
    IntersectionObserver:class{
      constructor(cb){intersection=cb;}
      observe(v){observed.add(v);}
      unobserve(v){observed.delete(v);}
    },
    MutationObserver:class{constructor(cb){overlayChange=cb;}observe(){}}
  };
  for(const [name,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,name,old):delete globalThis[name]);
  }
  const {refreshHonorMotion}=await import("../honor-motion.js");
  function makeVideo(dialog=false){
    const v={isConnected:true,paused:true,dataset:{motion:"test.mp4"},listeners:{},
      classList:{add(){v.playing=true;},remove(){v.playing=false;}},
      hasAttribute:k=>!!v[k],removeAttribute:k=>{delete v[k];},
      addEventListener(type,fn){this.listeners[type]=fn;},
      closest(selector){return selector===".view.active"?!dialog:dialog;},
      async play(){this.paused=false;this.listeners.playing();},pause(){this.paused=true;},load(){this.loaded=true;}
    };
    attached.push(v);return v;
  }
  function intersect(v,visible){intersection([{target:v,isIntersecting:visible}]);}
  const v=makeVideo();
  refreshHonorMotion();assert.equal(v.src,undefined);
  query.matches=true;intersect(v,true);assert.equal(v.src,undefined);
  query.matches=false;query.update();assert.equal(v.src,v.dataset.motion);assert.ok(!v.paused&&v.muted&&v.playing);
  intersect(v,false);assert.ok(v.paused);intersect(v,true);assert.ok(!v.paused);
  document.hidden=true;nodeListeners.visibilitychange();assert.ok(v.paused);
  document.hidden=false;nodeListeners.visibilitychange();assert.ok(!v.paused);
  const modal=makeVideo(true);overlay=true;refreshHonorMotion();intersect(modal,true);
  assert.ok(v.paused&&!modal.paused);
  modal.isConnected=false;attached.pop();refreshHonorMotion();
  assert.ok(!observed.has(modal)&&modal.paused&&modal.loaded&&!modal.src);
  overlay=false;overlayChange();assert.ok(!v.paused);
  query.matches=true;query.update();assert.ok(v.paused);
  v.isConnected=false;attached.pop();refreshHonorMotion();intersect(v,true);
  assert.equal(observed.size,0);assert.equal(v.src,undefined);
});
