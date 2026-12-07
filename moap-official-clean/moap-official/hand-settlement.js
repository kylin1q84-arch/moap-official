// Match 66 provisional settlement worksheet. It is independently derived from
// the original annotations, NEVER from the target matrix. The named-credit direction and public ming-gang example are confirmed.
// Remaining flower / mixed-event rules and exact matrix accounting need confirmation.
const L="P001", C="P002", G="P003", W="P004", S="P005";
// Each pair is [named recipient, total public points]. For mixed annotations
// on hand 13, four flowers are confirmed as 3 public points; hand 26 uses the same split provisionally.
const PUBLIC_TOTALS=[
 [W,6],[W,9,G,6],[S,9],[],[],[],[L,6],[G,6,C,3],[L,3],
 [W,9,L,15],[W,3,C,6],[W,6],[C,3,L,3],[G,3],[W,3],
 [G,6],[L,3,C,18],[W,6],[S,6,L,27],[C,3],[W,3],
 [G,15,L,9],[],[C,12],[G,21],[L,3],[W,6],[S,27],[G,6],[L,3,S,21]
];
// [named + annotation player, paying player, magnitude]. User confirmed hand 14;
// apply the same original "A点B" convention consistently to other discard hands.
const DIRECT={
 4:[G,L,3],8:[W,S,3],9:[S,G,3],13:[L,S,9],14:[S,W,6],
 15:[L,C,1],20:[S,W,3],21:[C,G,3],23:[L,C,8],26:[L,C,8]
};
export const SETTLEMENT_ASSUMPTIONS=Object.freeze([
 "已确认：原表+分为标注者得分；第14手升哥收6、韬骏付6，阿鬼明杠收3，其余三名在场牌手各付1。",
 "同类A点B胡牌记录按A胡牌、B支付统一识别；第15手单点杠已确认：老罗+1、陈丰-1。公共分仍按在场三人均付。",
 "已确认：第10手吴韬骏六朵花+9，其余三名在场牌手各付3分；罗海泓清龙自摸+15，其余三名在场牌手各付5分；陈荣升轮空。自摸按在场三名对手均付，其他混合花牌总额仍按原表试算。",
 "已确认：第13手老罗四朵花公共+3，点升哥+9；陈丰明杠+3按已确认的公共明杠规则结算。第26手同为四朵花，暂沿用公共+3、单点+8；其他公共总额按原表，不推算缺失番数。",
 "已确认：暗杠每次+6，其余三名在场牌手各-2；即使流局也结算。第1手吴韬骏+6、罗海泓/陈毓圣/陈荣升各-2，陈丰轮空。",
 "流局也保留已标注的杠、花牌结算；轮空者不参与当手收支。",
 "每笔试算为真实双方收支模型。正式对位方向格独立记录，其分配口径尚待确认。"
]);
const key=(a,b)=>a+"|"+b;
export function calculateHandSettlement(archive){
 const ids=Object.keys(archive.officialScores);
 if(archive.matchId!=="MOAP0066")return null;
 const matrix=new Map(ids.flatMap(a=>ids.filter(b=>b!==a).map(b=>[key(a,b),0])));
 const totals=Object.fromEntries(ids.map(id=>[id,0]));
 const seen=new Set(),hands=[],issues=[];
 for(const h of archive.hands){
  const scores=Object.fromEntries(ids.map(id=>[id,0])),transfers=[],handIssues=[];
  const n=h.number,publicRow=PUBLIC_TOTALS[n-1],active=ids.filter(id=>id!==h.sitOutId);
  if(seen.has(n)||!Number.isInteger(n)||n<1||n>30||!publicRow||active.length!==4)handIssues.push("手数、轮空或试算来源无效");
  seen.add(n);
  function post(payer,recipient,points,kind){
   if(payer===recipient||!active.includes(payer)||!active.includes(recipient)||!Number.isInteger(points)||points<=0){handIssues.push("无效收支");return;}
   transfers.push({payer,recipient,points,kind});
   scores[payer]-=points;scores[recipient]+=points;
  }
  if(publicRow&&active.length===4)for(let i=0;i<publicRow.length;i+=2){
   const recipient=publicRow[i],total=publicRow[i+1];
   if(!active.includes(recipient)||!Number.isInteger(total)||total<=0||total%3!==0){handIssues.push("公共分无法均分");continue;}
   for(const payer of active.filter(id=>id!==recipient))post(payer,recipient,total/3,n===1&&recipient===W?"暗杠（已确认）":n===10&&recipient===W?"花牌（已确认）":n===10&&recipient===L?"自摸（已确认）":n===13&&recipient===L?"花牌（已确认）":((n===14&&recipient===G)||(n===13&&recipient===C)||(n===15&&recipient===W))?"明杠（已确认）":"公共分");
  }
  if(DIRECT[n]){const [named,other,points]=DIRECT[n];post(other,named,points,n===15?"单点杠（已确认）":n===13||n===14?"单点胡（已确认）":"单点分");}
  const balance=Object.values(scores).reduce((a,b)=>a+b,0);
  if(balance!==0)handIssues.push("单手不平衡");
  for(const e of transfers){matrix.set(key(e.recipient,e.payer),matrix.get(key(e.recipient,e.payer))+e.points);matrix.set(key(e.payer,e.recipient),matrix.get(key(e.payer,e.recipient))-e.points);}
  for(const id of ids)totals[id]+=scores[id];
  issues.push(...handIssues.map(issue=>"第"+n+"手："+issue));
  hands.push({number:n,raw:h.raw,sitOutId:h.sitOutId,transfers,scores,balance,issues:handIssues,confirmed:[1,10,13,14,15].includes(n)});
 }
 const complete=seen.size===30&&hands.length===30&&ids.length===5&&hands.every(h=>h.issues.length===0);
 return {ids,hands,totals,matrix,complete,issues,balance:Object.values(totals).reduce((a,b)=>a+b,0),balancedHands:hands.filter(h=>h.balance===0&&!h.issues.length).length,assumptionsConfirmed:false};
}
// Target is read only. Each direction is compared independently, including
// non-reciprocal pairs. Never force calculated entries to equal the target.
export function compareHandSettlement(calculated,officialScores,officialDirections){
 if(!calculated)return null;
 const {ids,totals,matrix}=calculated;
 const targets=new Map(officialDirections.map(r=>[key(r.fromPlayerId,r.toPlayerId),r.points]));
 const scores=ids.map(id=>({id,computed:totals[id],official:officialScores[id]??null,difference:officialScores[id]==null?null:totals[id]-officialScores[id]}));
 const cells=ids.flatMap(from=>ids.filter(to=>to!==from).map(to=>{
  const official=targets.get(key(from,to))??null,computed=matrix.get(key(from,to));
  return {from,to,computed,official,difference:official==null?null:computed-official};
 }));
 const asymmetricPairs=ids.flatMap((a,i)=>ids.slice(i+1).flatMap(b=>{
  const ab=targets.get(key(a,b)),ba=targets.get(key(b,a));
  return ab!=null&&ba!=null&&ab+ba!==0?[{a,b,ab,ba,sum:ab+ba}]:[];
 }));
 const scoreMatches=scores.filter(r=>r.difference===0).length,cellMatches=cells.filter(r=>r.difference===0).length;
 const ready=calculated.complete&&calculated.balance===0&&scoreMatches===ids.length&&cellMatches===cells.length&&calculated.assumptionsConfirmed===true;
 return {scores,cells,scoreMatches,cellMatches,asymmetricPairs,ready};
}
