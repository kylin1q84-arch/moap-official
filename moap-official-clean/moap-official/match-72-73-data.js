// User-approved supplementary archives; original notes are immutable.
// Corrections and unlocated accounting adjustments are separately documented.
const L="P001",C="P002",G="P003",W="P004",S="P005",ids=[L,C,G,W,S];
const F="屁胡",Z="自摸",M="混一色",Q="清一色",D="清龙",B="碰碰胡",J="单钓将",K="七小对",H="门前清",T="杠上开花",Y="海底捞月";
const f=(name,fans)=>[name,fans];
const self=(recipient,...fans)=>({kind:"胡牌",recipient,method:"self",fans:fans.map(([name,fans])=>({name,fans}))});
const disc=(recipient,payer,...fans)=>({...self(recipient,...fans),method:"discard",payer});
const fart=r=>self(r,f(F,1),f(Z,1));
const k=(recipient,count=1)=>({kind:"明杠",recipient,count});
const a=(recipient,count=1)=>({kind:"暗杠",recipient,count});
const h=(recipient,count)=>({kind:"花牌",recipient,count});
const d=(recipient,payer,calibration=false)=>({kind:"单点杠",recipient,payer,...(calibration?{audit:"用户指定的人工校准，非原始记录"}:{})});
const first=[
[G,"韬骏六朵花，升哥一个全明杠，老罗门前清三色同顺自摸。阿鬼场外。",h(W,6),k(S),self(L,f("三色同顺",2),f(H,1),f(Z,1))],
[L,"阿鬼点陈丰清龙。老罗场外",disc(G,C,f(D,4))],
[G,"老罗点升哥七小对，阿鬼场外。",disc(L,S,f(K,8))],
[L,"韬骏屁胡。老罗场外",fart(W)],
[W,"老罗一个全明杠，阿鬼一个暗杠，流局，韬骏场外",k(L),a(G)],
[W,"升哥一个全明杠，升哥点阿鬼小清，韬骏场外",k(S),disc(S,G,f(M,3))],
[S,"阿鬼一个全明杠，陈丰一个全明杠，韬骏点老罗七小对，升哥场外",k(G),k(C),disc(W,L,f(K,8))],
[W,"陈丰一个暗杠，陈丰屁胡，韬骏场外",a(C),fart(C)],
[C,"升哥一个全明杠，老罗四朵花，老罗点升哥七小对，阿鬼点升哥小清。陈丰场外",k(S),h(L,4),disc(L,S,f(K,8)),disc(G,S,f(M,3))],
[L,"升哥两个全明杠，韬骏点升哥一个明杠，韬骏屁胡，老罗场外",k(S,2),d(W,S),fart(W)],
[W,"老罗一个全明杠，阿鬼一个全明杠，陈丰一个全明杠，流局，韬骏场外",k(L),k(G),k(C),{...d(C,G),audit:"用户确认补录陈丰收陈毓圣单点杠1分；暂归上半场第11局，非原始接龙"}],
[W,"陈丰点老罗一个明杠，陈丰屁胡，韬骏场外",d(C,L),fart(C)],
[C,"升哥点阿鬼七小对，陈丰场外",disc(S,G,f(K,8))],
[S,"陈丰一个暗杠，韬骏一个全明杠，韬骏杠上屁胡，升哥场外",a(C),k(W),self(W,f(F,1),f(Z,1),f(T,1))],
[W,"陈丰大清自摸，陈丰一个全明杠，韬骏场外",self(C,f(Q,6),f(Z,1)),k(C)],
[C,"阿鬼五朵花，阿鬼一个全明杠，韬骏一个暗杠，韬骏一个全明杠，升哥一个全明杠，流局。陈丰场外",h(G,5),k(G),a(W),k(W),k(S)],
[C,"升哥小清自摸，陈丰场外",self(S,f(M,3),f(Z,1))],
[S,"韬骏一个全明杠，韬骏大清自摸，升哥场外",k(W),self(W,f(Q,6),f(Z,1))],
[W,"阿鬼四朵花，老罗一个全明杠，老罗屁胡，韬骏场外",h(G,4),k(L),fart(L)],
[L,"陈丰屁胡，老罗场外",fart(C)],
[C,"阿鬼点升哥一个明杠，阿鬼点老罗金钩钩小清，陈丰场外",d(G,S),disc(G,L,f(M,3),f(J,1))],
[G,"陈丰四朵花，陈丰点老罗清龙，阿鬼场外",h(C,4),disc(C,L,f(D,4))],
[C,"韬骏点老罗清龙，升哥一个全明杠，陈丰场外",disc(W,L,f(D,4)),k(S)],
[W,"阿鬼点陈丰大清，韬骏场外",disc(G,C,f(Q,6))],
[G,"韬骏两个全明杠，老罗四朵花，流局，阿鬼场外",k(W,2),h(L,4),{...k(L),audit:"用户指定补录罗海泓一个全明杠；暂归上半场第25局（阿鬼场外），非原始接龙"}],
[G,"陈丰一个全明杠，陈丰点升哥小清，阿鬼场外",k(C),disc(C,S,f(M,3))],
[C,"韬骏四朵花，阿鬼点韬骏小清，陈丰场外",h(W,4),disc(G,W,f(M,3))],
[G,"韬骏屁胡，阿鬼场外",fart(W)],
[W,"陈丰点老罗小清，韬骏场外",disc(C,L,f(M,3))],
[C,"韬骏四朵花，韬骏一个暗杠，老罗屁胡，陈丰场外",h(W,4),a(W),fart(L)],
[L,"韬骏一个全明杠，升哥点韬骏一个明杠，升哥点阿鬼一个明杠，升哥点陈丰小清，老罗场外",k(W),d(S,W),d(S,G),disc(S,C,f(M,3))],
[S,"陈丰一个暗杠，阿鬼点韬骏七小对，升哥场外",a(C),disc(G,W,f(K,8))],
[G,"韬骏一个全明杠，陈丰一个全明杠，陈丰金钩钩屁胡，阿鬼场外",k(W),k(C),self(C,f(F,1),f(J,1),f(Z,1))],
[C,"老罗四朵花，升哥一个全明杠，升哥点韬骏大清，陈丰场外",h(L,4),k(S),disc(S,W,f(Q,6))],
[S,"阿鬼一个暗杠，流局。升哥场外",a(G)],
[S,"陈丰屁胡，升哥场外",fart(C)],
[C,"阿鬼一个全明杠，韬骏一个全明杠，升哥一个暗杠，升哥海底捞小清自摸，陈丰场外",k(G),k(W),a(S),self(S,f(M,3),f(Y,1),f(Z,1))],
[S,"韬骏四朵花，阿鬼点韬骏小清，升哥场外",h(W,4),disc(G,W,f(M,3))],
[G,"陈丰屁胡，阿鬼场外",fart(C)],
[C,"韬骏一个全明杠，韬骏一个暗杠，阿鬼七朵花，阿鬼点韬骏七小对，陈丰场外",k(W),a(W),h(G,7),disc(G,W,f(K,8))]
];
const second=[
[S,"韬骏一个暗杠，阿鬼一个全明杠，韬骏屁胡，升哥场外",a(W),k(G),fart(W)],
[W,"阿鬼一个全明杠，升哥点老罗小清，韬骏场外",k(G),disc(S,L,f(M,3))],
[S,"韬骏点阿鬼小清，升哥场外",disc(W,G,f(M,3))],
[W,"阿鬼清龙自摸，韬骏场外",self(G,f(D,4),f(Z,1))],
[G,"韬骏五朵花，韬骏一个全明杠，韬骏碰碰胡自摸。阿鬼场外",h(W,5),k(W),self(W,f(B,2),f(Z,1))],
[W,"升哥一个全明杠，阿鬼点陈丰小清碰碰胡，韬骏场外",k(S),disc(G,C,f(M,3),f(B,1))],
[G,"老罗一个暗杠，升哥五朵花，陈丰点升哥小清，阿鬼场外",a(L),h(S,5),disc(C,S,f(M,3),f(B,1),f(J,1))],
[C,"阿鬼点老罗大清，陈丰场外",disc(G,L,f(Q,6))],
[G,"陈丰屁胡，阿鬼场外",fart(C)],
[C,"韬骏屁胡，陈丰场外",fart(W)],
[W,"陈丰屁胡，韬骏场外",fart(C)],
[C,"阿鬼一个暗杠，阿鬼小清碰碰胡自摸，陈丰场外",a(G),self(G,f(M,3),f(B,1),f(Z,1))],
[G,"陈丰门前清屁胡，阿鬼场外",self(C,f(F,1),f(H,1),f(Z,1))],
[C,"升哥一个全明杠，阿鬼一个全明杠，老罗点阿鬼七小对，陈丰场外",k(S),k(G),disc(L,G,f(K,8))],
[L,"韬骏一个暗杠，韬骏杠上屁胡，老罗场外",a(W),self(W,f(F,1),f(Z,1),f(T,1))],
[W,"升哥四朵花，陈丰清龙自摸，韬骏场外",h(S,4),self(C,f(D,4),f(Z,1))],
[C,"韬骏小清自摸，陈丰场外",self(W,f(M,3),f(Z,1))],
[W,"升哥一个全明杠，阿鬼四朵花，老罗门前清自摸，韬骏场外",k(S),h(G,4),self(L,f(F,1),f(H,1),f(Z,1))],
[L,"韬骏点阿鬼大清，老罗场外",disc(W,G,f(Q,6))],
[W,"升哥点老罗小清，韬骏场外",disc(S,L,f(M,3))],
[S,"韬骏点阿鬼清龙小清，阿鬼一个全明杠，升哥场外",disc(W,G,f(D,4),f(M,1)),k(G)],
[W,"老罗两个全明杠，陈丰点老罗明杠，陈丰屁胡，韬骏场外",k(L,2),d(C,L),fart(C)],
[C,"阿鬼一个暗杠，升哥四朵花，韬骏一个全明杠，韬骏小清碰碰胡自摸，陈丰场外",a(G),h(S,4),k(W),self(W,f(M,3),f(B,1),f(Z,1))],
[W,"陈丰点阿鬼小清碰碰胡，韬骏场外",disc(C,G,f(M,3),f(B,1)),d(C,L,true)],
[C,"韬骏一个全明杠，阿鬼点韬骏小清，陈丰场外",k(W),disc(G,W,f(M,3))],
[G,"韬骏点陈丰小清，韬骏一个全明杠，阿鬼场外",disc(W,C,f(M,3)),k(W)],
[W,"升哥四朵花，升哥一个全明杠，流局，韬骏场外",h(S,4),k(S)],
[W,"阿鬼点陈丰小清碰碰胡金钩钩，陈丰四朵花，韬骏场外",disc(G,C,f(M,3),f(B,1),f(J,1)),h(C,4)],
[G,"升哥一个全明杠，升哥点韬骏小清，阿鬼场外",k(S),disc(S,W,f(M,3))],
[S,"韬骏屁胡，升哥场外",fart(W)],
[W,"老罗小清自摸，韬骏场外",self(L,f(M,3),f(Z,1))]
];
const r72=[
[null,"陈丰四朵花 屁胡",h(C,4),fart(C)],
[null,"陈丰一个全明杠 阿鬼屁胡",k(C),fart(G)],
[null,"陈丰五朵花，老罗一个全明杠，流局",h(C,5),k(L)],
[null,"陈丰点老罗七小对",disc(C,L,f(K,8))],
[null,"升哥一个暗杠，升哥点老罗小清",a(S),disc(S,L,f(M,3))],
[null,"阿鬼金钩钩屁胡",self(G,f(F,1),f(J,1),f(Z,1))],
[null,"阿鬼四朵花，升哥点陈丰小清碰碰胡小三元",h(G,4),disc(S,C,f("小三元",16),f(M,1),f(B,1))],
[null,"流局"],
[null,"阿鬼屁胡",fart(G)],
[null,"阿鬼五朵花，陈丰屁胡",h(G,5),fart(C)],
[null,"阿鬼一个全明杠，阿鬼点陈丰小清",k(G),disc(G,C,f(M,3))],
[null,"升哥一个全明杠，老罗一个暗杠，阿鬼点老罗清龙",k(S),a(L),disc(G,L,f(D,4))],
[null,"老罗屁胡",fart(L)],
[null,"老罗一个全明杠，阿鬼点老罗金钩钩小清",k(L),disc(G,L,f(M,3),f(J,1))],
[null,"阿鬼两个全明杠，陈丰四朵花，流局",k(G,2),h(C,4)],
[null,"阿鬼又屁胡",fart(G)],
[null,"阿鬼一个全明杠，老罗小清自摸",k(G),self(L,f(M,3),f(Z,1))],
[null,"阿鬼再屁胡",fart(G)],
[null,"陈丰屁胡",fart(C)],
[null,"陈丰又屁胡",fart(C)],
[null,"升哥四朵花，陈丰点阿鬼小清",h(S,4),disc(C,G,f(M,3))],
[null,"阿鬼两个暗杠，陈丰四朵花，陈丰一个全明杠，升哥小清海底捞自摸",a(G,2),h(C,4),k(C),self(S,f(M,3),f(Y,1),f(Z,1))],
[null,"陈丰再屁胡",fart(C)],
[null,"陈丰又又屁胡",fart(C)],
[null,"陈丰再再屁胡",fart(C)],
[null,"陈丰一个全明杠，升哥一个全明杠，升哥四朵花，阿鬼屁胡",k(C),k(S),h(S,4),fart(G)],
[null,"陈丰点升哥七小对",disc(C,S,f(K,8))],
[null,"阿鬼四朵花，阿鬼一个全明杠，老罗门前清清龙自摸",h(G,4),k(G),self(L,f(D,4),f(H,1),f(Z,1))],
[null,"老罗一个全明杠，老罗一个暗杠，陈丰一个全明杠，陈丰四朵花，流局",k(L),a(L),k(C),h(C,4)],
[null,"陈丰两个全明杠，升哥四朵花，老罗一个全明杠，流局",k(C,2),h(S,4),k(L)],
[null,"老罗一个暗杠，老罗屁胡自摸",a(L),fart(L)],
[null,"老罗两个暗杠，老罗一个全明杠，陈丰一个暗杠，陈丰小清自摸",a(L,2),k(L),a(C),self(C,f(M,3),f(Z,1))],
[null,"陈丰花龙自摸",self(C,f("花龙",2),f(Z,1))]
];
const priorM1=[[0,-27,-10,-34,14],[27,0,8,-9,21],[10,-8,0,4,-14],[34,9,-4,0,0],[-14,-21,14,0,0]];
// First-hand restoration reduces L by 3; user-approved extra public kong in hand 25 offsets exactly the same payers.
const m1=priorM1.map(row=>row.slice());
const m2=[[0,-6,-8,-24,-5],[6,0,-4,-16,12],[8,4,0,-23,10],[24,16,23,0,17],[5,-12,-10,-17,0]];
const matrixRows=(roster,m)=>roster.flatMap((from,i)=>roster.flatMap((to,j)=>i===j?[]:[{fromPlayerId:from,toPlayerId:to,points:m[i][j]}]));
const scores=(roster,m)=>Object.fromEntries(roster.map((id,i)=>[id,m[i].reduce((a,b)=>a+b,0)]));
function makeArchive(matchId,roster,m,rows,segmentKey=null,calibrations=[]){
 const hands=rows.map(([sitOutId,raw,...events],i)=>{
  const wins=events.filter(e=>e.kind==="胡牌");
  const w=wins[0];return {number:i+1,raw,sitOutId,outcome:w?"win":"draw",winnerId:w?.recipient??null,method:w?.method??null,discarderId:w?.payer??null,pattern:w?.fans.map(f=>f.name).join("、")??"",wins:wins.map(e=>({winnerId:e.recipient,method:e.method,discarderId:e.payer??null})),segmentKey};
 });
 return {matchId,date:null,source:"用户提供原始接龙及正式对位截图；更正与人工校准单独留存",rulesVersion:"老铁门国标麻将番种特供版",pointsPerFan:1,officialScores:scores(roster,m),officialDirections:matrixRows(roster,m),hands,events:rows.map(r=>r.slice(2)),calibrations};
}
export const archive72=makeArchive("MOAP0072",[L,C,G,S],[[0,-15,-6,14],[15,0,9,11],[6,-9,0,10],[-14,-11,-10,0]],r72);
export const peakFirst=makeArchive("MOAP0073",ids,m1,first,"first_half");
export const peakSecond=makeArchive("MOAP0073",ids,m2,second,"second_half");
peakFirst.priorConfirmedScores=scores(ids,priorM1);
peakFirst.priorConfirmedDirections=matrixRows(ids,priorM1);
peakFirst.hands[0].confirmedCorrection="用户最新确认恢复三色同顺2番，门前清自摸合计4番；撤销原混一色5番更正";
peakFirst.hands[10].confirmedCorrection="用户确认补录陈丰收陈毓圣单点杠1分，归入第11局；原始接龙保留";
peakFirst.hands[24].confirmedCorrection="用户指定补录罗海泓一个全明杠，暂归本局；原始接龙保留";
peakSecond.hands[6].confirmedCorrection="用户确认采用混一色、碰碰胡、金钩钩5番进行校准，原始记录保留";
peakSecond.hands[17].confirmedCorrection="门前清屁胡自摸";
peakSecond.hands[23].confirmedCorrection="用户指定人工校准：陈丰单点老罗1分";
export const archive73={...makeArchive("MOAP0073",ids,m1.map((r,i)=>r.map((v,j)=>v+m2[i][j])),[...first,...second]),hands:[...peakFirst.hands,...peakSecond.hands.map(h=>({...h,number:h.number+40,segmentNumber:h.number}))],calibrations:peakFirst.calibrations,segments:{first_half:peakFirst,second_half:peakSecond},priorConfirmedScores:scores(ids,priorM1.map((r,i)=>r.map((v,j)=>v+m2[i][j]))),priorConfirmedDirections:matrixRows(ids,priorM1.map((r,i)=>r.map((v,j)=>v+m2[i][j])))};
