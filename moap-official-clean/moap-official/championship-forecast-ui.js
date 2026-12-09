import { forecastSeason, FORECAST_HORIZONS, FORECAST_FORMATS, FORECAST_TRIALS } from "./championship-forecast.js";
const esc=v=>String(v??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(v,d=0)=>v==null||!Number.isFinite(v)?"—":v.toFixed(d);
const score=(v,d=0)=>v==null?"—":(v>0?"+":"")+fmt(v,d);
const pct=v=>fmt(v*100,1)+"%";
const formatNames={mixed:"历史四/五人轮换场混合",four:"仅四人场",five:"仅五人轮换场"};
const probability=(wins,trials)=>wins===0&&trials>1?"0 次命中":wins===trials&&trials>1?"全部命中":pct(wins/trials);
let cacheState,cache=new Map();
function cacheKey(state,season,options){
 if(cacheState!==state){cacheState=state;cache=new Map();}
 return JSON.stringify([season,options.remaining,options.format]);
}
function remember(state,key,value){
 if(cacheState===state){cache.delete(key);cache.set(key,value);if(cache.size>18)cache.delete(cache.keys().next().value);}
 return value;
}
function getForecast(state,season,options){
 const key=cacheKey(state,season,options);
 if(cache.has(key))return remember(state,key,cache.get(key));
 return remember(state,key,forecastSeason(state,season,options));
}
export async function requestForecast(state,season,options,{signal}={}){
 const key=cacheKey(state,season,options);
 if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
 if(cache.has(key))return remember(state,key,cache.get(key));
 if(typeof Worker==="undefined"||options.remaining===0||state.seasons?.find(s=>s.id===season)?.status!=="active")return getForecast(state,season,options);
 // Only send the inputs used by the engine, not the full UI/record-center state.
 const source={players:state.players,seasons:state.seasons,goatMatches:state.goatMatches??state.matches};
 try{
   const result=await new Promise((resolve,reject)=>{
     const worker=new Worker(new URL("./championship-forecast-worker.js",import.meta.url),{type:"module"});
     let timer;
     const done=(callback,value)=>{clearTimeout(timer);signal?.removeEventListener("abort",abort);worker.terminate();callback(value);};
     const abort=()=>done(reject,new DOMException("Cancelled","AbortError"));
     worker.onmessage=({data})=>data?.ok?done(resolve,data.result):done(reject,new Error(data?.error||"Forecast worker error"));
     worker.onerror=event=>done(reject,new Error(event.message||"Forecast worker unavailable"));
     worker.onmessageerror=()=>done(reject,new Error("Forecast worker response invalid"));
     signal?.addEventListener("abort",abort,{once:true});
     timer=setTimeout(()=>done(reject,new Error("Forecast worker timeout")),12000);
     if(signal?.aborted){abort();return;}
     try{worker.postMessage({state:source,season,options});}catch(error){done(reject,error);}
   });
   if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
   return remember(state,key,result);
 }catch(error){
   if(signal?.aborted||error.name==="AbortError")throw error;
   // Older browsers or blocked workers retain exactly the same calculation.
   return getForecast(state,season,options);
 }
}
export function forecastPanelHtml(state,season,{remaining=5,format="mixed",result}={}){
 const forecast=result??getForecast(state,season,{remaining,format});
 const head='<header class="forecast-head"><div><span>赛季预测 / H001</span><h3>'+esc(season)+' 总冠军形势</h3><p>历史全场成绩抽样 · 条件情景模拟，不是官方赛程或实际夺冠结果</p></div><b class="forecast-tag">模型估计</b></header>';
 if(forecast.status==="closed")return head+'<p class="race-empty">该赛季已结束，请在官方荣誉争夺查看最终 H001 结果，不再预测。</p>';
 if(forecast.status==="inactive")return head+'<p class="race-empty">该赛季尚未标记为进行中，暂不输出夺冠预测。</p>';
 const controls='<div class="forecast-controls"><label class="race-field">假设剩余常规牌局<select data-forecast-horizon>'+FORECAST_HORIZONS.map(n=>'<option value="'+n+'"'+(remaining===n?' selected':'')+'>'+n+' 场'+(n===0?'（现在结束）':'')+'</option>').join("")+'</select></label><label class="race-field">未来牌局类型<select data-forecast-format>'+FORECAST_FORMATS.map(f=>'<option value="'+f+'"'+(format===f?' selected':'')+'>'+formatNames[f]+'</option>').join("")+'</select></label></div><p class="race-note">默认假设还剩5场；未接入真实剩余赛程。未来场次只模拟常规场，巅峰赛已完成的成绩计入当前积分。</p>';
 if(forecast.status==="loading")return head+controls+'<p class="race-empty forecast-loading" role="status">正在模拟所选情景…</p>';
 if(forecast.status!=="ok")return head+controls+'<p class="race-empty">'+(forecast.status==="invalid"?"当前正式牌局存在成绩、参赛人数、零和或 MVP 标记异常，请核对数据后再模拟。":"有效样本不足：未来情景至少需要5场符合所选类型的历史正式常规场。"+(forecast.sampleInfo?" 当前 "+forecast.sampleInfo.career+" 场。":""))+'</p>';
 const top=forecast.rows[0],sample=forecast.sampleInfo;
 const description=remaining===0?"按当前正式积分及 H001 决胜规则结算的假设结果":forecast.currentLeaders.join("、")+" 当前领先 · "+forecast.trials.toLocaleString("zh-CN")+" 次模拟";
 const conditions=row=>{
 if(!remaining)return "假设现在结束";
 if(row.netTarget==null)return "暂无可比较对手";
 if(row.netTarget<=0)return "对 "+row.rival+" 可净输至多 "+Math.abs(row.netTarget)+" 分仍保持积分领先；同时须领先其他牌手。";
 return "相对 "+row.rival+" 累计净胜至少 "+row.netTarget+" 分可在积分上反超该对手（平均每场 "+fmt(row.requiredPerGame,2)+" 分）；仍须领先其他牌手。";
 };
 return head+controls+'<div class="forecast-hero"><div><small>'+(remaining===0?"假设结算领跑":"模拟夺冠概率最高")+'</small><strong>'+esc(top.winRate>0?top.player:"暂无唯一冠军")+'</strong><span>'+esc(description)+'</span></div><div><small>情景夺冠频率</small><b>'+esc(remaining===0?pct(top.winRate):probability(top.wins,forecast.trials))+'</b><span>数据截至 '+esc(forecast.asOf)+' · '+forecast.completed+' 场正式牌局</span></div></div><div class="forecast-results" role="region" aria-label="各牌手夺冠概率" aria-live="polite">'+forecast.rows.map(row=>'<article class="forecast-row"><header><button type="button" class="race-player-link" data-race-player="'+esc(row.playerId)+'">'+esc(row.player)+'</button><b>'+esc(remaining===0?pct(row.winRate):probability(row.wins,forecast.trials))+'</b></header><div class="forecast-meter" role="meter" aria-label="'+esc(row.player)+'夺冠频率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+(row.winRate*100).toFixed(2)+'"><i style="width:'+row.winRate*100+'%"></i></div><dl class="forecast-stats"><div><dt>当前积分</dt><dd>'+score(row.total)+'</dd></div><div><dt>距积分榜首</dt><dd>'+fmt(row.gap)+'</dd></div><div><dt>预计最终积分</dt><dd>'+score(row.expectedTotal,1)+'</dd></div><div><dt>模拟80%区间</dt><dd>'+score(row.low,1)+' ～ '+score(row.high,1)+'</dd></div><div><dt>前三概率</dt><dd>'+pct(row.top3Rate)+'</dd></div><div><dt>预计未来参赛</dt><dd>'+fmt(row.expectedPlayed,1)+' / '+remaining+'</dd></div></dl><p class="forecast-condition">'+esc(conditions(row))+'</p></article>').join("")+'<p class="race-note">所有决胜条件完全相同、冠军暂不颁发的模拟占比：<b>'+pct(forecast.pendingRate)+'</b>。夺冠频率与此项合计100%（显示舍入误差除外）。</p></div><details class="race-rules forecast-rules"><summary>模型、样本与夺冠条件说明</summary><p>每次抽样整场真实常规场成绩和缺席记录，保证四/五人参赛结构、零和积分及MVP相关性。历史池 '+sample.career+' 场（四人 '+sample.four+' / 五人 '+sample.five+'），当季池 '+sample.season+' 场，最近池 '+sample.recent+' 场；抽样权重：生涯 '+pct(sample.weights.career||0)+'、当季 '+pct(sample.weights.season||0)+'、当季最近5场 '+pct(sample.weights.recent||0)+'。池可重叠以提高近期样本权重，空池权重自动重新分配。</p><p>H001 冠军依次比较累计积分、场均积分、MVP场次积分、正分场次积分、爆发场次积分；全部相同则暂不颁发。前三概率含并列名次。区间为模拟最终积分的第10至90百分位，不是统计置信区间。</p><p>反超条件为与当前最高积分对手的净分差（自己的新增积分减对方新增积分），按整数积分严格领先计算；同分仍可能通过正式决胜规则夺冠。抽样重复且假设未来与历史分布相似，不代表真实未来赛制、出勤或胜率；零次或全部命中不代表数学淘汰或锁定。数据来源为当前载入的规范正式牌局（可能是认证基线）。</p></details>';
}
