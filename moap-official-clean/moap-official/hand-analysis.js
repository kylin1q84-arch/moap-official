import { HAND_NAMES,HAND_CHANNELS,buildHandCatalog,analyzeHands,analyzeFanPatterns,buildFanAtlas,filterFanArchive,buildTechnicalHistory,buildTechnicalProfile } from "./hand-analysis-engine.js";
export const DEFAULT_HAND_FILTERS={tab:"overview",season:"all",format:"all",roster:"all",match:"all",player:"all",metric:"winRate",metricGroup:"core",matrix:"count",pairA:"P001",pairB:"P003",patternMode:"main",pattern:"all",fanPage:1,highPage:1,recordGroup:"all",recordMode:"leaders",trendMatch:"latest",trendHand:"last",focusPlayer:"P001",atlasMetric:"count",atlasMode:"main",atlasCategory:"all",archiveScope:"all",archiveMethod:"all",archiveBand:"all",archivePayer:"all",recordTone:"all",deepGroup:"all",hiddenCurves:[],technicalWindow:"5",technicalMetric:"per100Net",atlasView:"all",atlasPlayer:"P001",atlasSort:"count",archiveSort:"default"};
function createRenderer(names){
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const name=id=>names[id]??HAND_NAMES[id]??id;
const num=n=>n==null?"—":String(n);
const decimal=n=>n==null?"—":n.toFixed(2);
const pct=n=>n==null?"—":(n*100).toFixed(2)+"%";
const signed=n=>n>0?"+"+n:String(n);
const rate=(n,d)=>d?n/d:null;
const sortPatterns=rows=>[...rows].sort((a,b)=>b.count-a.count||b.points-a.points||a.name.localeCompare(b.name));
const tabs=[["overview","数据总览"],["fans","番种图鉴"],["deep","深度分析"],["records","专项纪录"]];
const metricDefs=[["hands","参与局数",num],["wins","胡牌次数",num],["winRate","胡牌率",pct],["self","自摸次数",num],["selfRate","自摸占比",pct],["discardWins","点炮胡",num],["discards","点炮人次",num],["discardRate","点炮率",pct],["avgFans","平均番数",decimal],["avgWin","平均胡牌收益",decimal],["avgLoss","次均点炮赔付（人次）",decimal],["highDiscards","高番点炮",num],["eat","实际吃分",num],["eaten","实际被吃分",num],["net","净积分",signed]];
const recordDefs=[["singleNet","单局最高净积分","分"],["singleLoss","单局最低净积分","分"],["fan","单次最高番数","番"],["matchWins","单场最多胡牌","次"],["matchSelf","单场最多自摸","次"],["matchDiscard","单场最多点炮胡","次"],["winRate","单场最高胡牌率","%"],["lowDiscardRate","单场最低点炮率","%"],["streakWin","连续胡牌","局"],["streakSelf","连续自摸","局"],["streakSafe","连续未点炮","局"],["singleKongFlower","单局最大杠花收益","分"],["matchDark","单场最多暗杠","次"],["matchFlowers","单场最大花牌收益","分"],["double","一炮双响","人"]];
const panel=(title,desc,html)=>'<section class="ha-panel"><header><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></header>'+html+'</section>';
const empty=(msg="当前筛选暂无有效逐局档案。")=>'<p class="ha-empty">'+esc(msg)+'</p>';
const table=(headers,rows)=>rows.length?'<div class="ha-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':empty();
const kpis=items=>'<div class="ha-kpis">'+items.map(([label,value,sub])=>'<article><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</article>').join("")+'</div>';
function selectHtml(key,label,options,value){return '<label class="ha-filter"><span>'+esc(label)+'</span><select data-ha-filter="'+esc(key)+'" aria-label="'+esc(label)+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(t)+'</option>').join("")+'</select></label>';}
function link(model,r,label){
 const m=model.selected.find(m=>m.id===r.matchId);const text=label??("第"+Number(r.matchId.slice(4))+"场"+(r.hand?" · 第"+r.hand+"局":""));
 return m?.linked?'<button type="button" class="ha-link" data-ha-jump="'+esc(r.matchId)+'" data-ha-hand="'+esc(r.hand??"")+'">'+esc(text)+'</button>':'<span>'+esc(text)+'</span>';
}
function bars(rows,total,withPoints=true,ordered=false,mode=null){return rows.length?'<div class="ha-bars">'+(ordered?rows:sortPatterns(rows)).map(r=>'<div class="ha-bar-row">'+(mode?'<button type="button" class="ha-link" data-ha-pattern="'+esc(r.name)+'" data-ha-pattern-mode="'+mode+'">'+esc(r.name)+'</button>':'<span>'+esc(r.name)+'</span>')+'<div class="ha-track"><i style="width:'+Math.min(100,(rate(r.count,total)??0)*100).toFixed(2)+'%"></i></div><strong>'+r.count+'次</strong><small>'+pct(rate(r.count,total))+(withPoints?' · '+r.points+'分':'')+'</small></div>').join("")+'</div>':empty("暂无牌型记录。");}

const scoreText=n=>n==null?"—":(n>0?"+":"")+n.toFixed(2);
const newMetrics=[["discardHands","点炮局数",num],["per100Net","每百局净积分",scoreText],["per100Win","每百局胡牌收益",decimal],["per100DiscardLoss","每百局点炮损失",decimal],["per100KongFlower","每百局杠花净收益",scoreText],["discardLoss","点炮损失",num],["selfLoss","被自摸损失",num],["highRate","高番胡牌占比",pct],["winNet","胡牌净收益",signed],["kongFlowerNet","杠花净收益",signed]];
const metrics=[...metricDefs.map(x=>x[0]==="discards"?["discards","点炮赔付人次",num]:x),...newMetrics];
const groups={core:["hands","wins","winRate","selfRate","discardRate","net","per100Net"],attack:["wins","winRate","self","selfRate","discardWins","avgFans","avgWin","highRate","per100Win"],defense:["discardHands","discards","discardRate","avgLoss","discardLoss","selfLoss","highDiscards","per100DiscardLoss"],efficiency:["hands","net","per100Net","per100Win","per100DiscardLoss","per100KongFlower","winNet","kongFlowerNet","eat","eaten"]};
const groupOptions=[["core","综合"],["attack","进攻"],["defense","防守"],["efficiency","效率与收益"]];
const allRecords=[...recordDefs,["winIncome","单次最高胡牌收益","分"],["singleDiscardLoss","单局最大点炮损失","分"],["matchWinIncome","单场最大胡牌收益","分"],["streakNoWin","连续未胡牌","局"],["comeback","单场最大积分回升","分"],["lead","单场最大领先","分"],["matchPublic","单场最多明杠","次"],["matchHigh","单场最多高番胡牌","次"],["drawdown","单场最大回撤","分"],["reversal","第一名最大逆转","分"],["matchSelfShare","单场最高自摸占比","%"],["matchAvgFans","单场最高平均番数","番"],["matchPer100Net","单场最高每百局净积分","分"],["matchPer100Win","单场最高每百局胡牌收益","分"],["matchPer100KongFlower","单场最高每百局杠花净收益","分"],["endWinDrought","终结最长连续未胡牌","局"]];
const recordGroups={single:["singleNet","singleLoss","fan","winIncome","singleDiscardLoss"],match:["matchWins","matchSelf","matchDiscard","matchWinIncome","winRate","lowDiscardRate","matchHigh"],streak:["streakWin","streakSelf","streakSafe","streakNoWin"],swing:["comeback","lead","drawdown","reversal"],kong:["singleKongFlower","matchDark","matchFlowers","matchPublic"],special:["double","endWinDrought"],efficiency:["matchSelfShare","matchAvgFans","matchPer100Net","matchPer100Win","matchPer100KongFlower"]};
const recordGroupOptions=[["all","全部"],["single","单局"],["match","单场与技术"],["streak","连续"],["swing","走势"],["kong","杠花"],["efficiency","效率"],["special","特殊"]];
const lowerBetter=new Set(["discardRate","avgLoss","discards","discardHands","highDiscards","eaten","per100DiscardLoss","discardLoss","selfLoss"]);
const toggles=(attr,options,selected)=>'<div class="ha-toggles">'+options.map(([k,t])=>'<button type="button" '+attr+'="'+esc(k==="全明杠"?"明杠":k)+'" aria-pressed="'+(k===selected)+'" class="ha-toggle">'+esc(t)+'</button>').join("")+'</div>';
const pageSlice=(rows,page,size=20)=>{const n=Math.max(1,Math.ceil(rows.length/size)),p=Math.min(n,Math.max(1,Number(page)||1));return {items:rows.slice((p-1)*size,p*size),page:p,n};};
const pager=(key,p,n)=>n>1?'<div class="ha-pager"><button type="button" data-ha-page-key="'+key+'" data-ha-page="'+(p-1)+'" '+(p===1?'disabled':'')+'>上一页</button><span>'+p+' / '+n+'</span><button type="button" data-ha-page-key="'+key+'" data-ha-page="'+(p+1)+'" '+(p===n?'disabled':'')+'>下一页</button></div>':"";
const visibleChannels=m=>HAND_CHANNELS.filter(k=>k!=="独立调整"||m.counts.adjustment!==0);
const total=(rows,key)=>rows.reduce((n,p)=>n+p[key],0);
function overview(m,f){
 const c=m.counts,group=groups[f.metricGroup]??groups.core,sort=group.includes(f.metric)?f.metric:group[0],defs=group.map(k=>metrics.find(x=>x[0]===k));
 const rows=m.players.slice().sort((a,b)=>a[sort]==null&&b[sort]==null?a.id.localeCompare(b.id):a[sort]==null?1:b[sort]==null?-1:(lowerBetter.has(sort)?a[sort]-b[sort]:b[sort]-a[sort])||a.id.localeCompare(b.id));
 let rank=0,prev;
 const headers=defs.map(([k,label])=>'<th scope="col" aria-sort="'+(k===sort?(lowerBetter.has(k)?"ascending":"descending"):"none")+'"><button type="button" class="ha-sort" data-ha-sort="'+k+'">'+esc(label)+(k===sort?(lowerBetter.has(k)?" ↑":" ↓"):"")+'</button></th>').join("");
 const rowHtml=rows.map((p,i)=>{
  if(i===0||p[sort]!==prev)rank=i+1;prev=p[sort];
  return '<tr><td><span class="ha-rank '+(rank===1?"leader":"")+'">'+(p[sort]==null?"—":rank)+'</span>'+esc(name(p.id))+'</td>'+defs.map(([k,,format])=>'<td class="'+(k===sort?"ha-highlight":"")+'">'+esc(format(p[k]))+'</td>').join("")+'</tr>';
 }).join("");
 const ranking='<div class="ha-table-wrap"><table><thead><tr><th scope="col">牌手</th>'+headers+'</tr></thead><tbody>'+rowHtml+'</tbody></table></div>';
 const k=kpis([["收录场次",c.matches],["累计局数",c.hands],["胡牌局数",c.winHands],["胡牌人次",c.wins],["实际吃分",c.eat],["自摸",c.self,pct(rate(c.self,c.wins))],["点炮胡",c.discard,pct(rate(c.discard,c.wins))],["流局",c.draw,pct(rate(c.draw,c.hands))]]);
 const rankPanel=panel("全员技术排行榜","胡牌率＝胡牌人次÷参与局数；自摸占比＝自摸÷胡牌人次；点炮率＝点炮局数÷参与局数。一炮双响为1局点炮、2人次赔付。每百局指标用于统一样本比较。",toggles("data-ha-metric-group",groupOptions,f.metricGroup)+ranking);
 const kongPanel=panel("杠花专项表现","杠牌及花牌按事件统计，净收益扣除对应支出。",table(["牌手","明杠","暗杠","单点杠","杠牌净收益","花牌收益","花牌净收益","每百局杠花净收益"],m.players.map(p=>[esc(name(p.id)),p.channels["全明杠"].count,p.channels["暗杠"].count,p.channels["单点杠"].count,signed(p.kongNet),p.channels["花牌"].income,signed(p.flowerNet),scoreText(p.per100KongFlower)])));
 const archivePanel=panel("场次档案","仅收录已有逐局结算的场次；可打开对应场次。",table(["场次","类型","局数","状态"],m.selected.map(x=>[link(m,{matchId:x.id}),(x.roster.length===5?"五人轮换场":"四人场")+(x.format==="split_long"?" · 巅峰赛":""),x.calc.hands.length,x.verified?"正式成绩已关联":x.linked?"档案已核验":"独立档案"])));
 return k+rankPanel+profilePanel(m,f)+recentPanel(m)+kongPanel+'<details class="ha-fold"><summary>查看场次档案</summary>'+archivePanel+'</details>';
}
const profileAxes=[["进攻","winRate",pct,false],["防守","discardRate",pct,true],["胡牌质量","avgFans",decimal,false],["杠花效率","per100KongFlower",scoreText,false],["盈利效率","per100Net",scoreText,false],["稳定性","volatility",decimal,true]];
function profilePanel(m,f){
 const ps=m.players.map(p=>buildTechnicalProfile(m.selected,p.id)).filter(Boolean);
 const focus=ps.find(p=>p.id===(f.player==="all"?f.focusPlayer:f.player))??(f.player==="all"?ps[0]:null);
 if(!focus)return panel("个人技术画像","当前对象未参与。",empty());
 const select=f.player==="all"?selectHtml("focusPlayer","技术画像",ps.map(p=>[p.id,name(p.id)]),focus.id):"";
 const scores=profileAxes.map(([label,k,fmt,lower])=>{
  const v=focus[k],values=ps.map(p=>p[k]).filter(Number.isFinite);
  const lo=Math.min(...values),hi=Math.max(...values);
  return {label,raw:fmt(v),score:Number.isFinite(v)&&values.length>=2?(hi===lo?.5:lower?(hi-v)/(hi-lo):(v-lo)/(hi-lo)):null};
 });
 const pt=(i,r)=>[150+Math.sin(i*Math.PI/3)*r,125-Math.cos(i*Math.PI/3)*r];
 const poly=r=>scores.map((_,i)=>pt(i,r).join(",")).join(" ");
 const svg='<svg class="ha-radar" viewBox="0 0 300 250" role="img" aria-label="当前样本六维相对技术画像">'+[25,50,75].map(r=>'<polygon points="'+poly(r)+'" class="ha-radar-grid"/>').join("")+scores.map((a,i)=>{const [x,y]=pt(i,75),[tx,ty]=pt(i,102);return '<path d="M150 125 L'+x+' '+y+'" class="ha-radar-grid"/><text x="'+tx+'" y="'+ty+'" text-anchor="middle">'+esc(a.label)+'</text>';}).join("")+(scores.every(a=>a.score!=null)?'<polygon class="ha-radar-value" points="'+scores.map((a,i)=>pt(i,a.score*75).join(",")).join(" ")+'"/>':"")+'</svg>';
 return panel("个人技术画像","六轴为当前全员样本的最小—最大相对位置，不是能力评分；防守及稳定性越低越好。稳定性＝单场每百局净积分标准差（每场≥15局，至少2场）。样本相同取中点，缺失时不绘制多边形。",select+'<p class="ha-note">'+esc(name(focus.id))+' · '+focus.hands+'局 · 稳定性样本 '+focus.stabilitySamples+'场</p><div class="ha-profile-layout">'+svg+kpis(scores.map((a,i)=>[a.label,a.raw,["胡牌率","点炮率","平均番数","每百局杠花净收益","每百局净积分","单场每百局净积分标准差"][i]]))+'</div>');
}
function recentPanel(m){
 const metrics=[["winRate","胡牌率",pct],["discardRate","点炮率",pct],["per100Net","每百局净积分",scoreText]];
 const groups=[5,10].map(n=>({n,selected:m.selected.slice(-n),data:analyzeHands(m.selected.slice(-n)).players}));
 const rows=m.players.map(p=>[esc(name(p.id)),...groups.flatMap(g=>{const q=g.data.find(x=>x.id===p.id);return [(q?.hands??0)+((q?.hands??0)<15?" · 样本少":""),...metrics.map(([k,,fmt])=>fmt(q?.[k]))];}),p.hands+(p.hands<15?" · 样本少":""),...metrics.map(([k,,fmt])=>fmt(p[k]))]);
 return panel("近期表现对比","最近5场、10场取当前筛选内最后N个已收录场次；按实际参与局数汇总，缺席不计，样本不足15局不作强弱结论。",table(["牌手",...groups.flatMap(g=>["近"+g.n+"场局数（"+g.selected.length+"场）",...metrics.map(([,label])=>"近"+g.n+"场"+label)]),"全部局数",...metrics.map(([,label])=>"全部"+label)],rows));
}
function technicalPanel(m,f){
 const id=f.player==="all"?(m.players.some(p=>p.id===f.focusPlayer)?f.focusPlayer:m.players[0]?.id):f.player;
 const defs=[["winRate","胡牌率",pct],["discardRate","点炮率",pct],["selfRate","自摸占比",pct],["avgFans","平均番数",decimal],["per100Net","每百局净积分",scoreText],["per100KongFlower","每百局杠花净收益",scoreText]];
 const [key,label,fmt]=defs.find(d=>d[0]===f.technicalMetric)??defs[4];
 const rows=buildTechnicalHistory(m.selected,id,Number(f.technicalWindow)),values=rows.map(r=>r.player?.[key]??null),valid=values.filter(Number.isFinite);
 const controls='<div class="ha-pair-filters">'+(f.player==="all"?selectHtml("focusPlayer","牌手",m.players.map(p=>[p.id,name(p.id)]),id):"")+selectHtml("technicalWindow","统计窗口",[["1","逐场"],["5","最近5场滚动"],["10","最近10场滚动"]],f.technicalWindow)+selectHtml("technicalMetric","技术指标",defs.map(([k,t])=>[k,t]),key)+'</div>';
 const lo=Math.min(0,...valid),hi=Math.max(0,...valid),span=hi-lo||1,x=i=>65+i*601/Math.max(1,rows.length-1),y=v=>12+(hi-v)*150/span;
 const path=values.map((v,i)=>v==null?"":(i===0||values[i-1]==null?"M":"L")+x(i)+" "+y(v)).join(" ");
 const grid=[0,.25,.5,.75,1].map(k=>{const v=lo+(hi-lo)*k;return '<path d="M65 '+y(v)+' H666" class="ha-trend-grid"/><text x="60" y="'+(y(v)+4)+'" text-anchor="end">'+esc(fmt(v))+'</text>';}).join("");
 const chart=valid.length?'<div class="ha-trend-wrap"><svg viewBox="0 0 700 200" role="img" aria-label="'+esc(label)+'跨场趋势">'+grid+'<path d="M65 '+y(0)+' H666" class="ha-trend-zero"/><path d="'+path+'" fill="none" stroke="var(--ha-gold)" stroke-width="2.4"/>'+rows.map((r,i)=>'<text x="'+x(i)+'" y="188" text-anchor="middle">'+Number(r.matchId.slice(4))+'</text>'+(values[i]==null?"":'<circle cx="'+x(i)+'" cy="'+y(values[i])+'" r="4" fill="var(--ha-gold)"><title>'+esc("第"+Number(r.matchId.slice(4))+"场 "+fmt(values[i]))+'</title></circle>')).join("")+'</svg></div>':empty("当前指标无有效样本。");
 return panel("跨场技术趋势","滚动指标使用当前窗口内全部实际参与局数重新汇总，而非场均百分比；缺席不补零。窗口不足N场时按已有场次统计。",controls+chart+table(["截止场次","窗口场数","参与局数",label],rows.map((r,i)=>[link(m,{matchId:r.matchId}),r.window,r.player?.hands??0,esc(fmt(values[i]))])));
}
function winTable(m,rows){return table(["场次 / 局次","牌手","番种拆解","方式","点炮方","番数","收益"],rows.map(r=>[link(m,r),esc(name(r.id)),esc(r.fans.map(f=>f.name+f.fans+"番").join("＋")),esc(r.method),r.method==="点炮胡"?esc(name(r.payers[0])):"—",r.value,r.income]));}
function patternButtons(rows,mode,f){return '<div class="ha-toggles">'+sortPatterns(rows).map(r=>'<button class="ha-toggle" type="button" data-ha-pattern="'+esc(r.name)+'" data-ha-pattern-mode="'+mode+'" aria-pressed="'+(f.pattern===r.name&&f.patternMode===mode)+'">'+esc(r.name)+'</button>').join("")+'</div>';}
function atlasPanel(m,f){
 const mode=f.atlasMode==="side"?"side":"main",side=mode==="side",label=side?"副番":"主番";
 const key=["count","share","points"].includes(f.atlasMetric)?f.atlasMetric:"count";
 const allPatterns=sortPatterns(buildFanAtlas(m,mode)),players=m.players,totalWins=m.counts.wins??0;
 const single=players.find(p=>p.id===f.atlasPlayer)??players[0],viewPlayers=f.atlasView==="single"&&single?[single]:players;
 const category=side?"all":f.atlasCategory??"all",patterns=allPatterns.filter(r=>category==="all"||r.category===category).sort((a,b)=>f.atlasSort==="points"?b.points-a.points||b.count-a.count:f.atlasSort==="fans"?b.maxBaseFans-a.maxBaseFans||b.count-a.count:0);
 const top=allPatterns[0],topShare=top&&totalWins?pct(top.count/totalWins):"—";
 const metricOptions=[["count","次数"],["share","个人胡牌占比"],["points","关联胡牌收益"]];
 const summary='<div class="ha-atlas-summary">'+
  '<article><span>场次覆盖</span><strong>'+m.counts.matches+'场</strong><small>'+m.counts.hands+'局 · 当前场次筛选</small></article>'+
  '<article><span>胡牌人次</span><strong>'+totalWins+'</strong><small>一炮双响分别计入</small></article>'+
  '<article><span>'+label+'种类</span><strong>'+allPatterns.length+'种</strong><small>当前范围已达成</small></article>'+
  '<article class="is-featured"><span>最高频'+label+'</span><strong>'+esc(top?.name??"暂无")+'</strong><small>'+(top?top.count+'次 · 占总胡牌 '+topShare:"暂无记录")+'</small></article></div>';
 const toolbar='<div class="ha-atlas-toolbar"><div class="ha-atlas-intro"><strong>'+label+'达成矩阵</strong><small>全员对比 · 次数和收益使用整张矩阵统一尺度，占比采用0–100%尺度；金色标记行内并列最高值。</small></div>'+selectHtml("atlasMetric","展示指标",metricOptions,key)+'</div>'+
  '<div class="ha-atlas-options">'+toggles("data-ha-atlas-mode",[["main","主番"],["side","副番"]],mode)+(side?"":toggles("data-ha-atlas-category",[["all","全部牌型"],["common","1–3番 · 基础"],["high","4–7番 · 高番"],["special","8番及以上 · 特殊高番"]],category))+'</div>';
 const viewControls='<div class="ha-pair-filters">'+selectHtml("atlasView","查看方式",[["all","全员矩阵"],["single","单人图鉴"]],f.atlasView)+(f.atlasView==="single"?selectHtml("atlasPlayer","图鉴牌手",players.map(p=>[p.id,name(p.id)]),single?.id):"")+selectHtml("atlasSort","牌型排序",[["count","达成次数"],["points","关联收益"],["fans","实际番值"]],f.atlasSort)+'</div>';
 const desc=side?"同一胡牌可有多个副番，次数与关联收益不可跨行相加；收益为包含该副番的完整胡牌收入。":"每次胡牌归入最高主番；分类依据当前样本中该主番的最高实际番值，不含其他副番。";
 if(!patterns.length)return panel("牌型达成图鉴",desc,summary+toolbar+viewControls+empty("当前筛选范围暂无该类番种记录。"));
 const raw=(r,p)=>key==="share"?(rate(r.players[p.id]?.count??0,p.wins)??0):key==="points"?(r.players[p.id]?.points??0):(r.players[p.id]?.count??0);
 const maxGlobal=Math.max(1,...allPatterns.map(r=>r.count)),metricMax=key==="share"?1:Math.max(1,...allPatterns.flatMap(r=>players.map(p=>raw(r,p))));
 const head='<thead><tr><th scope="col">'+label+'牌型</th><th scope="col">合计次数</th>'+viewPlayers.map(p=>'<th scope="col"><span>'+esc(name(p.id))+'</span><small>胡牌 '+p.wins+' 次</small></th>').join('')+'</tr></thead>';
 const body=patterns.map((r,index)=>{
  const rowMax=Math.max(0,...players.map(p=>raw(r,p)));
  const total='<div class="ha-atlas-total"><strong>'+r.count+'次</strong><small>'+pct(rate(r.count,totalWins))+' · 胡牌占比</small><span class="ha-atlas-track"><i style="width:'+(100*r.count/maxGlobal).toFixed(1)+'%"></i></span></div>';
  const cells=viewPlayers.map(p=>{
   const v=r.players[p.id],n=v?.count??0,points=v?.points??0,share=rate(n,p.wins),value=key==="share"?pct(share):key==="points"?points+"分":n+"次",width=100*raw(r,p)/metricMax;
   const leading=rowMax>0&&raw(r,p)===rowMax,pressed=f.player===p.id&&f.patternMode===mode&&f.pattern===r.name;
   const sub=key==="count"?"个人占比 "+pct(share):n+"次"+label+"胡牌";
   const title=name(p.id)+" · "+r.name+" · "+n+"次 · 占本人胡牌 "+pct(share)+" · 胡牌收益 "+points+"分";
   return '<td><button type="button" class="ha-atlas-cell '+(n?(leading?"is-leading":""):"is-zero")+'" aria-pressed="'+pressed+'" title="'+esc(title)+'" aria-label="'+esc(title)+'" data-ha-pattern="'+esc(r.name)+'" data-ha-pattern-mode="'+mode+'" data-ha-pattern-player="'+esc(p.id)+'"><strong>'+esc(value)+'</strong><small>'+esc(sub)+'</small><span class="ha-atlas-track"><i style="width:'+width.toFixed(1)+'%"></i></span></button></td>';
  }).join('');
  return '<tr><th scope="row"><div class="ha-atlas-row-label"><span class="ha-atlas-rank '+(r===top?"is-top":"")+'">'+String(allPatterns.indexOf(r)+1).padStart(2,"0")+'</span><span><strong>'+esc(r.name)+'</strong><small>'+(side?"附加番":r.maxBaseFans+"番 · 主番")+'</small></span></div></th><td>'+total+'</td>'+cells+'</tr>';
 }).join('');
 return panel("牌型达成图鉴",desc,summary+toolbar+viewControls+'<div class="ha-atlas-scroll '+(f.atlasView==="single"?"ha-atlas-single":"")+'"><table class="ha-atlas-table">'+head+'<tbody>'+body+'</tbody></table></div><p class="ha-atlas-footnote">0仅代表当前范围未达成；点击数据查看对应牌手胡牌档案。'+(side?"副番关联收益不可跨行相加。":"")+'</p>');
}
function fans(m,f){
 const p=m.players.find(x=>x.id===f.player);
 if(f.player!=="all"&&!p)return empty(name(f.player)+"未参与当前范围的场次。");
 const mode=f.patternMode==="side"?"side":"main";
 const options=sortPatterns(mode==="side"?m.side:m.main).map(x=>[x.name,x.name]),requested=String(f.pattern??"all").replace(/单钓将/g,"金钩钩"),pattern=requested;
 const query=analyzeFanPatterns(m,pattern,mode,f.player),archive=filterFanArchive(query.rows,f).slice().sort((a,b)=>f.archiveSort==="fans"?b.value-a.value||b.matchId.localeCompare(a.matchId)||b.hand-a.hand:f.archiveSort==="income"?b.income-a.income||b.matchId.localeCompare(a.matchId)||b.hand-a.hand:f.archiveSort==="time"?b.matchId.localeCompare(a.matchId)||b.hand-a.hand:0),page=pageSlice(archive,f.fanPage,20);
 const filters='<div class="ha-pair-filters">'+selectHtml("patternMode","番种类别",[["main","主番"],["side","副番"]],mode)+selectHtml("pattern","牌型",[["all","全部牌型"],...options,...(pattern!=="all"&&!options.some(([v])=>v===pattern)?[[pattern,pattern+"（当前无记录）"]]:[])],pattern)+'</div>';
 const rank=table(["牌手","次数","个人胡牌占比","自摸","点炮胡","收益","平均番数"],query.grouped.map(r=>[esc(name(r.id)),r.count,pct(r.share),r.self,r.discard,r.income,decimal(r.avgFans)]));
 const profiles=(p?[p]:m.players).map(x=>{const achieved=Object.keys(x.main).length,side=Object.keys(x.side).length;return [esc(name(x.id)),achieved+" / "+m.main.length,pct(rate(achieved,m.main.length)),side+" / "+m.side.length,esc(sortPatterns(Object.values(x.main))[0]?.name??"—"),esc(Object.values(x.main).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name))[0]?.name??"—"),decimal(x.avgFans),pct(x.highRate),x.maxFans||"—"];});
 const bandOptions=[["all","全部番数"],["1-3","1–3番"],["4-7","4–7番"],["8-11","8–11番"],["12-15","12–15番"],["16+","16番及以上"]];
 const archiveFilters='<div class="ha-archive-filters">'+selectHtml("archiveSort","排序",[["default","默认"],["time","场次最新"],["fans","番数最高"],["income","收益最高"]],f.archiveSort)+selectHtml("archiveScope","档案范围",[["all","全部胡牌"],["high","高番胡牌（≥8番）"]],f.archiveScope)+selectHtml("archiveMethod","胡牌方式",[["all","全部方式"],["自摸","自摸"],["点炮胡","点炮胡"]],f.archiveMethod)+selectHtml("archiveBand","有效番数",bandOptions,f.archiveBand)+selectHtml("archivePayer","点炮方",[["all","全部牌手"],...m.players.map(q=>[q.id,name(q.id)]),...(f.archivePayer!=="all"&&!m.players.some(q=>q.id===f.archivePayer)?[[f.archivePayer,name(f.archivePayer)+"（当前无记录）"]]:[])],f.archivePayer)+'</div>';
 const section=(id,label,html)=>'<section class="ha-fan-section" id="ha-fan-'+id+'" aria-label="'+label+'"><h3 class="ha-fan-section-title">'+label+'</h3>'+html+'</section>';
 const nav='<nav class="ha-fan-jumpbar" aria-label="番种图鉴分区"><button type="button" data-ha-scroll="filters">筛选条件 ↑</button><button type="button" data-ha-scroll="summary">番种总览</button><button type="button" data-ha-scroll="special">牌型专项</button><button type="button" data-ha-scroll="archive">胡牌档案</button></nav>';
 return nav+section("summary","番种总览",atlasPanel(m,f)+panel("有效番数区间分布","按每次胡牌全部有效番数（含副番）统计；随个人对象变化，不受单一牌型或档案筛选影响。",bars(query.bands,query.total,false,true)))+
 section("special","牌型专项",panel("牌型专项榜","占比为该牌手该类胡牌次数÷本人全部胡牌人次；收益包含完整胡牌收益。下方档案条件不影响本榜。",filters+rank)+panel("个人牌型画像","覆盖率＝本人已达成主番种类÷当前场次范围内全员已达成主番种类，并非完整麻将番种覆盖率。高番定义为有效番数≥8番。",table(["牌手","已达成主番","主番覆盖率","已达成副番","最常胡牌型","最高收益牌型","平均番数","高番占比","最高番数"],profiles)))+
 section("archive","胡牌档案",panel("全部与高番胡牌档案","沿用上方牌手及牌型筛选；高番按番数降序，其他按场次和局数倒序。点炮方仅匹配点炮胡；全部牌型包含全部胡牌。可切换排序。",'<p class="ha-note ha-archive-context">当前查询：'+esc(f.player==="all"?"全员":name(f.player))+' · '+esc(pattern==="all"?"全部牌型":(mode==="side"?"副番 · ":"主番 · ")+pattern)+'</p>'+archiveFilters+'<p class="ha-note">共 '+archive.length+' 条匹配胡牌记录'+(archive.length!==query.rows.length?" · 牌型原始匹配 "+query.rows.length+" 条":"")+'</p>'+winTable(m,page.items)+pager("fanPage",page.page,page.n)));
}
function waterfall(p,channels){
 const values=channels.map(k=>p.channels[k].income-p.channels[k].expense),ends=[0];
 for(const v of values)ends.push(ends.at(-1)+v);
 const lo=Math.min(0,...ends),hi=Math.max(0,...ends),span=Math.max(1,hi-lo),y=n=>18+(hi-n)*126/span;
 const items=values.map((v,i)=>({v,from:ends[i],to:ends[i+1],label:channels[i]==="全明杠"?"明杠":channels[i]}));items.push({v:p.net,from:0,to:p.net,label:"净积分"});
 const bars=items.map((r,i)=>{const x=34+i*76,top=Math.min(y(r.from),y(r.to)),h=Math.max(1,Math.abs(y(r.from)-y(r.to)));return '<g><rect x="'+x+'" y="'+top.toFixed(2)+'" width="40" height="'+h.toFixed(2)+'" rx="3" class="'+(i===items.length-1?"ha-wf-total":r.v>=0?"ha-wf-plus":"ha-wf-minus")+'"><title>'+esc(r.label+" "+signed(r.v))+'</title></rect><text x="'+(x+20)+'" y="'+Math.max(12,top-5).toFixed(2)+'" text-anchor="middle">'+esc(signed(r.v))+'</text><text x="'+(x+20)+'" y="170" text-anchor="middle">'+esc(r.label)+'</text>'+(i<items.length-2?'<path d="M'+(x+40)+' '+y(r.to).toFixed(2)+' H'+(x+76)+'" class="ha-wf-link"/>':'')+'</g>';}).join("");
 return '<div class="ha-waterfall"><svg viewBox="0 0 650 180" role="img" aria-label="'+esc(name(p.id)+"各类收支净额瀑布图，最终净积分"+signed(p.net))+'"><path d="M20 '+y(0).toFixed(2)+' H635" class="ha-wf-zero"/>'+bars+'</svg></div>';
}

const colors={P001:"#e9c36d",P002:"#73c9fc",P003:"#55d69c",P004:"#c0a8f0",P005:"#ff9292"};
function trendChart(match,t,hand,visible){
 const w=740,h=265,l=48,r=24,top=15,b=36,vs=t.points.flatMap(p=>Object.values(p.totals));
 const lo=Math.floor(Math.min(0,...vs)/10)*10,hi=Math.max(lo+10,Math.ceil(Math.max(0,...vs)/10)*10),n=t.points.length-1;
 const x=k=>l+(w-l-r)*k/Math.max(1,n),y=v=>top+(hi-v)*(h-top-b)/(hi-lo);
 const grid=Array.from({length:5},(_,i)=>lo+(hi-lo)*i/4).map(v=>'<g><path d="M'+l+' '+y(v)+' H'+(w-r)+'" class="ha-trend-grid"/><text x="'+(l-7)+'" y="'+(y(v)+4)+'" text-anchor="end">'+Math.round(v)+'</text></g>').join("");
 const labels=[0,...Array.from({length:Math.floor(n/10)},(_,i)=>(i+1)*10),n].filter((v,i,a)=>a.indexOf(v)===i).map(k=>'<text x="'+x(k)+'" y="'+(h-12)+'" text-anchor="middle">'+k+'</text>').join("");
 const lines=visible.map(id=>'<polyline points="'+t.points.map(p=>x(p.hand)+','+y(p.totals[id])).join(" ")+'" fill="none" stroke="'+colors[id]+'" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>').join("");
 const q=t.points[hand],marks=visible.map(id=>'<circle cx="'+x(q.hand)+'" cy="'+y(q.totals[id])+'" r="4.2" fill="'+colors[id]+'" stroke="#0a201b" stroke-width="1.5"/>').join("");
 const hits=t.points.slice(1).map(p=>'<rect class="ha-trend-hit" x="'+(x(p.hand)-(w-l-r)/Math.max(1,n)/2)+'" y="'+top+'" width="'+((w-l-r)/Math.max(1,n))+'" height="'+(h-top-b)+'" '+'data-ha-trend-hand="'+p.hand+'" role="button" tabindex="0" aria-label="查看第'+p.hand+'局"'+'><title>第'+p.hand+'局 '+esc(match.roster.map(id=>name(id)+" "+signed(p.totals[id])).join("、"))+'</title></rect>').join("");
 const split=t.splitAt?'<path d="M'+x(t.splitAt+.5)+' '+top+' V'+(h-b)+'" class="ha-trend-select"/><text x="'+(x(t.splitAt+.5)+4)+'" y="'+(top+11)+'">下半场</text>':"";
 const eventMarkers=t.points.slice(1).filter(p=>match.calc.hands[p.hand-1]?.breakdown.some(e=>e.kind==="胡牌"&&e.totalFans>=8)||t.leaderChanges.some(q=>q.hand===p.hand)||Object.values(p.deltas).some(v=>v<=-15)).map(p=>'<path d="M'+x(p.hand)+' '+top+' V'+(top+7)+'" stroke="var(--ha-gold)" stroke-width="2"><title>第'+p.hand+'局 · 高番胡牌、领先者变化或单人失分≥15分</title></path>').join("");
 const keys=visible.flatMap(id=>{const s=t.summaries.find(r=>r.id===id);return [...new Set([s.highHand,s.lowHand,s.swingHand].filter(k=>k>0))].map(k=>'<circle cx="'+x(k)+'" cy="'+y(t.points[k].totals[id])+'" r="3" fill="'+colors[id]+'"><title>'+esc(name(id))+' 第'+k+'局 '+signed(t.points[k].totals[id])+'</title></circle>');}).join("");
 return '<div class="ha-trend-legend">'+match.roster.map(id=>'<button type="button" class="ha-toggle" data-ha-curve="'+esc(id)+'" aria-pressed="'+visible.includes(id)+'"><i style="background:'+colors[id]+'"></i>'+esc(name(id))+'</button>').join("")+'</div><div class="ha-trend-wrap"><svg viewBox="0 0 '+w+' '+h+'" aria-label="逐局累计积分曲线">'+grid+'<path d="M'+l+' '+y(0)+' H'+(w-r)+'" class="ha-trend-zero"/>'+labels+split+eventMarkers+lines+keys+'<path d="M'+x(q.hand)+' '+top+' V'+(h-b)+'" class="ha-trend-select"/>'+marks+hits+'</svg></div>';
}
function trendPanel(m,f){
 const match=m.selected.find(x=>x.id===f.trendMatch)??m.selected.at(-1);if(!match)return "";
 const t=m.trends[match.id],visible=match.roster.filter(id=>!(f.hiddenCurves??[]).includes(id)),n=t.points.length-1,hand=f.trendHand==="last"?n:Math.max(1,Math.min(n,Number(f.trendHand)||n)),point=t.points[hand];
 const controls='<div class="ha-pair-filters">'+selectHtml("trendMatch","走势场次",m.selected.map(x=>[x.id,"第"+Number(x.id.slice(4))+"场"]),match.id)+selectHtml("trendHand","查看节点",[["last","末局"],...t.points.slice(1).map(x=>[String(x.hand),"第"+x.hand+"局"])],f.trendHand==="last"?"last":String(hand))+'</div>';
 const events=match.calc.hands[hand-1]?.breakdown??[];
 const eventTable=table(["得分牌手","事件","支付方","收益"],events.map(e=>[esc(name(e.recipient)),esc(e.kind==="胡牌"?e.label+" · "+e.fans.map(f=>f.name).join("＋"):e.kind),esc(e.payers.map(name).join("、")),e.points]));
 const evidence='<div class="ha-pager"><button type="button" data-ha-trend-hand="'+(hand-1)+'" '+(hand<=1?"disabled":"")+'>上一局</button><span>第'+hand+'局</span><button type="button" data-ha-trend-hand="'+(hand+1)+'" '+(hand>=n?"disabled":"")+'>下一局</button></div><p class="ha-note">'+link(m,{matchId:match.id,hand},"查看第"+hand+"局结算明细")+(point.sitOutId?" · "+esc(name(point.sitOutId))+"场外":"")+'</p>';
 const nodeTable=table(["牌手","本局变化","累计积分"],match.roster.map(id=>[esc(name(id)),point.sitOutId===id?"场外":signed(point.deltas[id]),signed(point.totals[id])]));
 const value=(v,k)=>signed(v)+(k?" · "+link(m,{matchId:match.id,hand:k},"第"+k+"局"):"");
 const summary=table(["牌手","最大单局变化","最高累计","最低累计","最大领先","积分回升","最大回撤","第一名逆转","最后5局","末局积分",...(t.hasAdjustment?["独立调整","正式积分"]:[])],t.summaries.map(r=>[esc(name(r.id)),value(r.swing,r.swingHand),value(r.high,r.highHand),value(r.low,r.lowHand),value(r.lead,r.leadHand),signed(r.comeback),value(r.drawdown,r.drawdownEnd),r.reversal?value(r.reversal,r.reversalHand):"—",signed(r.lastFive),signed(r.final),...(t.hasAdjustment?[signed(r.adjustment),signed(r.official)]:[])]));
 return panel("逐局积分走势","从0分开始按桌面局数累计。场外保持原分；未归属具体局数的调整仅计入正式最终成绩。积分回升＝末局累计分－最低累计分（含0分）；回撤＝此前峰值至之后低点的最大跌幅；第一名逆转＝最终积分第一名曾落后当时领先者的最大分差。最后5局按桌面局数。",controls+trendChart(match,t,hand,visible.length?visible:match.roster)+evidence+eventTable+nodeTable+summary+panel("领先者变化","同分并列领先；按桌面局数记录领先者组合变化。",table(["节点","领先牌手","累计积分"],t.leaderChanges.map(q=>[q.hand?link(m,{matchId:match.id,hand:q.hand},"第"+q.hand+"局"):"开局",esc(q.leaders.map(name).join("、")),signed(q.score)]))));
}
function deep(m,f){
 const channels=visibleChannels(m),focus=f.player==="all"?m.players.find(p=>p.id===f.focusPlayer)??m.players[0]:m.players.find(p=>p.id===f.player);
 const netRows=m.players.map(p=>[esc(name(p.id)),signed(p.winNet),signed(p.kongNet),signed(p.flowerNet),...(m.counts.adjustment?[signed(p.adjustmentNet)]:[]),signed(p.net),scoreText(p.per100Net)]);
 const netPanel=panel("净收益效率","分项按原始事件收支计算，最终净积分与正式成绩一致。",table(["牌手","胡牌净收益","杠牌净收益","花牌净收益",...(m.counts.adjustment?["独立调整"]:[]),"最终净积分","每百局净积分"],netRows));
 const max=Math.max(1,...m.players.flatMap(p=>[total(Object.values(p.channels),"income"),total(Object.values(p.channels),"expense")]));
 const stacks=m.players.map(p=>{
  const lines=["income","expense"].map(dir=>{
   const pieces=channels.map((k,i)=>{const v=p.channels[k][dir];return v?'<i class="ha-color-'+i+'" style="width:'+(v/max*100).toFixed(3)+'%" title="'+esc(k+" "+v+"分")+'"></i>':"";}).join("");
   return '<div class="ha-stack-line"><span>'+(dir==="income"?"收入":"支出")+'</span><div class="ha-stack-track">'+pieces+'</div><b>'+total(Object.values(p.channels),dir)+'</b></div>';
  }).join("");
  return '<article class="ha-stack-row"><strong>'+esc(name(p.id))+'</strong>'+lines+'</article>';
 }).join("");
 const channelRows=m.players.filter(p=>f.player==="all"||p.id===f.player).flatMap(p=>channels.filter(k=>p.channels[k].income||p.channels[k].expense).map(k=>[esc(name(p.id)),esc(k==="全明杠"?"明杠":k),p.channels[k].income,p.channels[k].expense,signed(p.channels[k].income-p.channels[k].expense)]));
 const legend='<div class="ha-legend">'+channels.map((k,i)=>'<span><i class="ha-color-'+i+'"></i>'+esc(k==="全明杠"?"明杠":k)+'</span>').join("")+'</div>';
 const incomePanel=panel("积分来源与去向","按原始事件收支分类；与同局抵消后的实际吃分不同，分项净额与正式净积分一致。",legend+'<div class="ha-stacks">'+stacks+'</div>'+table(["牌手","类别","收入","支出","净额"],channelRows));
 let focusPanel=panel("个人净积分形成","当前个人对象没有参赛样本。",empty(name(f.player)+"未参与当前范围的场次。"));
 if(focus){
  let cumulative=0;
  const rows=channels.map(k=>{const v=focus.channels[k].income-focus.channels[k].expense;cumulative+=v;return [esc(k==="全明杠"?"明杠":k),signed(v),signed(cumulative)];});
  const select=f.player==="all"?selectHtml("focusPlayer","收益画像",m.players.map(p=>[p.id,name(p.id)]),focus.id):"";
  focusPanel=panel(name(focus.id)+" · 净积分形成","分项净额逐步累加。",select+waterfall(focus,channels)+table(["收支类别","本项净额","累计净积分"],rows)+kpis([["实际吃分",focus.eat],["实际被吃分",focus.eaten],["正式净积分",signed(focus.net)]]));
 }
 const ids=m.players.map(p=>p.id),a=ids.includes(f.pairA)?f.pairA:ids[0],b=ids.includes(f.pairB)&&f.pairB!==a?f.pairB:ids.find(p=>p!==a);
 const x=m.pairs[a+"|"+b],y=m.pairs[b+"|"+a],metric=({points:"discardPoints",rate:"discardRate",net:"winNet",per100:"per100Net",diff:"winDiff"})[f.matrix]??"discard",maxCell=Math.max(1e-9,...Object.values(m.pairs).map(p=>Math.abs(p[metric]??0)));
 const matrixRows=ids.map(i=>[esc(name(i)),...ids.map(j=>{
  if(i===j)return "—";const v=m.pairs[i+"|"+j]?.[metric];if(v==null)return "—";const label=metric==="discardRate"?pct(v):metric==="per100Net"?scoreText(v):["winNet","winDiff"].includes(metric)?signed(v):num(v);
  return '<button type="button" class="ha-cell ha-heat" style="--ha-heat:'+(Math.abs(v)/maxCell*.55+.04).toFixed(3)+'" data-ha-pair-a="'+esc(i)+'" data-ha-pair-b="'+esc(j)+'">'+esc(label)+'</button>';
 })]);
 const matrixPanel=panel("胡牌专项对位","次数、积分及点炮率按胡牌方为行、点炮方为列（点炮率以共同参与局数为分母）；净对位及次数差按行方减列方，正负对称。",selectHtml("matrix","矩阵口径",[["count","点炮次数"],["points","点炮积分"],["rate","对位点炮率"],["net","胡牌净对位"],["per100","每百局对位净收益"],["diff","点炮胡次数差"]],f.matrix)+table(["胡牌方＼点炮方",...ids.map(name)],matrixRows));
 const pairFilters='<div class="ha-pair-filters">'+selectHtml("pairA","牌手A",ids.map(i=>[i,name(i)]),a)+selectHtml("pairB","牌手B",ids.filter(i=>i!==a).map(i=>[i,name(i)]),b)+'</div>';
 const pairTable=x&&y?kpis([["共同参与",x.joint+"局"],[name(a)+"胡"+name(b),x.discard+"次",x.discardPoints+"分"],[name(b)+"胡"+name(a),y.discard+"次",y.discardPoints+"分"]])+table(["关系","点炮胡收益","自摸来自对方","对方点炮率","胡牌净对位","每百局对位净收益","点炮胡次数差","最常胡牌型"],[[esc(name(a)+"→"+name(b)),x.discardPoints,x.selfPoints,pct(x.discardRate),signed(x.winNet),scoreText(x.per100Net),signed(x.winDiff),esc(sortPatterns(Object.values(x.patterns))[0]?.name??"—")],[esc(name(b)+"→"+name(a)),y.discardPoints,y.selfPoints,pct(y.discardRate),signed(y.winNet),scoreText(y.per100Net),signed(y.winDiff),esc(sortPatterns(Object.values(y.patterns))[0]?.name??"—")]]):empty("当前范围无共同在场记录。");
 const pairPanel=panel("双人胡牌关系","共同在场局数；仅统计两人之间胡牌收支，不包含杠花。",pairFilters+(x&&x.joint<30?'<p class="ha-note">样本较少（共同参与不足30局），谨慎比较效率。</p>':"")+pairTable);
 const group=f.deepGroup??"all",nav=toggles("data-ha-deep-group",[["all","全部"],["technical","跨场技术"],["trend","逐局走势"],["income","收益分析"],["pair","胡牌对位"]],group);
 return nav+({technical:()=>technicalPanel(m,f),trend:()=>trendPanel(m,f),income:()=>netPanel+incomePanel+focusPanel,pair:()=>matrixPanel+pairPanel,all:()=>netPanel+technicalPanel(m,f)+trendPanel(m,f)+incomePanel+focusPanel+matrixPanel+pairPanel}[group]??(()=>netPanel))();
}
function records(m,f){
 const chosen=recordGroups[f.recordGroup],risk=new Set(["singleLoss","singleDiscardLoss","streakNoWin","drawdown"]),neutral=new Set(["double"]),tone=f.recordTone??"all",defs=allRecords.filter(([k])=>(!chosen||chosen.includes(k))&&(tone==="all"||(tone==="risk"?risk.has(k):tone==="neutral"?neutral.has(k):!risk.has(k)&&!neutral.has(k)))),limit=f.recordMode==="top5"?5:1;
 const cards=defs.map(([key,title,unit])=>{
  const rows=m.rankRecords(key,f.player,limit);
  const items=rows.map(r=>'<li><span class="ha-record-rank">'+r.rank+'</span><div><strong>'+esc(name(r.id)+(key==="double"?"（点炮方）":""))+'</strong><small>'+link(m,r)+(r.winnerIds?' · '+esc(r.winnerIds.map(name).join("、")):r.label?' · '+esc(r.label):"")+'</small></div><b>'+esc(unit==="%"?pct(r.value):(["matchAvgFans","matchPer100Net","matchPer100Win","matchPer100KongFlower"].includes(key)?r.value.toFixed(2):r.value)+unit)+'</b></li>').join("");
  return '<article class="ha-record"><h4>'+esc(title)+'</h4>'+(rows.length?'<ol>'+items+'</ol>':empty("暂无纪录"))+'</article>';
 }).join("");
 return panel("逐局与单场专项纪录","相同成绩并列；默认展示纪录保持者，前5名保留并列。胡牌率及点炮率至少参与15局；自摸占比、平均番数至少胡牌5次；每百局效率至少参与15局。连续纪录场外跳过、跨场重置；积分回升与回撤不含独立调整；逆转以正式最终第一名为资格，落后分差按逐局累计积分计算。",toggles("data-ha-record-tone",[["all","全部纪录"],["positive","正向表现"],["risk","风险与损失"],["neutral","特殊事件"]],f.recordTone)+toggles("data-ha-record-group",recordGroupOptions,f.recordGroup)+toggles("data-ha-record-mode",[["leaders","纪录保持者"],["top5","前5名（含并列）"]],f.recordMode)+'<div class="ha-record-grid">'+(cards||empty("当前分类暂无纪录项目。"))+'</div>');
}

function handAnalysisHtml(source,filters=DEFAULT_HAND_FILTERS){
 const f={...DEFAULT_HAND_FILTERS,...filters},model=analyzeHands(source.catalog,f),all=source.catalog;
 const range=all.length?"第"+Number(all[0].id.slice(4))+"—"+Number(all.at(-1).id.slice(4))+"场":"暂无档案",verified=all.filter(x=>x.verified).length,allHands=all.reduce((n,x)=>n+x.calc.hands.length,0);
 const seasons=[...new Set(all.map(x=>x.season).filter(Boolean))].sort();
 const coverage='<div class="ha-coverage"><strong>数据覆盖：'+esc(range)+' · '+all.length+'场 · '+allHands+'局</strong><b class="ha-current-scope">当前筛选：'+model.counts.matches+'场 · '+model.counts.hands+'局 · '+model.counts.wins+'次胡牌</b><small>未收录逐局档案的历史比赛不计入分析。'+(verified!==all.length?' 正式成绩已关联 '+verified+'/'+all.length+' 场；其余按已核验独立档案展示。':'')+(source.issues.length?' '+source.issues.length+'场未通过验证，已排除。':'')+'</small></div>';
 const available=all.filter(x=>(f.season==="all"||x.season===f.season)&&(f.roster==="all"||String(x.roster.length)===f.roster)&&(f.format==="all"||x.format===f.format));
 const controls='<div class="ha-filters">'+selectHtml("season","赛季",[["all","全部赛季"],...seasons.map(s=>[s,s])],f.season)+selectHtml("roster","人数",[["all","全部人数"],["4","四人场"],["5","五人轮换场"]],f.roster)+selectHtml("format","赛制",[["all","全部赛制"],["regular","常规场"],["split_long","巅峰赛"]],f.format)+selectHtml("match","场次",[["all","全部收录场次"],...available.map(x=>[x.id,"第"+Number(x.id.slice(4))+"场"]),...(f.match!=="all"&&!available.some(x=>x.id===f.match)?[[f.match,"当前场次不可用"]]:[])],f.match)+selectHtml("player","个人分析对象",[["all","全员"],...[...new Set(all.flatMap(x=>x.roster))].map(id=>[id,name(id)])],f.player)+'</div>';
 const personal=model.players.find(p=>p.id===f.player);const sample=f.player!=="all"?'<p class="ha-note ha-personal-sample">'+esc(name(f.player))+" · 个人样本："+(personal?personal.matches+"场 · "+personal.hands+"局 · "+personal.wins+"次胡牌":"未参与当前范围")+'</p>':"";
 const note='<div class="ha-filter-note"><p class="ha-note">牌手选择用于牌型专项、番数区间、收益与个人纪录；达成矩阵、总览及对位矩阵保留全员比较。</p><button type="button" class="ha-toggle" data-ha-reset>重置筛选</button></div>';
 const nav='<nav class="ha-tabs" aria-label="牌局分析子栏目">'+tabs.map(([id,t])=>'<button type="button" data-ha-tab="'+id+'" aria-pressed="'+(f.tab===id)+'">'+t+'</button>').join("")+'</nav>';
 const body=!model.selected.length?empty():({overview,fans,deep,records}[f.tab]??overview)(model,f);
 return coverage+'<div id="ha-fan-filters">'+controls+sample+note+'</div>'+nav+'<div class="ha-body">'+body+'</div>';
}
return handAnalysisHtml;
}

export function handAnalysisHtml(source,filters=DEFAULT_HAND_FILTERS){return createRenderer(source.names??HAND_NAMES)(source,filters);}
export {buildHandCatalog};

export function personalHandSummaryHtml(source,id){
 const p=analyzeHands(source.catalog).players.find(p=>p.id===id);
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
 const pct=n=>n==null?"—":(n*100).toFixed(2)+"%";
 if(!p)return '<p class="ha-note">暂无该牌手的逐局档案；未收录比赛不参与统计。</p>';
 const items=[["参与局数",p.hands],["胡牌率",pct(p.winRate)],["自摸占比",pct(p.selfRate)],["点炮率",pct(p.discardRate)],["平均番数",p.avgFans?.toFixed(2)??"—"],["每百局净积分",(p.per100Net>0?"+":"")+p.per100Net.toFixed(2)]];
 return '<p class="ha-note">覆盖 '+p.matches+'场 · '+p.hands+'局；仅统计已收录逐局档案。</p><div class="ha-kpis">'+items.map(([label,v])=>'<article><span>'+esc(label)+'</span><strong>'+esc(v)+'</strong></article>').join("")+'</div><button class="btn" type="button" data-ha-personal="'+esc(id)+'">查看个人专项分析</button>';
}
