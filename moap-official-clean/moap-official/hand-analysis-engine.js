import { HAND_ARCHIVES } from "./match-hand-archive.js";
import { calculateHandSettlement } from "./hand-settlement.js";
import { approvedHandMatch } from "./approved-match66.js";
import { matchFormatKey } from "./match-format.js";

export const HAND_NAMES=Object.freeze({P001:"老罗",P002:"陈丰",P003:"阿鬼",P004:"韬骏",P005:"升哥"});
export const HAND_CHANNELS=["自摸","点炮胡","全明杠","暗杠","单点杠","花牌","独立调整"];
const modifiers=new Set(["自摸","门前清","单钓将","金钩钩","海底捞月","杠上开花","花上胡"]);
const canonicalFan=name=>String(name).replace(/（副番）|\(副番\)/g,"").trim().replace(/^金钩钩$/,"单钓将");
const ratio=(n,d)=>d?n/d:null;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const emptyChannels=()=>Object.fromEntries(HAND_CHANNELS.map(k=>[k,{income:0,expense:0,count:0}]));
const emptyPlayer=id=>({id,matches:0,hands:0,wins:0,self:0,discardWins:0,discards:0,discardHands:0,fanSum:0,highWins:0,maxFans:0,winIncome:0,discardLoss:0,selfLoss:0,highDiscards:0,eat:0,eaten:0,net:0,channels:emptyChannels(),main:{},side:{},flowers:0});
const emptyPair=()=>({joint:0,discard:0,discardPoints:0,selfPoints:0,patterns:{}});
const addPattern=(bucket,name,points)=>{const p=bucket[name]??={name,count:0,points:0};p.count++;p.points+=points;};
const chan=e=>e.kind==="胡牌"?(e.label==="自摸"?"自摸":"点炮胡"):e.kind==="明杠"?"全明杠":e.kind;
const evidence=(matchId,hand,id,value,label="")=>({matchId,hand,id,value,label});
function mainAndSide(fans){
 const normalized=fans.map(f=>({...f,name:canonicalFan(f.name)}));
 const candidates=normalized.filter(f=>!modifiers.has(f.name));
 const main=candidates.reduce((best,f)=>!best||f.fans>best.fans?f:best,null)??{name:"其他",fans:0};
 let removed=false;const side=normalized.filter(f=>{if(!removed&&f===main){removed=true;return false;}return true;});
 return {main:main.name,side};
}
export function buildHandCatalog(matches=[],archives=HAND_ARCHIVES){
 const byId=new Map(matches.map(m=>[m.matchId,m]));
 const catalog=[],issues=[];
 for(const [id,archive] of Object.entries(archives).sort(([a],[b])=>a.localeCompare(b))){
  try{
   const calc=calculateHandSettlement(archive),approved=approvedHandMatch(id);
   if(!calc?.complete||!calc.conservation||!approved||!Object.entries(approved.scores).every(([p,v])=>calc.totals[p]===v))throw Error("逐手档案未通过结算");
   const m=byId.get(id),actual=m?.results?.filter(r=>!r.isAbsent&&r.score!=null)??[];
   const signature=target=>actual.length===calc.ids.length&&new Set(actual.map(r=>r.playerId)).size===calc.ids.length&&actual.every(r=>Object.hasOwn(target,r.playerId)&&r.score===target[r.playerId]);
   const identityMatches=signature(approved.scores)||signature(archive.officialScores);
   const linked=Boolean(m&&identityMatches);
   catalog.push({id,archive,calc,linked,verified:linked&&!!m.approvedHandSettlement&&signature(approved.scores),season:linked?m.season??"":"",date:linked?m.date??"":"",roster:calc.ids,format:archive.segments?"split_long":linked?matchFormatKey(m):"regular"});
  }catch(e){issues.push({id,reason:String(e.message??e)});}
 }
 return {catalog,issues};
}
export function selectHandCatalog(catalog,filters={}){
 const {season="all",format="all",roster="all",match="all"}=filters;
 return catalog.filter(m=>(season==="all"||m.season===season)&&(format==="all"||m.format===format)&&(roster==="all"||String(m.roster.length)===roster)&&(match==="all"||m.id===match));
}
function bestRecords(list,limit=5,ascending=false){
 return list.sort((a,b)=>(ascending?a.value-b.value:b.value-a.value)||a.matchId.localeCompare(b.matchId)||(a.hand??0)-(b.hand??0)||a.id.localeCompare(b.id)).slice(0,limit);
}
export function analyzeHands(catalog,filters={}){
 const selected=selectHandCatalog(catalog,filters),players={},pairs={},globalMain={},globalSide={},high=[],records={singleNet:[],singleLoss:[],fan:[],matchWins:[],matchSelf:[],matchDiscard:[],winRate:[],lowDiscardRate:[],streakWin:[],streakSelf:[],streakSafe:[],singleKongFlower:[],matchDark:[],matchFlowers:[],double:[]};
 const counts={matches:selected.length,hands:0,winHands:0,wins:0,self:0,discard:0,draw:0,double:0,gross:0,eat:0,eaten:0,adjustment:0};
 const get=id=>players[id]??=emptyPlayer(id),pair=(a,b)=>pairs[a+"|"+b]??=emptyPair();
 for(const m of selected){
  const {id,calc,archive,roster}=m;
  const local=Object.fromEntries(roster.map(p=>[p,{hands:0,wins:0,self:0,discard:0,dark:0,flowers:0,streak:{win:0,self:0,safe:0},start:{win:0,self:0,safe:0}}]));
  for(const p of roster){get(p).matches++;for(const q of roster)if(p!==q)pair(p,q);}
  counts.eat+=calc.directions.totalEat;counts.eaten+=calc.directions.totalEaten;
  for(const p of calc.directions.players){const x=get(p.id);x.eat+=p.eat;x.eaten+=p.eaten;x.net+=p.net;}
  for(const h of calc.hands){
   counts.hands++;const active=roster.filter(p=>p!==h.sitOutId);
   const wins=h.breakdown.filter(e=>e.kind==="胡牌"),winners=new Set(wins.map(e=>e.recipient)),selfs=new Set(wins.filter(e=>e.label==="自摸").map(e=>e.recipient)),payers=new Set(wins.filter(e=>e.label==="点炮胡").flatMap(e=>e.payers));
   if(wins.length){counts.winHands++;counts.wins+=wins.length;}else counts.draw++;
   if(wins.length>1){counts.double++;records.double.push(evidence(id,h.number,wins[0].payers[0],wins.length,wins.map(e=>HAND_NAMES[e.recipient]??e.recipient).join("、")));}
   for(const p of active){
    const x=get(p),l=local[p];x.hands++;l.hands++;
    if(payers.has(p))x.discardHands++;
    for(const q of active)if(q!==p)pair(p,q).joint++;
    const score=h.scores[p];records.singleNet.push(evidence(id,h.number,p,score));records.singleLoss.push(evidence(id,h.number,p,score));
    for(const [k,ok] of Object.entries({win:winners.has(p),self:selfs.has(p),safe:!payers.has(p)})){
     if(ok){if(!l.streak[k])l.start[k]=h.number;l.streak[k]++;records[{win:"streakWin",self:"streakSelf",safe:"streakSafe"}[k]].push(evidence(id,l.start[k],p,l.streak[k],"至第"+h.number+"手"));}
     else l.streak[k]=0;
    }
    const gain=sum(h.breakdown.filter(e=>e.recipient===p&&e.kind!=="胡牌").map(e=>e.points));
    if(gain)records.singleKongFlower.push(evidence(id,h.number,p,gain));
   }
   for(const e of h.breakdown){
    const x=get(e.recipient),l=local[e.recipient],key=chan(e);if(!x.channels[key])throw Error("未知收支类别 "+key);
    x.channels[key].income+=e.points;x.channels[key].count+=e.kind==="胡牌"||e.kind==="单点杠"||e.kind==="花牌"?1:e.count;
    counts.gross+=e.points;
    for(const p of e.payers)get(p).channels[key].expense+=e.unit;
    if(e.kind==="暗杠")l.dark+=e.count;
    if(e.kind==="花牌"){x.flowers+=e.count;l.flowers+=e.points;}
    if(e.kind!=="胡牌")continue;
    const {main,side}=mainAndSide(e.fans),fans=e.totalFans;
    x.wins++;l.wins++;x.fanSum+=fans;x.maxFans=Math.max(x.maxFans,fans);x.winIncome+=e.points;
    addPattern(x.main,main,e.points);addPattern(globalMain,main,e.points);
    for(const f of side){addPattern(x.side,f.name,f.fans);addPattern(globalSide,f.name,f.fans);}
    records.fan.push(evidence(id,h.number,e.recipient,fans,main));
    if(fans>=8){x.highWins++;high.push({...evidence(id,h.number,e.recipient,fans,main),fans:e.fans.map(f=>({name:canonicalFan(f.name),fans:f.fans})),method:e.label,income:e.points,payers:e.payers.slice()});}
    if(key==="自摸"){
     counts.self++;x.self++;l.self++;
     for(const p of e.payers){get(p).selfLoss+=e.unit;pair(e.recipient,p).selfPoints+=e.unit;}
    }else{
     counts.discard++;x.discardWins++;l.discard++;
     const payer=e.payers[0],y=get(payer),r=pair(e.recipient,payer);
     y.discards++;y.discardLoss+=e.unit;if(fans>=8)y.highDiscards++;
     r.discard++;r.discardPoints+=e.unit;addPattern(r.patterns,main,e.unit);
    }
   }
  }
  for(const e of calc.calibrations??[]){get(e.recipient).channels["独立调整"].income+=e.points;get(e.payer).channels["独立调整"].expense+=e.points;counts.adjustment+=e.points;counts.gross+=e.points;}
  for(const p of roster){const l=local[p];records.matchWins.push(evidence(id,null,p,l.wins));records.matchSelf.push(evidence(id,null,p,l.self));records.matchDiscard.push(evidence(id,null,p,l.discard));records.matchDark.push(evidence(id,null,p,l.dark));records.matchFlowers.push(evidence(id,null,p,l.flowers));if(l.hands>=15){records.winRate.push(evidence(id,null,p,l.wins/l.hands,"参与"+l.hands+"手"));const pointCount=calc.hands.reduce((n,h)=>n+h.breakdown.filter(e=>e.kind==="胡牌"&&e.label==="点炮胡"&&e.payers.includes(p)).length,0);records.lowDiscardRate.push(evidence(id,null,p,pointCount/l.hands,"参与"+l.hands+"手"));}}
 }
 for(const x of Object.values(players)){
  x.winRate=ratio(x.wins,x.hands);x.selfRate=ratio(x.self,x.wins);x.discardRate=ratio(x.discards,x.hands);x.avgFans=ratio(x.fanSum,x.wins);x.highRate=ratio(x.highWins,x.wins);x.avgWin=ratio(x.winIncome,x.wins);x.avgLoss=ratio(x.discardLoss,x.discards);
  const rawNet=sum(Object.values(x.channels).map(c=>c.income-c.expense));if(rawNet!==x.net)throw Error("收益分项不平衡 "+x.id);
 }
 if(counts.gross!==sum(Object.values(players).flatMap(p=>Object.values(p.channels).map(c=>c.income)))||counts.eat!==counts.eaten||sum(Object.values(players).map(p=>p.net))!==0)throw Error("分析总额不平衡");
 // Keep only the longest streak for each start; evidence is never merged across a match boundary.
 for(const key of ["streakWin","streakSelf","streakSafe"]){const map=new Map();for(const r of records[key]){const k=r.matchId+"|"+r.id+"|"+r.hand;if(!map.has(k)||map.get(k).value<r.value)map.set(k,r);}records[key]=[...map.values()];}
 return {selected,counts,players:Object.values(players),pairs,main:Object.values(globalMain),side:Object.values(globalSide),high:high.sort((a,b)=>b.value-a.value||a.matchId.localeCompare(b.matchId)||a.hand-b.hand),records,rankRecords:(key,player="all",limit=5)=>bestRecords((records[key]??[]).filter(r=>player==="all"||r.id===player).filter(r=>key==="singleLoss"?r.value<0:["lowDiscardRate","winRate"].includes(key)||r.value>0),limit,["singleLoss","lowDiscardRate"].includes(key))};
}
