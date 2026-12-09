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
   const month=String(cutoff.date).slice(0,7);
   const honors=Object.fromEntries((state.players||[]).map(p=>[p.playerId,(state.honors?.[p.playerId]||[]).filter(h=>h.honorId==="H004"&&h.status==="OFFICIAL_AWARDED"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(h.scope)&&h.scope<=month)]));
   const rows=prefix.length===official.length?state.goat:buildProductionGoat(state.players,prefix,honors).rows;
   return {season,date:cutoff.date,rows:(rows||[]).map(r=>({playerId:r.playerId,index:r.games>0?r.goatIndex:null,rank:r.rank??null,games:r.games}))};
 });
}
let cacheState,cacheHistory;
function cachedHistory(state){if(cacheState!==state||!cacheHistory){cacheHistory=buildGoatSeasonHistory(state);cacheState=state;}return cacheHistory;}
export function goatDetailsHtml(row,methodology){
 if(!row)return '<p class="muted">暂无评分数据。</p>';
 const p=row.performanceRaw||{},m=row.mvpRaw||{},h=row.honorRaw||{},r=row.recordRaw||{},s=row.stabilityRaw||{};
 const inputs={
  performance:[["平均名次百分位",pct(p.finishPercentile)],["相对得分百分位",pct(p.relativeScorePercentile)],["正分率",pct(p.nonNegativeRate)]],
  mvp:[["实际MVP / 理论机会",fmt(m.actualMvps,0)+" / "+fmt(m.expectedMvps,2)],["机会转化率",fmt(m.opportunityRatio,2)+" 倍"],["平均星级",fmt(m.averageStar,2)]],
  honors:[["H001 / H003 / H002 / H004",[h.H001,h.H003,h.H002,h.H004].map(x=>fmt(x,0)).join(" / ")],["加权荣誉值",fmt(h.weightedValue,2)],["公式","min(20, 加权值 × 4)"]],
  records:[["S / A / B 级",[r.S,r.A,r.B].map(x=>fmt(x,0)).join(" / ")],["加权纪录值",fmt(r.weighted,2)],["公式","min(10, 3S + 2A + B)"]],
  stability:[["有效赛季",fmt(s.validSeasons,0)],["出勤率",pct(s.attendanceRate)],["四人 / 五人轮换场样本",fmt(s.fourGames,0)+" / "+fmt(s.fiveGames,0)]]
 };
 const raw={performance:p,mvp:m,stability:s};
 const dimensions=Object.entries(GOAT_NAMES).map(([key,label])=>{
   const b=row.breakdown?.[key];if(!b)return "";
   const prev=row.previousBreakdown?.[key]?.score;
   return '<section class="score-dimension"><div class="score-dimension-head"><strong>'+esc(label)+'</strong><b>'+fmt(b.score,2)+' / '+fmt(b.max,0)+'</b></div><meter min="0" max="100" value="'+clamp(b.score/b.max*100)+'" aria-label="'+esc(label)+'"></meter><p class="score-meta">距满分 '+fmt(b.max-b.score,2)+' · 上一场变化 '+signed(prev==null?null:b.score-prev,2)+'</p><dl class="score-inputs">'+(inputs[key]||[]).map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>').join("")+(GOAT_SUB[key]||[]).map(([name,k,max])=>'<div><dt>'+esc(name)+'得分</dt><dd>'+fmt(raw[key]?.[k],2)+' / '+max+'</dd></div>').join("")+'</dl></section>';
 }).join("");
 return '<div class="score-hero"><div><span>历史 GOAT 指数</span><strong>'+fmt(row.goatIndex)+'</strong></div><div><b>'+esc(row.rank==null?"暂定指数":"历史第 "+row.rank+" 名")+'</b><small>有效正式牌局 '+fmt(row.games,0)+' 场 · 上一场 '+signed(row.indexChange)+'</small><small>满分100 · 正式排名至少20场</small></div></div><div class="score-dimension-grid">'+dimensions+'</div><details class="score-rules"><summary>GOAT 完整评分规则</summary><p>'+esc(methodology)+'</p><p>各维得分保留两位小数后相加，最终指数保留一位小数；分项变化为上次正式牌局截点对比。</p></details>';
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
function radar(row){
 const values=OVR_DIMENSIONS.map(([,key])=>clamp(row.dimensionScores?.[key]));
 const point=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/5;return [160+Math.cos(a)*r,135+Math.sin(a)*r];};
 const poly=r=>OVR_DIMENSIONS.map((_,i)=>point(i,r).join(",")).join(" ");
 const shape=values.map((v,i)=>point(i,91*v/100).join(",")).join(" ");
 return '<svg class="ability-radar" viewBox="0 0 320 275" role="img" aria-label="'+esc(OVR_DIMENSIONS.map(([label],i)=>label+" "+fmt(values[i])).join("，"))+'">'+[.25,.5,.75,1].map(r=>'<polygon class="ability-radar-grid" points="'+poly(r*91)+'"/>').join("")+OVR_DIMENSIONS.map((_,i)=>{const [x,y]=point(i,91);return '<line class="ability-radar-axis" x1="160" y1="135" x2="'+x+'" y2="'+y+'"/>';}).join("")+'<polygon class="ability-radar-shape" points="'+shape+'"/>'+values.map((v,i)=>{const [x,y]=point(i,91*v/100);return '<circle class="ability-radar-dot" cx="'+x+'" cy="'+y+'" r="3.3"/>';}).join("")+OVR_DIMENSIONS.map(([label],i)=>{const [x,y]=point(i,115);return '<text x="'+x+'" y="'+y+'" text-anchor="middle" class="ability-radar-label">'+esc(label)+'</text>';}).join("")+'</svg>';
}
function trendChart(points,kind){
 const valid=points.filter(p=>p.value!=null);
 if(!valid.length)return '<p class="muted">暂无有效数据。</p>';
 const W=540,H=144,left=34,right=24,top=15,bottom=34;
 const lo=kind==="ovr"?50:0,hi=100;
 const x=i=>points.length===1?W/2:left+(W-left-right)*i/(points.length-1);
 const y=v=>top+(H-top-bottom)*(1-(v-lo)/(hi-lo));
 const segments=[];let seg=[];
 points.forEach((p,i)=>{if(p.value==null){if(seg.length)segments.push(seg);seg=[];}else seg.push(x(i)+","+y(p.value));});if(seg.length)segments.push(seg);
 return '<svg class="ability-trend-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(valid.map(p=>p.season+" "+p.value).join("，"))+'"><line x1="'+left+'" x2="'+(W-right)+'" y1="'+y(lo)+'" y2="'+y(lo)+'" class="ability-radar-axis"/><text x="2" y="'+(y(hi)+4)+'" class="ability-chart-label">'+hi+'</text><text x="2" y="'+(y(lo)+4)+'" class="ability-chart-label">'+lo+'</text>'+segments.map(a=>'<polyline class="ability-trend-line '+kind+'" points="'+a.join(" ")+'"/>').join("")+points.map((p,i)=>'<text class="ability-chart-label" x="'+x(i)+'" y="'+(H-5)+'" text-anchor="middle">'+esc(p.season)+'</text>'+(p.value==null?'':'<circle class="ability-trend-dot '+kind+'" cx="'+x(i)+'" cy="'+y(p.value)+'" r="4"/><text class="ability-chart-value" x="'+x(i)+'" y="'+(y(p.value)-9)+'" text-anchor="middle">'+fmt(p.value,kind==="ovr"?0:1)+(p.provisional?'*':'')+'</text>')).join("")+'</svg>';
}
export function renderAbilityProfile(root,state,pid,scope="all"){
 const career=state.statusCenter?.rankings?.find(r=>r.playerId===pid)?.career;
 const history=career?.seasonHistory||[],seasons=[...new Set((state.matches||[]).map(m=>m.season))].sort((a,b)=>seasonNo(a)-seasonNo(b));
 const current=scope==="all"?career:history.find(r=>r.season===scope);
 const previous=scope==="all"?null:history.find(r=>r.season===seasons[seasons.indexOf(scope)-1]);
 const goat=state.goat?.find(r=>r.playerId===pid);
 const top=OVR_DIMENSIONS.map(([label,key])=>({label,key,value:current?.dimensionScores?.[key]})).filter(d=>d.value!=null).sort((a,b)=>b.value-a.value);
 const peak=history.filter(r=>r.rating!=null).sort((a,b)=>b.rating-a.rating)[0];
 const points=seasons.map(season=>({season,value:history.find(r=>r.season===season)?.rating??null,provisional:history.find(r=>r.season===season)?.provisional}));
 const goatPoints=cachedHistory(state).map(item=>{const r=item.rows.find(r=>r.playerId===pid);return {season:item.season,value:r?.index??null,provisional:r?.rank==null};});
 const careerScore=career?.overallRating;
 root.innerHTML='<header class="ability-head"><div><span>能力档案 / SCOUTING</span><h3>五维能力分析</h3><p>固定标准 · 生涯与各赛季共用评分模型</p></div><div class="ability-scope" role="group" aria-label="能力评分范围">'+[["all","生涯"],...seasons.map(s=>[s,s])].map(([key,label])=>'<button type="button" data-ability-scope="'+esc(key)+'" aria-pressed="'+(scope===key)+'" class="'+(scope===key?'is-active':'')+'">'+esc(label)+'</button>').join("")+'</div></header>'+(current?.rating!=null?'<div class="ability-main"><div class="ability-radar-wrap">'+radar(current)+'</div><div class="ability-summary"><div class="score-hero"><div><span>'+esc(scope==="all"?"生涯 OVR":scope+" OVR")+'</span><strong>'+fmt(current.rating,0)+'</strong></div><div><b>'+esc(current.ratingLabel||"")+'</b><small>'+fmt(current.sampleGames,0)+' 场有效参赛 · '+(current.provisional?"暂定评分":"正式评分")+'</small><small>生涯 OVR '+fmt(careerScore,0)+(scope!=="all"?' · 差值 '+signed(careerScore==null?null:current.rating-careerScore,0):"")+'</small></div></div><div class="ability-strengths"><span>相对优势 <b>'+esc(top[0]?.label)+' '+fmt(top[0]?.value)+'</b></span><span>相对短板 <b>'+esc(top.at(-1)?.label)+' '+fmt(top.at(-1)?.value)+'</b></span></div><div class="ability-dimensions">'+OVR_DIMENSIONS.map(([label,key,weight])=>{const v=current.dimensionScores[key],before=previous?.dimensionScores?.[key];return '<div><span>'+esc(label)+' <small>'+weight+'%</small></span><meter min="0" max="100" value="'+clamp(v)+'" aria-label="'+esc(label)+'"></meter><b>'+fmt(v)+'</b>'+(scope!=="all"?'<small>'+signed(before==null?null:v-before)+'</small>':'')+'</div>';}).join("")+'</div>'+(scope!=="all"?'<p class="score-meta">最右列为相对上一赛季维度变化，无样本显示 —。</p>':'')+'</div></div><details class="score-rules ability-detail"><summary>查看 OVR 原始指标、评分锚点与加权过程</summary>'+ovrEvidenceHtml(current)+'</details>':'<p class="muted">该范围暂无有效参赛数据，不生成评分。</p>')+'<div class="ability-trajectories"><section><h4>赛季 OVR 轨迹</h4><p class="score-meta">各赛季独立评分 · 峰值 '+(peak?esc(peak.season)+' / '+fmt(peak.rating,0)+(peak.provisional?'（暂定）':''):'—')+'</p>'+trendChart(points,"ovr")+'</section><section><h4>GOAT 生涯指数轨迹</h4><p class="score-meta">截至各赛季最后一场正式牌局的累计指数</p>'+trendChart(goatPoints,"goat")+'</section></div><p class="score-meta">* 表示暂定样本。GOAT 历史截点按现行规则回算，并纳入截至对应月份的已确认月最佳，不是当时保存的指数。</p><button class="btn utility" data-goat-detail="'+esc(pid)+'" type="button" aria-haspopup="dialog" '+(goat?'':'disabled')+'>查看生涯 GOAT 评分明细</button>';
}
