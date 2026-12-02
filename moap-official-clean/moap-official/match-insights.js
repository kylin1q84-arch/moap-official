import {buildExtendedRecordView,sortedMatches,classifyMatch} from "./records-engine.js";
const valid=r=>r&&!r.isAbsent&&r.score!=null&&String(r.score).trim()!==""&&Number.isFinite(Number(r.score));
const official=m=>m.status==null||m.status==="official";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const score=v=>v>0?"+"+v:String(v);
export function matchRecordEvents(players,matches,matchId,matchups=[]){
 const ordered=sortedMatches(matches.filter(official)),i=ordered.findIndex(m=>m.matchId===matchId);
 if(i<0)return null;
 const prev=buildExtendedRecordView(players,ordered.slice(0,i),{matchups});
 const next=buildExtendedRecordView(players,ordered.slice(0,i+1),{matchups});
 const events=[];
 for(const section of ["single","continuous"])for(const record of next[section]||[]){
   if(record.value==null)continue;
   const touched=(record.ranking||[]).filter(r=>r.rank===1&&(r.evidence||[]).some(e=>e.matchId===matchId));
   if(!touched.length)continue;
   const old=(prev[section]||[]).find(r=>r.id===record.id),pv=old?.value==null?null:Number(old.value),cv=Number(record.value);
   const improved=pv==null||(record.direction==="asc"?cv<pv-1e-9:cv>pv+1e-9);
   const holders=new Set(old?.holderNames||[]),added=touched.filter(r=>!holders.has(r.player));
   const tied=pv!=null&&Math.abs(cv-pv)<1e-9&&added.length>0;
   if(improved||tied)events.push({name:record.name,type:pv==null?"新创造":improved?"打破":"追平",players:[...new Set((improved?touched:added).map(r=>r.player))].join(" / "),value:record.displayValue});
 }
 return events;
}
export function buildMatchInsights(match,matchups=[],precise=false){
 const played=(match.results||[]).filter(valid).map(r=>({...r,score:Number(r.score)})).sort((a,b)=>b.score-a.score);
 if(!played.length)return null;
 const {metrics}=classifyMatch({...match,results:played});
 const select=key=>played.filter(r=>metrics[r.playerId]?.[key]);
 const names=new Map(played.map(r=>[r.playerId,r.player||r.playerId]));
 const rows=precise?matchups.filter(r=>r.matchId===match.matchId&&names.has(r.fromPlayerId)&&names.has(r.toPlayerId)&&r.fromPlayerId!==r.toPlayerId&&r.points!=null&&Number.isFinite(Number(r.points))):[];
 const extreme=(sign)=>{const pool=rows.filter(r=>sign*Number(r.points)>0);if(!pool.length)return [];const max=Math.max(...pool.map(r=>sign*Number(r.points)));return pool.filter(r=>sign*Number(r.points)===max).map(r=>({from:names.get(r.fromPlayerId),to:names.get(r.toPlayerId),points:Number(r.points)}));};
 return {positive:played.filter(r=>r.score>=0).length,negative:played.filter(r=>r.score<0).length,explosion:select("isExplosion"),soloWin:select("isSoloWin"),soloLoss:select("isSoloLoss"),bigWin:select("isBigWin").map(r=>({...r,margin:metrics[r.playerId].dominanceMargin})),maxEat:extreme(1),maxEaten:extreme(-1)};
}
export function matchInsightsHtml(insights,events){
 if(!insights)return "";
 const people=(rows,margin=false)=>rows.length?rows.map(r=>esc(r.player||r.playerId)+" "+esc(margin?score(Number(r.margin.toFixed(1))):score(r.score))).join(" / "):"无";
 const pairs=rows=>rows.map(r=>esc(r.from)+" → "+esc(r.to)+" "+esc(score(r.points))).join(" / ");
 const items=[["正分 / 负分",insights.positive+" / "+insights.negative+" 人"],["爆发（≥50分）",people(insights.explosion)],["独赢",people(insights.soloWin)],["独输",people(insights.soloLoss)]];
 if(insights.bigWin.length)items.push(["大胜 · 统治分差",people(insights.bigWin,true)]);
 if(insights.maxEat.length)items.push(["最大单向吃分",pairs(insights.maxEat)]);
 if(insights.maxEaten.length)items.push(["最大单向被吃",pairs(insights.maxEaten)]);
 return `<section class="record-modal-section match-insights"><div class="match-detail-section-heading"><div><span>MATCH INSIGHTS</span><h3>本场数据亮点</h3></div><small>全场成绩 · 0分计入正分</small></div><dl class="match-insight-grid">${items.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="match-record-events"><h4>历史纪录动态</h4>${events==null?'<p>未纳入正式牌局纪录计算。</p>':events.length?`<ul>${events.map(e=>`<li><span>${esc(e.type)}</span><strong>${esc(e.name)}</strong><small>${esc(e.players)} · ${esc(e.value)}</small></li>`).join("")}</ul>`:'<p>本场没有新增、打破或追平历史纪录。</p>'}</div></section>`;
}
