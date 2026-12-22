import { buildGoatV3System } from "./goat-engine-v3.js?v=calibrated-20261201";
import { calculateHonorSystem } from "./analytics-engine.js?v=season-race-1";
import { buildRecordCenter } from "./records-engine.js?v=season-race-2";
import { normalizeOfficialMatchArchive } from "./official-match-normalization.js";
import { normalizeSeasonStatuses, settleSeasonHonors } from "./season-status.js";

export function normalizeGoatSnapshot(matches) {
  // The certified baseline predates the canonical split-session archive.
  if (matches.every(match => Array.isArray(match.sourceMatchIds))) return matches;
  const normalized = normalizeOfficialMatchArchive({
    matches: matches.map(m=>({id:m.matchId,season_id:m.season,round:m.round,match_date:m.date,match_type:m.matchType,venue:m.venue,status:"official"})),
    results: matches.flatMap(m=>m.results.map(r=>({match_id:m.matchId,player_id:r.playerId,score:r.score,is_absent:r.isAbsent,is_mvp:r.isMvp}))),
    matchups:[]
  });
  if (normalized.issues.length) throw new Error("GOAT snapshot normalization: "+normalized.issues.join("; "));
  return normalized.db.matches.map(m=>({
    matchId:m.id,date:m.match_date,season:m.season_id,round:m.round,matchType:m.match_type,venue:m.venue,
    sourceMatchIds:m.sourceMatchIds,isSplitSession:!!m.isSplitSession,status:"official",
    results:normalized.db.results.filter(r=>r.match_id===m.id).map(r=>({playerId:r.player_id,score:r.score,isAbsent:r.is_absent,isMvp:r.is_mvp}))
  }));
}

export function buildProductionGoat(players,matches,_honors={},_recordCenter={},previousRows=[],seasons=[],fullArchive=matches) {
  // GOAT uses only canonical official games; other website metrics remain unchanged.
  const official=matches.filter(m=>m.status==="official"||m.status==null);
  const core=calculateHonorSystem(players,official);
  const statuses=normalizeSeasonStatuses(seasons,official,{baseline:true});
  const archive=fullArchive.filter(m=>m.status==="official"||m.status==null);
  const combined=settleSeasonHonors(core,statuses,official,archive).honors;
  const system=buildGoatV3System(players,official,combined,buildRecordCenter(players,official));
  const previousBy=new Map(previousRows.map(r=>[r.playerId,r]));
  return {...system,rows:system.rows.map(row=>{
    const previous=previousBy.get(row.playerId);
    const indexChange=previous?Number((row.goatIndex-previous.goatIndex).toFixed(1)):0;
    const movement=previous?.rank!=null&&row.rank!=null?previous.rank-row.rank:0;
    const h=row.honorRaw;
    const label=row.rank==null?"样本不足 · 暂定指数":row.tier;
    const summary=row.player+" · "+label+(row.rank==null?"":" · 历史排名 #"+row.rank)+"，GOAT 指数 "+row.goatIndex.toFixed(1)+"。有效参赛 "+row.games+" 场，荣誉加权值 "+h.weightedValue.toFixed(1)+"，采用五维固定标准评分。";
    return {...row,indexChange,movement,previousIndex:previous?.goatIndex??row.goatIndex,previousRank:previous?.rank??row.rank,previousBreakdown:previous?.breakdown??null,
      evaluation:{label,summary},winner:row.rank===1?"CURRENT GOAT":""};
  })};
}
