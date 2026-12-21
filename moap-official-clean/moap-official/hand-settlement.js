// Match 66 provisional settlement worksheet. It is independently derived from
// the original annotations, NEVER from the target matrix. The named-credit direction and public ming-gang example are confirmed.
// Remaining flower / mixed-event rules and exact matrix accounting need confirmation.
const L="P001", C="P002", G="P003", W="P004", S="P005";
// Structured events transcribed from the archived hand notes and user confirmations.
// Each win consists of credited (effective) fans; flower/kong awards are separate.
const win=(...fans)=>({kind:"胡牌",fans:fans.map(([name,fans,inferred=false])=>({name,fans,inferred}))});
const kong=(recipient,count=1)=>({kind:"明杠",recipient,count});
const concealed=(recipient,count=1)=>({kind:"暗杠",recipient,count});
const flowers=(recipient,count)=>({kind:"花牌",recipient,count});
const directKong=(recipient,payer)=>({kind:"单点杠",recipient,payer});
const fart=()=>win(["屁胡",1],["自摸",1]);
const EVENTS=[
 [concealed(W)],
 [fart(),kong(W),concealed(G)],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [win(["混一色",3])],
 [],[],
 [fart()],
 [kong(G,2),kong(C),win(["混一色",3])],
 [kong(L),win(["混一色",3])],
 [flowers(W,6),win(["清龙",4],["自摸",1])],
 [kong(W),kong(C),flowers(C,4)],
 [fart()],
 [kong(C),flowers(L,4),win(["一色四步高",8],["清一色（副番）",1])],
 [kong(G),win(["清一色",6])],
 [kong(W),directKong(L,C)],
 [fart()],
 [kong(L),concealed(C),win(["混一色",3],["自摸",1])],
 [fart()],
 [flowers(S,5),win(["七小对",8],["自摸",1])],
 [flowers(C,4),win(["混一色",3])],
 [kong(W),win(["混一色",3])],
 [win(["混一色",3],["碰碰胡（副番）",1],["自摸",1]),flowers(L,4),concealed(L)],
 [win(["七小对",8])],
 [win(["碰碰胡",2],["自摸",1]),kong(C)],
 [win(["清一色",6],["自摸",1])],
 [flowers(L,4),win(["七小对",8])],
 [fart()],
 [win(["清一色",6],["自摸",1],["杠上开花",1]),kong(S)],
 [fart()],
 [kong(L),win(["屁胡",1],["自摸",1],["杠上开花",1]),concealed(S,2)]
];
const EVENTS67=[
 [kong(L),fart()],
 [flowers(W,4),win(["混一色",3])],
 [kong(L),win(["清一色",6])],
 [kong(L),fart()],
 [fart()],
 [flowers(W,4),win(["屁胡",1],["自摸",1],["花上胡",1])],
 [win(["屁胡",1],["门前清",1],["自摸",1],["花上胡",1])],
 [kong(S),win(["混一色",3])],
 [kong(W),kong(L),win(["清一色",6])],
 [win(["字一色",16],["碰碰胡（副番）",1]),kong(G)],
 [kong(W),fart()],
 [kong(W),fart()],
 [kong(S),win(["混一色",3])],
 [kong(W),concealed(W),kong(G),win(["清一色",6],["海底捞月",1],["自摸",1])],
 [directKong(W,G),kong(G),win(["清一色",6])],
 [flowers(W,4),win(["屁胡",1],["自摸",1],["花上胡",1])],
 [win(["清一色",6])],
 [concealed(L),kong(L),kong(W),directKong(W,S),concealed(W),win(["三杠",8],["混一色（副番）",1],["杠上开花",1],["自摸",1])],
 [kong(G),concealed(S)],
 [kong(L,2),concealed(G),kong(S)],
 [kong(G),flowers(S,4),win(["屁胡",1],["自摸",1],["海底捞月",1])],
 [win(["屁胡",1],["自摸",1],["门前清",1])],
 [concealed(L),win(["花龙",2])],
 [flowers(L,4),fart()],
 [flowers(S,4),win(["清一色",6])],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [flowers(L,4),kong(L),win(["七小对",8])],
 [kong(L),directKong(G,L),kong(W),win(["混一色",3])],
 [win(["清一色",6],["自摸",1])],
 [kong(G),kong(S),win(["七小对",8])],
 [flowers(G,4),kong(G),win(["混一色",3])],
 [fart()],
 [win(["混一色",3])],
 [kong(S),kong(W),kong(G),flowers(G,4),win(["一色三步高",4],["混一色（副番）",1])],
 [concealed(W),fart()],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [flowers(L,5),directKong(G,S),{...directKong(W,G),audit:"用户确认增加单点杠，暂归第37局；原始接龙保留"}]
];
const EVENTS68=[
 [concealed(L),concealed(S),win(["混一色",3])],
 [kong(S,2),directKong(G,L),concealed(G),win(["混一色",3])],
 [kong(W),concealed(G),win(["混一色",3])],
 [kong(L),kong(W),win(["混一色",3],["碰碰胡（副番）",1])],
 [win(["混一色",3],["单钓将（副番）",1])],
 [kong(S),win(["混一色",3])],
 [concealed(L),directKong(S,L),win(["混一色",3])],
 [kong(S),flowers(G,4),kong(L),win(["混一色",3])],
 [flowers(W,4),win(["屁胡",1],["自摸",1])],
 [kong(G),win(["清一色",6])],
 [flowers(S,4),win(["屁胡",1],["自摸",1])],
 [win(["混一色",3])],
 [kong(L),win(["一色三节高",6],["混一色（副番）",1],["碰碰胡（副番）",1])],
 [flowers(S,5),kong(W),kong(G),win(["混一色",3],["自摸",1])],
 [concealed(W),kong(W),concealed(S),kong(S),kong(L),kong(G),win(["混一色",3],["碰碰胡（副番）",1],["自摸",1])],
 [kong(G),win(["混一色",3])],
 [win(["混一色",3])],
 [win(["七小对",8],["自摸",1])],
 [win(["屁胡",1],["自摸",1])],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [win(["屁胡",1],["自摸",1])],
 [flowers(L,6),win(["混一色",3],["碰碰胡（副番）",1])],
 [win(["混一色",3],["自摸",1])],
 [win(["屁胡",1],["自摸",1])],
 [win(["清龙",4]),kong(G)],
 [kong(W),win(["混一色",3])],
 [kong(S),win(["混一色",3])],
 [flowers(G,4),kong(W),concealed(S)],
 [flowers(G,4),win(["混一色",3])],
 [kong(G),win(["屁胡",1],["自摸",1])],
 [kong(G),kong(W),win(["屁胡",1],["单钓将",1],["自摸",1])],
 [win(["清龙",4])],
 [win(["清龙",4],["自摸",1])]
];
const EVENTS69=[
 [kong(L),kong(G),kong(W)],
 [win(["清龙",4],["混一色（副番）",1])],
 [kong(W),win(["混一色",3])],
 [flowers(W,4),concealed(W),win(["清龙",4],["自摸",1])],
 [directKong(L,G),win(["清龙",4],["自摸",1])],
 [win(["屁胡",1],["单钓将",1],["自摸",1])],
 [],
 [flowers(W,4),win(["混一色",3],["自摸",1])],
 [kong(G),kong(S,2)],
 [flowers(L,4),win(["一色三节高",6],["清一色（副番）",1],["碰碰胡（副番）",1])],
 [win(["混一色",3])],
 [kong(W),directKong(W,S),win(["清龙",4],["混一色（副番）",1])],
 [kong(W,2),win(["七小对",8],["自摸",1])],
 [win(["清一色",6])],
 [kong(S),directKong(L,S),win(["混一色",3])],
 [fart()],
 [win(["七小对",8],["自摸",1])],
 [kong(L),win(["清一色",6])],
 [flowers(L,4),kong(W)],
 [flowers(S,4),kong(S),kong(G),directKong(W,L),win(["混一色",3])],
 [fart()],
 [flowers(S,4),win(["混一色",3],["单钓将（副番）",1])],
 [kong(L),win(["混一色",3])],
 [win(["混一色",3],["碰碰胡（副番）",1],["自摸",1]),directKong(S,L)],
 [flowers(L,4),win(["一色三节高",6],["碰碰胡（副番）",1],["混一色（副番）",1])],
 [win(["混一色",3],["自摸",1])],
 [win(["七小对",8])],
 [fart()],
 [win(["小三元",16],["碰碰胡（副番）",1],["混一色（副番）",1],["单钓将（副番）",1])],
 [flowers(W,4),win(["清一色",6])],
 [win(["一色四节高",12],["清一色（副番）",1],["碰碰胡（副番）",1])]
];
const EVENTS70=[
 [flowers(G,4),win(["混一色",3])],
 [kong(G),kong(W),kong(L)],
 [kong(W),fart()],
 [flowers(C,4),win(["三色同顺",2],["自摸",1])],
 [kong(W),flowers(G,5),fart()],
 [kong(C),kong(G),fart()],
 [kong(C),kong(G),kong(W),fart()],
 [kong(G),fart()],
 [kong(W),kong(G),win(["清一色",6],["单钓将（副番）",1])],
 [kong(G),concealed(G),directKong(G,L)],
 [kong(C),win(["混一色",3])],
 [kong(C),fart(),directKong(W,G)],
 [win(["花龙",2],["自摸",1])],
 [kong(W),concealed(W),fart()],
 [kong(G),win(["屁胡",1],["单钓将",1],["自摸",1])],
 [win(["混一色",3])],
 [kong(W),flowers(C,4),kong(C),win(["屁胡",1],["自摸",1],["花上胡",1])],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [kong(W),win(["七小对",8],["自摸",1])],
 [concealed(G),fart()],
 [kong(C),fart()],
 [kong(C),kong(G),kong(W),win(["十三幺",24],["自摸",1])],
 [fart()],
 [],
 [win(["清龙",4],["混一色（副番）",1],["自摸",1])],
 [flowers(G,4),win(["混一色",3]),kong(C,2),kong(L,2)],
 [fart()],
 [win(["混一色",3])],
 [kong(G),kong(L),win(["清龙",4])],
 [win(["混一色",3])],
 [flowers(L,5),directKong(L,G)],
 [kong(W),fart()],
 [kong(G),win(["碰碰胡",2],["自摸",1])]
];
const EVENTS71=[
 [flowers(W,4),kong(L),win(["混一色",3],["自摸",1])],
 [fart()],
 [kong(S),win(["混一色",3],["碰碰胡（副番）",1],["自摸",1])],
 [kong(W),win(["清龙",4])],
 [kong(L),directKong(S,G)],
 [concealed(W),kong(S)],
 [kong(W),win(["一色三节高",6],["清一色（副番）",1])],
 [kong(S),win(["清龙",4],["自摸",1])],
 [flowers(G,5),kong(W,2)],
 [flowers(W,4),fart()],
 [win(["混一色",3])],
 [flowers(W,4),kong(W),fart()],
 [win(["混一色",3])],
 [flowers(W,4),concealed(G),win(["花龙",2],["自摸",1])],
 [kong(S),fart()],
 [directKong(G,L),win(["碰碰胡",2],["自摸",1])],
 [kong(S),kong(G),win(["清一色",6])],
 [kong(W),fart()],
 [win(["混一色",3])],
 [flowers(G,5),kong(G),win(["清一色",6],["自摸",1])],
 [win(["屁胡",1],["门前清",1],["自摸",1])],
 [flowers(G,4),fart()],
 [win(["混一色",3],["自摸",1])],
 [concealed(S),fart(),kong(G)],
 [flowers(S,4),win(["清一色",6],["自摸",1])],
 [flowers(S,4)],
 [kong(W),flowers(L,4),concealed(L)],
 [kong(G),kong(S),kong(L)],
 [kong(W),kong(S),directKong(G,L)],
 [flowers(W,4),win(["清一色",6],["自摸",1])],
 [win(["清一色",6])],
 [win(["混一色",3]),kong(L)],
 [flowers(W,4),win(["七小对",8])]
];
export const SETTLEMENT_ASSUMPTIONS=Object.freeze([
 "已确认：原表+分为标注者得分；第14手升哥收6、韬骏付6，阿鬼明杠收3，其余三名在场牌手各付1。",
 "同类A点B胡牌记录按A胡牌、B支付统一识别；第15手单点杠已确认：老罗+1、陈丰-1。公共分仍按在场三人均付。",
 "已确认：第10手吴韬骏六朵花+9，其余三名在场牌手各付3分；罗海泓清龙自摸+15，其余三名在场牌手各付5分；陈荣升轮空。自摸按在场三名对手均付，四朵花、五朵花、六朵花分别由其余三人各付1、2、3分。",
 "已确认：第13手老罗四朵花公共+3，点升哥+9；陈丰明杠+3按已确认的公共明杠规则结算。第26手同为四朵花，暂沿用公共+3、单点+8；各手独立按番种和杠花事件计算，原表收益仅用于交叉核验。第3手经用户确认是屁胡，屁胡1番、门前清1番、自摸1番。",
 "已确认：暗杠每次+6，其余三名在场牌手各-2；即使流局也结算。第1手吴韬骏+6、罗海泓/陈毓圣/陈荣升各-2，陈丰轮空。",
 "流局也保留已标注的杠、花牌结算；轮空者不参与当手收支。",
 "用户确认花上胡、杠上开花在自摸基础上各加1番；第28手漏记升哥明杠，清一色6+自摸1+杠上开花1=8番，三家各付8，另明杠各付1，合计+27。",
 "已确认精准吃分统计：同一手内双方杠、花、胡牌收支抵消；跨手分别累计正向吃分；轮空不计；全场吃分等于被吃分，个人吃分减被吃分等于净积分。",
 "历史方向格含有正负分值，不等同于非负的逐手累计吃分矩阵。保留历史档案，只有取得同口径的正式吃分矩阵后才进行20格核验。"
]);
const key=(a,b)=>a+"|"+b;
// For each hand, net each pair before taking its positive direction.
// Sum these positive directions across hands without offsetting earlier hands.
export function accumulateHandDirections(ids,hands){
 const create=()=>new Map(ids.flatMap(a=>ids.filter(b=>b!==a).map(b=>[key(a,b),0])));
 const eat=create(),net=create();
 for(const hand of hands){
  const local=create();
  for(const e of hand.transfers){
   if(e.payer===hand.sitOutId||e.recipient===hand.sitOutId||e.payer===e.recipient||!local.has(key(e.recipient,e.payer))||!Number.isInteger(e.points)||e.points<=0)throw new Error("invalid transfer in hand "+hand.number);
   local.set(key(e.recipient,e.payer),local.get(key(e.recipient,e.payer))+e.points);
   local.set(key(e.payer,e.recipient),local.get(key(e.payer,e.recipient))-e.points);
  }
  for(const [k,v] of local)if(v>0)eat.set(k,eat.get(k)+v);
 }
 const players=ids.map(id=>{
  const others=ids.filter(other=>other!==id);
  const eaten=others.reduce((sum,other)=>sum+eat.get(key(other,id)),0);
  const eating=others.reduce((sum,other)=>sum+eat.get(key(id,other)),0);
  for(const other of others)net.set(key(id,other),eat.get(key(id,other))-eat.get(key(other,id)));
  return {id,eat:eating,eaten,net:eating-eaten};
 });
 const totalEat=players.reduce((s,p)=>s+p.eat,0),totalEaten=players.reduce((s,p)=>s+p.eaten,0);
 return {eat,net,players,totalEat,totalEaten};
}
export const displayFanName=name=>String(name).replace(/单钓将/g,"金钩钩");
// User-confirmed house rule; no implicit change to prior confirmed events.
export const REGISTERED_FAN_VALUES=Object.freeze({"三色同顺":2});
export function calculateHandSettlement(archive){
 const ids=Object.keys(archive.officialScores);
 const is67=archive.matchId==="MOAP0067",is68=archive.matchId==="MOAP0068",is69=archive.matchId==="MOAP0069",is70=archive.matchId==="MOAP0070",is71=archive.matchId==="MOAP0071";
 const isNew=["MOAP0072","MOAP0073","MOAP0074","MOAP0075","MOAP0076","MOAP0077","MOAP0078","MOAP0079","MOAP0080","MOAP0081","MOAP0082"].includes(archive.matchId)&&Array.isArray(archive.events);
 if(!isNew&&!is67&&!is68&&!is69&&!is70&&!is71&&archive.matchId!=="MOAP0066")return null;
 const eventTable=isNew?archive.events:is71?EVENTS71:is70?EVENTS70:is69?EVENTS69:is68?EVENTS68:is67?EVENTS67:EVENTS, expectedHands=isNew?archive.events.length:is71?33:is70?33:is69?31:is68?33:is67?37:30, expectedIds=isNew?Object.keys(archive.officialScores).length:is71||is70||is69||is68||is67?4:5;
 const matrix=new Map(ids.flatMap(a=>ids.filter(b=>b!==a).map(b=>[key(a,b),0])));
 const totals=Object.fromEntries(ids.map(id=>[id,0]));
 const seen=new Set(),hands=[],issues=[];
 for(const h of archive.hands){
  const scores=Object.fromEntries(ids.map(id=>[id,0])),transfers=[],handIssues=[];
  const n=h.number,events=eventTable[n-1],active=ids.filter(id=>id!==h.sitOutId),breakdown=[];
  if(seen.has(n)||!Number.isInteger(n)||n<1||n>expectedHands||!events||active.length!==4)handIssues.push("手数、轮空或试算来源无效");
  seen.add(n);
  function post(payer,recipient,points,kind){
   if(payer===recipient||!active.includes(payer)||!active.includes(recipient)||!Number.isInteger(points)||points<=0){handIssues.push("无效收支");return;}
   transfers.push({payer,recipient,points,kind});
   scores[payer]-=points;scores[recipient]+=points;
  }
  if(events&&active.length===4)for(const event of events){
   const isWin=event.kind==="胡牌",recipient=isWin?(event.recipient??h.winnerId):event.recipient;
   if(isWin&&event.fans.some(f=>Object.hasOwn(REGISTERED_FAN_VALUES,displayFanName(f.name))&&f.fans!==REGISTERED_FAN_VALUES[displayFanName(f.name)])){handIssues.push("三色同顺必须按2番结算");continue;}
   if(isWin){const names=event.fans.map(f=>displayFanName(f.name).replace(/（副番）|\(副番\)/g,""));const method=event.method??h.method;
    if(method==="discard"&&names.includes("屁胡")){handIssues.push("屁胡仅允许自摸");continue;}
    if(names.includes("七小对")&&names.includes("门前清")){handIssues.push("七小对不另计门前清");continue;}
   }
   const fans=isWin?event.fans.reduce((sum,f)=>sum+f.fans,0):null;
   const unit=isWin?fans:event.kind==="明杠"?event.count:event.kind==="暗杠"?2*event.count:event.kind==="花牌"?event.count-3:1;
   const method=event.method??h.method;
   const payers=isWin&&method==="discard"?[event.payer??h.discarderId]:event.kind==="单点杠"?[event.payer]:active.filter(id=>id!==recipient);
   const label=isWin?(method==="self"?"自摸":"点炮胡"):event.kind==="花牌"?event.count+"张花牌":event.kind==="单点杠"?"单点杠":event.kind+"×"+event.count;
   let transferKind=label;
   // Preserve established audit labels for the individually confirmed events.
   if(archive.matchId==="MOAP0066"&&n===1)transferKind="暗杠（已确认）";
   if(archive.matchId==="MOAP0066"&&n===10)transferKind=isWin?"自摸（已确认）":"花牌（已确认）";
   if(archive.matchId==="MOAP0066"&&n===13)transferKind=isWin?"单点胡（已确认）":event.kind==="花牌"?"花牌（已确认）":"明杠（已确认）";
   if(archive.matchId==="MOAP0066"&&n===14)transferKind=isWin?"单点胡（已确认）":"明杠（已确认）";
   if(archive.matchId==="MOAP0066"&&n===15)transferKind=event.kind==="单点杠"?"单点杠（已确认）":"明杠（已确认）";
   if(archive.matchId==="MOAP0066"&&n===28)transferKind=isWin?"清一色自摸杠上开花（已确认）":"明杠（补录确认）";
   if(!Number.isInteger(unit)||unit<=0||!active.includes(recipient)||payers.some(p=>!active.includes(p)||p===recipient)){handIssues.push("无效番种或付款人");continue;}
   for(const payer of payers)post(payer,recipient,unit,transferKind);
   breakdown.push({...event,...(isWin?{fans:event.fans.map(f=>({...f,name:displayFanName(f.name)}))}:{}),recipient,payers,unit,label,points:unit*payers.length,totalFans:fans});
  }
  // The raw positive annotations are an independent per-player gross-credit check,
  // not the input to any scoring formula.
  const aliases={"老罗":L,"陈丰":C,"阿鬼":G,"韬骏":W,"升哥":S};
  const annotations=h.raw.split("；")[1]||"";
  const recorded=Object.fromEntries(ids.map(id=>[id,0]));
  for(const match of annotations.matchAll(/(老罗|陈丰|阿鬼|韬骏|升哥)\+(\d+)/g))recorded[aliases[match[1]]]+=Number(match[2]);
  // Explicit user correction to source annotation; preserve raw text.
  if(is71&&n===3&&recorded[L]===18)recorded[L]=15;
  // User-approved additional single-payer kong; original raw annotations remain immutable.
  if(is67&&n===37)recorded[W]+=1;
  const credited=Object.fromEntries(ids.map(id=>[id,0]));
  for(const e of breakdown)credited[e.recipient]+=e.points;
  if(!isNew&&!is70&&ids.some(id=>credited[id]!==recorded[id]))handIssues.push("番种拆解与原始收益不一致"); // Match 70 source has no gross annotations; validate against original net scores and directions.
  const balance=Object.values(scores).reduce((a,b)=>a+b,0);
  if(balance!==0)handIssues.push("单手不平衡");
  for(const e of transfers){matrix.set(key(e.recipient,e.payer),matrix.get(key(e.recipient,e.payer))+e.points);matrix.set(key(e.payer,e.recipient),matrix.get(key(e.payer,e.recipient))-e.points);}
  for(const id of ids)totals[id]+=scores[id];
  issues.push(...handIssues.map(issue=>"第"+n+"手："+issue));
  hands.push({number:n,raw:h.raw,sitOutId:h.sitOutId,transfers,breakdown,scores,balance,issues:handIssues,confirmed:isNew||is67||is68||is69||is70||is71||[1,3,10,13,14,15,28].includes(n)});
 }
 const complete=seen.size===expectedHands&&hands.length===expectedHands&&ids.length===expectedIds&&hands.every(h=>h.issues.length===0);
 // Unlocated user-approved half-level adjustment is not a fabricated hand.
 const calibrations=archive.calibrations||[];
 for(const e of calibrations){
  if(!ids.includes(e.payer)||!ids.includes(e.recipient)||e.payer===e.recipient||!Number.isInteger(e.points)||e.points<=0)throw Error("Invalid calibration");
  totals[e.recipient]+=e.points;totals[e.payer]-=e.points;
  matrix.set(key(e.recipient,e.payer),matrix.get(key(e.recipient,e.payer))+e.points);
  matrix.set(key(e.payer,e.recipient),matrix.get(key(e.payer,e.recipient))-e.points);
 }
 const directions=accumulateHandDirections(ids,[...hands,...calibrations.map(e=>({number:"calibration",sitOutId:null,transfers:[e]}))]);
 const conservation=directions.totalEat===directions.totalEaten&&directions.players.every(p=>p.net===totals[p.id])&&[...matrix].every(([k,v])=>v===directions.net.get(k));
 return {ids,hands,totals,matrix,directions,calibrations,conservation,complete,issues,balance:Object.values(totals).reduce((a,b)=>a+b,0),balancedHands:hands.filter(h=>h.balance===0&&!h.issues.length).length,assumptionsConfirmed:false};
}
// Target is read only. Each direction is compared independently, including
// non-reciprocal pairs. Never force calculated entries to equal the target.
export function compareHandSettlement(calculated,officialScores,officialDirections,officialEatDirections=null){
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
 // Existing signed rows are historical evidence, not a gross-eat target.
 const eatTargets=Array.isArray(officialEatDirections)?new Map(officialEatDirections.map(r=>[key(r.fromPlayerId,r.toPlayerId),r.points])):null;
 const comparable=!!eatTargets&&officialEatDirections.length===cells.length&&eatTargets.size===cells.length&&cells.every(r=>Number.isInteger(eatTargets.get(key(r.from,r.to)))&&eatTargets.get(key(r.from,r.to))>=0);
 const eatCells=cells.map(({from,to})=>{const computed=calculated.directions.eat.get(key(from,to));const official=comparable?eatTargets.get(key(from,to)):null;return {from,to,computed,official,difference:official===null?null:computed-official};});
 const eatMatches=comparable?eatCells.filter(r=>r.difference===0).length:null;
 const ready=calculated.complete&&calculated.conservation&&calculated.balance===0&&scoreMatches===ids.length&&comparable&&eatMatches===cells.length&&calculated.assumptionsConfirmed===true;
 return {scores,cells,scoreMatches,cellMatches,asymmetricPairs,eatCells,eatMatches,comparable,ready};
}
