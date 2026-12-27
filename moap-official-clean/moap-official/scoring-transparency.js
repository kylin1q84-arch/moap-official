import { OVR_DIMENSIONS, OVR_METHODOLOGY } from "./analytics-engine.js";
import { buildProductionGoat } from "./goat-production.js";

const esc=value=>String(value??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,d=1)=>v==null||!Number.isFinite(Number(v))?"—":Number(v).toFixed(d);
const signed=(v,d=1)=>v==null?"—":(v>0?"+":"")+fmt(v,d);
const pct=v=>v==null?"—":fmt(v*100,1)+"%";
const clamp=v=>Math.min(100,Math.max(0,Number(v)||0));
const metric=(v,unit)=>unit==="rate"?pct(v):unit==="ratio"?fmt(v,2)+" 倍":unit==="stars"?fmt(v,2)+" 星":fmt(v,2)+" 分";
const seasonNo=s=>Number(String(s).replace(/\D/g,""))||0;
const order=(a,b)=>String(a.date).localeCompare(String(b.date))||seasonNo(a.season)-seasonNo(b.season)||Number(a.round)-Number(b.round)||String(a.matchId).localeCompare(String(b.matchId));
const GOAT_NAMES={performance:"竞技表现",mvp:"MVP影响力",honors:"官方荣誉",records:"历史纪录",stability:"生涯稳定性"};
const GOAT_SUB={
 performance:[["平均名次百分位","finishScore",15],["单场相对得分","relativeScore",10],["正分率","nonNegativeScore",10]],
 mvp:[["机会修正MVP","opportunityScore",10],["MVP星级质量","starQualityScore",5]],
 stability:[["有效赛季","seasonCountScore",5],["出勤率","attendanceScore",5],["跨赛季稳定性","crossSeasonScore",5],["四/五人轮换场适应","formatAdaptabilityScore",5]]
};
export function buildGoatSeasonHistory(state){
 const official=[...(state.goatMatches||[])].filter(m=>!m.status||m.status==="official").sort(order);
 const seasons=[...new Set(official.map(m=>m.season))].sort((a,b)=>seasonNo(a)-seasonNo(b));
 return seasons.map(season=>{
   const cutoff=official.filter(m=>m.season===season).at(-1);
   const prefix=official.filter(m=>order(m,cutoff)<=0);
   const rows=prefix.length===official.length?state.goat:buildProductionGoat(state.players,prefix,{}, {}, [],state.seasons,official).rows;
   return {season,date:cutoff.date,rows:(rows||[]).map(r=>({playerId:r.playerId,index:r.games>0?r.goatIndex:null,rank:r.rank??null,games:r.games}))};
 });
}
let cacheState,cacheHistory;
function cachedHistory(state){if(cacheState!==state||!cacheHistory){cacheHistory=buildGoatSeasonHistory(state);cacheState=state;}return cacheHistory;}
export function goatDetailsHtml(row,methodology,state){
 if(!row)return '<p class="muted">暂无评分数据。</p>';
 const p=row.performanceRaw||{},m=row.mvpRaw||{},h=row.honorRaw||{},r=row.recordRaw||{},s=row.stabilityRaw||{};
 const inputs={
  performance:[["平均名次百分位",pct(p.finishPercentile)],["相对得分百分位",pct(p.relativeScorePercentile)],["正分率",pct(p.nonNegativeRate)]],
  mvp:[["实际MVP / 理论机会",fmt(m.actualMvps,0)+" / "+fmt(m.expectedMvps,2)],["机会转化率",fmt(m.opportunityRatio,2)+" 倍"],["平均星级",fmt(m.averageStar,2)]],
  honors:[["H001 / H003 / H002",[h.H001,h.H003,h.H002].map(x=>fmt(x,0)).join(" / ")],["加权荣誉值",fmt(h.weightedValue,2)],["公式","min(20, 加权值 × 4)"]],
  records:[["S / A / B 级",[r.S,r.A,r.B].map(x=>fmt(x,0)).join(" / ")],["加权纪录值",fmt(r.weighted,2)],["公式","min(10, 3S + 2A + B)"]],
  stability:[["有效赛季",fmt(s.validSeasons,0)],["出勤率",pct(s.attendanceRate)],["四人 / 五人轮换场样本",fmt(s.fourGames,0)+" / "+fmt(s.fiveGames,0)]]
 };
 const raw={performance:p,mvp:m,stability:s};
 const dimensions=Object.entries(GOAT_NAMES).map(([key,label])=>{
   const b=row.breakdown?.[key];if(!b)return "";
   const prev=row.previousBreakdown?.[key]?.score;
   return '<section class="score-dimension"><div class="score-dimension-head"><strong>'+esc(label)+'</strong><b>'+fmt(b.score,2)+' / '+fmt(b.max,0)+'</b></div><meter min="0" max="100" value="'+clamp(b.score/b.max*100)+'" aria-label="'+esc(label)+'"></meter><p class="score-meta">距满分 '+fmt(b.max-b.score,2)+' · 上一场变化 '+signed(prev==null?null:b.score-prev,2)+'</p><dl class="score-inputs">'+(inputs[key]||[]).map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>').join("")+(GOAT_SUB[key]||[]).map(([name,k,max])=>'<div><dt>'+esc(name.endsWith("得分")?name:name+"得分")+'</dt><dd>'+fmt(raw[key]?.[k],2)+' / '+max+'</dd></div>').join("")+'</dl></section>';
 }).join("");
 return '<div class="score-hero"><div><span>历史 GOAT 指数</span><strong>'+fmt(row.goatIndex)+'</strong></div><div><b>'+esc(row.rank==null?"暂定指数":"历史第 "+row.rank+" 名")+'</b><small>有效正式牌局 '+fmt(row.games,0)+' 场 · 上一场 '+signed(row.indexChange)+'</small><small>满分100 · 正式排名至少20场</small></div></div>'+goatHistoryHtml(state,row.playerId)+'<div class="score-dimension-grid">'+dimensions+'</div><details class="score-rules"><summary>GOAT 完整评分规则</summary><p>'+esc(methodology)+'</p><p>各维得分保留两位小数后相加，最终指数保留一位小数；分项变化为上次正式牌局截点对比。</p></details>';
}
export function ovrEvidenceHtml(row){
 const e=row?.ovrEvidence;
 if(!e||row.rating==null)return '<p class="muted">暂无有效参赛样本，暂不评分。</p>';
 const dimensions=OVR_DIMENSIONS.map(([label,key,weight])=>{
  const raw=e.rawDimensionScores[key]*100,adjusted=e.adjustedDimensionScores[key],contribution=adjusted*weight/100;
  const metrics=e.dimensions[key].map(item=>'<div class="score-metric"><div><b>'+esc(item.label)+'</b><strong>'+esc(metric(item.value,item.unit))+'</strong></div><small>总权重 '+item.weight+'% · 锚点得分 '+fmt(item.normalized*100,1)+'/100</small><p class="score-anchors">'+item.anchors.map(([x,y])=>esc(metric(x,item.unit))+' → '+fmt(y*100,0)).join(" · ")+'</p></div>').join("");
  return '<section class="score-dimension"><div class="score-dimension-head"><strong>'+esc(label)+' <small>'+weight+'%</small></strong><b>'+fmt(adjusted,1)+'</b></div><meter min="0" max="100" value="'+clamp(adjusted)+'" aria-label="'+esc(label)+'"></meter><p class="score-meta">原始 '+fmt(raw,1)+' · 加权贡献 '+fmt(contribution,2)+' / '+weight+'</p>'+metrics+'</section>';
 }).join("");
 return '<div class="score-formula"><strong>综合能力 '+fmt(e.composite,2)+'/100 → OVR '+fmt(row.rating,0)+'</strong><p>OVR = 四舍五入(50 + 49 × 综合能力 / 100)。各维样本系数 '+fmt(e.reliability,2)+' = min(1, 有效场次 / 10)。'+(row.provisional?'样本不足10场：各维向50/100收缩。':'样本已达10场，无需收缩。')+'</p><p>各指标在固定锚点间线性插值，超出端点则封顶；下列加权贡献使用未舍入的维度分，显示值可能有舍入差。</p></div><div class="score-dimension-grid">'+dimensions+'</div><details class="score-rules"><summary>OVR 完整评分规则</summary><p>'+esc(OVR_METHODOLOGY)+'</p><p>MVP实际次数 '+fmt(e.actualMvp,0)+' / 理论机会 '+fmt(e.expectedMvp,2)+'；爆发≥50，极端负分≤−40，零分计为正分。</p></details>';
}

// The profile reads the same scored rows as the status center. Only open
// the calculation evidence and replay historical GOAT scores on demand.
function ratingScopes(state,pid){
 const career=state.statusCenter?.rankings?.find(r=>r.playerId===pid)?.career;
 const history=new Map((career?.seasonHistory||[]).map(r=>[r.season,r]));
 const seasons=[...new Set((state.matches||[]).map(m=>m.season).filter(Boolean))]
   .sort((a,b)=>seasonNo(a)-seasonNo(b));
 return {career,seasons,history};
}

function seasonSummary(seasons,history){
 const last=seasons.at(-1),before=seasons.at(-2);
 const curr=history.get(last),prev=history.get(before);
 if(!last)return "暂无赛季评分";
 if(curr?.rating==null)return last+" 暂无有效参赛数据";
 if(curr.provisional)return last+" 已参赛 "+curr.sampleGames+" 场，OVR 暂定。";
 if(prev?.rating==null||prev.provisional)return last+" 已参赛 "+curr.sampleGames+" 场，暂无可比的上一赛季评分。";
 const delta=curr.rating-prev.rating;
 const changes=OVR_DIMENSIONS.map(([name,key])=>({name,delta:curr.dimensionScores?.[key]-prev.dimensionScores?.[key]}))
   .filter(d=>Number.isFinite(d.delta)&&d.delta!==0).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
 const rises=changes.filter(d=>d.delta>0),falls=changes.filter(d=>d.delta<0);
 const phrase=(items,n,verb)=>items.slice(0,n).map(d=>d.name).join("、")+verb;
 const parts=[];
 if(rises.length)parts.push(phrase(rises,falls.length&&delta<0?1:2,"提升"));
 if(falls.length)parts.push(phrase(falls,rises.length&&delta>=0?1:2,"下降"));
 if(delta<0)parts.reverse();
 return last+" 较 "+before+(delta?" "+signed(delta,0)+" 分":" 持平")+(parts.length?"，"+parts.join("，"):"")+"。";
}

// The lettering is specific to both a player and the spelling approved for them.
const inkNames=new Map([
 ["P001","罗海泓"],["P002","陈丰"],["P003","陈毓圣"],["P004","吴韬骏"],["P005","陈荣升"]
]);

export function initPlayerInk(root=document.documentElement, sheet=new Image()){
 // Keep the readable text if the asset is missing, invalid or still loading.
 sheet.onload=()=>{
   if(sheet.naturalWidth!==1024||sheet.naturalHeight!==1536)return;
   root.style.setProperty("--player-ink-sheet",`url("${sheet.src}")`);
   root.classList.add("player-ink-ready");
 };
 sheet.src=new URL("./assets/player-ink-v1.webp",import.meta.url).href;
}

export function featuredPlayerNameHtml(id,name,place){
 const ink=name && inkNames.get(id)===name ? ` data-player-ink="${id}"` : "";
 return `<span${ink} data-name-shine="${esc(place)}">${esc(name)}</span>`;
}

export function rankedPlayerNameHtml(row,place){
 const name=esc(row.player||"—");
 if(row.rank!==1||name==="—"||!["goat","goat-rank","status"].includes(place))return name;
 if(place==="goat"||place==="status")return featuredPlayerNameHtml(row.playerId,row.player,place);
 return `<span data-name-shine="${place}">${name}</span>`;
}

export function profileBriefHtml(state,pid){
 const player=state.players.find(p=>p.playerId===pid);
 if(!player)return "";
 const {career,seasons,history}=ratingScopes(state,pid);
 const goat=state.goat?.find(r=>r.playerId===pid);
 const playerKey=esc(pid);
 const buttons=seasons.map(season=>{
   const row=history.get(season);
   return `<button type="button" data-ovr-player="${playerKey}" data-ovr-scope="${esc(season)}" aria-haspopup="dialog"
     aria-label="${esc(season)} OVR ${fmt(row?.rating,0)}${row?.provisional?' 暂定':''}，查看明细"><span>${esc(season)}</span><b>${fmt(row?.rating,0)}</b>${row?.provisional?'<small>暂定</small>':''}</button>`;
 }).join("");
 return `<div class="profile-brief">
   <div class="brief-identity">
     <small>牌手档案 · ${playerKey}</small>
     <h3>${featuredPlayerNameHtml(pid,player.name,"profile")}</h3>
     <p>生涯 ${fmt(career?.games,0)} 场 <span>·</span> <b class="${career?.total<0?'score-neg':'score-pos'}">${signed(career?.total,0)} 分</b></p>
   </div>
   <div class="brief-ratings">
     <button class="brief-ovr" type="button" data-ovr-player="${playerKey}" data-ovr-scope="all" aria-haspopup="dialog">
       <span>生涯 OVR <i aria-hidden="true">↗</i></span>
       <b${Number.isFinite(career?.overallRating)?` data-score-light="gold" data-roll-key="profile-ovr-${playerKey}"`:""}>${fmt(career?.overallRating,0)}</b><small>${career?.provisional?"暂定评分":"评分明细"}</small>
     </button>
     <button class="brief-goat" type="button" data-goat-detail="${playerKey}" aria-haspopup="dialog" ${goat?"":"disabled"}>
       <span>GOAT 指数 <i aria-hidden="true">↗</i></span>
       <b${Number.isFinite(goat?.goatIndex)?` data-score-light="jade" data-roll-key="profile-goat-${playerKey}"`:""}>${fmt(goat?.goatIndex)}</b><small>${goat?.rank==null?"暂定指数":goat.rank===1?"当前 GOAT":"历史第 "+esc(goat.rank)+" 名"}</small>
     </button>
   </div>
   <div class="brief-comparison">
     <div class="brief-season-row"><span>赛季 OVR</span><div class="brief-seasons" role="group" aria-label="各赛季 OVR 评分明细">${buttons}</div></div>
     <p>${esc(seasonSummary(seasons,history))}</p>
   </div>
 </div>`;
}

function goatHistoryHtml(state,pid){
 if(!state?.goatMatches?.length)return "";
 const points=cachedHistory(state).map(item=>{
   const r=item.rows.find(r=>r.playerId===pid);
   return {season:item.season,value:r?.index,provisional:r?.rank==null&&r?.index!=null};
 });
 if(!points.some(p=>p.value!=null))return "";
 const x=i=>(i+.5)*100/points.length;
 const y=value=>100-clamp(value);
 const lines=points.map(({value},i)=>i&&value!=null&&points[i-1].value!=null?
   `<line x1="${x(i-1)}" y1="${y(points[i-1].value)}" x2="${x(i)}" y2="${y(value)}" vector-effect="non-scaling-stroke"/>`:"").join("");
 const labels=points.map(({season,value,provisional})=>
   `<div>${value!=null?`<b style="bottom:${clamp(value)}%">${fmt(value)}${provisional?"*":""}</b>`:'<b>—</b>'}<span>${esc(season)}</span></div>`).join("");
 return `<section class="goat-history"><h3>GOAT 生涯指数轨迹</h3>
   <p class="score-meta">截至各赛季最后一场的累计指数${points.some(p=>p.provisional)?" · * 表示暂定指数":""}</p>
   <div class="goat-history-scroll"><div class="goat-history-plot" style="min-width:${points.length*66}px">
     <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${labels}
   </div></div></section>`;
}


export function renderAbilityProfile(root,state,pid,scope="all"){
 const {career,seasons,history}=ratingScopes(state,pid);
 const current=scope==="all"?career:history.get(scope);
 const previous=scope==="all"?null:history.get(seasons[seasons.indexOf(scope)-1]);
 const tabs=["all",...seasons].map(id=>
   `<button type="button" data-ability-scope="${esc(id)}" aria-pressed="${scope===id}" class="${scope===id?'is-active':''}">${id==="all"?"生涯":esc(id)}</button>`
 ).join("");
 const nav=`<div class="ability-scope" role="group" aria-label="能力评分范围">${tabs}</div>`;
 if(current?.rating==null){
   root.innerHTML=nav+'<p class="muted">该范围暂无有效参赛数据，不生成评分。</p>';
   return;
 }
 const values=OVR_DIMENSIONS.map(([name,key,weight])=>({
   name,weight,value:current.dimensionScores[key],prior:previous?.dimensionScores?.[key]
 }));
 const byScore=[...values].sort((a,b)=>b.value-a.value);
 const comparisons=previous?.rating!=null;
 const bars=values.map(({name,weight,value,prior})=>{
   const diff=prior==null?null:Number((value-prior).toFixed(1));
   return `<div><span>${esc(name)} <small>${weight}%</small></span>
     <meter min="0" max="100" value="${clamp(value)}" aria-label="${esc(name)}"></meter>
     <b>${fmt(value)}</b>${comparisons?`<small class="${diff>0?'score-pos':diff<0?'score-neg':''}">${signed(diff)}</small>`:""}</div>`;
 }).join("");
 const extrema=(score)=>byScore.filter(d=>d.value===score).map(d=>d.name).join("、");
 const strengths=byScore[0].value===byScore.at(-1).value?"各维评分相同":
   `<span>相对优势 <b>${extrema(byScore[0].value)}</b></span><span>相对短板 <b>${extrema(byScore.at(-1).value)}</b></span>`;
 const peak=[...history.values()].filter(r=>r.rating!=null&&!r.provisional).sort((a,b)=>b.rating-a.rating)[0];
 const caption=scope==="all"?(peak?`赛季峰值 ${esc(peak.season)} · ${fmt(peak.rating,0)}`:""):
   career?.overallRating!=null?`较生涯 OVR ${signed(current.rating-career.overallRating,0)}`:"";
 root.innerHTML=`${nav}<div class="score-hero">
   <div><span>${scope==="all"?"生涯":esc(scope)} OVR</span><strong>${fmt(current.rating,0)}</strong></div>
   <div><b>${esc(current.ratingLabel||"")}</b><small>${fmt(current.sampleGames,0)} 场有效参赛 · ${current.provisional?"暂定评分":"正式评分"}</small>${caption?`<small>${caption}</small>`:""}</div>
 </div>
 <div class="ability-strengths">${strengths}</div>
 <div class="ability-dimensions">${bars}</div>
 ${comparisons?`<p class="score-meta">末列为较 ${esc(previous.season)} 的评分变化${current.provisional||previous.provisional?"，含暂定评分":""}。</p>`:""}
 <details class="score-rules"><summary>查看原始指标、评分锚点与加权过程</summary>${ovrEvidenceHtml(current)}</details>`;
}
