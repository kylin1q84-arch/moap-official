// A bounded, per-dataset cache. When cloud state is replaced, previous entries
// become unreachable. Never cache a failed calculation; null is a valid value.
export function createDatasetCache(limit=32){
 if(!Number.isInteger(limit)||limit<1)throw new Error("Invalid cache limit");
 let dataset,entries=new Map();
 return {get(source,key,compute){
   if(dataset!==source){dataset=source;entries.clear();}
   if(entries.has(key)){const value=entries.get(key);entries.delete(key);entries.set(key,value);return value;}
   const value=compute();entries.set(key,value);
   if(entries.size>limit)entries.delete(entries.keys().next().value);
   return value;
 },clear(){entries.clear();dataset=undefined;}};
}
export function groupByMatchId(rows=[]){
 const map=new Map();
 for(const row of rows){const group=map.get(row.matchId);if(group)group.push(row);else map.set(row.matchId,[row]);}
 return map;
}
export function debounceLatest(fn,delay=120){
 let timer=null;
 const run=(...args)=>{run.cancel();timer=setTimeout(()=>{timer=null;fn(...args);},delay);};
 run.pending=()=>timer!==null;
 run.cancel=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
 return run;
}

// A one-player selection always means participation; multiple players may be inclusive or exact.
export function matchesParticipantSelection(participants,selected,mode="common"){
 const actual=new Set(participants),required=new Set(selected);
 return !required.size||([...required].every(id=>actual.has(id))&&(mode!=="exact"||required.size===1||actual.size===required.size));
}
export function fastestStatusRise(rows=[]){return rows.filter(r=>Number(r.movement)>0).sort((a,b)=>b.movement-a.movement||b.indexChange-a.indexChange)[0]??null;}

// A plain "第N场" always means the global archive number. Use S3第N场
// for a season round, and leave partial venue/date/keyword matches intact.
export function matchesArchiveQuery(match, query, archive, typeLabel) {
  const text=String(query??"").trim().toLowerCase();
  if(!text)return true;
  const compact=text.replace(/\s+/g,"");
  const scoped=/^(s\d+)[·/-]?第?(\d+)场$/.exec(compact);
  if(scoped)return match.season.toLowerCase()===scoped[1]&&Number(match.round)===Number(scoped[2]);
  const ordinal=/^(?:moap|第)?(\d+)场?$/.exec(compact);
  if(ordinal && (!/^\d{4,}$/.test(compact)||compact.startsWith("0")))
    return Number(match.matchId.replace(/^MOAP/i,""))===Number(ordinal[1]);
  const extra=archive?`逐局 逐手 胡牌 ${archive.hands.length}局 ${archive.hands.length}手`:"";
  return `${match.matchId} ${match.date} ${match.venue} ${match.season} ${match.round} ${match.matchType} ${typeLabel} ${extra}`.toLowerCase().includes(text);
}
