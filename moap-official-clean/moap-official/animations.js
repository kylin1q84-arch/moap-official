import { gsap } from "./motion-runtime.js";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const BUTTON_SELECTOR = "button:not(:disabled), .btn:not(:disabled), [role='button']:not([aria-disabled='true'])";
// Filter-result labels must always agree with the rendered list, including
// the live region in the record centre. Never count through partial results.
const NUMBER_SELECTOR = [
  ".kpi-value",
  ".mini-stat strong",
  ".season-core-stats b",
  ".season-rating-hero strong",
  ".season-compare b",
  ".season-dimension b",
  ".record-ranking-row > b",
  ".record-info-grid b",
  ".record-modal-header strong",
  ".monthly-kpis b",
  ".monthly-grid b",
  ".monthly-hero > b",
  ".split-stats strong",
  ".rival-signal strong",
  ".rival-flow-card .rival-flow-net b, .rival-flow-card dd",
  ".rival-pair-direction dd"
].join(",");

export const MOAP_MOTION = Object.freeze({
  duration:Object.freeze({instant:.11,fast:.16,normal:.31,slow:.47,hero:.64,data:.78}),
  distance:Object.freeze({micro:3,small:6,enter:10,hero:14,card:3}),
  stagger:Object.freeze({micro:.03,fast:.045,normal:.06}),
  ease:Object.freeze({enter:"power2.out",exit:"power1.in",data:"power2.out",emphasis:"power3.out"})
});

let initialized = false;
let filterTimeline = null;
let detailTimeline = null;
let matchDetailTimeline = null;
let playerSwitchTimeline = null;
let playerSeasonRowsTween = null;
let playerHonorTween = null;
let playerTrendTimeline = null;
let playerTrendInteractionCleanup = null;
const playerTrendPlayed = new WeakSet();
let playerTrendRevealObserver = null;
let playerTrendRevealToken = 0;
let goatRankingTimeline = null;
let shellTimeline = null;
let matchContentTimeline = null;
let matchRowsTween = null;
let rivalTimeline = null;
let rivalDetailTimeline = null;
let validationTimeline = null;
let monthlyTimeline = null;
let rivalMatrixInteractionCleanup = null;
const numberHistory = new Map();
const numberTweens = new Map();

function semanticIconParts(icon){
  return icon?[...icon.querySelectorAll("path,circle,polyline,line,rect")]:[];
}

function finishSemanticIcon(icon){
  if(!icon)return;
  const gsap=motionEngine();
  const parts=semanticIconParts(icon);
  if(gsap&&parts.length)gsap.set(parts,{clearProps:"strokeDasharray,strokeDashoffset"});
  icon.dataset.iconMotionState="complete";
}

export function animateSemanticIcon(icon,{delay=0,duration=.42,force=false}={}){
  if(!icon||!icon.isConnected)return;
  if(icon.dataset.iconMotionState==="complete"&&!force)return;
  const parts=semanticIconParts(icon),gsap=motionEngine();
  if(!parts.length){icon.dataset.iconMotionState="complete";return;}
  if(motionDisabled()||!gsap){finishSemanticIcon(icon);return;}
  const lengths=parts.map(part=>{
    try{return typeof part.getTotalLength==="function"?part.getTotalLength():0;}catch{return 0;}
  });
  gsap.killTweensOf(parts);
  gsap.set(parts,{strokeDasharray:index=>lengths[index]||1,strokeDashoffset:index=>lengths[index]||1});
  icon.dataset.iconMotionState="drawing";
  gsap.to(parts,{strokeDashoffset:0,duration,delay,stagger:.018,ease:"power2.out",overwrite:true,onComplete:()=>finishSemanticIcon(icon)});
}

export function animateSemanticIcons(root,selector="[data-motion-icon]",options={}){
  if(!root?.querySelectorAll)return;
  [...root.querySelectorAll(selector)].forEach((icon,index)=>animateSemanticIcon(icon,{...options,delay:(options.delay||0)+index*(options.stagger||.035)}));
}

export function animateStatusTrendChanges(root,{delay=.12}={}){
  if(!root?.querySelectorAll)return;
  const icons=[...root.querySelectorAll('[data-motion-icon="trend-up"], [data-motion-icon="trend-down"]')];
  const signature=icons.map(icon=>{
    const holder=icon.closest("[data-icon-key]");
    return `${holder?.dataset.iconKey||""}:${holder?.dataset.iconState||""}`;
  }).join("|");
  if(root.dataset.statusIconSignature===signature){icons.forEach(finishSemanticIcon);return;}
  root.dataset.statusIconSignature=signature;
  animateSemanticIcons(root,'[data-motion-icon="trend-up"], [data-motion-icon="trend-down"]',{delay,stagger:.045,duration:.34});
}

export function animateIconClick(icon,{kind="generic"}={}){
  if(!icon||motionDisabled())return;
  const gsap=motionEngine();
  gsap.killTweensOf(icon);
  if(kind==="download"){
    const arrow=[...icon.querySelectorAll('[data-icon-part="arrow"]')];
    gsap.killTweensOf(arrow);
    gsap.timeline({defaults:{overwrite:true}}).to(arrow,{y:2,duration:.08,ease:"power1.out"}).to(arrow,{y:0,duration:.12,ease:"power2.out",clearProps:"transform"});
    return;
  }
  gsap.timeline({defaults:{overwrite:true}}).to(icon,{scale:.93,duration:.08,ease:"power1.out"}).to(icon,{scale:1,duration:.14,ease:"power2.out",clearProps:"transform"});
}

function motionEngine(){
  return gsap;
}

export function prefersReducedMotion(){
  return Boolean(window.matchMedia?.(MOTION_QUERY)?.matches);
}

function motionDisabled(){
  return prefersReducedMotion() || document.documentElement.classList.contains("motion-lite") || !motionEngine();
}

function toElements(input){
  if(!input)return [];
  if(input instanceof Element)return [input];
  return [...input].filter(item=>item instanceof Element);
}

function clearMotionProps(elements){
  const gsap=motionEngine();
  if(!gsap||!elements.length)return;
  gsap.set(elements,{clearProps:"opacity,visibility,transform"});
}

function killTimeline(ref){
  ref?.kill?.();
}

function timelineTargets(timeline){
  if(!timeline?.getChildren)return [];
  const targets=timeline.getChildren(true,true,true).flatMap(child=>child?.targets?.()||[]);
  return [...new Set(targets)].filter(target=>target instanceof Element);
}

function killEntryMotion(){
  const timelines=[rivalTimeline,playerSwitchTimeline,filterTimeline,matchContentTimeline,monthlyTimeline];
  const rowTweens=[matchRowsTween,playerSeasonRowsTween,playerHonorTween];
  const interrupted=[...timelines.flatMap(timelineTargets),...rowTweens.flatMap(tween=>tween?.targets?.()||[])];
  timelines.forEach(killTimeline);
  rowTweens.forEach(killTimeline);
  matchRowsTween=null;
  playerSeasonRowsTween=null;
  playerHonorTween=null;
  rivalTimeline=playerSwitchTimeline=filterTimeline=matchContentTimeline=monthlyTimeline=null;
  clearMotionProps(interrupted);
}

function finishNumberTweens(root){
  if(!root)return;
  numberTweens.forEach((entry,key)=>{
    if(!entry?.element||!root.contains(entry.element))return;
    entry.tween?.kill?.();
    if(entry.element.isConnected)entry.element.textContent=entry.finalText;
    numberTweens.delete(key);
  });
}

// A soft, low-resolution light layer over the original CSS table colours.
// Periods differ slightly so the folds don't turn around in unison.
const SILK_PERIODS=[10.8,9.6,11.8,10.3,8.8];

function drawSilk(ctx,seconds){
  const {width:w,height:h}=ctx.canvas;
  ctx.clearRect(0,0,w,h);
  const portrait=w<h;
  const height=Math.max(h,w*.56);
  const tilt=Math.min(1,w/h);
  for(const [i,period] of SILK_PERIODS.entries()){
    const phase=seconds*2*Math.PI/period+i*1.12;
    const center=.42+i*.14+.137*Math.sin(phase);
    const angle=(.35+.39*Math.sin(i*.83+seconds*2*Math.PI/11.6))*tilt;
    ctx.save();
    ctx.translate(w*center,h*.5);
    ctx.rotate(angle);
    const band=ctx.createLinearGradient(-w*.26,0,w*.26,0);
    band.addColorStop(0,"rgba(2,9,7,0)");
    band.addColorStop(.33,"rgba(2,9,7,.53)");
    band.addColorStop(.59,"rgba(23,81,63,.35)");
    band.addColorStop(.68,i===3?"rgba(108,90,46,.34)":"rgba(23,81,63,.71)");
    band.addColorStop(1,i===3?"rgba(108,90,46,0)":"rgba(23,81,63,0)");
    ctx.beginPath();
    ctx.moveTo(-w*.29,-height*1.4);
    ctx.lineTo(w*.24,-height*1.4);
    ctx.bezierCurveTo(w*.47,-height*.29,-w*.03,height*.17,w*.30,height*1.45);
    ctx.lineTo(-w*.26,height*1.45);
    ctx.bezierCurveTo(-w*.50,height*.16,w*.06,-height*.24,-w*.29,-height*1.4);
    ctx.closePath();
    ctx.fillStyle=band;
    ctx.fill();
    ctx.restore();
  }
  const light=seconds*2*Math.PI/9.4;
  const x=w*(.76+.17*Math.sin(light)),y=h*(.47+.28*Math.cos(light));
  const sheen=ctx.createRadialGradient(x,y,0,x,y,Math.min(h*.55,w*.48));
  sheen.addColorStop(0,"rgba(108,90,46,.20)");
  sheen.addColorStop(1,"rgba(108,90,46,0)");
  ctx.fillStyle=sheen;
  ctx.fillRect(0,0,w,h);

  // Attenuate the highlights beneath figures without dimming the UI itself.
  const veil=ctx.createLinearGradient(0,0,w,0);
  veil.addColorStop(0,"rgba(6,20,17,.46)");
  veil.addColorStop(.45,portrait?"rgba(6,20,17,.31)":"rgba(6,20,17,.24)");
  veil.addColorStop(1,"rgba(6,20,17,.18)");
  ctx.fillStyle=veil;
  ctx.fillRect(0,0,w,h);
}

export function initSilkBackground(canvas,{lite=false}={}){
  const ctx=canvas?.getContext?.("2d");
  if(!ctx)return;
  const reduced=window.matchMedia?.(MOTION_QUERY);
  let frame=null,last=0,seconds=1.45;
  const interval=1000/(lite?20:30);
  function tick(now){
    const elapsed=now-last;
    if(elapsed>=interval-1){
      last=now;
      seconds+=Math.min(elapsed,100)/1000;
      drawSilk(ctx,seconds);
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    if(frame!==null)cancelAnimationFrame(frame);
    frame=null;
    if(document.hidden)return;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    // Bound raster work independently of the device pixel ratio.
    const limit=lite?320:width<=760?400:576;
    const scale=Math.min(1,limit/Math.max(width,height));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    drawSilk(ctx,seconds);
    if(reduced?.matches)return;
    last=performance.now();
    frame=requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange",sync);
  reduced?.addEventListener?.("change",sync);
  window.addEventListener("resize",sync,{passive:true});
  sync();
}

function animateShellEntry(){
  const gsap=motionEngine();
  const topbar=document.querySelector(".topbar");
  const sidebar=document.querySelector(".sidebar");
  const mobileNav=document.querySelector(".mobile-nav");
  const main=document.querySelector("main");
  const targets=[topbar,sidebar,mobileNav,main].filter(Boolean);
  if(!targets.length||motionDisabled())return;
  shellTimeline?.kill();
  clearMotionProps(targets);
  shellTimeline=gsap.timeline({
    defaults:{ease:MOAP_MOTION.ease.enter},
    onComplete:()=>{clearMotionProps(targets);shellTimeline=null;}
  });
  if(topbar)shellTimeline.fromTo(topbar,{autoAlpha:0,y:-4},{autoAlpha:1,y:0,duration:.34},0);
  if(sidebar)shellTimeline.fromTo(sidebar,{autoAlpha:0,x:-6},{autoAlpha:1,x:0,duration:.38},.08);
  if(mobileNav)shellTimeline.fromTo(mobileNav,{autoAlpha:0,y:-3},{autoAlpha:1,y:0,duration:.3},.08);
  if(main)shellTimeline.fromTo(main,{autoAlpha:.35},{autoAlpha:1,duration:.24},.06);
}

export function initAnimationSystem(){
  if(initialized)return;
  initialized=true;
  const gsap=motionEngine();
  if(gsap){
    gsap.config({nullTargetWarn:false});
    gsap.defaults({ease:"power2.out"});
  }
  document.documentElement.classList.toggle("motion-paused",document.hidden);
  document.addEventListener("pointerdown",event=>{
    if(motionDisabled())return;
    const target=event.target.closest?.(BUTTON_SELECTOR);
    if(!target||!target.isConnected||target.matches(".nav-btn, .mobile-nav button"))return;
    const engine=motionEngine();
    engine.killTweensOf(target);
    engine.timeline()
      .to(target,{scale:.987,duration:.07,ease:"power1.out",overwrite:true})
      .to(target,{scale:1,duration:.12,ease:"power2.out",clearProps:"transform"});
  },{passive:true});
  document.addEventListener("change",event=>{
    const select=event.target;
    if(!select?.matches?.(".view select"))return;
    const control=select.closest(".moap-select")?.querySelector(".moap-select-trigger")||select;
    if(motionDisabled()||!control)return;
    gsap.killTweensOf(control,"borderColor");
    gsap.fromTo(control,{borderColor:"rgba(242,217,144,.56)"},{borderColor:"rgba(215,178,91,.25)",duration:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter,clearProps:"borderColor",overwrite:true});
  });
  document.addEventListener("visibilitychange",()=>{
    document.documentElement.classList.toggle("motion-paused",document.hidden);
  });
  requestAnimationFrame(()=>requestAnimationFrame(animateShellEntry));
}

export function animateNavIndicator(navRoot,activeButton,{immediate=false}={}){
  const indicator=navRoot?.querySelector(".nav-active-indicator");
  if(!indicator||!activeButton?.offsetHeight)return;
  // Anchor to the actual button, including spacing between navigation groups.
  indicator.toggleAttribute("data-travel",!immediate&&!!indicator.style.height&&!prefersReducedMotion());
  indicator.style.height=activeButton.offsetHeight+"px";
  indicator.style.transform=`translateY(${activeButton.offsetTop}px)`;
}

export function transitionView({outgoing,incoming,swap,immediate=false,onEntered}){
  killEntryMotion();
  finishNumberTweens(outgoing);
  // Commit the route synchronously. Hiding the old view cancels its CSS
  // animations, so no delayed callback can take over a newer selection.
  outgoing?.removeAttribute("data-arrival");
  incoming?.toggleAttribute("data-arrival",Boolean(outgoing&&outgoing!==incoming&&!immediate&&!prefersReducedMotion()));
  swap();
  onEntered?.();
}

export function animateMatchRows(root,{startIndex=0,delay=0,refresh=false}={}){
  if(!root?.querySelectorAll)return;
  const gsap=motionEngine();
  const rows=[...root.querySelectorAll(".season-log-entry")].slice(startIndex,startIndex+8);
  matchRowsTween?.kill?.();
  matchRowsTween=null;
  if(!rows.length)return;
  if(motionDisabled()){
    clearExtendedMotionProps(rows);
    return;
  }
  const mobile=mobileMotion();
  matchRowsTween=gsap.fromTo(rows,{autoAlpha:refresh?.48:.7,y:mobile?3:5},{autoAlpha:1,y:0,duration:mobile?.27:.33,stagger:mobile?.03:MOAP_MOTION.stagger.fast,delay,ease:MOAP_MOTION.ease.enter,clearProps:"opacity,visibility,transform",onComplete:()=>{matchRowsTween=null;}});
}

export function transitionMatchContent({target,update,onUpdated,append=false,startIndex=0}){
  const gsap=motionEngine();
  matchContentTimeline?.kill();
  if(!target||motionDisabled()){
    update();onUpdated?.();
    return;
  }
  if(append){
    update();
    animateMatchRows(target,{startIndex});
    onUpdated?.();
    return;
  }
  let updated=false;
  const applyUpdate=()=>{if(updated)return;updated=true;update();onUpdated?.();};
  const cleanup=()=>{clearMotionProps([target]);matchContentTimeline=null;};
  matchContentTimeline=gsap.to(target,{
    autoAlpha:.56,y:-MOAP_MOTION.distance.micro,
    duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit,
    onInterrupt:()=>{applyUpdate();cleanup();},
    onComplete:()=>{
      applyUpdate();
      gsap.set(target,{autoAlpha:.72,y:mobileMotion()?2:MOAP_MOTION.distance.micro});
      animateMatchRows(target,{refresh:true});
      matchContentTimeline=gsap.to(target,{autoAlpha:1,y:0,duration:.22,ease:MOAP_MOTION.ease.enter,onComplete:cleanup,onInterrupt:cleanup});
    }
  });
}

function bindRivalMatrixFocus(root){
  rivalMatrixInteractionCleanup?.();
  rivalMatrixInteractionCleanup=null;
  const table=root?.querySelector?.("#netMatrix");
  const finePointer=window.matchMedia?.("(hover:hover) and (pointer:fine)")?.matches;
  if(!table)return;
  const clear=()=>{
    table.classList.remove("is-focus-mode");
    table.querySelectorAll(".is-focus-cell,.is-focus-row,.is-focus-col").forEach(element=>element.classList.remove("is-focus-cell","is-focus-row","is-focus-col"));
  };
  const focus=cell=>{
    if(!cell?.matches?.("button.matrix-cell[data-rival-a][data-rival-b]")){clear();return;}
    clear();
    const td=cell.closest("td"),row=cell.closest("tr"),columnIndex=td?[...row.children].indexOf(td):-1;
    table.classList.add("is-focus-mode");
    cell.classList.add("is-focus-cell");
    row?.classList.add("is-focus-row");
    if(columnIndex>=0)table.querySelectorAll(`tr > *:nth-child(${columnIndex+1})`).forEach(element=>element.classList.add("is-focus-col"));
  };
  const move=event=>focus(event.target.closest?.("button.matrix-cell"));
  const leave=()=>clear();
  const focusIn=event=>{
    const cell=event.target.closest?.("button.matrix-cell");
    if(!finePointer&&!cell?.matches?.(":focus-visible")){clear();return;}
    focus(cell);
  };
  const focusOut=event=>{if(!table.contains(event.relatedTarget))clear();};
  if(finePointer){table.addEventListener("pointermove",move,{passive:true});table.addEventListener("pointerleave",leave,{passive:true});}
  table.addEventListener("focusin",focusIn);
  table.addEventListener("focusout",focusOut);
  rivalMatrixInteractionCleanup=()=>{
    if(finePointer){table.removeEventListener("pointermove",move);table.removeEventListener("pointerleave",leave);}
    table.removeEventListener("focusin",focusIn);
    table.removeEventListener("focusout",focusOut);
    clear();
  };
}

export function transitionRivalContent({root,update,onUpdated}){
  const targets=[root?.querySelector?.(".rival-matrix-scroll"),root?.querySelector?.("#rivalSummaryTable"),root?.querySelector?.("#rivalKpis")].filter(Boolean);
  const gsap=motionEngine();
  const interrupted=timelineTargets(rivalTimeline);
  rivalTimeline?.kill();
  clearMotionProps([...interrupted,...targets]);
  if(!targets.length||motionDisabled()){
    update();bindRivalMatrixFocus(root);onUpdated?.();return;
  }
  let updated=false;
  let rows=[];
  const applyUpdate=()=>{if(updated)return;updated=true;update();bindRivalMatrixFocus(root);onUpdated?.();};
  const cleanup=()=>{clearMotionProps([...targets,...rows]);rivalTimeline=null;};
  rivalTimeline=gsap.to(targets,{
    autoAlpha:.6,y:-MOAP_MOTION.distance.micro,duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit,
    onInterrupt:()=>{applyUpdate();cleanup();},
    onComplete:()=>{
      applyUpdate();
      rows=[...root.querySelectorAll("#netMatrix tbody tr, #rivalSummaryTable .rival-summary-row")]
        .filter(element=>element.getClientRects().length).slice(0,8);
      gsap.set(targets,{autoAlpha:.75,y:MOAP_MOTION.distance.micro});
      rivalTimeline=gsap.timeline({onComplete:cleanup,onInterrupt:cleanup})
        .to(targets,{autoAlpha:1,y:0,duration:.23,ease:MOAP_MOTION.ease.enter},0);
      if(rows.length)rivalTimeline.fromTo(rows,{autoAlpha:.55,y:MOAP_MOTION.distance.micro},{autoAlpha:1,y:0,duration:.23,stagger:MOAP_MOTION.stagger.micro,ease:MOAP_MOTION.ease.enter},.04);
    }
  });
}

export function transitionRivalDetail({target,update,onUpdated}){
  const gsap=motionEngine();
  rivalDetailTimeline?.kill();
  if(!target||motionDisabled()){
    update();onUpdated?.();return;
  }
  rivalDetailTimeline=gsap.timeline({onComplete:()=>{clearMotionProps([target]);rivalDetailTimeline=null;}})
    .to(target,{autoAlpha:.65,y:2,duration:.09,ease:MOAP_MOTION.ease.exit})
    .call(()=>{update();onUpdated?.();})
    .fromTo(target,{autoAlpha:.65,y:4},{autoAlpha:1,y:0,duration:.2,ease:MOAP_MOTION.ease.enter});
}

export function animateEntryValidation({summary,detail,readyButton,signature,ready=false}){
  if(!summary||summary.closest(".view")?.classList.contains("active")===false)return;
  const stateKey=String(signature??"");
  if(summary.dataset.motionValidationState===stateKey)return;
  const wasReady=summary.dataset.motionReady==="true";
  summary.dataset.motionValidationState=stateKey;
  summary.dataset.motionReady=String(ready);
  if(motionDisabled())return;
  validationTimeline?.kill();
  const targets=[summary?.querySelector(".validation-console-head"),detail?.querySelector(".entry-matrix-check-head")].filter(Boolean);
  const gsap=motionEngine();
  validationTimeline=gsap.fromTo(targets,{autoAlpha:.82},{autoAlpha:1,duration:.19,stagger:.025,ease:MOAP_MOTION.ease.enter,clearProps:"opacity,visibility",onComplete:()=>{validationTimeline=null;}});
  if(ready&&!wasReady&&readyButton){
    readyButton.classList.remove("motion-ready-once");
    void readyButton.offsetWidth;
    readyButton.classList.add("motion-ready-once");
    const checkIcon=document.querySelector('#entryCommitStatus [data-motion-icon="check-circle"]');
    if(checkIcon)animateSemanticIcon(checkIcon,{delay:.04,duration:.34});
  }
}

export function transitionReportContent({target,update,onUpdated}){
  const gsap=motionEngine();
  monthlyTimeline?.kill();
  clearMotionProps([target].filter(Boolean));
  if(!target||motionDisabled()){
    update();onUpdated?.();return;
  }
  target.setAttribute("aria-busy","true");
  let updated=false;
  const applyUpdate=()=>{if(updated)return;updated=true;update();onUpdated?.();};
  const cleanup=()=>{clearMotionProps([target]);target.removeAttribute("aria-busy");monthlyTimeline=null;};
  monthlyTimeline=gsap.to(target,{autoAlpha:.56,y:-MOAP_MOTION.distance.micro,duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit,
    onInterrupt:()=>{applyUpdate();cleanup();},
    onComplete:()=>{
      applyUpdate();
      monthlyTimeline=gsap.fromTo(target,{autoAlpha:.7,y:MOAP_MOTION.distance.small},{autoAlpha:1,y:0,duration:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter,onComplete:cleanup,onInterrupt:cleanup});
    }
  });
}

export function animateViewExperience(root,view){
  if(!root)return;
  animateNumbers(root);
  // Only data-specific effects live here. All page layouts share one entrance.
  if(view==="overview"){
    const enabled=!motionDisabled();
    root.querySelector(".command-goat-spotlight")?.classList.toggle("motion-atmosphere",enabled);
    root.querySelector("#goatRanking > .goat-row")?.classList.toggle("motion-leader",enabled);
    animateSemanticIcons(root,'[data-motion-icon="crown"]',{delay:.1,duration:.36});
  }else if(view==="status"){
    animateStatusTrendChanges(root.querySelector("#powerRanking"));
  }else if(view==="player"){
    animatePlayerCenterEntry(root);
  }else if(view==="rival"){
    bindRivalMatrixFocus(root);
  }else if(view==="system"){
    animateSemanticIcons(root,'[data-motion-icon="shield"], [data-motion-icon="audit-check"]');
  }else if(view==="entry"){
    const checkIcon=root.querySelector('[data-motion-icon="check-circle"]');
    if(checkIcon&&!checkIcon.closest("[data-entry-check-icon]")?.hidden)animateSemanticIcon(checkIcon);
  }
}

export function transitionRecordContent({targets,update,onUpdated}){
  const gsap=motionEngine();
  const elements=toElements(targets);
  filterTimeline?.kill();
  clearMotionProps(elements);

  if(motionDisabled()||!elements.length){
    update();
    onUpdated?.();
    return;
  }

  elements.forEach(element=>element.setAttribute("aria-busy","true"));
  let updated=false;
  let rows=[];
  const applyUpdate=()=>{
    if(updated)return;
    updated=true;
    update();
    onUpdated?.();
  };
  const cleanup=()=>{clearMotionProps([...elements,...rows]);elements.forEach(element=>element.removeAttribute("aria-busy"));filterTimeline=null;};
  filterTimeline=gsap.to(elements,{
    autoAlpha:.58,y:-MOAP_MOTION.distance.micro,
    duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit,
    onInterrupt:()=>{applyUpdate();cleanup();},
    onComplete:()=>{
      applyUpdate();
      rows=elements.flatMap(element=>[...element.querySelectorAll("#dataLeaderboardBody tr, #recordTableBody tr, .records-mobile-data-row, .records-mobile-record, .records-mobile-empty")])
        .filter(element=>element.getClientRects().length).slice(0,8);
      filterTimeline=gsap.timeline({onComplete:cleanup,onInterrupt:cleanup})
        .to(elements,{autoAlpha:1,y:0,duration:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter},0);
      if(rows.length)filterTimeline.fromTo(rows,{autoAlpha:0,y:MOAP_MOTION.distance.small},{autoAlpha:1,y:0,duration:.24,stagger:MOAP_MOTION.stagger.micro,ease:MOAP_MOTION.ease.enter},.06);
    }
  });
}

function parseNumericText(text){
  const value=String(text??"").trim();
  const matches=[...value.matchAll(/[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)];
  if(matches.length!==1)return null;
  const match=matches[0];
  const token=match[0];
  const prefix=value.slice(0,match.index);
  const suffix=value.slice((match.index||0)+token.length);
  if(/[A-Za-z]$/.test(prefix.trim()))return null;
  const numeric=Number(token.replace(/,/g,""));
  if(!Number.isFinite(numeric))return null;
  const decimals=(token.split(".")[1]||"").length;
  return {
    target:numeric,
    prefix,
    suffix,
    decimals,
    thousands:token.includes(","),
    forcePlus:token.startsWith("+")
  };
}

function formatAnimatedNumber(value,format){
  const threshold=.5/(10**format.decimals);
  const normalized=Math.abs(value)<threshold?0:value;
  let number;
  if(format.thousands){
    number=normalized.toLocaleString("en-US",{
      minimumFractionDigits:format.decimals,
      maximumFractionDigits:format.decimals
    });
  }else{
    number=normalized.toFixed(format.decimals);
  }
  if(format.forcePlus&&normalized>0)number="+"+number;
  return format.prefix+number+format.suffix;
}

function numberKey(element,index,root){
  const explicit=element.dataset.animationKey;
  if(explicit)return explicit;
  const view=element.closest(".view")?.dataset.view||"global";
  const row=element.closest("tr");
  const cell=element.closest("td,th");
  const cellIndex=row&&cell?[...row.children].indexOf(cell):-1;
  const rowLabel=row?.dataset.recordId||row?.dataset.matchId||row?.children?.[0]?.textContent?.trim()||"";
  const parent=element.parentElement;
  const label=parent?.querySelector?.(":scope > .kpi-label, :scope > span, :scope > small")?.textContent?.trim()||"";
  const scope=root?.id||root?.className||"view";
  return [view,scope,rowLabel,label,cellIndex,index].join("|");
}

function animateNumberCandidates(candidates,root,{duration,delayFor}={}){
  const gsap=motionEngine();
  const mobile=window.matchMedia?.("(max-width: 760px)")?.matches;
  const tweenDuration=duration??(mobile?.42:.6);
  // Avoid hundreds of competing number tweens in dense tables; display the final values immediately. 
  const skipAnimation=motionDisabled()||candidates.length>(mobile?45:100);

  candidates.forEach((element,index)=>{
    const original=element.textContent;
    const format=parseNumericText(original);
    if(!format)return;
    const key=numberKey(element,index,root);
    const previous=numberHistory.has(key)?numberHistory.get(key):0;
    const delay=Math.max(0,Number(delayFor?.(element,index)||0));
    numberHistory.set(key,format.target);

    numberTweens.get(key)?.tween?.kill?.();
    numberTweens.delete(key);
    if(skipAnimation||previous===format.target){
      element.textContent=original;
      return;
    }

    const proxy={value:previous};
    element.textContent=formatAnimatedNumber(previous,format);
    let tween=null;
    tween=gsap.to(proxy,{
      value:format.target,
      duration:tweenDuration,
      delay,
      ease:"power2.out",
      overwrite:true,
      onUpdate:()=>{
        if(!element.isConnected){
          tween?.kill();
          if(numberTweens.get(key)?.tween===tween)numberTweens.delete(key);
          return;
        }
        element.textContent=formatAnimatedNumber(proxy.value,format);
      },
      onComplete:()=>{
        element.textContent=original;
        if(numberTweens.get(key)?.tween===tween)numberTweens.delete(key);
      }
    });
    numberTweens.set(key,{tween,element,finalText:original});
  });
}

export function animateNumbers(root=document,{duration}={}){
  if(!root?.querySelectorAll)return;
  const candidates=[...root.querySelectorAll(NUMBER_SELECTOR)]
    .filter(element=>element.children.length===0&&!element.hasAttribute("data-player-number")&&!element.closest("table,[data-roll-key]"));
  animateNumberCandidates(candidates,root,{duration});
}

// Compare decimal places, not character offsets. Signs, punctuation and units
// always belong to the new reading and never travel through the digit window.
const scoreHistory=new Map();
const scorePattern=/^([+-]?)(\d+)(?:\.(\d+))?(\s*[分星])?$/;
export function scoreRollPlan(previous,current){
  const next=scorePattern.exec(current);
  if(!next)return null;
  const prior=scorePattern.exec(previous);
  const value=parts=>Number(parts[1]+parts[2]+"."+(parts[3]||"0"));
  if(prior&&value(prior)===value(next))return null;
  const outgoing=prior?.[2]||"",incoming=next[2];
  const places=Math.max(outgoing.length,incoming.length);
  const digits=[];
  for(let i=places;i>0;i--){
    digits.push([outgoing.at(-i)||"",incoming.at(-i)||""]);
  }
  if(next[3]){
    digits.push([".","."]);
    for(const [i,digit] of [...next[3]].entries())digits.push([prior?.[3]?.[i]||"",digit]);
  }
  return {direction:prior&&value(prior)>value(next)?-1:1,sign:next[1],digits,unit:next[4]||""};
}

// Only the real result is in the text nodes, even mid-transition. Old digits
// are decorative CSS content. Completion cannot change a newly rendered score.
function rollScore(element,plan){
  const parts=[plan.sign],wheels=[];
  for(const [from,to] of plan.digits){
    if(from===to){parts.push(to);continue;}
    const wheel=document.createElement("span");
    wheel.className="score-digit";
    wheel.textContent=to;
    if(from){
      const old=document.createElement("span");
      old.setAttribute("aria-hidden","true");
      old.dataset.outgoing=from;
      wheel.append(old);
    }
    wheels.push(wheel);parts.push(wheel);
  }
  if(!wheels.length)return;
  element.replaceChildren(...parts,plan.unit);
  element.dataset.rolling=plan.direction>0?"up":"down";
  const done=()=>{
    if(!element.contains(wheels[0]))return;
    delete element.dataset.rolling;
    element.replaceChildren(element.textContent);
  };
  for(const [i,wheel] of wheels.entries()){
    const frames=[{transform:"translateY("+(plan.direction*120)+"%)"},{transform:"translateY(0)"}];
    // When 100 becomes 99, give the departing hundreds place its own exit.
    if(!wheel.textContent){frames[0].width="1ch";frames[1].width="0ch";}
    const animation=wheel.animate(frames,{
      duration:420,delay:32*i,fill:"backwards",easing:"cubic-bezier(.23,.68,.2,1)"
    });
    if(i===wheels.length-1)animation.onfinish=animation.oncancel=done;
  }
}

export function animateScoreDigits(root){
  if(!root?.querySelectorAll)return;
  const skip=motionDisabled()||document.hidden||window.matchMedia?.("(forced-colors: active)")?.matches;
  for(const element of root.querySelectorAll("[data-roll-key]")){
    const {rollKey:key,rollFrom}=element.dataset;
    if(!key||element.childElementCount)continue;
    const text=element.textContent;
    if(!scorePattern.test(text)){scoreHistory.delete(key);continue;}
    const previous=scoreHistory.get(key)??rollFrom;
    scoreHistory.delete(key);
    scoreHistory.set(key,text);
    if(scoreHistory.size>512)scoreHistory.delete(scoreHistory.keys().next().value);
    if(skip||!element.animate||text===previous||(!previous&&!element.hasAttribute("data-roll-enter")))continue;
    const plan=scoreRollPlan(previous,text);
    if(plan)rollScore(element,plan);
  }
}

export function animatePlayerSeasonRows(root=document,{baseDelay=0}={}){
  const scope=root?.closest?.(".player-season-data-card")||root;
  const table=scope?.matches?.("#playerSeasonTable")?scope:scope?.querySelector?.("#playerSeasonTable");
  const cards=scope?.matches?.("#playerSeasonCards")?scope:scope?.querySelector?.("#playerSeasonCards");
  if(!table&&!cards)return;
  // Table and cards mirror the same metrics. Never tween their text through
  // shared number history: cancelling one layout can strand the other on old scores.
  playerSeasonRowsTween?.kill?.();
  playerSeasonRowsTween=null;
  const visibleRows=[...(table?.querySelectorAll("tr")||[]),...(cards?.querySelectorAll(".player-season-summary-card")||[])]
    .filter(element=>element.getClientRects().length).slice(0,8);
  if(!motionDisabled()&&visibleRows.length){
    playerSeasonRowsTween=motionEngine().fromTo(visibleRows,{autoAlpha:.7,y:MOAP_MOTION.distance.micro},{autoAlpha:1,y:0,duration:.24,delay:baseDelay,stagger:MOAP_MOTION.stagger.micro,ease:MOAP_MOTION.ease.enter,clearProps:"opacity,visibility,transform",onComplete:()=>{playerSeasonRowsTween=null;}});
  }
}

function animatePlayerHonorRows(root,{delay=0}={}){
  playerHonorTween?.kill?.();
  playerHonorTween=null;
  const rows=[...root?.querySelectorAll?.("#profileHonorList .profile-honor-row")||[]];
  if(motionDisabled()||!rows.length)return;
  playerHonorTween=motionEngine().fromTo(rows,{autoAlpha:.7,y:MOAP_MOTION.distance.micro},{autoAlpha:1,y:0,duration:.22,delay,stagger:MOAP_MOTION.stagger.fast,ease:MOAP_MOTION.ease.enter,clearProps:"opacity,visibility,transform",onComplete:()=>{playerHonorTween=null;}});
}

function mobileMotion(){
  return Boolean(window.matchMedia?.("(max-width: 760px)")?.matches);
}

function directChildren(root,selector){
  return root?.querySelectorAll ? [...root.querySelectorAll(selector)] : [];
}

function clearExtendedMotionProps(elements,extra=""){
  const gsap=motionEngine();
  const list=toElements(elements);
  if(!gsap||!list.length)return;
  const props=["opacity","visibility","transform",extra].filter(Boolean).join(",");
  gsap.set(list,{clearProps:props});
}

function clearPlayerTrendInteraction(){
  playerTrendInteractionCleanup?.();
  playerTrendInteractionCleanup=null;
}

function clearPlayerTrendReveal(){
  playerTrendRevealObserver?.disconnect?.();
  playerTrendRevealObserver=null;
  playerTrendRevealToken+=1;
}

function bindPlayerTrendInteraction(root){
  clearPlayerTrendInteraction();
  const chart=root?.querySelector?.("#trendChart")||root;
  const wrap=chart?.closest?.(".trend-wrap");
  const tooltip=wrap?.querySelector?.(".trend-tooltip");
  const guide=chart?.querySelector?.(".trend-guide");
  const dots=chart?.querySelectorAll ? [...chart.querySelectorAll(".trend-dot")] : [];
  const persistentDot=dots.at(-1);
  const finePointer=window.matchMedia?.("(hover:hover) and (pointer:fine)")?.matches;
  if(!chart||!wrap||!tooltip||!guide||!dots.length||!finePointer)return;

  const gsap=motionEngine();
  const reduced=motionDisabled();
  const baseRadius=Number(dots[0]?.getAttribute("r")||3.2);
  const activeRadius=4.35;
  let activeDot=null;
  const title=tooltip.querySelector("[data-trend-title]");
  const date=tooltip.querySelector("[data-trend-date]");
  const mvp=tooltip.querySelector("[data-trend-mvp]");
  const score=tooltip.querySelector("[data-trend-score]");
  const total=tooltip.querySelector("[data-trend-total]");
  gsap.set(dots,{attr:{r:baseRadius},clearProps:"transform,transformOrigin"});

  const hide=()=>{
    chart.classList.remove("is-inspecting");
    if(activeDot){
      activeDot.classList.remove("is-active");
      gsap.killTweensOf(activeDot);
      if(activeDot===persistentDot){
        gsap.set(activeDot,{autoAlpha:.9,attr:{r:baseRadius},scale:1});
      }else if(reduced)gsap.set(activeDot,{autoAlpha:0,attr:{r:baseRadius}});
      else gsap.to(activeDot,{autoAlpha:0,attr:{r:baseRadius},duration:.12,ease:"power1.out",overwrite:true});
      activeDot=null;
    }
    tooltip.setAttribute("aria-hidden","true");
    gsap.killTweensOf([tooltip,guide]);
    if(reduced){
      gsap.set([tooltip,guide],{autoAlpha:0});
    }else{
      gsap.to(tooltip,{autoAlpha:0,duration:.12,ease:"power1.out",overwrite:true});
      gsap.to(guide,{autoAlpha:0,duration:.1,ease:"power1.out",overwrite:true});
    }
  };

  const show=dot=>{
    chart.classList.add("is-inspecting");
    if(activeDot!==dot){
      if(activeDot){
        activeDot.classList.remove("is-active");
        gsap.killTweensOf(activeDot);
        if(activeDot===persistentDot)gsap.set(activeDot,{autoAlpha:.9,attr:{r:baseRadius},scale:1});
        else gsap.to(activeDot,{autoAlpha:0,attr:{r:baseRadius},duration:reduced?0:.1,ease:"power1.out",overwrite:true});
      }
      activeDot=dot;
      activeDot.classList.add("is-active");
      gsap.killTweensOf(activeDot);
      gsap.to(activeDot,{autoAlpha:1,attr:{r:reduced?baseRadius:activeRadius},duration:reduced?0:.16,ease:"power2.out",overwrite:true});
    }

    const season=dot.dataset.season||"";
    const round=dot.dataset.round||"";
    const dateValue=dot.dataset.date||"";
    const isMvp=dot.dataset.mvp==="true";
    if(title)title.textContent=[season,round?("第"+round+"场"):""].filter(Boolean).join(" · ");
    if(date){date.textContent=dateValue;date.hidden=!dateValue;}
    if(mvp){mvp.textContent="MVP";mvp.hidden=!isMvp;}
    if(score){
      score.textContent="本场积分 "+(dot.dataset.score||"");
      const raw=Number(dot.dataset.scoreValue);
      score.classList.toggle("score-pos",raw>=0);
      score.classList.toggle("score-neg",raw<0);
    }
    if(total)total.textContent="累计积分 "+(dot.dataset.cumulative||"");

    const cx=Number(dot.getAttribute("cx")||0);
    const dotRect=dot.getBoundingClientRect();
    const wrapRect=wrap.getBoundingClientRect();
    const px=dotRect.left+dotRect.width/2-wrapRect.left;
    const py=dotRect.top+dotRect.height/2-wrapRect.top;
    const tooltipWidth=tooltip.offsetWidth||160;
    const tooltipHeight=tooltip.offsetHeight||82;
    const x=Math.max(8,Math.min(wrapRect.width-tooltipWidth-8,px-tooltipWidth/2));
    const above=py-tooltipHeight-12;
    const y=above>=8?above:Math.min(wrapRect.height-tooltipHeight-8,py+14);

    tooltip.setAttribute("aria-hidden","false");
    gsap.killTweensOf([tooltip,guide]);
    if(reduced){
      gsap.set(tooltip,{x,y,autoAlpha:1});
      gsap.set(guide,{attr:{x1:cx,x2:cx},autoAlpha:1});
    }else{
      gsap.to(tooltip,{x,y,autoAlpha:1,duration:.16,ease:"power2.out",overwrite:true});
      gsap.to(guide,{attr:{x1:cx,x2:cx},autoAlpha:1,duration:.16,ease:"power2.out",overwrite:true});
    }
  };

  const handleMove=event=>{
    if(event.pointerType==="touch")return;
    let nearest=null;
    let nearestDistance=Infinity;
    dots.forEach(dot=>{
      const rect=dot.getBoundingClientRect();
      const nodeX=rect.left+rect.width/2;
      const nodeY=rect.top+rect.height/2;
      const distance=Math.hypot(nodeX-event.clientX,nodeY-event.clientY);
      if(distance<nearestDistance){
        nearest=dot;
        nearestDistance=distance;
      }
    });
    if(!nearest||nearestDistance>44){
      hide();
      return;
    }
    show(nearest);
  };
  const handleLeave=()=>hide();
  const handleResize=()=>{if(activeDot)show(activeDot);};
  const resizeObserver=typeof ResizeObserver==="function"?new ResizeObserver(handleResize):null;

  chart.addEventListener("pointermove",handleMove,{passive:true});
  chart.addEventListener("pointerleave",handleLeave,{passive:true});
  window.addEventListener("resize",handleResize,{passive:true});
  resizeObserver?.observe(chart);
  playerTrendInteractionCleanup=()=>{
    chart.removeEventListener("pointermove",handleMove);
    chart.removeEventListener("pointerleave",handleLeave);
    window.removeEventListener("resize",handleResize);
    resizeObserver?.disconnect();
    hide();
    gsap.killTweensOf(dots);
    gsap.set(dots,{attr:{r:baseRadius},clearProps:"opacity,visibility,transform,transformOrigin"});
    gsap.set([tooltip,guide],{clearProps:"opacity,visibility,transform"});
  };
}

export function animatePlayerTrend(root,{delay=0,force=false}={}){
  const chart=root?.querySelector?.("#trendChart")||root;
  const line=chart?.querySelector?.(".trend-line");
  const reveal=chart?.querySelector?.(".trend-area-reveal");
  const dots=chart?.querySelectorAll ? [...chart.querySelectorAll(".trend-dot")] : [];
  const latest=dots.at(-1);
  const frame=chart?.closest?.(".trend-wrap")||chart;
  chart?.classList?.remove("trend-ambient-ready");
  playerTrendTimeline?.kill();
  playerTrendTimeline=null;
  clearPlayerTrendReveal();
  clearPlayerTrendInteraction();

  if(!line){
    clearExtendedMotionProps([line,reveal,frame].filter(Boolean),"strokeDasharray,strokeDashoffset,transformOrigin");
    return;
  }

  let length=0;
  try{length=line.getTotalLength();}catch{return;}
  const gsap=motionEngine();
  const animated=[line,reveal].filter(Boolean);
  clearExtendedMotionProps(animated,"strokeDasharray,strokeDashoffset,transformOrigin");

  const showStable=()=>{
    clearExtendedMotionProps(animated,"strokeDasharray,strokeDashoffset,transformOrigin");
    gsap.set(line,{strokeDasharray:"none",strokeDashoffset:0});
    if(reveal)gsap.set(reveal,{scaleX:1,transformOrigin:"left center"});
    if(latest)gsap.set(latest,{autoAlpha:.9,scale:1,transformOrigin:"center",attr:{r:Number(latest.getAttribute("r")||3.2)}});
    chart?.classList?.add("trend-ambient-ready");
    bindPlayerTrendInteraction(root);
  };

  if(motionDisabled()||(!force&&playerTrendPlayed.has(root))){
    playerTrendPlayed.add(root);
    showStable();
    return;
  }

  const playToken=playerTrendRevealToken;
  const play=()=>{
    if(playToken!==playerTrendRevealToken||!line.isConnected)return;
    playerTrendPlayed.add(root);
    const mobile=mobileMotion();
    const duration=force?(mobile?.72:.74):(mobile?.78:.98);
    const areaDelay=.08;
    const areaDuration=Math.max(.34,duration*.9);
    gsap.killTweensOf([frame,line,reveal,...dots].filter(Boolean));
    gsap.set(frame,{autoAlpha:.96});
    gsap.set(line,{strokeDasharray:length,strokeDashoffset:length});
    if(reveal)gsap.set(reveal,{scaleX:0,transformOrigin:"left center"});
    if(dots.length)gsap.set(dots,{autoAlpha:0,scale:.88,transformOrigin:"center",attr:{r:Number(dots[0]?.getAttribute("r")||3.2)}});

    playerTrendTimeline=gsap.timeline({
      delay,
      onComplete:()=>{
        clearExtendedMotionProps(animated,"strokeDasharray,strokeDashoffset,transformOrigin");
        gsap.set(frame,{clearProps:"opacity,visibility"});
        chart?.classList?.add("trend-ambient-ready");
        playerTrendTimeline=null;
        bindPlayerTrendInteraction(root);
      }
    })
      .to(frame,{autoAlpha:1,duration:.18,ease:"power1.out"},0)
      .to(line,{strokeDashoffset:0,duration,ease:"power1.inOut"},0);
    if(reveal)playerTrendTimeline.to(reveal,{scaleX:1,duration:areaDuration,ease:"power1.inOut"},areaDelay);
    if(latest)playerTrendTimeline.to(latest,{autoAlpha:.9,scale:1,duration:mobile?.18:.2,ease:"power1.out"},duration+.04);
  };

  if(typeof IntersectionObserver!=="function"){
    play();
    return;
  }
  const rect=chart.getBoundingClientRect();
  const visible=rect.bottom>0&&rect.top<window.innerHeight&&rect.right>0&&rect.left<window.innerWidth;
  if(visible){
    play();
    return;
  }
  playerTrendRevealObserver=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      playerTrendRevealObserver?.disconnect?.();
      playerTrendRevealObserver=null;
      play();
    }
  },{threshold:.18});
  playerTrendRevealObserver.observe(chart);
}

function animatePlayerDataExperience(root,{delay=0,forceTrend=false}={}){
  animatePlayerSeasonRows(root,{baseDelay:delay+.08});
  animatePlayerTrend(root,{delay:delay+.16,force:forceTrend});
  const bars=[...root.querySelectorAll(".season-dimension .bar i")];
  const gsap=motionEngine();
  if(bars.length&&!motionDisabled()){
    gsap.killTweensOf(bars);
    gsap.fromTo(bars,{scaleX:0,transformOrigin:"left center"},{scaleX:1,duration:mobileMotion()?.44:.56,delay:delay+.12,stagger:mobileMotion()?.055:.075,ease:MOAP_MOTION.ease.data,clearProps:"transform,transformOrigin"});
  }
}

function stopPlayerDataExperience(root){
  playerTrendTimeline?.kill();
  playerTrendTimeline=null;
  clearPlayerTrendReveal();
  clearPlayerTrendInteraction();
  const chart=root?.querySelector?.("#trendChart");
  chart?.classList?.remove("trend-ambient-ready");
  const trendParts=chart?[chart.querySelector(".trend-line"),chart.querySelector(".trend-area-reveal"),...chart.querySelectorAll(".trend-dot")].filter(Boolean):[];
  clearExtendedMotionProps(trendParts,"strokeDasharray,strokeDashoffset,transformOrigin");
  const trendFrame=chart?.closest?.(".trend-wrap");
  clearExtendedMotionProps(trendFrame);
  const dimensionBars=root?.querySelectorAll ? [...root.querySelectorAll(".season-dimension .bar i")] : [];
  motionEngine()?.killTweensOf?.(dimensionBars);
  clearExtendedMotionProps(dimensionBars,"transformOrigin");
}

function playerLayers(root){
  return [
    root?.querySelector?.(".player-observatory-identity-column"),
    root?.querySelector?.(".player-season-data-card"),
    root?.querySelector?.(".player-trend-stage")
  ].filter(Boolean);
}

export function animatePlayerCenterEntry(root){
  if(!root)return;
  playerSwitchTimeline?.kill();
  stopPlayerDataExperience(root);
  animatePlayerTrend(root,{delay:.08});
}

export function transitionPlayerProfile({root,update}){
  const interrupted=playerHonorTween?.targets?.()||[];
  playerSwitchTimeline?.kill();
  playerHonorTween?.kill?.();
  playerHonorTween=null;
  stopPlayerDataExperience(root);
  clearMotionProps([...interrupted,...playerLayers(root)]);

  // A selection is committed in the change event. A cancelled animation must
  // never render a previous player over a newer selection or a cloud refresh.
  update();
  animatePlayerDataExperience(root,{delay:.08,forceTrend:true});
  const layers=playerLayers(root);
  if(motionDisabled()||!layers.length)return;
  animatePlayerHonorRows(root,{delay:.1});
  const mobile=mobileMotion();
  const cleanup=()=>{clearMotionProps(layers);playerSwitchTimeline=null;};
  playerSwitchTimeline=motionEngine().fromTo(layers,
    {autoAlpha:.7,y:mobile?4:5},
    {autoAlpha:1,y:0,duration:mobile?.27:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter,
      stagger:mobile?.025:MOAP_MOTION.stagger.fast,onComplete:cleanup,onInterrupt:cleanup}
  );
}

export function animateGoatRanking(root){
  const gsap=motionEngine();
  const rows=directChildren(root,".goat-row");
  goatRankingTimeline?.kill();
  clearMotionProps(rows);
  if(!rows.length||motionDisabled())return;

  const mobile=mobileMotion();
  rows.forEach(row=>{
    const movement=Number(row.dataset.rankMovement||0);
    const y=movement>0?(mobile?3:6):movement<0?(mobile?-3:-6):(mobile?5:8);
    gsap.set(row,{autoAlpha:0,y});
  });
  goatRankingTimeline=gsap.timeline({
    onComplete:()=>{
      clearMotionProps(rows);
      goatRankingTimeline=null;
    }
  }).to(rows,{autoAlpha:1,y:0,duration:mobile?.3:.38,ease:MOAP_MOTION.ease.enter,stagger:mobile?.035:MOAP_MOTION.stagger.fast});
}

export function animateRecordDetails(backdrop,{open,onComplete}={}){
  const gsap=motionEngine();
  const panel=backdrop?.querySelector(".record-modal");
  const header=panel?.querySelector(".record-modal-header");
  const sections=panel?.querySelectorAll ? [...panel.querySelectorAll(".record-modal-section")]:[];
  const footer=panel?.querySelector(".record-modal-footer");
  const internals=[header,...sections,footer].filter(Boolean);
  detailTimeline?.kill();

  if(!backdrop||!panel||motionDisabled()){
    if(!open)onComplete?.();
    return;
  }

  if(open){
    gsap.set(backdrop,{autoAlpha:0});
    gsap.set(panel,{autoAlpha:0,y:10,scale:.99,transformOrigin:"center top"});
    gsap.set(internals,{autoAlpha:0,y:6});
    detailTimeline=gsap.timeline({
      onComplete:()=>{
        gsap.set(backdrop,{clearProps:"opacity,visibility"});
        gsap.set(panel,{clearProps:"opacity,visibility,transform,transformOrigin"});
        clearMotionProps(internals);
        detailTimeline=null;
        onComplete?.();
      }
    })
      .to(backdrop,{autoAlpha:1,duration:.14,ease:"power1.out"})
      .to(panel,{autoAlpha:1,y:0,scale:1,duration:.34,ease:MOAP_MOTION.ease.enter},"-=.06")
      .to(internals,{autoAlpha:1,y:0,duration:.26,stagger:.05,ease:MOAP_MOTION.ease.enter},"-=.22");
    return;
  }

  detailTimeline=gsap.timeline({
    onComplete:()=>{
      gsap.set(backdrop,{clearProps:"opacity,visibility"});
      gsap.set(panel,{clearProps:"opacity,visibility,transform,transformOrigin"});
      detailTimeline=null;
      onComplete?.();
    }
  })
    .to(panel,{autoAlpha:0,y:6,scale:.99,duration:.2,ease:MOAP_MOTION.ease.exit})
    .to(backdrop,{autoAlpha:0,duration:.14,ease:MOAP_MOTION.ease.exit},"-=.1");
}

export function animateMatchDetails(backdrop,{open,onComplete}={}){
  const panel=backdrop?.querySelector(".match-detail-modal");
  const gsap=motionEngine();
  matchDetailTimeline?.kill();
  if(!backdrop||!panel||motionDisabled()){
    if(!open)onComplete?.();
    return;
  }
  if(open){
    gsap.set(backdrop,{autoAlpha:0});
    gsap.set(panel,{autoAlpha:0,scale:.99,y:MOAP_MOTION.distance.enter,transformOrigin:"center top"});
    matchDetailTimeline=gsap.timeline({onComplete:()=>{
      gsap.set(backdrop,{clearProps:"opacity,visibility"});
      gsap.set(panel,{clearProps:"opacity,visibility,transform,transformOrigin"});
      matchDetailTimeline=null;
    }})
      .to(backdrop,{autoAlpha:1,duration:MOAP_MOTION.duration.fast,ease:MOAP_MOTION.ease.enter},0)
      .to(panel,{autoAlpha:1,scale:1,y:0,duration:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter},.04);
    return;
  }
  matchDetailTimeline=gsap.timeline({onComplete:()=>{
    gsap.set(backdrop,{clearProps:"opacity,visibility"});
    gsap.set(panel,{clearProps:"opacity,visibility,transform,transformOrigin"});
    matchDetailTimeline=null;
    onComplete?.();
  }})
    .to(panel,{autoAlpha:0,scale:.99,y:MOAP_MOTION.distance.micro,duration:MOAP_MOTION.duration.fast,ease:MOAP_MOTION.ease.exit},0)
    .to(backdrop,{autoAlpha:0,duration:MOAP_MOTION.duration.fast,ease:MOAP_MOTION.ease.exit},.06);
}
