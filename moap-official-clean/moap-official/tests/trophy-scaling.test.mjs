import test from "node:test";
import assert from "node:assert/strict";
import {honorTrophyHtml} from "../honor-trophy.js";

test("the shared trophy player filters each source at the display size across resize and resume", async t => {
  const listeners = new Map(), videos = [], watched = new Set();
  let intersect, resize;
  const frame = {data:new Uint8ClampedArray(8)};
  const env = {
    navigator:{hardwareConcurrency:8,deviceMemory:8},
    window:{devicePixelRatio:1,matchMedia:()=>({matches:false})},
    document:{
      body:{classList:{contains:()=>false}}, hidden:false,
      addEventListener(){}, querySelectorAll:()=>videos,
      createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>frame,putImageData(){}})})
    },
    ResizeObserver:class {
      constructor(fn){resize=fn;}
      observe(el){watched.add(el);}
      unobserve(el){watched.delete(el);}
    },
    IntersectionObserver:class {
      constructor(fn){intersect=(target,isIntersecting)=>fn([{target,isIntersecting}]);}
      observe(){} unobserve(){}
    },
    MutationObserver:class {observe(){}}
  };
  for (const [key,value] of Object.entries(env)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>original?Object.defineProperty(globalThis,key,original):delete globalThis[key]);
  }
  const {refreshHonorMotion}=await import("../honor-motion.js");
  function fixture(id) {
    const [,w,h]=honorTrophyHtml(id).match(/<canvas width="(\d+)" height="(\d+)"/);
    let box={width:+w/4,height:+h/4}, drawn;
    const ctx={
      drawImage(_layer,_x,_y,width,height){drawn=[width,height];},
      putImageData(){drawn=[+w,+h];}
    };
    const canvas={width:+w,height:+h,getBoundingClientRect:()=>box,getContext:()=>ctx};
    const video={
      isConnected:true, paused:true, readyState:3, currentTime:0, nextElementSibling:canvas,
      videoWidth:+w*2, videoHeight:+h, dataset:{alpha:"split",motion:id+".mp4"},
      parentElement:{classList:{add(){},remove(){}}}, classList:{remove(){}},
      addEventListener:(key,fn)=>listeners.set(key,fn),
      removeEventListener(key,fn){if(listeners.get(key)===fn)listeners.delete(key);},
      hasAttribute(key){return !!this[key];}, removeAttribute(key){delete this[key];},
      closest:selector=>selector===".view.active", requestVideoFrameCallback(){return 1;},
      cancelVideoFrameCallback(){},load(){},
      async play(){this.paused=false;listeners.get("playing")();},
      pause(){this.paused=true;listeners.get("pause")();}
    };
    return {canvas,video,ctx,w:+w,h:+h,drawn:()=>drawn,changeSize:size=>{box=size;}};
  }
  for (const id of ["H001","H002","H003"]) {
    const {canvas,video,ctx,w,h,drawn,changeSize}=fixture(id);
    window.devicePixelRatio=1;
    videos.push(video);
    refreshHonorMotion();
    intersect(video,true);
    assert.deepEqual(drawn(),[w/4,h/4]);
    assert.equal(ctx.imageSmoothingQuality,"high");
    assert.equal(ctx.globalCompositeOperation,"copy");
    assert.ok(watched.has(canvas));
    intersect(video,false);
    window.devicePixelRatio=2;
    intersect(video,true);
    assert.deepEqual(drawn(),[w/2,h/2]);
    intersect(video,false);
    changeSize({width:w,height:h});
    resize([{target:canvas}]);
    intersect(video,true);
    assert.deepEqual(drawn(),[w,h]);
    video.isConnected=false;
    videos.pop();
    refreshHonorMotion();
    assert.equal(watched.size,0);
  }
  await t.test("HD ignores skipped time on seek but still falls back on sustained frame loss",()=>{
    const {canvas,video,w,h}=fixture("H002");
    let draw,viewport;
    const gl=new Proxy({
      NO_ERROR:0, getError:()=>0, getProgramParameter:()=>true, getExtension:()=>null,
      viewport(x,y,width,height){viewport=[width,height];}
    },{get:(target,key)=>target[key]??(()=>{})});
    const hd={
      getContext:()=>gl,getBoundingClientRect:canvas.getBoundingClientRect,
      addEventListener(){},removeEventListener(){},
      replaceWith(other){video.nextElementSibling=other;}
    };
    canvas.cloneNode=()=>hd;
    canvas.replaceWith=hd.replaceWith;
    video.dataset.hd="hd.mp4";
    video.requestVideoFrameCallback=fn=>{draw=fn;return 1;};
    Object.defineProperties(video,{
      videoWidth:{get:()=>video.src===video.dataset.hd?w*3:w*2},
      videoHeight:{get:()=>video.src===video.dataset.hd?h*1.5:h}
    });
    window.devicePixelRatio=1;
    videos.push(video);
    refreshHonorMotion();
    intersect(video,true);
    assert.deepEqual(viewport,[w/4,h/4]);
    video.currentTime=4.2;
    listeners.get("seeking")();
    draw();
    assert.equal(video.src,video.dataset.hd);
    video.currentTime=0;
    listeners.get("seeking")();
    for(let frame=1;frame<=80;frame++){
      video.currentTime=frame/20;
      draw();
    }
    assert.equal(video.src,video.dataset.motion);
    assert.equal(video.currentTime,4);
    assert.equal(video.nextElementSibling,canvas);
    assert.ok(!listeners.has("seeking"));
    video.isConnected=false;
    videos.pop();
    refreshHonorMotion();
    assert.equal(watched.size,0);
  });
});
