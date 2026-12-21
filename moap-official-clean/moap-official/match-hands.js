import { HAND_ARCHIVES } from "./match-hand-archive.js";
import { completeDirectionRows } from "./records-engine.js";
import { approvedHandMatch } from "./approved-match66.js";
import { calculateHandSettlement } from "./hand-settlement.js";
import { HAND_NAMES } from "./hand-analysis-engine.js";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const names=HAND_NAMES;
const methodLabels=Object.freeze({self:"自摸",discard:"点炮胡"});
const name=id=>names[id]||"—";
function archiveScoreMatches(match,archive){
 const expected=match?.approvedHandSettlement?approvedHandMatch(match.matchId).scores:archive.officialScores;
 const actual=new Map((match?.results||[]).filter(r=>!r.isAbsent&&Number.isFinite(r.score)).map(r=>[r.playerId,r.score]));
 return actual.size===Object.keys(expected).length&&Object.entries(expected).every(([id,v])=>actual.get(id)===v);
}
// The user explicitly assigned this source ledger to the displayed match ID.
 // Evidence checks are advisory: do not hide the ledger on a date/score mismatch,
 // nor silently move it to another match with coincidentally identical scores.
export function getHandArchive(match){
 const archive=match && Object.hasOwn(HAND_ARCHIVES,match.matchId) ? HAND_ARCHIVES[match.matchId] : null;
 if(archive?.matchId==="MOAP0081"&&String(match.date||"").slice(0,10)!==archive.date)return null;
 return archive;
}
export function summarizeHands(archive){
 const counts={total:archive.hands.length,draw:0,win:0,pending:0,self:0,discard:0};
 const players=Object.keys(archive.officialScores).map(playerId=>({playerId,name:name(playerId),fourPlayer:Object.keys(archive.officialScores).length===4,hands:0,sitOut:0,wins:0,self:0,discardWins:0,discards:0,discardHands:0}));
 const byId=new Map(players.map(p=>[p.playerId,p]));
 for(const hand of archive.hands){
  counts[hand.outcome]++;
  for(const player of players){if(player.playerId===hand.sitOutId)player.sitOut++;else player.hands++;}
  if(hand.outcome!=="win")continue;
  const paid=new Set();
  for(const w of hand.wins??[hand]){
   const winner=byId.get(w.winnerId);if(!winner)continue;
   winner.wins++;
   if(w.method==="self"){winner.self++;counts.self++;}
   if(w.method==="discard"){winner.discardWins++;counts.discard++;const payer=byId.get(w.discarderId);if(payer){payer.discards++;paid.add(w.discarderId);}}
  }
  for(const id of paid)byId.get(id).discardHands++;
 }
 return {counts,players};
}
// Verify against the user's authoritative screenshots, not against an inferred
// settlement of the raw hand notes. Direction cells remain independent.
export function verifyHandArchive(match,rows,archive=getHandArchive(match)){
 if(!archive)return null;
 const scoreMatches=archiveScoreMatches(match,archive);
 const precise=completeDirectionRows(match,(rows||[]).filter(r=>r.matchId===match.matchId));
 const cells=new Map((precise||[]).map(r=>[JSON.stringify([r.fromPlayerId,r.toPlayerId]),r.points]));
 const target=match.approvedHandSettlement?approvedHandMatch(match.matchId).netDirections:archive.officialDirections;
 const matchedCells=target.filter(r=>cells.get(JSON.stringify([r.fromPlayerId,r.toPlayerId]))===r.points).length;
 const grossMatches=!!precise&&target.every(t=>precise.some(r=>r.fromPlayerId===t.fromPlayerId&&r.toPlayerId===t.toPlayerId&&r.eatPoints===t.eatPoints&&r.eatenPoints===t.eatenPoints));
 return {scoreMatches,matchedCells,totalCells:target.length,complete:!!precise,settlementVerified:!!match.approvedHandSettlement&&scoreMatches&&matchedCells===target.length&&grossMatches};
}
const signed=v=>v>0?"+"+v:String(v);
const rate=(n,d)=>d?(100*n/d).toFixed(1)+"%":"—";
function playerCard(p){
 const metrics=[
  ["wins","胡牌",p.wins,rate(p.wins,p.hands)],
  ["self","自摸",p.self,rate(p.self,p.wins)],
  ["discardWins","点炮胡",p.discardWins,rate(p.discardWins,p.wins)],
  ["discards","点炮",p.discardHands,rate(p.discardHands,p.hands),p.discards!==p.discardHands?`赔付 ${p.discards} 人次`:""]
 ];
 return `<article class="hand-player-card"><header><strong>${esc(p.name)}</strong><small>参与 ${p.hands} 局${p.fourPlayer?"":" · 场外 "+p.sitOut+" 局"}</small></header><div class="hand-player-metrics">${metrics.map(([key,label,count,percentage,extra])=>`<div class="hand-player-metric" data-metric="${key}"><span>${label}</span><b>${count}<small> ${key==="discards"?"局":"次"}</small></b><em>${percentage}</em>${extra?`<small>${esc(extra)}</small>`:""}</div>`).join("")}</div></article>`;
}
function handCard(h,settlement){
 const status=h.outcome==="draw"?"流局":h.outcome==="pending"?"待核对":h.wins?.length>1?"一炮双响":methodLabels[h.method]||"胡牌";
 const summary=h.outcome==="win"?(h.wins??[h]).map(w=>name(w.winnerId)).join("、"):h.outcome==="draw"?"本局无人胡牌":"待核对";
 const events=settlement?.breakdown||[];
 const eventHtml=events.map(e=>{
  const fanText=e.fans?.map(f=>f.name+" "+f.fans+"番"+(f.inferred?"（推断）":"")).join(" ＋ ");
  const payerText=e.payers.map(name).join("、");
  return `<div class="hand-event"><div class="hand-event-head"><strong>${esc(name(e.recipient))} · ${esc(e.label)}</strong><b class="score-pos">+${e.points}</b></div>${fanText?`<div class="hand-fan-line">${esc(fanText)}<strong>合计 ${e.totalFans}番</strong></div>`:""}<div class="hand-event-payment">${esc(payerText)} ${e.payers.length>1?"各":""}付 ${e.unit}分${e.payers.length>1?` × ${e.payers.length}人`:""}</div></div>`;
 }).join("");
 const scoreHtml=settlement?Object.entries(settlement.scores).filter(([id])=>id!==h.sitOutId).map(([id,v])=>{
  const entries=events.filter(e=>e.recipient===id||e.payers.includes(id)).map(e=>({label:e.recipient===id?e.label:(name(e.recipient)+"·"+e.label),value:e.recipient===id?e.points:-e.unit}));
  return `<div class="hand-player-settlement"><strong>${esc(name(id))}</strong><span class="hand-score-components">${entries.length?entries.map(e=>`<span>${esc(e.label)} <b class="${e.value>0?"score-pos":"score-neg"}">${esc(signed(e.value))}</b></span>`).join(""):"无收支 0"}</span><b class="${v>0?"score-pos":v<0?"score-neg":""}">${esc(signed(v))}</b></div>`;
 }).join(""):"";
 return `<article class="hand-log-card ${settlement?"has-settlement":"is-unverified"}" data-hand-number="${h.number}">
  <div class="hand-log-summary">
   <header><span class="hand-log-index">第 ${String(h.segmentNumber??h.number).padStart(2,"0")} 局</span><span class="hand-method ${esc(h.outcome)}">${esc(status)}</span></header>
   <h5>${esc(summary)}</h5>
   <div class="hand-log-meta">${h.method==="discard"?`<span>点炮 <b>${esc(name(h.discarderId))}</b></span>`:""}${h.sitOutId?`<span>场外 <b>${esc(name(h.sitOutId))}</b></span>`:""}</div>
  </div>
  ${settlement?`<section class="hand-log-section hand-log-breakdown">
   <div class="hand-log-score-title">番种与结算</div>
   <div class="hand-event-list">${eventHtml||'<div class="hand-event-payment">流局 · 无杠花收支</div>'}</div>
  </section>
  <section class="hand-log-section hand-log-result">
   <div class="hand-log-score-title">本局净积分</div>
   <div class="hand-player-settlements">${scoreHtml}</div>
  </section>`:""}
 </article>`;
}
export function matchHandArchiveHtml(match,rows=[],view="full"){
 const full=getHandArchive(match);if(!full)return "";
 const archive=view!=="full"?full.segments?.[view]:full;if(!archive)return "";
 const {counts,players}=summarizeHands(archive),check=verifyHandArchive(match,rows,full);
 const dateMatches=!archive.date||String(match.date||"").slice(0,10)===archive.date;
 // Match 69 and 70 source ledgers are explicitly approved by the user. Keep its
 // independently validated cards readable even when cloud metadata or directions
 // have not reconciled. Never silently mark the cloud record as verified.
 const approvedSourceHands={MOAP0069:31,MOAP0070:33,MOAP0071:33,MOAP0072:33,MOAP0073:archive.hands.length,MOAP0074:27,MOAP0075:23,MOAP0076:29,MOAP0077:38,MOAP0078:36,MOAP0079:37,MOAP0080:33,MOAP0081:37,MOAP0082:37}[archive.matchId];
 const sourceCalc=approvedSourceHands?calculateHandSettlement(archive):null;
 const sourceVerified=!!sourceCalc&&sourceCalc.complete&&sourceCalc.conservation&&sourceCalc.balancedHands===approvedSourceHands&&Object.entries(view==="full"?approvedHandMatch(archive.matchId).scores:archive.officialScores).every(([id,v])=>sourceCalc.totals[id]===v);
 const calc=check.settlementVerified?(sourceCalc||calculateHandSettlement(archive)):sourceVerified?sourceCalc:null;
 const syncNote=!check.settlementVerified?(sourceVerified?(check.scoreMatches?"逐局档案已复核；云端对位尚未完成同步核验，下方按已确认原始记录展示。":"逐局档案已复核；云端成绩与档案不一致，下方仅展示已确认原始记录，未修改云端成绩。"):"逐局积分尚未通过正式核验，仅展示胡牌信息。"):"";
 const byNumber=new Map((calc?.hands||[]).map(h=>[h.number,h]));
 return `<section id="matchHandArchiveSection" class="match-detail-focus match-hand-archive" tabindex="-1" aria-label="逐局胡牌记录"><div class="match-detail-section-heading"><div><span>HAND LOG / 比赛实录</span><h3>逐局胡牌记录</h3></div><small>${esc(match.matchId)} · ${counts.total}局</small></div>
 ${!dateMatches||!check.settlementVerified?`<p class="hand-note">${!dateMatches?"比赛日期与原档案待核对。":""}${esc(syncNote)}</p>`:""}
 <h4>本场概况</h4><div class="hand-archive-kpis hand-overview-kpis"><div><span>总局数</span><b>${counts.total}</b></div><div><span>胡牌人次</span><b>${counts.self+counts.discard}</b></div><div><span>自摸</span><b>${counts.self}</b></div><div><span>点炮胡</span><b>${counts.discard}</b></div><div><span>流局</span><b>${counts.draw}</b></div>${counts.pending?`<div><span>待核对</span><b>${counts.pending}</b></div>`:""}</div>
 <h4>本场牌手表现</h4><p class="hand-note hand-rate-note">胡牌率按胡牌人次、点炮率按点炮局数除以参与局数；一炮双响计1局、赔付2人次；自摸占比、点炮胡占比按胡牌人次计算。</p><div class="hand-player-grid">${players.map(playerCard).join("")}</div>
 ${archive.matchId==="MOAP0082"?`<p class="hand-note">第27、33局为用户授权胡牌配平的暂定记录，原始接龙保留；非已证实的漏记事件。</p>`:""}
 ${archive.matchId==="MOAP0081"&&calc?`<p class="hand-note">原有胡牌番种不变；第28局胡牌及部分单点杠为正式对位配平的暂定记录，保留原始接龙。</p>`:""}
 <h4>${counts.total}局完整记录</h4><div class="hand-log-list" aria-label="逐局胡牌明细">${archive.hands.map(h=>(view==="full"&&full.segments&&(h.number===1||h.number===41)?`<h4>${h.number===1?"上半场 · 40局":"下半场 · 31局"}</h4>`:"")+handCard(h,byNumber.get(h.number))).join("")}</div>
 </section>`;
}
