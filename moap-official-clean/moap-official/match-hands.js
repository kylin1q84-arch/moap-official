import { HAND_ARCHIVES, HAND_PLAYER_ALIASES } from "./match-hand-archive.js";
import { completeDirectionRows } from "./records-engine.js";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const names=Object.freeze({P001:"罗海泓",P002:"陈丰",P003:"陈毓圣",P004:"吴韬骏",P005:"陈荣升"});
const methodLabels=Object.freeze({self:"自摸",discard:"点炮胡",inferred_self:"自摸（推定）"});
const name=id=>names[id]||"—";
function archiveScoreMatches(match,archive){
 const actual=new Map((match?.results||[]).filter(r=>!r.isAbsent&&Number.isFinite(r.score)).map(r=>[r.playerId,r.score]));
 return actual.size===Object.keys(archive.officialScores).length&&Object.entries(archive.officialScores).every(([id,v])=>actual.get(id)===v);
}
// Official numbers can shift after split sessions are merged. An archive is
// attached by date and exact five-player score identity, never by ordinal alone.
export function getHandArchive(match,allMatches){
 if(!match||match.status==="void"||match.status==="draft")return null;
 const sameMatch=(candidate,archive)=>candidate?.status!=="void"&&candidate?.status!=="draft"&&String(candidate?.date||"").slice(0,10)===archive.date&&archiveScoreMatches(candidate,archive);
 const candidates=Object.values(HAND_ARCHIVES).filter(archive=>sameMatch(match,archive));
 if(candidates.length!==1)return null;
 const archive=candidates[0];
 if(Array.isArray(allMatches)&&allMatches.filter(candidate=>sameMatch(candidate,archive)).length!==1)return null;
 return archive;
}
export function summarizeHands(archive){
 const counts={total:archive.hands.length,draw:0,win:0,pending:0,self:0,inferredSelf:0,discard:0};
 const players=Object.keys(archive.officialScores).map(playerId=>({playerId,name:name(playerId),hands:0,sitOut:0,wins:0,self:0,inferredSelf:0,discardWins:0,discards:0}));
 const byId=new Map(players.map(p=>[p.playerId,p]));
 for(const hand of archive.hands){
  counts[hand.outcome]++;
  for(const player of players){if(player.playerId===hand.sitOutId)player.sitOut++;else player.hands++;}
  if(hand.outcome!=="win")continue;
  const winner=byId.get(hand.winnerId);if(!winner)continue;
  winner.wins++;
  if(hand.method==="self"){winner.self++;counts.self++;}
  if(hand.method==="inferred_self"){winner.inferredSelf++;counts.inferredSelf++;}
  if(hand.method==="discard"){winner.discardWins++;counts.discard++;const payer=byId.get(hand.discarderId);if(payer)payer.discards++;}
 }
 return {counts,players};
}
// Verify against the user's authoritative screenshots, not against an inferred
// settlement of the raw hand notes. Direction cells remain independent.
export function verifyHandArchive(match,rows,archive=getHandArchive(match)){
 if(!archive)return null;
 const actual=new Map((match.results||[]).filter(r=>!r.isAbsent&&Number.isFinite(r.score)).map(r=>[r.playerId,r.score]));
 const scoreMatches=actual.size===Object.keys(archive.officialScores).length&&Object.entries(archive.officialScores).every(([id,v])=>actual.get(id)===v);
 const precise=completeDirectionRows(match,(rows||[]).filter(r=>r.matchId===match.matchId));
 const cells=new Map((precise||[]).map(r=>[JSON.stringify([r.fromPlayerId,r.toPlayerId]),r.points]));
 const matchedCells=archive.officialDirections.filter(r=>cells.get(JSON.stringify([r.fromPlayerId,r.toPlayerId]))===r.points).length;
 return {scoreMatches,matchedCells,totalCells:archive.officialDirections.length,complete:!!precise,settlementVerified:false};
}
function rowHtml(h){
 const status=h.outcome==="draw"?"流局":h.outcome==="pending"?"待核对":methodLabels[h.method]||"胡牌";
 const [events,annotation=""]=h.raw.split("；");
 return `<tr class="${h.outcome==="pending"?"hand-pending":""}"><td><b>${String(h.number).padStart(2,"0")}</b></td><td><span class="hand-method ${esc(h.outcome)}">${esc(status)}</span></td><td>${esc(name(h.winnerId))}</td><td>${esc(name(h.discarderId))}</td><td>${esc(name(h.sitOutId))}</td><td>${esc(h.pattern||"—")}</td><td class="hand-raw">${esc(events)}${annotation?`<small>原表分值标注：${esc(annotation)}</small>`:""}</td></tr>`;
}
export function matchHandArchiveHtml(match,rows=[],allMatches){
 const archive=getHandArchive(match,allMatches);if(!archive)return "";
 const {counts,players}=summarizeHands(archive),check=verifyHandArchive(match,rows,archive);
 const verification=(check.scoreMatches?"正式成绩与截图一致":"正式成绩需核对")+" · "+(check.complete?`方向格与截图一致 ${check.matchedCells}/${check.totalCells}`:"当前无完整方向格可核对");
 return `<section id="matchHandArchiveSection" class="match-detail-focus match-hand-archive" tabindex="-1" aria-label="逐手胡牌记录"><div class="match-detail-section-heading"><div><span>HAND LOG / 逐手档案</span><h3>逐手胡牌记录</h3></div><small>${esc(match.matchId)} · ${counts.total}手 · 1番=1积分</small></div>
 <div class="hand-archive-status ${check.scoreMatches&&check.complete&&check.matchedCells===check.totalCells?"is-matched":"is-pending"}">${esc(verification)}<small>此处仅核对正式截图；逐手结算规则未完全确认，不反算或覆盖现有积分、对位矩阵。</small></div>
 <div class="hand-archive-kpis"><div><span>总手数</span><b>${counts.total}</b></div><div><span>已识别胡牌</span><b>${counts.win}</b></div><div><span>流局</span><b>${counts.draw}</b></div><div><span>待核对</span><b>${counts.pending}</b></div></div>
 <p class="hand-note">明确自摸 ${counts.self}手 · 屁胡／杠上屁胡推定自摸 ${counts.inferredSelf}手 · 明确点炮胡 ${counts.discard}手。第14手已由用户补充确认（含陈毓圣明杠，原表+3），纳入胡牌和点炮统计；轮空按原图记录。大清统一为清一色，小清统一为混一色；原始记录保留简称，其他牌型及分值不擅自换算。</p>
 <h4>本场牌手胡牌统计（已识别）</h4><div class="table-scroll hand-scroll" tabindex="0" role="region" aria-label="本场胡牌统计"><table class="hand-stat-table"><thead><tr><th>牌手</th><th>参与手数</th><th>场外</th><th>胡牌</th><th>明确自摸</th><th>推定自摸</th><th>点炮胡</th><th>点炮</th></tr></thead><tbody>${players.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${p.hands}</td><td>${p.sitOut}</td><td class="hand-primary">${p.wins}</td><td>${p.self}</td><td>${p.inferredSelf}</td><td>${p.discardWins}</td><td>${p.discards}</td></tr>`).join("")}</tbody></table></div>
 <details class="hand-ledger" open><summary>30手完整记录</summary><div class="hand-note">按原图顺序展示。昵称对应：${Object.entries(HAND_PLAYER_ALIASES).map(([alias,id])=>esc(alias+"＝"+name(id))).join("；")}。原表分值标注可能包含杠、花牌或点炮结算，不等同于该牌手的净得分。</div><div class="table-scroll hand-scroll" tabindex="0" role="region" aria-label="逐手胡牌明细"><table class="hand-detail-table"><thead><tr><th>手数</th><th>结果</th><th>胡牌人</th><th>点炮人</th><th>场外</th><th>牌型</th><th>原始记录</th></tr></thead><tbody>${archive.hands.map(rowHtml).join("")}</tbody></table></div></details>
 <p class="hand-note">来源：${esc(archive.source)} · ${esc(archive.rulesVersion)}。本档案为独立补充记录，不改变GOAT、OVR、官方荣誉及现有历史纪录。</p></section>`;
}
