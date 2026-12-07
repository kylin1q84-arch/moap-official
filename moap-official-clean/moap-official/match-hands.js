import { HAND_ARCHIVES, HAND_PLAYER_ALIASES } from "./match-hand-archive.js";
import { completeDirectionRows } from "./records-engine.js";
import { calculateHandSettlement, compareHandSettlement, SETTLEMENT_ASSUMPTIONS } from "./hand-settlement.js";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const names=Object.freeze({P001:"罗海泓",P002:"陈丰",P003:"陈毓圣",P004:"吴韬骏",P005:"陈荣升"});
const methodLabels=Object.freeze({self:"自摸",discard:"点炮胡"});
const name=id=>names[id]||"—";
function archiveScoreMatches(match,archive){
 const actual=new Map((match?.results||[]).filter(r=>!r.isAbsent&&Number.isFinite(r.score)).map(r=>[r.playerId,r.score]));
 return actual.size===Object.keys(archive.officialScores).length&&Object.entries(archive.officialScores).every(([id,v])=>actual.get(id)===v);
}
// The user explicitly assigned this source ledger to the displayed match ID.
 // Evidence checks are advisory: do not hide the ledger on a date/score mismatch,
 // nor silently move it to another match with coincidentally identical scores.
export function getHandArchive(match){
 return match && Object.hasOwn(HAND_ARCHIVES,match.matchId) ? HAND_ARCHIVES[match.matchId] : null;
}
export function summarizeHands(archive){
 const counts={total:archive.hands.length,draw:0,win:0,pending:0,self:0,discard:0};
 const players=Object.keys(archive.officialScores).map(playerId=>({playerId,name:name(playerId),hands:0,sitOut:0,wins:0,self:0,discardWins:0,discards:0}));
 const byId=new Map(players.map(p=>[p.playerId,p]));
 for(const hand of archive.hands){
  counts[hand.outcome]++;
  for(const player of players){if(player.playerId===hand.sitOutId)player.sitOut++;else player.hands++;}
  if(hand.outcome!=="win")continue;
  const winner=byId.get(hand.winnerId);if(!winner)continue;
  winner.wins++;
  if(hand.method==="self"){winner.self++;counts.self++;}
  if(hand.method==="discard"){winner.discardWins++;counts.discard++;const payer=byId.get(hand.discarderId);if(payer)payer.discards++;}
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
 const matchedCells=archive.officialDirections.filter(r=>cells.get(JSON.stringify([r.fromPlayerId,r.toPlayerId]))===r.points).length;
 return {scoreMatches,matchedCells,totalCells:archive.officialDirections.length,complete:!!precise,settlementVerified:false};
}
function rowHtml(h){
 const status=h.outcome==="draw"?"流局":h.outcome==="pending"?"待核对":methodLabels[h.method]||"胡牌";
 const [events,annotation=""]=h.raw.split("；");
 return `<tr class="${h.outcome==="pending"?"hand-pending":""}"><td><b>${String(h.number).padStart(2,"0")}</b></td><td><span class="hand-method ${esc(h.outcome)}">${esc(status)}</span></td><td>${esc(name(h.winnerId))}</td><td>${esc(name(h.discarderId))}</td><td>${esc(name(h.sitOutId))}</td><td>${esc(h.pattern||"—")}</td><td class="hand-raw">${esc(events)}${annotation?`<small>原表分值标注：${esc(annotation)}</small>`:""}</td></tr>`;
}
const signed=v=>v==null?"—":v>0?"+"+v:String(v);
function settlementAuditHtml(archive,liveCheck){
 const calc=calculateHandSettlement(archive),audit=compareHandSettlement(calc,archive.officialScores,archive.officialDirections);
 if(!audit)return "";
 const scoreCell=v=>`<td class="${v===0?"":"hand-primary"}">${esc(signed(v))}</td>`;
 const diffCell=v=>`<td class="${v===0?"hand-check-ok":"hand-check-diff"}">${esc(signed(v))}</td>`;
 const liveVerified=liveCheck.scoreMatches&&liveCheck.complete&&liveCheck.matchedCells===liveCheck.totalCells;
 return `<section class="hand-settlement-audit"><h4>逐手积分独立复算 · 数据核验</h4>
 <div class="hand-archive-status is-pending"><b>试算未通过 · 不作为正式成绩</b><small>已确认原表+分为标注者得分；第1、10、13、14、15手完整结算已确认；暗杠每次+6，其他在场牌手各-2，流局照常结算；其他混合番种及方向格记账口径仍待核对。本区从逐手原表生成收支，不从正式对位反推、补分或改写记录。核验目标为用户确认的正式截图。${liveVerified?" 当前线上正式成绩及方向格与截图一致。":" 当前线上与正式截图尚未完整核对。"}</small></div>
 <div class="hand-archive-kpis"><div><span>逐手收支平衡（试算）</span><b>${calc.balancedHands}/${calc.hands.length}</b></div><div><span>个人积分一致</span><b>${audit.scoreMatches}/${audit.scores.length}</b></div><div><span>方向格一致</span><b>${audit.cellMatches}/${audit.cells.length}</b></div><div><span>全场试算净积分</span><b>${signed(calc.balance)}</b></div></div>
 <p class="hand-note">完整核验要求30手来源齐全、单手平衡、5人成绩和20个方向格全部相符、结算规则确认。收支平衡本身不代表结算正确。</p>
 <h4>个人积分差异（试算减正式）</h4><div class="table-scroll hand-scroll"><table class="hand-audit-table"><thead><tr><th>牌手</th><th>试算</th><th>正式</th><th>差值</th></tr></thead><tbody>${audit.scores.map(r=>`<tr><th>${esc(name(r.id))}</th>${scoreCell(r.computed)}${scoreCell(r.official)}${diffCell(r.difference)}</tr>`).join("")}</tbody></table></div>
 <details open class="hand-ledger"><summary>20个方向格逐一核验</summary><div class="table-scroll hand-scroll"><table class="hand-audit-table"><thead><tr><th>方向</th><th>试算</th><th>正式</th><th>差值</th></tr></thead><tbody>${audit.cells.map(r=>`<tr><th>${esc(name(r.from))} → ${esc(name(r.to))}</th>${scoreCell(r.computed)}${scoreCell(r.official)}${diffCell(r.difference)}</tr>`).join("")}</tbody></table></div></details>
 <details class="hand-ledger" open><summary>待确认的结算口径</summary><p class="hand-note">正式矩阵中以下双向格不互为相反数。标准双边积分转移必然互为相反数，因此在明确方向格独立记账口径之前，不能用单纯双边转账模型实现20/20。正式记录保持不变。</p><div class="table-scroll hand-scroll"><table class="hand-audit-table"><thead><tr><th>组合</th><th>正向</th><th>反向</th><th>合计</th></tr></thead><tbody>${audit.asymmetricPairs.map(r=>`<tr><th>${esc(name(r.a))} / ${esc(name(r.b))}</th>${scoreCell(r.ab)}${scoreCell(r.ba)}${diffCell(r.sum)}</tr>`).join("")}</tbody></table></div><ul class="hand-note">${SETTLEMENT_ASSUMPTIONS.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><p class="hand-note">第14手已确认：陈荣升+5、吴韬骏-7、陈毓圣+3、陈丰-1、罗海泓轮空。原表+6与明杠+3分开结算。第10手完整结算已确认：吴韬骏花牌+9，罗海泓、陈丰、陈毓圣各-3；罗海泓清龙自摸+15，陈丰、陈毓圣、吴韬骏各-5。净分罗海泓+12、陈丰-8、陈毓圣-8、吴韬骏+4，陈荣升轮空。第13手：老罗花牌+3及单点+9已确认，净分罗海泓+11、陈丰+2、陈毓圣-2、陈荣升-11、吴韬骏轮空。第15手：老罗单点杠+1、陈丰-1，吴韬骏明杠+3按已确认规则结算；净分罗海泓0、陈丰-2、陈毓圣-1、吴韬骏+3、陈荣升轮空。</p></details>
 <details class="hand-ledger"><summary>30手积分流水（试算，非正式）</summary><div class="table-scroll hand-scroll"><table class="hand-settlement-table"><thead><tr><th>手数</th>${calc.ids.map(id=>`<th>${esc(name(id))}</th>`).join("")}<th>收支合计</th><th>试算分配</th></tr></thead><tbody>${calc.hands.map(h=>`<tr><th>${h.number}${h.confirmed?"（已确认）":""}</th>${calc.ids.map(id=>scoreCell(id===h.sitOutId?null:h.scores[id])).join("")}${scoreCell(h.balance)}<td class="hand-raw"><details><summary>${h.transfers.length}笔</summary>${h.transfers.map(e=>`<div>${esc(name(e.payer))} → ${esc(name(e.recipient))} ${e.points}分（${esc(e.kind)}）</div>`).join("")||"无分值标注"}</details></td></tr>`).join("")}</tbody></table></div></details>
 </section>`;
}
export function matchHandArchiveHtml(match,rows=[]){
 const archive=getHandArchive(match);if(!archive)return "";
 const {counts,players}=summarizeHands(archive),check=verifyHandArchive(match,rows,archive);
 const dateMatches=String(match.date||"").slice(0,10)===archive.date;
 const verification=(check.scoreMatches?"正式成绩与截图一致":"正式成绩需核对")+" · "+(check.complete?`方向格与截图一致 ${check.matchedCells}/${check.totalCells}`:"当前无完整方向格可核对")+(dateMatches?"":" · 比赛日期与原档案待核对");
 return `<section id="matchHandArchiveSection" class="match-detail-focus match-hand-archive" tabindex="-1" aria-label="逐手胡牌记录"><div class="match-detail-section-heading"><div><span>HAND LOG / 逐手档案</span><h3>逐手胡牌记录</h3></div><small>${esc(match.matchId)} · ${counts.total}手 · 1番=1积分</small></div>
 <div class="hand-archive-status ${dateMatches&&check.scoreMatches&&check.complete&&check.matchedCells===check.totalCells?"is-matched":"is-pending"}">${esc(verification)}<small>此处仅核对正式截图；逐手结算规则未完全确认，不反算或覆盖现有积分、对位矩阵。</small></div>
 <div class="hand-archive-kpis"><div><span>总手数</span><b>${counts.total}</b></div><div><span>胡牌手数</span><b>${counts.win}</b></div><div><span>自摸</span><b>${counts.self}</b></div><div><span>点炮胡</span><b>${counts.discard}</b></div><div><span>流局</span><b>${counts.draw}</b></div>${counts.pending?`<div><span>待核对</span><b>${counts.pending}</b></div>`:""}</div>
 <p class="hand-note">自摸 ${counts.self}手 · 点炮胡 ${counts.discard}手。按用户确认规则，屁胡及杠上屁胡均计为自摸。第14手已由用户补充确认（含陈毓圣明杠，原表+3），陈荣升清一色胡牌、吴韬骏点炮；同类单点记录按此收支方向识别。轮空按原图记录。大清统一为清一色，小清统一为混一色；原始记录保留简称，其他牌型及分值不擅自换算。</p>
 ${settlementAuditHtml(archive,check)}
 <h4>本场牌手胡牌统计（已识别）</h4><div class="table-scroll hand-scroll" tabindex="0" role="region" aria-label="本场胡牌统计"><table class="hand-stat-table"><thead><tr><th>牌手</th><th>参与手数</th><th>场外</th><th>胡牌</th><th>自摸</th><th>点炮胡</th><th>点炮</th></tr></thead><tbody>${players.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${p.hands}</td><td>${p.sitOut}</td><td class="hand-primary">${p.wins}</td><td>${p.self}</td><td>${p.discardWins}</td><td>${p.discards}</td></tr>`).join("")}</tbody></table></div>
 <details class="hand-ledger" open><summary>30手完整记录</summary><div class="hand-note">按原图顺序展示。昵称对应：${Object.entries(HAND_PLAYER_ALIASES).map(([alias,id])=>esc(alias+"＝"+name(id))).join("；")}。原表分值标注可能包含杠、花牌或点炮结算，不等同于该牌手的净得分。</div><div class="table-scroll hand-scroll" tabindex="0" role="region" aria-label="逐手胡牌明细"><table class="hand-detail-table"><thead><tr><th>手数</th><th>结果</th><th>胡牌人</th><th>点炮人</th><th>场外</th><th>牌型</th><th>原始记录</th></tr></thead><tbody>${archive.hands.map(rowHtml).join("")}</tbody></table></div></details>
 <p class="hand-note">来源：${esc(archive.source)} · ${esc(archive.rulesVersion)}。本档案为独立补充记录，不改变GOAT、OVR、官方荣誉及现有历史纪录。</p></section>`;
}
