import { HAND_NAMES,HAND_CHANNELS,buildHandCatalog,analyzeHands } from "./hand-analysis-engine.js";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const name=id=>HAND_NAMES[id]??id;
const num=n=>n==null?"—":String(n);
const decimal=n=>n==null?"—":n.toFixed(2);
const pct=n=>n==null?"—":(n*100).toFixed(2)+"%";
const signed=n=>n>0?"+"+n:String(n);
const rate=(n,d)=>d?n/d:null;
const sortPatterns=rows=>[...rows].sort((a,b)=>b.count-a.count||b.points-a.points||a.name.localeCompare(b.name));
const tabs=[["overview","数据总览"],["fans","番种图鉴"],["deep","深度分析"],["records","专项纪录"]];
const metricDefs=[["hands","参与手数",num],["wins","胡牌次数",num],["winRate","胡牌率",pct],["self","自摸次数",num],["selfRate","自摸率",pct],["discardWins","点炮胡",num],["discards","点炮人次",num],["discardRate","点炮率",pct],["avgFans","平均番数",decimal],["avgWin","平均胡牌收益",decimal],["avgLoss","平均点炮损失",decimal],["highDiscards","高番点炮",num],["eat","实际吃分",num],["eaten","实际被吃分",num],["net","净积分",signed]];
const recordDefs=[["singleNet","单手最高净积分","分"],["singleLoss","单手最大损失","分"],["fan","单次最高胡牌番数","番"],["matchWins","单场最多胡牌","次"],["matchSelf","单场最多自摸","次"],["matchDiscard","单场最多点炮胡","次"],["winRate","单场最高胡牌率","%"],["lowDiscardRate","单场最低点炮率","%"],["streakWin","连续胡牌","手"],["streakSelf","连续自摸","手"],["streakSafe","连续未点炮","手"],["singleKongFlower","单手最大杠花收益","分"],["matchDark","单场最多暗杠","次"],["matchFlowers","单场最大花牌收益","分"],["double","一炮双响","人"]];
const panel=(title,desc,html)=>'<section class="ha-panel"><header><h3>'+esc(title)+'</h3><p>'+esc(desc)+'</p></header>'+html+'</section>';
const empty=(msg="当前筛选暂无有效逐手档案。")=>'<p class="ha-empty">'+esc(msg)+'</p>';
const table=(headers,rows)=>rows.length?'<div class="ha-table-wrap"><table><thead><tr>'+headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':empty();
const kpis=items=>'<div class="ha-kpis">'+items.map(([label,value,sub])=>'<article><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</article>').join("")+'</div>';
function selectHtml(key,label,options,value){return '<label class="ha-filter"><span>'+esc(label)+'</span><select data-ha-filter="'+esc(key)+'" aria-label="'+esc(label)+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(v===value?' selected':'')+'>'+esc(t)+'</option>').join("")+'</select></label>';}
function link(model,r,label){
 const m=model.selected.find(m=>m.id===r.matchId);const text=label??("第"+Number(r.matchId.slice(4))+"场"+(r.hand?" · 第"+r.hand+"手":""));
 return m?.linked?'<button type="button" class="ha-link" data-ha-jump="'+esc(r.matchId)+'" data-ha-hand="'+esc(r.hand??"")+'">'+esc(text)+'</button>':'<span>'+esc(text)+'</span>';
}
function bars(rows,total,withPoints=true){return rows.length?'<div class="ha-bars">'+sortPatterns(rows).map(r=>'<div class="ha-bar-row"><span>'+esc(r.name)+'</span><div class="ha-track"><i style="width:'+Math.min(100,(rate(r.count,total)??0)*100).toFixed(2)+'%"></i></div><strong>'+r.count+'次</strong><small>'+pct(rate(r.count,total))+(withPoints?' · '+r.points+'分':'')+'</small></div>').join("")+'</div>':empty("暂无牌型记录。");}
function overview(m,f){
 const c=m.counts,metric=metricDefs.find(x=>x[0]===f.metric)??metricDefs[2],low=["discardRate","avgLoss","discards","highDiscards","eaten"].includes(metric[0]);
 const rows=m.players.slice().sort((a,b)=>a[metric[0]]==null&&b[metric[0]]==null?a.id.localeCompare(b.id):a[metric[0]]==null?1:b[metric[0]]==null?-1:(low?a[metric[0]]-b[metric[0]]:b[metric[0]]-a[metric[0]])||a.id.localeCompare(b.id));
 return kpis([["收录场次",c.matches],["累计手数",c.hands],["胡牌人次",c.wins],["自摸",c.self,pct(rate(c.self,c.wins))],["点炮胡",c.discard,pct(rate(c.discard,c.wins))],["流局",c.draw,pct(rate(c.draw,c.hands))]])+
 panel("全员技术排行榜","胡牌率＝胡牌人次÷参与手数；自摸率＝自摸÷胡牌人次；点炮率＝点炮人次÷参与手数。一炮双响按两笔点炮赔付统计。",selectHtml("metric","排序指标",metricDefs.map(([k,t])=>[k,t]),metric[0])+table(["牌手",metric[1],"参与手数","胡牌率","自摸率","点炮率","净积分"],rows.map(p=>[esc(name(p.id)), '<strong class="ha-highlight">'+esc(metric[2](p[metric[0]]))+'</strong>',p.hands,pct(p.winRate),pct(p.selfRate),pct(p.discardRate),signed(p.net)])))+
 panel("进攻、防守与杠花","不设置主观综合评分；单项指标按实际样本展示。",table(["牌手","平均番数","平均胡牌收益","高番胡牌率","点炮损失","被自摸损失","高番点炮","全明杠","暗杠","单点杠","花牌收益"],m.players.map(p=>[esc(name(p.id)),decimal(p.avgFans),decimal(p.avgWin),pct(p.highRate),p.discardLoss,p.selfLoss,p.highDiscards,p.channels["全明杠"].count,p.channels["暗杠"].count,p.channels["单点杠"].count,p.channels["花牌"].income])))+
 panel("牌局档案","仅收录已有逐手结算的场次；可打开对应牌局。",table(["场次","类型","手数","状态"],m.selected.map(x=>[link(m,{matchId:x.id}),x.roster.length+"人"+(x.format==="split_long"?" · 巅峰赛":""),x.calc.hands.length,x.verified?"正式成绩已关联":x.linked?"档案已核验":"独立档案"])));
}
function fans(m,f){
 const chosen=m.players.find(x=>x.id===f.player);if(f.player!=="all"&&!chosen)return empty(name(f.player)+"未参与当前范围的牌局。");
 const p=chosen,main=p?Object.values(p.main):m.main,side=p?Object.values(p.side):m.side,total=p?p.wins:m.counts.wins;
 const profiles=m.players.map(x=>[esc(name(x.id)),esc(sortPatterns(Object.values(x.main))[0]?.name??"—"),esc(Object.values(x.main).sort((a,b)=>b.points-a.points||a.name.localeCompare(b.name))[0]?.name??"—"),decimal(x.avgFans),pct(x.highRate),x.maxFans||"—"]);
 const high=m.high.filter(r=>f.player==="all"||r.id===f.player);
 return panel("主番牌型分布", "每次胡牌按最高主番归类一次；并列按档案顺序。副番不重复计入主番。收益为原始胡牌收益。",bars(main,total))+
 panel("副番专项","自摸及门前清等附加番独立统计；占比以胡牌人次为分母，合计可超过100%。",bars(side,total,false))+
 panel("个人牌型画像","高番胡牌定义为一次胡牌有效番数≥8番（含副番）。",table(["牌手","最常胡","最高收益主番","平均番数","高番占比","最高番数"],profiles))+
 panel("高番胡牌档案","共 "+high.length+" 次 · 按有效番数降序。",table(["牌局","牌手","番种拆解","方式","番数","收益"],high.map(r=>[link(m,r),esc(name(r.id)),esc(r.fans.map(f=>f.name+f.fans+"番").join("＋")),esc(r.method),r.value,r.income])));
}
function waterfall(p){
 const values=HAND_CHANNELS.map(k=>p.channels[k].income-p.channels[k].expense),ends=[0];
 for(const v of values)ends.push(ends.at(-1)+v);
 const lo=Math.min(0,...ends),hi=Math.max(0,...ends),span=Math.max(1,hi-lo),y=n=>18+(hi-n)*126/span;
 const items=values.map((v,i)=>({v,from:ends[i],to:ends[i+1],label:HAND_CHANNELS[i]}));items.push({v:p.net,from:0,to:p.net,label:"净积分"});
 const bars=items.map((r,i)=>{const x=34+i*76,top=Math.min(y(r.from),y(r.to)),h=Math.max(1,Math.abs(y(r.from)-y(r.to)));return '<g><rect x="'+x+'" y="'+top.toFixed(2)+'" width="40" height="'+h.toFixed(2)+'" rx="3" class="'+(i===items.length-1?"ha-wf-total":r.v>=0?"ha-wf-plus":"ha-wf-minus")+'"><title>'+esc(r.label+" "+signed(r.v))+'</title></rect><text x="'+(x+20)+'" y="'+Math.max(12,top-5).toFixed(2)+'" text-anchor="middle">'+esc(signed(r.v))+'</text><text x="'+(x+20)+'" y="170" text-anchor="middle">'+esc(r.label)+'</text>'+(i<items.length-2?'<path d="M'+(x+40)+' '+y(r.to).toFixed(2)+' H'+(x+76)+'" class="ha-wf-link"/>':'')+'</g>';}).join("");
 return '<div class="ha-waterfall"><svg viewBox="0 0 650 180" role="img" aria-label="'+esc(name(p.id)+"各类收支净额瀑布图，最终净积分"+signed(p.net))+'"><path d="M20 '+y(0).toFixed(2)+' H635" class="ha-wf-zero"/>'+bars+'</svg></div>';
}
function deep(m,f){
 const focus=f.player==="all"?m.players[0]:m.players.find(p=>p.id===f.player);
 const max=Math.max(1,...m.players.flatMap(p=>[Object.values(p.channels).reduce((s,c)=>s+c.income,0),Object.values(p.channels).reduce((s,c)=>s+c.expense,0)]));
 const stack=m.players.map(p=>'<article class="ha-stack-row"><strong>'+esc(name(p.id))+'</strong>'+["income","expense"].map(dir=>'<div class="ha-stack-line"><span>'+(dir==="income"?"收入":"支出")+'</span><div class="ha-stack-track">'+HAND_CHANNELS.map((k,i)=>{const v=p.channels[k][dir];return v?'<i class="ha-color-'+i+'" style="width:'+(v/max*100).toFixed(3)+'%" title="'+esc(k+" "+v+"分")+'"></i>':"";}).join("")+'</div><b>'+Object.values(p.channels).reduce((s,c)=>s+c[dir],0)+'</b></div>').join("")+'</article>').join("");
 const channelRows=m.players.filter(p=>f.player==="all"||p.id===f.player).flatMap(p=>HAND_CHANNELS.filter(k=>p.channels[k].income||p.channels[k].expense).map(k=>[esc(name(p.id)),esc(k),p.channels[k].income,p.channels[k].expense,signed(p.channels[k].income-p.channels[k].expense)]));
 const ids=m.players.map(p=>p.id),a=ids.includes(f.pairA)?f.pairA:ids[0],b=ids.includes(f.pairB)&&f.pairB!==a?f.pairB:ids.find(p=>p!==a);
 const x=m.pairs[a+"|"+b],y=m.pairs[b+"|"+a],metric=f.matrix==="points"?"discardPoints":"discard";
 const matrix=table(["胡牌方＼点炮方",...ids.map(name)],ids.map(i=>[esc(name(i)),...ids.map(j=>i===j?"—":'<button type="button" class="ha-cell" data-ha-pair-a="'+esc(i)+'" data-ha-pair-b="'+esc(j)+'">'+num(m.pairs[i+"|"+j]?.[metric]??0)+'</button>')]));
 return panel("积分来源与去向","按原始事件收支分类；与同手抵消后的实际吃分不同，分项净额与正式净积分一致。",'<div class="ha-legend">'+HAND_CHANNELS.map((k,i)=>'<span><i class="ha-color-'+i+'"></i>'+esc(k)+'</span>').join("")+'</div><div class="ha-stacks">'+stack+'</div>'+table(["牌手","类别","收入","支出","净额"],channelRows))+
 (focus?panel(name(focus.id)+" · 净积分形成","分项净额逐步累加；独立调整不伪造具体手数。",waterfall(focus)+table(["收支类别","本项净额","累计净积分"],(()=>{let s=0;return HAND_CHANNELS.map(k=>{const v=focus.channels[k].income-focus.channels[k].expense;s+=v;return [esc(k),signed(v),signed(s)];});})())+kpis([["实际吃分",focus.eat],["实际被吃分",focus.eaten],["正式净积分",signed(focus.net)]])):"")+
 panel("胡牌专项对位","矩阵按胡牌方为行、点炮方为列；次数与实际赔付均独立累计，不要求对称。",selectHtml("matrix","矩阵口径",[["count","点炮次数"],["points","点炮积分"]],f.matrix)+matrix)+
 panel("双人胡牌关系","共同在场手数；仅统计两人之间胡牌收支，不包含杠花。",'<div class="ha-pair-filters">'+selectHtml("pairA","牌手A",ids.map(i=>[i,name(i)]),a)+selectHtml("pairB","牌手B",ids.filter(i=>i!==a).map(i=>[i,name(i)]),b)+'</div>'+(x&&y?kpis([["共同参与",x.joint+"手"],[name(a)+"胡"+name(b),x.discard+"次",x.discardPoints+"分"],[name(b)+"胡"+name(a),y.discard+"次",y.discardPoints+"分"]])+table(["关系","点炮胡收益","自摸来自对方","最常胡牌型"],[[esc(name(a)+"→"+name(b)),x.discardPoints,x.selfPoints,esc(sortPatterns(Object.values(x.patterns))[0]?.name??"—")],[esc(name(b)+"→"+name(a)),y.discardPoints,y.selfPoints,esc(sortPatterns(Object.values(y.patterns))[0]?.name??"—")]]):empty("当前范围无共同在场记录。")));
}
function records(m,f){return panel("逐手与单场专项纪录","每项展示前5条证据；百分比纪录至少参与15手，连续纪录场外跳过、跨场重置，一炮双响按一手计算。",'<div class="ha-record-grid">'+recordDefs.map(([key,title,unit])=>{const rows=m.rankRecords(key,f.player,5);return '<article class="ha-record"><h4>'+esc(title)+'</h4>'+(!rows.length?empty("暂无纪录"):'<ol>'+rows.map((r,i)=>'<li><span class="ha-record-rank">'+(i+1)+'</span><div><strong>'+esc(name(r.id))+'</strong><small>'+link(m,r)+(r.label?' · '+esc(r.label):"")+'</small></div><b>'+esc(unit==="%"?pct(r.value):r.value+unit)+'</b></li>').join("")+'</ol>')+'</article>';}).join("")+'</div>');}
export const DEFAULT_HAND_FILTERS={tab:"overview",season:"all",format:"all",roster:"all",match:"all",player:"all",metric:"winRate",matrix:"count",pairA:"P001",pairB:"P003"};
export function handAnalysisHtml(source,filters=DEFAULT_HAND_FILTERS){
 const f={...DEFAULT_HAND_FILTERS,...filters},model=analyzeHands(source.catalog,f),all=source.catalog;
 const range=all.length?"第"+Number(all[0].id.slice(4))+"—"+Number(all.at(-1).id.slice(4))+"场":"暂无档案";
 const verified=all.filter(x=>x.verified).length,allHands=all.reduce((n,x)=>n+x.calc.hands.length,0);
 const seasons=[...new Set(all.map(x=>x.season).filter(Boolean))].sort();
 const roster=[["all","全部人数"],["4","四人局"],["5","五人轮换局"]];
 const global='<div class="ha-coverage"><strong>数据覆盖：'+esc(range)+' · '+all.length+'场 · '+allHands+'手</strong><small>未收录逐手档案的历史比赛不计入分析。'+(verified!==all.length?' 正式成绩已关联 '+verified+'/'+all.length+' 场；其余按已核验独立档案展示。':'')+(source.issues.length?' '+source.issues.length+'场未通过验证，已排除。':'')+'</small></div><div class="ha-filters">'+selectHtml("season","赛季",[["all","全部赛季"],...seasons.map(s=>[s,s])],f.season)+selectHtml("roster","人数",roster,f.roster)+selectHtml("format","赛制",[["all","全部赛制"],["regular","常规局"],["split_long","巅峰赛"]],f.format)+selectHtml("match","场次",[["all","全部收录场次"],...all.map(x=>[x.id,"第"+Number(x.id.slice(4))+"场"])],f.match)+selectHtml("player","个人分析对象",[["all","全员"],...Object.keys(HAND_NAMES).map(id=>[id,name(id)])],f.player)+'</div><p class="ha-note">牌手选择用于番种、收益与个人纪录；总览排行榜及对位矩阵保留全员比较。</p><nav class="ha-tabs" aria-label="牌局分析子栏目">'+tabs.map(([id,t])=>'<button type="button" data-ha-tab="'+id+'" aria-pressed="'+(f.tab===id)+'">'+t+'</button>').join("")+'</nav>';
 const body=!model.selected.length?empty():({overview,fans,deep,records}[f.tab]??overview)(model,f);
 return global+'<div class="ha-body">'+body+'</div>';
}
export {buildHandCatalog};
