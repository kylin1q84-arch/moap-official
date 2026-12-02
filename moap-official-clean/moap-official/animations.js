import { gsap } from "./motion-runtime.js";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const SCENE_ENTRY_ALPHA = .94;
const BUTTON_SELECTOR = "button:not(:disabled), .btn:not(:disabled), [role='button']:not([aria-disabled='true'])";
const NUMBER_SELECTOR = [
  "[data-animate-number]",
  ".kpi-value",
  ".mini-stat strong",
  ".season-core-stats b",
  ".season-rating-hero strong",
  ".season-compare b",
  ".season-dimension b",
  ".command-goat-index strong",
  ".profile-career-ovr b",
  ".record-table tbody td",
  ".record-table tbody td > b",
  ".record-ranking-row > b",
  ".record-info-grid b",
  ".record-modal-header strong",
  "#recordResultCount strong",
  "#matchResultCount",
  ".score-row > b",
  ".monthly-kpis b",
  ".monthly-grid b",
  ".monthly-hero > b",
  ".split-stats strong",
  ".rival-signal strong",
  ".rival-flow-card .rival-flow-net b, .rival-flow-card dd",
  ".rival-pair-direction dd",
  ".goat-score-v2 > b"
].join(",");

export const MOAP_MOTION = Object.freeze({
  duration:Object.freeze({instant:.11,fast:.16,normal:.31,slow:.47,hero:.64,data:.78}),
  distance:Object.freeze({micro:3,small:6,enter:10,hero:14,card:3}),
  stagger:Object.freeze({micro:.03,fast:.045,normal:.06}),
  ease:Object.freeze({enter:"power2.out",exit:"power1.in",data:"power2.out",emphasis:"power3.out"})
});

let initialized = false;
let viewTimeline = null;
let viewMotionTargets=[];
let recordTimeline = null;
let filterTimeline = null;
let detailTimeline = null;
let matchDetailTimeline = null;
let playerEntryTimeline = null;
let playerSwitchTimeline = null;
let playerDataTimeline = null;
let playerSeasonRowsTween = null;
let playerHonorTween = null;
let playerTrendTimeline = null;
let playerTrendInteractionCleanup = null;
const playerTrendPlayed = new WeakSet();
let playerTrendRevealObserver = null;
let playerTrendRevealToken = 0;
let goatRankingTimeline = null;
let shellTimeline = null;
let overviewTimeline = null;
let statusTimeline = null;
let matchTimeline = null;
let matchContentTimeline = null;
let matchRowsTween = null;
let rivalTimeline = null;
let rivalDetailTimeline = null;
let systemTimeline = null;
let entryTimeline = null;
let validationTimeline = null;
let monthlyTimeline = null;
let revealObserver = null;
let pendingReveals=[];
let rivalMatrixInteractionCleanup = null;
const revealedSections = new WeakSet();
const enteredStatusViews = new WeakSet();
const enteredMatchesViews = new WeakSet();
const enteredSystemViews = new WeakSet();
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
  const timelines=[recordTimeline,overviewTimeline,statusTimeline,matchTimeline,rivalTimeline,systemTimeline,entryTimeline,playerEntryTimeline,playerSwitchTimeline,playerDataTimeline,filterTimeline,matchContentTimeline,monthlyTimeline];
  const rowTweens=[matchRowsTween,playerSeasonRowsTween,playerHonorTween];
  const interrupted=[...timelines.flatMap(timelineTargets),...rowTweens.flatMap(tween=>tween?.targets?.()||[])];
  timelines.forEach(killTimeline);
  rowTweens.forEach(killTimeline);
  matchRowsTween=null;
  playerSeasonRowsTween=null;
  playerHonorTween=null;
  recordTimeline=overviewTimeline=statusTimeline=matchTimeline=rivalTimeline=systemTimeline=entryTimeline=playerEntryTimeline=playerSwitchTimeline=playerDataTimeline=filterTimeline=matchContentTimeline=monthlyTimeline=null;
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
  if(main)shellTimeline.fromTo(main,{autoAlpha:0,y:6},{autoAlpha:1,y:0,duration:.4},.16);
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
    if(!target||!target.isConnected||target.matches(".nav-btn"))return;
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
  const indicator=navRoot?.querySelector?.(".nav-active-indicator");
  if(!indicator||!activeButton)return;
  const y=activeButton.offsetTop;
  const height=activeButton.offsetHeight;
  const gsap=motionEngine();
  if(immediate||motionDisabled()||!gsap){
    indicator.style.setProperty("transform",`translate3d(0,${y}px,0)`,motionDisabled()?"important":"");
    indicator.style.height=`${height}px`;
    indicator.style.opacity="1";
    return;
  }
  gsap.killTweensOf(indicator);
  if(indicator.style.getPropertyPriority("transform")==="important"){
    indicator.style.setProperty("transform",indicator.style.getPropertyValue("transform"));
  }
  gsap.set(indicator,{height,autoAlpha:1});
  gsap.to(indicator,{y,duration:.22,ease:"power3.out",overwrite:true});
}

export function transitionView({outgoing,incoming,swap,immediate=false,onEntered}){
  viewTimeline?.kill();
  viewTimeline=null;
  clearMotionProps([...new Set([...viewMotionTargets,outgoing,incoming].filter(Boolean))]);
  viewMotionTargets=[];
  revealObserver?.disconnect();revealObserver=null;
  clearMotionProps(pendingReveals);pendingReveals=[];
  finishNumberTweens(outgoing);
  killEntryMotion();
  if(immediate||motionDisabled()||!outgoing||!incoming||outgoing===incoming){
    swap();
    onEntered?.();
    return;
  }
  const gsap=motionEngine();
  viewMotionTargets=[outgoing,incoming];
  viewTimeline=gsap.timeline({
    onComplete:()=>{
      clearMotionProps([outgoing,incoming]);
      viewMotionTargets=[];
      viewTimeline=null;
    }
  })
    .to(outgoing,{autoAlpha:0,y:-4,duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit})
    .call(()=>{
      swap();
      gsap.set(incoming,{autoAlpha:0,y:MOAP_MOTION.distance.enter});
      onEntered?.();
    })
    .to(incoming,{autoAlpha:1,y:0,duration:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter});
}

function sceneHeaderParts(root){
  return [
    root?.querySelector?.(".hero h2, .status-live-masthead h2, .match-ledger-masthead h2, .rival-intelligence-masthead h2"),
    root?.querySelector?.(".hero p, .status-live-masthead p, .match-ledger-masthead p, .rival-intelligence-masthead p"),
    root?.querySelector?.(".hero > .chip, .hero > label, .hero > div + *, .status-current-leader, .match-ledger-total, .rival-tracked-signal")
  ].filter(Boolean);
}

function addHeaderSequence(timeline,root,position=0){
  const parts=sceneHeaderParts(root);
  if(parts.length)timeline.fromTo(parts,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobileMotion()?5:8},{autoAlpha:1,y:0,duration:mobileMotion()?.27:.32,stagger:mobileMotion()?.035:MOAP_MOTION.stagger.fast},position);
}

function prepareSectionReveals(root,view){
  revealObserver?.disconnect();
  revealObserver=null;
  clearMotionProps(pendingReveals);pendingReveals=[];
  if(!root?.querySelectorAll)return;
  const selectorByView={
    overview:".overview-editorial-recap,.monthly-report-card",
    status:".status-intelligence-stage"
  };
  const selector=selectorByView[view];
  if(!selector)return;
  const candidates=[...root.querySelectorAll(selector)].filter(element=>!revealedSections.has(element));
  if(motionDisabled()||typeof IntersectionObserver==="undefined"){
    clearMotionProps(candidates);
    candidates.forEach(element=>revealedSections.add(element));
    return;
  }
  const belowFold=candidates.filter(element=>element.getBoundingClientRect().top>window.innerHeight*.82);
  if(!belowFold.length)return;
  const gsap=motionEngine();
  gsap.set(belowFold,{autoAlpha:0,y:mobileMotion()?5:9});
  pendingReveals=belowFold;
  const observer=new IntersectionObserver(entries=>{
    if(revealObserver!==observer)return;
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const element=entry.target;
      observer.unobserve(element);
      revealedSections.add(element);
      gsap.to(element,{autoAlpha:1,y:0,duration:mobileMotion()?.28:.4,ease:MOAP_MOTION.ease.enter,clearProps:"opacity,visibility,transform",overwrite:true});
    });
  },{rootMargin:"0px 0px -8% 0px",threshold:.12});
  revealObserver=observer;
  belowFold.forEach(element=>observer.observe(element));
}

function animateOverviewEntry(root){
  const gsap=motionEngine();
  overviewTimeline?.kill();
  const goatCard=root.querySelector(".command-goat-spotlight");
  const goatParts=[...root.querySelectorAll("#overviewGoatHero > *")];
  const metrics=[...root.querySelectorAll("#overviewKpis > .overview-metric")];
  const standingCard=root.querySelector(".command-goat-standing");
  const rankingRows=[...root.querySelectorAll("#goatRanking > .goat-row")];
  const animated=[...sceneHeaderParts(root),goatCard,...goatParts,...metrics,standingCard,...rankingRows].filter(Boolean);
  goatCard?.classList.toggle("motion-atmosphere",!motionDisabled());
  rankingRows[0]?.classList.toggle("motion-leader",!motionDisabled());
  if(motionDisabled()){
    clearMotionProps(animated);
    animateSemanticIcons(root,'[data-motion-icon="crown"]');
    return;
  }
  clearMotionProps(animated);
  const mobile=mobileMotion();
  overviewTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);overviewTimeline=null;}});
  addHeaderSequence(overviewTimeline,root,0);
  overviewTimeline.fromTo(goatCard,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?7:12},{autoAlpha:1,y:0,duration:mobile?.36:.5,ease:MOAP_MOTION.ease.emphasis},.11);
  if(goatParts.length)overviewTimeline.fromTo(goatParts,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?4:7},{autoAlpha:1,y:0,duration:mobile?.3:.38,stagger:mobile?.03:.045,ease:MOAP_MOTION.ease.enter},.22);
  if(metrics.length)overviewTimeline.fromTo(metrics,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?4:6},{autoAlpha:1,y:0,duration:mobile?.27:.34,stagger:mobile?.03:.045,ease:MOAP_MOTION.ease.enter},.39);
  if(standingCard)overviewTimeline.fromTo(standingCard,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?4:6},{autoAlpha:1,y:0,duration:mobile?.3:.36,ease:MOAP_MOTION.ease.enter},.36);
  if(rankingRows.length)overviewTimeline.fromTo(rankingRows,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?3:6},{autoAlpha:1,y:0,duration:mobile?.26:.34,stagger:mobile?.03:.04,ease:MOAP_MOTION.ease.enter},.53);
  animateSemanticIcons(root,'[data-motion-icon="crown"]',{delay:.3,duration:.42});
}

function animateStatusEntry(root){
  const gsap=motionEngine();
  statusTimeline?.kill();
  const signalHead=root.querySelector(".status-signal-stage .status-intelligence-subhead");
  const signals=[...root.querySelectorAll("#statusKpis > .status-signal-cell")];
  const rankingHead=root.querySelector(".status-ranking-stage .status-stage-head");
  const rows=[...root.querySelectorAll("#powerRanking > .status-ranking-row")].slice(0,6);
  const animated=[...sceneHeaderParts(root),signalHead,...signals,rankingHead,...rows].filter(Boolean);
  const firstEntry=!enteredStatusViews.has(root);
  enteredStatusViews.add(root);
  if(motionDisabled()||!firstEntry){
    clearMotionProps(animated);
    animateStatusTrendChanges(root.querySelector("#powerRanking"));
    return;
  }
  clearMotionProps(animated);
  const mobile=mobileMotion();
  statusTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);statusTimeline=null;}});
  addHeaderSequence(statusTimeline,root,0);
  if(signalHead)statusTimeline.fromTo(signalHead,{autoAlpha:SCENE_ENTRY_ALPHA,y:4},{autoAlpha:1,y:0,duration:.26,ease:MOAP_MOTION.ease.enter},.12);
  if(signals.length)statusTimeline.fromTo(signals,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?4:6},{autoAlpha:1,y:0,duration:mobile?.27:.32,stagger:mobile?.03:.045,ease:MOAP_MOTION.ease.enter},.18);
  if(rankingHead)statusTimeline.fromTo(rankingHead,{autoAlpha:SCENE_ENTRY_ALPHA,y:4},{autoAlpha:1,y:0,duration:.27,ease:MOAP_MOTION.ease.enter},.3);
  if(rows.length)statusTimeline.fromTo(rows,{autoAlpha:.6,y:mobile?4:6},{autoAlpha:1,y:0,duration:mobile?.3:.36,stagger:mobile?.035:.05,ease:MOAP_MOTION.ease.enter},.36);
  animateStatusTrendChanges(root.querySelector("#powerRanking"),{delay:.48});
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

function animateMatchesEntry(root){
  const gsap=motionEngine();
  matchTimeline?.kill();
  const query=root.querySelector(".match-query-stage");
  const list=root.querySelector("#matchList");
  const animated=[...sceneHeaderParts(root),query].filter(Boolean);
  const firstEntry=!enteredMatchesViews.has(root);
  enteredMatchesViews.add(root);
  if(motionDisabled()||!firstEntry){
    clearMotionProps(animated);
    return;
  }
  clearMotionProps(animated);
  matchTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);matchTimeline=null;}});
  addHeaderSequence(matchTimeline,root,0);
  if(query)matchTimeline.fromTo(query,{autoAlpha:SCENE_ENTRY_ALPHA,y:4},{autoAlpha:1,y:0,duration:mobileMotion()?.29:.34,ease:MOAP_MOTION.ease.enter},.14);
  matchTimeline.call(()=>animateMatchRows(list,{delay:0}),null,.31);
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

function animateRivalEntry(root){
  const gsap=motionEngine();
  rivalTimeline?.kill();
  const signals=[...root.querySelectorAll("#rivalKpis > .rival-signal")];
  const matrixStage=root.querySelector(".rival-matrix-stage");
  const matrixRows=[...root.querySelectorAll("#netMatrix tbody tr")];
  const summaryRows=[...root.querySelectorAll("#rivalSummaryTable > .rival-summary-row")];
  const flowStage=root.querySelector(".rival-flow-stage");
  const pairLens=root.querySelector(".rival-pair-lens");
  const animated=[...sceneHeaderParts(root),...signals,matrixStage,...matrixRows,pairLens,flowStage,...summaryRows].filter(Boolean);
  bindRivalMatrixFocus(root);
  if(motionDisabled()){
    clearMotionProps(animated);
    return;
  }
  clearMotionProps(animated);
  rivalTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);rivalTimeline=null;}});
  addHeaderSequence(rivalTimeline,root,0);
  if(signals.length)rivalTimeline.fromTo(signals,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobileMotion()?3:5},{autoAlpha:1,y:0,duration:.28,stagger:mobileMotion()?.02:.035,ease:MOAP_MOTION.ease.enter},.12);
  if(matrixStage)rivalTimeline.fromTo(matrixStage,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobileMotion()?4:7},{autoAlpha:1,y:0,duration:mobileMotion()?.3:.38,ease:MOAP_MOTION.ease.enter},.24);
  if(matrixRows.length)rivalTimeline.fromTo(matrixRows,{autoAlpha:SCENE_ENTRY_ALPHA,x:mobileMotion()?-2:-4},{autoAlpha:1,x:0,duration:mobileMotion()?.22:.27,stagger:mobileMotion()?.02:.03,ease:MOAP_MOTION.ease.enter},.34);
  if(pairLens)rivalTimeline.fromTo(pairLens,{autoAlpha:SCENE_ENTRY_ALPHA,y:5},{autoAlpha:1,y:0,duration:.28,ease:MOAP_MOTION.ease.enter},.48);
  if(flowStage)rivalTimeline.fromTo(flowStage,{autoAlpha:SCENE_ENTRY_ALPHA,y:5},{autoAlpha:1,y:0,duration:.3,ease:MOAP_MOTION.ease.enter},.65);
  if(summaryRows.length)rivalTimeline.fromTo(summaryRows,{autoAlpha:SCENE_ENTRY_ALPHA,y:3},{autoAlpha:1,y:0,duration:.22,stagger:.025,ease:MOAP_MOTION.ease.enter},.71);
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

function animateSystemEntry(root){
  const gsap=motionEngine();
  systemTimeline?.kill();
  const masthead=root.querySelector(".system-audit-masthead");
  const signals=[...root.querySelectorAll("#systemKpis > .system-signal")];
  const audit=root.querySelector(".system-audit-stage");
  const release=root.querySelector(".system-release-stage");
  const animated=[masthead,...signals,audit,release].filter(Boolean);
  const firstEntry=!enteredSystemViews.has(root);
  enteredSystemViews.add(root);
  if(motionDisabled()||!firstEntry){
    clearMotionProps(animated);
    animateSemanticIcons(root,'[data-motion-icon="shield"], [data-motion-icon="audit-check"]');
    return;
  }
  clearMotionProps(animated);
  systemTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);systemTimeline=null;}});
  if(masthead)systemTimeline.fromTo(masthead,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobileMotion()?4:6},{autoAlpha:1,y:0,duration:.3,ease:MOAP_MOTION.ease.enter},0);
  if(signals.length)systemTimeline.fromTo(signals,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobileMotion()?3:5},{autoAlpha:1,y:0,duration:.3,stagger:mobileMotion()?.025:.04,ease:MOAP_MOTION.ease.enter},.12);
  if(audit)systemTimeline.fromTo(audit,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.24,ease:MOAP_MOTION.ease.enter},.28);
  if(release)systemTimeline.fromTo(release,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.24,ease:MOAP_MOTION.ease.enter},.32);
  animateSemanticIcons(root,'[data-motion-icon="shield"], [data-motion-icon="audit-check"]',{delay:.34,duration:.4,stagger:.055});
}

function animateEntryCenter(root){
  const gsap=motionEngine();
  entryTimeline?.kill();
  const masthead=root.querySelector(".entry-console-masthead");
  const steps=[...root.querySelectorAll(".entry-step")];
  const validation=root.querySelector("#entryValidation");
  const rules=root.querySelector(".entry-rules");
  const matrix=root.querySelector(".entry-matrix-stage");
  const matrixCheck=root.querySelector("#matchupValidation");
  const commit=root.querySelector(".entry-commit-bar");
  const animated=[masthead,...steps,validation,rules,matrix,matrixCheck,commit].filter(Boolean);
  if(motionDisabled()){
    clearMotionProps(animated);return;
  }
  clearMotionProps(animated);
  entryTimeline=gsap.timeline({onComplete:()=>{clearMotionProps(animated);entryTimeline=null;}});
  if(masthead)entryTimeline.fromTo(masthead,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.22,ease:MOAP_MOTION.ease.enter},0);
  if(steps.length)entryTimeline.fromTo(steps,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.24,stagger:mobileMotion()?.035:.05,ease:MOAP_MOTION.ease.enter},.06);
  if(validation)entryTimeline.fromTo(validation,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.2,ease:MOAP_MOTION.ease.enter},.14);
  if(rules)entryTimeline.fromTo(rules,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.22,ease:MOAP_MOTION.ease.enter},.18);
  if(matrix)entryTimeline.fromTo(matrix,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.24,ease:MOAP_MOTION.ease.enter},.22);
  if(matrixCheck)entryTimeline.fromTo(matrixCheck,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.2,ease:MOAP_MOTION.ease.enter},.26);
  if(commit)entryTimeline.fromTo(commit,{autoAlpha:SCENE_ENTRY_ALPHA},{autoAlpha:1,duration:.22,ease:MOAP_MOTION.ease.enter},.3);
  const checkIcon=root.querySelector('[data-motion-icon="check-circle"]');
  if(checkIcon&&!checkIcon.closest("[data-entry-check-icon]")?.hidden)animateSemanticIcon(checkIcon,{delay:.46,duration:.35});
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
  if(view==="overview")applyAmbientViewState(root,view);
  animateNumbers(root);
  prepareSectionReveals(root,view);
  if(view==="overview")animateOverviewEntry(root);
  else if(view==="records")animateRecordCenterEntry(root);
  else if(view==="status")animateStatusEntry(root);
  else if(view==="player")animatePlayerCenterEntry(root);
  else if(view==="matches")animateMatchesEntry(root);
  else if(view==="rival")animateRivalEntry(root);
  else if(view==="system")animateSystemEntry(root);
  else if(view==="entry")animateEntryCenter(root);
}

function applyAmbientViewState(root,view){
  const enabled=!motionDisabled();
  if(view==="overview"){
    root.querySelector(".command-goat-spotlight")?.classList.toggle("motion-atmosphere",enabled);
    root.querySelector("#goatRanking > .goat-row")?.classList.toggle("motion-leader",enabled);
  }
}

export function animateRecordCenterEntry(root){
  const gsap=motionEngine();
  recordTimeline?.kill();
  if(!root||motionDisabled())return;

  const title=root.querySelector(".records-workbench-masthead");
  const filters=[
    root.querySelector(".record-data-head"),
    root.querySelector(".record-toolbar")
  ].filter(Boolean);
  const regions=[
    root.querySelector(".records-desktop-ranking"),
    root.querySelector("#dataLeaderboardMobile"),
    root.querySelector(".records-desktop-ledger"),
    root.querySelector("#recordLedgerMobile")
  ].filter(Boolean);
  const rows=[...root.querySelectorAll("#dataLeaderboardBody tr, #recordTableBody tr, .records-mobile-data-row, .records-mobile-record")].filter(item=>getComputedStyle(item).display!=="none").slice(0,18);
  const animated=[title,...filters,...regions,...rows].filter(Boolean);
  clearMotionProps(animated);

  recordTimeline=gsap.timeline({
    defaults:{ease:"power2.out"},
    onComplete:()=>{
      clearMotionProps(animated);
      recordTimeline=null;
    }
  });
  if(title)recordTimeline.fromTo(title,{autoAlpha:SCENE_ENTRY_ALPHA,y:8},{autoAlpha:1,y:0,duration:.3});
  if(filters.length)recordTimeline.fromTo(filters,{autoAlpha:SCENE_ENTRY_ALPHA,y:10},{autoAlpha:1,y:0,duration:.32,stagger:.05},"-=.12");
  if(regions.length)recordTimeline.fromTo(regions,{autoAlpha:SCENE_ENTRY_ALPHA,y:12},{autoAlpha:1,y:0,duration:.34,stagger:.06},"-=.14");
  if(rows.length)recordTimeline.fromTo(rows,{autoAlpha:SCENE_ENTRY_ALPHA,y:14},{autoAlpha:1,y:0,duration:.42,stagger:.05},"-=.18");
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
    .filter(element=>element.children.length===0&&!element.hasAttribute("data-player-number"));
  animateNumberCandidates(candidates,root,{duration});
}

export function animatePlayerSeasonNumbers(root=document,{baseDelay=0}={}){
  const scope=root?.closest?.(".player-season-data-card")||root;
  const table=scope?.matches?.("#playerSeasonTable")?scope:scope?.querySelector?.("#playerSeasonTable");
  const cards=scope?.matches?.("#playerSeasonCards")?scope:scope?.querySelector?.("#playerSeasonCards");
  if(!table&&!cards)return;
  const rows=table?[...table.querySelectorAll("tr")]:[];
  const summaryCards=cards?[...cards.querySelectorAll(".player-season-summary-card")]:[];
  const candidates=[...(table?.querySelectorAll("[data-player-number]")||[]),...(cards?.querySelectorAll("[data-player-number]")||[])];
  animateNumberCandidates(candidates,scope,{
    duration:mobileMotion()?.62:.78,
    delayFor:element=>{
      const row=element.closest("tr");
      const card=element.closest(".player-season-summary-card");
      const itemIndex=row?Math.max(0,rows.indexOf(row)):Math.max(0,summaryCards.indexOf(card));
      const isTotal=row?.classList.contains("season-total-row")||card?.classList.contains("is-total");
      return baseDelay+(isTotal ? .16 : itemIndex*.04);
    }
  });
  playerSeasonRowsTween?.kill?.();
  const visibleRows=[...(table?.querySelectorAll("tbody tr")||[]),...(cards?.querySelectorAll(".player-season-summary-card")||[])]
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
  animatePlayerSeasonNumbers(root,{baseDelay:delay+.08});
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
  const gsap=motionEngine();
  playerEntryTimeline?.kill();
  playerSwitchTimeline?.kill();
  stopPlayerDataExperience(root);
  const layers=playerLayers(root);
  const headerParts=sceneHeaderParts(root);
  const identity=[...root?.querySelectorAll?.(".profile-name-block > *")||[]];
  const identityColumn=root?.querySelector?.(".player-observatory-identity-column");
  const progressive=layers.filter(layer=>layer!==identityColumn);
  const animated=[...headerParts,...identity,...progressive].filter(Boolean);
  if(!root||motionDisabled()||!animated.length){
    animatePlayerDataExperience(root);
    return;
  }
  const mobile=mobileMotion();
  clearMotionProps(animated);
  animatePlayerDataExperience(root,{delay:.14});
  animatePlayerHonorRows(root,{delay:.24});
  playerEntryTimeline=gsap.timeline({
    defaults:{ease:MOAP_MOTION.ease.enter},
    onComplete:()=>{
      clearMotionProps(animated);
      playerEntryTimeline=null;
    }
  });
  addHeaderSequence(playerEntryTimeline,root,0);
  if(identity.length)playerEntryTimeline.fromTo(identity,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?4:6},{autoAlpha:1,y:0,duration:mobile?.3:.36,stagger:mobile?.025:.04},.19);
  if(progressive.length)playerEntryTimeline.fromTo(progressive,{autoAlpha:SCENE_ENTRY_ALPHA,y:mobile?5:8},{autoAlpha:1,y:0,duration:mobile?.33:.4,stagger:mobile?.035:.055},.3);
}

export function transitionPlayerProfile({root,update,onUpdated}){
  const gsap=motionEngine();
  playerEntryTimeline?.kill();
  playerSwitchTimeline?.kill();
  const interruptedHonorRows=playerHonorTween?.targets?.()||[];
  playerHonorTween?.kill?.();
  playerHonorTween=null;
  stopPlayerDataExperience(root);
  const before=playerLayers(root);
  clearMotionProps([...before,...interruptedHonorRows]);

  if(motionDisabled()||!before.length){
    update();
    onUpdated?.();
    animatePlayerDataExperience(root);
    return;
  }

  const mobile=mobileMotion();
  let updated=false;
  const applyUpdate=({animate=true}={})=>{
    if(updated)return;
    updated=true;
    update();
    onUpdated?.();
    if(animate){
      animatePlayerDataExperience(root,{delay:.08,forceTrend:true});
      animatePlayerHonorRows(root,{delay:.1});
    }
  };
  playerSwitchTimeline=gsap.timeline({
    onComplete:()=>{
      clearMotionProps(playerLayers(root));
      playerSwitchTimeline=null;
    },
    onInterrupt:()=>{
      applyUpdate({animate:false});
      clearMotionProps([...before,...playerLayers(root)]);
      playerSwitchTimeline=null;
    }
  })
    .to(before,{autoAlpha:0,y:mobile?2:3,duration:MOAP_MOTION.duration.fast,ease:MOAP_MOTION.ease.exit,stagger:.008})
    .call(()=>applyUpdate())
    .fromTo(
      playerLayers(root),
      {autoAlpha:0,y:mobile?4:5},
      {autoAlpha:1,y:0,duration:mobile?.27:MOAP_MOTION.duration.normal,ease:MOAP_MOTION.ease.enter,stagger:mobile?.025:MOAP_MOTION.stagger.fast}
    );
}

export function transitionPlayerData({target,update,onUpdated}){
  const gsap=motionEngine();
  const elements=toElements(target);
  playerDataTimeline?.kill();
  clearMotionProps(elements);
  if(motionDisabled()||!elements.length){
    update();
    onUpdated?.();
    return;
  }

  elements.forEach(element=>element.setAttribute("aria-busy","true"));
  let updated=false;
  const applyUpdate=()=>{if(updated)return;updated=true;update();onUpdated?.();};
  const cleanup=()=>{clearMotionProps(elements);elements.forEach(element=>element.removeAttribute("aria-busy"));playerDataTimeline=null;};
  playerDataTimeline=gsap.to(elements,{autoAlpha:.58,y:-MOAP_MOTION.distance.micro,duration:MOAP_MOTION.duration.instant,ease:MOAP_MOTION.ease.exit,
    onInterrupt:()=>{applyUpdate();cleanup();},
    onComplete:()=>{
      applyUpdate();
      playerDataTimeline=gsap.fromTo(elements,{autoAlpha:.7,y:mobileMotion()?3:MOAP_MOTION.distance.small},{autoAlpha:1,y:0,duration:.25,ease:MOAP_MOTION.ease.enter,onComplete:cleanup,onInterrupt:cleanup});
    }
  });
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
