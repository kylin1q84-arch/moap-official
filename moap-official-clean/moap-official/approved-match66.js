// User approved corrected match 66 after independent replay of 30 hands.
import { HAND_ARCHIVES } from "./match-hand-archive.js";
import { calculateHandSettlement } from "./hand-settlement.js";
export const APPROVED_MATCH66_SCORES=Object.freeze({P001:37,P002:-25,P003:1,P004:-13,P005:0});
export function approvedMatch66(){
 const archive=HAND_ARCHIVES.MOAP0066, calc=calculateHandSettlement(archive);
 if(!calc.complete||!calc.conservation||!Object.entries(APPROVED_MATCH66_SCORES).every(([id,v])=>calc.totals[id]===v))throw Error("Match 66 approved ledger mismatch");
 return {scores:APPROVED_MATCH66_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
// Apply after official ID normalization, before ANY derived stats.
// Guard with the original or approved exact five-player score signature;
// do not accidentally apply to a differently numbered source game.
export function applyApprovedMatch66(db){
 const m=db.matches.find(r=>r.id==="MOAP0066");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch66(),old=HAND_ARCHIVES.MOAP0066.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id);
 const matchesScores=target=>rows.length===5&&Object.keys(target).every(id=>rows.filter(r=>r.player_id===id&&!r.is_absent&&r.score!=null&&Number(r.score)===target[id]).length===1);
 if(!matchesScores(old)&&!matchesScores(approved.scores))return db;
 const previous=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...previous.get(r.fromPlayerId+"|"+r.toPlayerId),id:previous.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P001"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}

// Match 67: approved 2026-12-08 after independent 37-hand replay.
// Keep database source rows intact; correct the normalized runtime view only.
export const APPROVED_MATCH67_SCORES=Object.freeze({P001:13,P003:-11,P004:65,P005:-67});
export function approvedMatch67(){
 const archive=HAND_ARCHIVES.MOAP0067,calc=calculateHandSettlement(archive);
 if(!calc.complete||!calc.conservation||calc.directions.totalEat!==372||!Object.entries(APPROVED_MATCH67_SCORES).every(([id,v])=>calc.totals[id]===v))throw Error("Match 67 approved ledger mismatch");
 return {scores:APPROVED_MATCH67_SCORES,netDirections:calc.ids.flatMap(from=>calc.ids.filter(to=>to!==from).map(to=>({fromPlayerId:from,toPlayerId:to,points:calc.directions.net.get(from+"|"+to),eatPoints:calc.directions.eat.get(from+"|"+to),eatenPoints:calc.directions.eat.get(to+"|"+from)})))};
}
export function approvedHandMatch(id){return id==="MOAP0066"?approvedMatch66():id==="MOAP0067"?approvedMatch67():null;}
export function applyApprovedMatch67(db){
 const m=db.matches.find(r=>r.id==="MOAP0067");
 if(!m||m.status!=="official"||m.isSplitSession)return db;
 const approved=approvedMatch67(),old=HAND_ARCHIVES.MOAP0067.officialScores;
 const rows=db.results.filter(r=>r.match_id===m.id), active=rows.filter(r=>!r.is_absent);
 const same=target=>active.length===4&&Object.entries(target).every(([id,v])=>active.filter(r=>r.player_id===id&&r.score!=null&&String(r.score).trim()!==""&&Number(r.score)===v).length===1)&&rows.every(r=>!r.is_absent||r.player_id==="P002")&&rows.length<=5;
 if(!same(old)&&!same(approved.scores))return db;
 const prev=new Map((db.matchups||[]).filter(r=>r.match_id===m.id).map(r=>[r.from_player_id+"|"+r.to_player_id,r]));
 const corrected=approved.netDirections.map(r=>({...prev.get(r.fromPlayerId+"|"+r.toPlayerId),id:prev.get(r.fromPlayerId+"|"+r.toPlayerId)?.id||m.id+":approved:"+r.fromPlayerId+":"+r.toPlayerId,match_id:m.id,from_player_id:r.fromPlayerId,to_player_id:r.toPlayerId,points:r.points,eat_points:r.eatPoints,eaten_points:r.eatenPoints}));
 return {...db,matches:db.matches.map(row=>row.id===m.id?{...row,approvedHandSettlement:true}:row),results:db.results.map(row=>row.match_id===m.id&&Object.hasOwn(approved.scores,row.player_id)?{...row,score:approved.scores[row.player_id],is_mvp:row.player_id==="P004"}:row),matchups:[...(db.matchups||[]).filter(r=>r.match_id!==m.id),...corrected]};
}
