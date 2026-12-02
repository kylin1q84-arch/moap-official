// S3 is the 2026 season. Its July snapshot cutoff was not its closing date.
export const S3_END_NOT_BEFORE="2026-12-31";
export function beijingDate(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const values=Object.fromEntries(parts.map(p=>[p.type,p.value]));
 return values.year+"-"+values.month+"-"+values.day;
}
export function normalizeSeasonStatuses(declared=[],matches=[],{today=beijingDate(),baseline=false}={}){
 const byId=new Map(declared.filter(s=>s?.id).map(s=>[s.id,s]));
 const ids=[...new Set([...byId.keys(),...matches.map(m=>m.season).filter(Boolean)])].sort((a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true}));
 return ids.map(id=>{
   const raw=byId.get(id),sourceStatus=raw?.status??null,sourceEndDate=raw?.end_date??raw?.endDate??null;
   let status=sourceStatus||(baseline&&["S1","S2"].includes(id)?"closed":"unknown");
   let statusNote="";
   if(id==="S3"){
     // No end-of-season settlement before the entire December has elapsed.
     // After that, require a non-stale declared closing record; never infer closure from the last game.
     const confirmedClosed=sourceStatus==="closed"&&typeof sourceEndDate==="string"&&sourceEndDate>=S3_END_NOT_BEFORE&&today>sourceEndDate;
     status=confirmedClosed?"closed":"active";
     if(!confirmedClosed)statusNote=today<=S3_END_NOT_BEFORE?"2026年12月尚未结束，赛季荣誉为实时暂列；最早在12月31日结束后确认结算。":"等待正式赛季结算确认，当前仍按进行中展示。";
   }
   return {...raw,id,name:raw?.name||id,status,sourceStatus,sourceEndDate,endDate:id==="S3"&&(!sourceEndDate||sourceEndDate<S3_END_NOT_BEFORE)?S3_END_NOT_BEFORE:sourceEndDate,statusNote};
 });
}
