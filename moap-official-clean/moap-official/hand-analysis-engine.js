import { HAND_ARCHIVES } from "./match-hand-archive.js";
import { calculateHandSettlement, displayFanName, REGISTERED_FAN_VALUES } from "./hand-settlement.js";
import { approvedHandMatch } from "./approved-match66.js";
import { matchFormatKey } from "./match-format.js";

export const HAND_NAMES=Object.freeze({P001:"罗海泓",P002:"陈丰",P003:"陈毓圣",P004:"吴韬骏",P005:"陈荣升"});
export const HAND_CHANNELS=["自摸","点炮胡","全明杠","暗杠","单点杠","花牌","独立调整"];
const modifiers=new Set(["自摸","门前清","金钩钩","海底捞月","杠上开花","花上胡"]);
const canonicalFan=name=>displayFanName(name).replace(/（副番）|\(副番\)/g,"").trim();
const ratio=(n,d)=>d?n/d:null;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const emptyChannels=()=>Object.fromEntries(HAND_CHANNELS.map(k=>[k,{income:0,expense:0,count:0}]));
const emptyPlayer=id=>({id,matches:0,hands:0,wins:0,self:0,discardWins:0,discards:0,discardHands:0,fanSum:0,highWins:0,maxFans:0,winIncome:0,discardLoss:0,selfLoss:0,highDiscards:0,eat:0,eaten:0,net:0,channels:emptyChannels(),main:{},side:{},flowers:0,flowerCounts:{4:0,5:0,6:0,7:0,8:0}});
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
export function buildHandCatalog(matches=[],archives=HAND_ARCHIVES,players=[]){
 const names={...HAND_NAMES};for(const p of players){if(p.playerId&&typeof p.name==="string"&&p.name.trim())names[p.playerId]=p.name.trim();}
 const byId=new Map();for(const m of matches){const list=byId.get(m.matchId)??[];list.push(m);byId.set(m.matchId,list);}
 const catalog=[],issues=[],syncIssues=[];let archiveVerified=0;
 for(const [id,archive] of Object.entries(archives).sort(([a],[b])=>a.localeCompare(b))){
  try{
   const calc=calculateHandSettlement(archive),approved=approvedHandMatch(id);
   if(!calc?.complete||!calc.conservation||!approved||!Object.entries(approved.scores).every(([p,v])=>calc.totals[p]===v))throw Error("逐局档案未通过结算");
   archiveVerified++;
   const candidates=byId.get(id)??[],m=candidates[0],actual=m?.results?.filter(r=>!r.isAbsent&&r.score!=null)??[];
   const signature=target=>actual.length===calc.ids.length&&new Set(actual.map(r=>r.playerId)).size===calc.ids.length&&actual.every(r=>Object.hasOwn(target,r.playerId)&&r.score===target[r.playerId]);
   const exact=signature(approved.scores),identityMatches=exact||signature(archive.officialScores);
   const required=["MOAP0081","MOAP0082"].includes(id);
   const reason=!candidates.length?"当前载入数据缺少正式比赛":candidates.length!==1?"正式场次编号重复":m.status!=="official"?"比赛尚非正式状态":id==="MOAP0081"&&(m.date!==archive.date||m.season!=="S3")?"比赛日期或赛季不符":!identityMatches?"参赛名单或正式积分与档案不符":!exact?"仍为修正前积分，尚未关联最终定案":!m.approvedHandSettlement?"最终结算及对位尚未关联核验":null;
   const linked=candidates.length===1&&m.status==="official"&&identityMatches&&(id!=="MOAP0081"||(m.date===archive.date&&m.season==="S3"));
   const verified=linked&&exact&&!!m.approvedHandSettlement;
   // Keep historical standalone archives, but clearly distinguish them from linked official settlement.
   // Match 81/82 retain their strict existing production inclusion rules.
   if(!verified)syncIssues.push({id,reason,status:required?"excluded":"standalone"});
   if(required&&!verified)continue;
   catalog.push({id,archive,calc,linked,verified,season:linked?m.season??"":"",date:linked?m.date??"":"",roster:calc.ids,format:archive.segments?"split_long":linked?matchFormatKey(m):"regular"});
  }catch(e){issues.push({id,reason:String(e.message??e)});}
 }
 return {catalog,issues,names,syncIssues,expected:Object.keys(archives).length,archiveVerified};
}
export function selectHandCatalog(catalog,filters={}){
 const {season="all",format="all",roster="all",match="all"}=filters;
 return catalog.filter(m=>(season==="all"||m.season===season)&&(format==="all"||m.format===format)&&(roster==="all"||String(m.roster.length)===roster)&&(match==="all"||m.id===match));
}
function bestRecords(list,limit=5,ascending=false){
 let rank=0,previous;
 return list.sort((a,b)=>(ascending?a.value-b.value:b.value-a.value)||a.matchId.localeCompare(b.matchId)||(a.hand??0)-(b.hand??0)||a.id.localeCompare(b.id)).map((r,i)=>{if(i===0||r.value!==previous)rank=i+1;previous=r.value;return {...r,rank};}).filter(r=>r.rank<=limit);
}
export function buildHandTrend(match){
 const {id,roster,calc}=match,totals=Object.fromEntries(roster.map(p=>[p,0]));
 const points=[{hand:0,totals:{...totals},deltas:{...totals},sitOutId:null}];
 for(const h of calc.hands){for(const p of roster)totals[p]+=h.scores[p];points.push({hand:h.number,totals:{...totals},deltas:{...h.scores},sitOutId:h.sitOutId});}
 const adjustments=Object.fromEntries(roster.map(p=>[p,0]));
 for(const e of calc.calibrations??[]){adjustments[e.recipient]+=e.points;adjustments[e.payer]-=e.points;}
 const summaries=roster.map(p=>{
  const v=points.map(q=>q.totals[p]),low=Math.min(...v),high=Math.max(...v),final=v.at(-1);
  const leading=points.map(q=>q.totals[p]-Math.max(...roster.filter(x=>x!==p).map(x=>q.totals[x]))),lead=Math.max(...leading);
  let peak=0,peakHand=0,drawdown=0,drawdownStart=0,drawdownEnd=0;
  for(const q of points){const value=q.totals[p];if(value>peak){peak=value;peakHand=q.hand;}if(peak-value>drawdown){drawdown=peak-value;drawdownStart=peakHand;drawdownEnd=q.hand;}}
  const gap=points.map(q=>Math.max(...roster.map(x=>q.totals[x]))-q.totals[p]),maxGap=Math.max(...gap);
  const reversal=calc.totals[p]===Math.max(...Object.values(calc.totals))?maxGap:0;
  const swing=points.slice(1).filter(q=>q.sitOutId!==p).reduce((a,b)=>!a||Math.abs(b.deltas[p])>Math.abs(a.deltas[p])?b:a,null);
  if(final+adjustments[p]!==calc.totals[p])throw Error("走势积分不一致 "+id);
  return {id:p,final,official:calc.totals[p],adjustment:adjustments[p],low,lowHand:points[v.indexOf(low)].hand,high,highHand:points[v.indexOf(high)].hand,lead,leadHand:points[leading.indexOf(lead)].hand,comeback:final-low,drawdown,drawdownStart,drawdownEnd,reversal,reversalHand:points[gap.indexOf(maxGap)].hand,lastFive:final-v[Math.max(0,v.length-6)],swing:swing?.deltas[p]??0,swingHand:swing?.hand??null};
 });
 const leaderChanges=[];let last="";
 for(const q of points){const max=Math.max(...Object.values(q.totals)),leaders=roster.filter(p=>q.totals[p]===max),key=leaders.join("|");if(key!==last){leaderChanges.push({hand:q.hand,leaders,score:max});last=key;}}
 return {id,points,summaries,leaderChanges,splitAt:match.archive?.segments?Object.values(match.archive.segments)[0].hands.length:null,hasAdjustment:Object.values(adjustments).some(v=>v!==0)};
}
export function analyzeFanPatterns(model,pattern="all",mode="main",player="all"){
 pattern=canonicalFan(pattern);
 const base=model.winEvents.filter(e=>player==="all"||e.id===player),rows=base.filter(e=>pattern==="all"||(mode==="side"?e.side.some(f=>f.name===pattern):e.main===pattern));
 const grouped=model.players.filter(p=>player==="all"||p.id===player).map(p=>{
  const es=rows.filter(e=>e.id===p.id),n=es.length;return {id:p.id,count:n,share:ratio(n,p.wins),self:es.filter(e=>e.method==="自摸").length,discard:es.filter(e=>e.method==="点炮胡").length,income:sum(es.map(e=>e.income)),avgFans:ratio(sum(es.map(e=>e.value)),n)};
 }).sort((a,b)=>b.count-a.count||b.income-a.income||a.id.localeCompare(b.id));
 const bands=[["1–3番",1,3],["4–7番",4,7],["8–11番",8,11],["12–15番",12,15],["16番及以上",16,Infinity]].map(([name,min,max])=>({name,count:base.filter(e=>e.value>=min&&e.value<=max).length}));
 return {rows:rows.slice().sort((a,b)=>b.matchId.localeCompare(a.matchId)||b.hand-a.hand||a.id.localeCompare(b.id)),grouped,bands,total:base.length};
}
export function analyzeHands(catalog,filters={}){
 const selected=selectHandCatalog(catalog,filters),players={},pairs={},globalMain={},globalSide={},high=[],winEvents=[],trends={},records={singleNet:[],singleLoss:[],fan:[],matchWins:[],matchSelf:[],matchDiscard:[],winRate:[],lowDiscardRate:[],streakWin:[],streakSelf:[],streakSafe:[],singleKongFlower:[],matchDark:[],matchFlowers:[],double:[],winIncome:[],singleDiscardLoss:[],matchWinIncome:[],streakNoWin:[],comeback:[],lead:[],matchPublic:[],matchHigh:[],drawdown:[],reversal:[],matchSelfShare:[],matchAvgFans:[],matchPer100Net:[],matchPer100Win:[],matchPer100KongFlower:[],endWinDrought:[]};
 const counts={matches:selected.length,hands:0,winHands:0,wins:0,self:0,discard:0,draw:0,double:0,gross:0,eat:0,eaten:0,adjustment:0};
 const get=id=>players[id]??=emptyPlayer(id),pair=(a,b)=>pairs[a+"|"+b]??=emptyPair();
 for(const m of selected){
  const {id,calc,archive,roster}=m;
  const trend=trends[id]=buildHandTrend(m);
  const local=Object.fromEntries(roster.map(p=>[p,{hands:0,wins:0,self:0,discard:0,discardHands:0,dark:0,flowers:0,public:0,winIncome:0,fanSum:0,high:0,kongFlowerNet:0,streak:{win:0,self:0,safe:0,noWin:0},start:{win:0,self:0,safe:0,noWin:0}}]));
  for(const p of roster){get(p).matches++;for(const q of roster)if(p!==q)pair(p,q);}
  counts.eat+=calc.directions.totalEat;counts.eaten+=calc.directions.totalEaten;
  for(const p of calc.directions.players){const x=get(p.id);x.eat+=p.eat;x.eaten+=p.eaten;x.net+=p.net;}
  for(const h of calc.hands){
   counts.hands++;const active=roster.filter(p=>p!==h.sitOutId);
   const wins=h.breakdown.filter(e=>e.kind==="胡牌"),winners=new Set(wins.map(e=>e.recipient)),selfs=new Set(wins.filter(e=>e.label==="自摸").map(e=>e.recipient)),payers=new Set(wins.filter(e=>e.label==="点炮胡").flatMap(e=>e.payers));
   if(wins.length){counts.winHands++;counts.wins+=wins.length;}else counts.draw++;
   if(wins.length>1){counts.double++;records.double.push({...evidence(id,h.number,wins[0].payers[0],wins.length),winnerIds:wins.map(e=>e.recipient)});}
   for(const p of active){
    const x=get(p),l=local[p];x.hands++;l.hands++;
    if(payers.has(p)){x.discardHands++;l.discardHands++;}
    const loss=sum(wins.filter(e=>e.label==="点炮胡"&&e.payers.includes(p)).map(e=>e.unit));if(loss)records.singleDiscardLoss.push(evidence(id,h.number,p,loss));
    for(const q of active)if(q!==p)pair(p,q).joint++;
    const score=h.scores[p];records.singleNet.push(evidence(id,h.number,p,score));records.singleLoss.push(evidence(id,h.number,p,score));
    if(winners.has(p)&&l.streak.noWin>0)records.endWinDrought.push(evidence(id,h.number,p,l.streak.noWin,"第"+l.start.noWin+"局起未胡，本局终结"));
    for(const [k,ok] of Object.entries({win:winners.has(p),self:selfs.has(p),safe:!payers.has(p),noWin:!winners.has(p)})){
     if(ok){if(!l.streak[k])l.start[k]=h.number;l.streak[k]++;records[{win:"streakWin",self:"streakSelf",safe:"streakSafe",noWin:"streakNoWin"}[k]].push(evidence(id,l.start[k],p,l.streak[k],"至第"+h.number+"局"));}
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
    if(e.kind==="明杠")l.public+=e.count;
    if(e.kind==="花牌"){x.flowers+=e.count;x.flowerCounts[e.count]=(x.flowerCounts[e.count]??0)+1;l.flowers+=e.points;}
    if(e.kind!=="胡牌"){l.kongFlowerNet+=e.points;for(const payer of e.payers)local[payer].kongFlowerNet-=e.unit;continue;}
    const {main,side}=mainAndSide(e.fans),fans=e.totalFans;
    x.wins++;l.wins++;l.fanSum+=fans;x.fanSum+=fans;x.maxFans=Math.max(x.maxFans,fans);x.winIncome+=e.points;l.winIncome+=e.points;
    addPattern(x.main,main,e.points);addPattern(globalMain,main,e.points);
    for(const f of side){addPattern(x.side,f.name,f.fans);addPattern(globalSide,f.name,f.fans);}
    records.fan.push(evidence(id,h.number,e.recipient,fans,main));
    records.winIncome.push(evidence(id,h.number,e.recipient,e.points,main));
    const event={...evidence(id,h.number,e.recipient,fans,main),main,side,fans:e.fans.map(f=>({name:canonicalFan(f.name),fans:f.fans})),method:e.label,income:e.points,payers:e.payers.slice()};
    winEvents.push(event);if(fans>=8){x.highWins++;l.high++;high.push(event);}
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
  for(const p of roster){const l=local[p];records.matchWins.push(evidence(id,null,p,l.wins));records.matchSelf.push(evidence(id,null,p,l.self));records.matchDiscard.push(evidence(id,null,p,l.discard));records.matchDark.push(evidence(id,null,p,l.dark));records.matchFlowers.push(evidence(id,null,p,l.flowers));records.matchWinIncome.push(evidence(id,null,p,l.winIncome));records.matchPublic.push(evidence(id,null,p,l.public));records.matchHigh.push(evidence(id,null,p,l.high));
  const t=trend.summaries.find(t=>t.id===p);records.comeback.push(evidence(id,t.lowHand||null,p,t.comeback,"最低 "+t.low+" → 末局 "+t.final));records.lead.push(evidence(id,t.leadHand||null,p,t.lead,"领先次名"));records.drawdown.push(evidence(id,t.drawdownEnd||null,p,t.drawdown,"第"+t.drawdownStart+"至"+t.drawdownEnd+"局"));if(t.reversal>0)records.reversal.push(evidence(id,t.reversalHand||null,p,t.reversal,"最终第一名"));if(l.wins>=5){records.matchSelfShare.push(evidence(id,null,p,l.self/l.wins,"胡牌"+l.wins+"次"));records.matchAvgFans.push(evidence(id,null,p,l.fanSum/l.wins,"胡牌"+l.wins+"次"));}
  if(l.hands>=15){const label="参与"+l.hands+"局";records.matchPer100Net.push(evidence(id,null,p,100*calc.totals[p]/l.hands,label));records.matchPer100Win.push(evidence(id,null,p,100*l.winIncome/l.hands,label));records.matchPer100KongFlower.push(evidence(id,null,p,100*l.kongFlowerNet/l.hands,label));records.winRate.push(evidence(id,null,p,l.wins/l.hands,"参与"+l.hands+"局"));records.lowDiscardRate.push(evidence(id,null,p,l.discardHands/l.hands,"参与"+l.hands+"局"));}}
 }
 for(const x of Object.values(players)){
  x.winRate=ratio(x.wins,x.hands);x.selfRate=ratio(x.self,x.wins);x.discardRate=ratio(x.discardHands,x.hands);x.discardPayoutRate=ratio(x.discards,x.hands);x.avgFans=ratio(x.fanSum,x.wins);x.highRate=ratio(x.highWins,x.wins);x.avgWin=ratio(x.winIncome,x.wins);x.avgLoss=ratio(x.discardLoss,x.discards);x.avgHandLoss=ratio(x.discardLoss,x.discardHands);
  const nc=k=>x.channels[k].income-x.channels[k].expense;
  x.winNet=nc("自摸")+nc("点炮胡");x.kongIncome=sum(["全明杠","暗杠","单点杠"].map(k=>x.channels[k].income));x.kongExpense=sum(["全明杠","暗杠","单点杠"].map(k=>x.channels[k].expense));x.kongNet=nc("全明杠")+nc("暗杠")+nc("单点杠");x.flowerNet=nc("花牌");x.adjustmentNet=nc("独立调整");x.kongFlowerNet=x.kongNet+x.flowerNet;
  x.per100Net=x.hands?100*x.net/x.hands:null;x.per100Win=x.hands?100*x.winIncome/x.hands:null;x.per100DiscardLoss=x.hands?100*x.discardLoss/x.hands:null;x.per100KongFlower=x.hands?100*x.kongFlowerNet/x.hands:null;
  const rawNet=sum(Object.values(x.channels).map(c=>c.income-c.expense));if(rawNet!==x.net)throw Error("收益分项不平衡 "+x.id);
 }
 if(counts.gross!==sum(Object.values(players).flatMap(p=>Object.values(p.channels).map(c=>c.income)))||counts.eat!==counts.eaten||sum(Object.values(players).map(p=>p.net))!==0)throw Error("分析总额不平衡");
 // Keep only the longest streak for each start; evidence is never merged across a match boundary.
 for(const key of ["streakWin","streakSelf","streakSafe","streakNoWin"]){const map=new Map();for(const r of records[key]){const k=r.matchId+"|"+r.id+"|"+r.hand;if(!map.has(k)||map.get(k).value<r.value)map.set(k,r);}records[key]=[...map.values()];}
 for(const [key,p] of Object.entries(pairs)){const [a,b]=key.split("|"),q=pairs[b+"|"+a];p.discardRate=ratio(p.discard,p.joint);p.winNet=p.discardPoints+p.selfPoints-q.discardPoints-q.selfPoints;p.per100Net=p.joint?100*p.winNet/p.joint:null;p.winDiff=p.discard-q.discard;}
 return {selected,counts,players:Object.values(players),pairs,winEvents,trends,main:Object.values(globalMain),side:Object.values(globalSide),high:high.sort((a,b)=>b.value-a.value||a.matchId.localeCompare(b.matchId)||a.hand-b.hand),records,rankRecords:(key,player="all",limit=5)=>bestRecords((records[key]??[]).filter(r=>player==="all"||r.id===player).filter(r=>key==="singleLoss"?r.value<0:["lowDiscardRate","winRate","matchSelfShare","matchAvgFans","matchPer100Net","matchPer100Win","matchPer100KongFlower"].includes(key)||r.value>0),limit,["singleLoss","lowDiscardRate"].includes(key))};
}

// The atlas counts matching win events once per pattern, including side fans.
// Full win receipts are not additive across overlapping side patterns.
export function buildFanAtlas(model,mode="main"){
 const side=mode==="side",buckets=new Map();
 // Registered but not yet achieved main patterns are selectable with true zero counts.
 if(!side)for(const [name,fans] of Object.entries(REGISTERED_FAN_VALUES))buckets.set(name,{name,count:0,points:0,maxBaseFans:fans,players:{}});
 for(const event of model.winEvents){
  const list=side?[...new Set(event.side.map(f=>f.name))]:[event.main];
  for(const name of list){
   let row=buckets.get(name);
   if(!row){row={name,count:0,points:0,maxBaseFans:0,players:{}};buckets.set(name,row);}
   const p=row.players[event.id]??={count:0,points:0};
   row.count++;row.points+=event.income;p.count++;p.points+=event.income;
   const base=Math.max(0,...event.fans.filter(f=>f.name===name).map(f=>f.fans));
   row.maxBaseFans=Math.max(row.maxBaseFans,base);
  }
 }
 return [...buckets.values()].map(r=>({...r,category:side?"side":r.maxBaseFans>=8?"special":r.maxBaseFans>=4?"high":"common"}));
}
export function filterFanArchive(rows,{archiveMethod="all",archiveBand="all",archivePayer="all",archiveScope="all"}={}){
 const bands={"1-3":[1,3],"4-7":[4,7],"8-11":[8,11],"12-15":[12,15],"16+":[16,Infinity]};
 const range=bands[archiveBand];
 const result=rows.filter(r=>(archiveScope!=="high"||r.value>=8)&&(!range||r.value>=range[0]&&r.value<=range[1])&&(archiveMethod==="all"||r.method===archiveMethod)&&(archivePayer==="all"||r.method==="点炮胡"&&r.payers.includes(archivePayer)));
 return archiveScope==="high"?result.sort((a,b)=>b.value-a.value||b.matchId.localeCompare(a.matchId)||b.hand-a.hand||a.id.localeCompare(b.id)):result;
}


// Aggregate only verified archive samples; rolling windows use the latest N
// selected table sessions, not an average of per-session percentages.
export function buildTechnicalHistory(catalog,player,window=1){
 const ordered=[...catalog].sort((a,b)=>a.id.localeCompare(b.id));
 const n=[1,5,10].includes(Number(window))?Number(window):1;
 return ordered.map((match,i)=>{
  const sample=ordered.slice(Math.max(0,i-n+1),i+1);
  const p=analyzeHands(sample).players.find(x=>x.id===player);
  return {matchId:match.id,window:sample.length,player:p??null};
 });
}
export function buildTechnicalProfile(catalog,player){
 const aggregate=analyzeHands(catalog).players.find(p=>p.id===player);
 if(!aggregate)return null;
 const samples=buildTechnicalHistory(catalog,player).filter(x=>x.player?.hands>=15).map(x=>x.player.per100Net);
 const mean=samples.length?sum(samples)/samples.length:null;
 const volatility=samples.length>=2?Math.sqrt(sum(samples.map(x=>(x-mean)**2))/samples.length):null;
 return {...aggregate,volatility,stabilitySamples:samples.length};
}

// Evidence comes from the same verified settlement breakdown as the totals.
export function kongFlowerEvents(model,{player="all",kind="all"}={}){
 return model.selected.flatMap(m=>m.calc.hands.flatMap(h=>h.breakdown.filter(e=>e.kind!=="胡牌"&&(player==="all"||e.recipient===player)&&(kind==="all"||(kind.startsWith("flower:")?e.kind==="花牌"&&e.count===Number(kind.slice(7)):e.kind===kind))).map(e=>({matchId:m.id,hand:h.number,id:e.recipient,kind:e.kind,count:e.count??1,points:e.points,payers:e.payers.slice()})))).sort((a,b)=>b.matchId.localeCompare(a.matchId)||b.hand-a.hand);
}
export function buildHandAudit(source){
 const m=analyzeHands(source.catalog),events=kongFlowerEvents(m,{kind:"花牌"}),total=fn=>m.players.reduce((n,p)=>n+fn(p),0),counts=m.counts;
 const flowers=[4,5,6,7,8].map(k=>events.filter(e=>e.count===k).length);
 const checks=[{label:"逐局档案结算验证",ok:source.issues.length===0&&counts.matches>0},{label:"胡牌与流局局数一致",ok:counts.winHands+counts.draw===counts.hands},{label:"胡牌方式人次一致",ok:counts.self+counts.discard===counts.wins},{label:"全部牌手收支平衡",ok:total(p=>p.net)===0&&counts.eat===counts.eaten},{label:"杠花收支与事件一致",ok:m.players.every(p=>p.kongIncome-p.kongExpense===p.kongNet&&p.channels["花牌"].income-p.channels["花牌"].expense===p.flowerNet&&Object.values(p.flowerCounts).reduce((n,x)=>n+x,0)===p.channels["花牌"].count)&&events.length===total(p=>p.channels["花牌"].count)&&events.length===flowers.reduce((n,x)=>n+x,0)&&events.reduce((n,e)=>n+e.count,0)===total(p=>p.flowers)}];
 const expected=source.expected??source.catalog.length,archiveVerified=source.archiveVerified??source.catalog.length,linked=source.catalog.filter(m=>m.linked).length,verified=source.catalog.filter(m=>m.verified).length,syncIssues=source.syncIssues??[];
 const localChecks=checks.slice();
 localChecks.push({label:"实际参与局数与轮空一致",ok:total(p=>p.hands)===counts.hands*4},{label:"主番及胡牌明细一致",ok:m.main.reduce((s,p)=>s+p.count,0)===counts.wins&&m.winEvents.length===counts.wins},{label:"胡牌对位正负对称",ok:Object.entries(m.pairs).every(([k,p])=>{const [a,b]=k.split("|"),q=m.pairs[b+"|"+a];return !!q&&p.joint===q.joint&&p.winNet===-q.winNet&&p.winDiff===-q.winDiff&&(p.per100Net===null?q.per100Net===null:p.per100Net===-q.per100Net);})},{label:"个人净积分与各项收益一致",ok:m.players.every(p=>p.eat-p.eaten===p.net&&p.winNet+p.kongFlowerNet+p.adjustmentNet===p.net&&p.self+p.discardWins===p.wins&&p.per100Net===(p.hands?100*p.net/p.hands:null))});
 const archiveOk=expected>0&&archiveVerified===expected&&source.issues.length===0&&localChecks.every(c=>c.ok);
 const coverageOk=expected>0&&counts.matches===expected;
 const settlementOk=expected>0&&verified===expected&&syncIssues.length===0;
 const syncChecks=[{label:"已登记档案覆盖完整",ok:coverageOk,pending:archiveOk&&!coverageOk},{label:"正式成绩及对位全部关联",ok:settlementOk,pending:archiveOk&&!settlementOk}];
 return {counts,expected,archiveVerified,linked,verified,issues:source.issues,syncIssues,archiveOk,coverageOk,settlementOk,status:!archiveOk?"error":coverageOk&&settlementOk?"verified":"pending",flowerEvents:events.length,flowerCards:total(p=>p.flowers),flowers,localChecks,checks:[...localChecks,...syncChecks]};
}
