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
