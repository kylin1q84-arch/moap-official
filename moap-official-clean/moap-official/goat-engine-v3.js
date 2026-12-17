const EPS = 1e-9;
const clamp = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
const num = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const mean = values => values.length ? values.reduce((a,b)=>a+num(b),0)/values.length : 0;
const stddev = values => values.length ? Math.sqrt(mean(values.map(value => (num(value)-mean(values))**2))) : 0;
const seasonNumber = value => Number(String(value || "").replace(/\D/g, "")) || 0;
const VALID_HONOR_IDS = new Set(["H001","H002","H003","H004"]);
const NEGATIVE_RECORD_IDS = new Set(["HIST_SINGLE_LOW","HIST_MVP_LOW","HIST_SOLO_LOW","HIST_NEG_STREAK","HIST_NEG_STAGE_POINTS"]);
const S_TIER_IDS = new Set(["HIST_SINGLE_HIGH","HIST_MVP_STREAK","HIST_MVP_STAGE_POINTS"]);
const A_TIER_IDS = new Set(["HIST_MVP_HIGH","HIST_SOLO_HIGH","HIST_MAX_LEAD","HIST_POS_STREAK","HIST_POS_STAGE_POINTS","HIST_SOLO_STREAK","HIST_SOLO_STAGE_POINTS","HIST_BIG_STAGE_STREAK","HIST_BIG_STAGE_POINTS","HIST_PARTICIPATION_STREAK"]);
const STAR_LEVEL = score => num(score)>=100?5:num(score)>=80?4:num(score)>=65?3:num(score)>=50?2:1;
const validScore = result => result && !result.isAbsent && result.score != null && Number.isFinite(Number(result.score));
const eligibleMatch = match => !match.status || match.status === "official";
const resultFor = (match, playerId) => (match.results || []).find(result => result.playerId === playerId);
const sortedMatches = matches => [...(matches || [])].filter(eligibleMatch).sort((a,b)=>String(a.date).localeCompare(String(b.date))||num(a.round)-num(b.round)||String(a.matchId).localeCompare(String(b.matchId)));

// Fixed benchmark curve; never scaled against other players.
export function calibratedShare(value) {
  const x=clamp(value,0,1);
  if(x<=0.5)return 1.5*x;
  if(x<=0.75)return 0.75+0.8*(x-0.5);
  return 0.95+0.2*(x-0.75);
}
export function goatTier(score) {
  if(score>=95)return "历史传奇";
  if(score>=90)return "历史统治级";
  if(score>=85)return "历史巨星";
  if(score>=80)return "历史顶级牌手";
  if(score>=70)return "全明星级牌手";
  if(score>=60)return "优秀牌手";
  if(score>=50)return "主力牌手";
  return "普通牌手";
}
export const GOAT_V3_POLICY = Object.freeze({
  version: "3.0.0",
  rankMinimumGames: 20,
  validSeasonMinimumGames: 5,
  formatMinimumGames: 5,
  performance: Object.freeze({ finishPercentile: 15, relativeScore: 10, nonNegativeRate: 10 }),
  mvp: Object.freeze({ opportunityAdjusted: 10, starQuality: 5, expectedMultiplier: 5 }),
  honors: Object.freeze({ H001: 1, H003: 1, H002: 0.5, H004: 0.1, scorePerWeightedValue: 4, max: 20 }),
  records: Object.freeze({ S: 3, A: 2, B: 1, max: 10 }),
  stability: Object.freeze({ validSeasons: 5, attendance: 5, crossSeason: 5, formatAdaptability: 5, noEvidenceNeutral: 2.5 })
});

function finishPercentiles(match) {
  const rows = (match.results || []).filter(validScore);
  const n = rows.length;
  if (n <= 1) return new Map(rows.map(row => [row.playerId, 0.5]));
  const scores = rows.map(row => num(row.score));
  return new Map(rows.map(row => {
    const score = num(row.score);
    const better = scores.filter(value => value > score + EPS).length;
    const tied = scores.filter(value => Math.abs(value-score) <= EPS).length;
    const averageRank = better + (tied + 1) / 2;
    return [row.playerId, clamp((n - averageRank) / (n - 1), 0, 1)];
  }));
}

function relativeScorePercentiles(match) {
  const rows = (match.results || []).filter(validScore);
  const scores = rows.map(row => num(row.score));
  const average = mean(scores);
  const deviation = stddev(scores);
  return new Map(rows.map(row => {
    const z = deviation > EPS ? (num(row.score) - average) / deviation : 0;
    return [row.playerId, clamp(50 + 25*z, 0, 100) / 100];
  }));
}

function playerMatchRows(player, matches) {
  const output = [];
  for (const match of matches) {
    const result = resultFor(match, player.playerId);
    if (!result) continue;
    const played = validScore(result);
    const participants = (match.results || []).filter(validScore).length;
    output.push({
      match, result, played, score: played ? num(result.score) : null,
      isMvp: !!(played && result.isMvp), participants,
      finishPct: played ? finishPercentiles(match).get(player.playerId) ?? 0.5 : null,
      relativePct: played ? relativeScorePercentiles(match).get(player.playerId) ?? 0.5 : null
    });
  }
  return output;
}

function honorMetrics(player, honors) {
  const seen = new Set();
  const counts = { H001:0, H002:0, H003:0, H004:0 };
  for (const award of honors?.[player.playerId] || []) {
    const id = award?.honorId;
    if (!VALID_HONOR_IDS.has(id)) continue;
    const scope = String(award.scope || "").trim();
    if (!scope) continue;
    if (id === "H004" && (award.status !== "OFFICIAL_AWARDED" || !/^\d{4}-\d{2}$/.test(scope))) continue;
    const key = id + "|" + scope;
    if (seen.has(key)) continue;
    seen.add(key);
    counts[id] += 1;
  }
  const weightedValue = counts.H001*GOAT_V3_POLICY.honors.H001
    + counts.H003*GOAT_V3_POLICY.honors.H003
    + counts.H002*GOAT_V3_POLICY.honors.H002
    + counts.H004*GOAT_V3_POLICY.honors.H004;
  return {
    ...counts,
    officialHonorCount: Object.values(counts).reduce((a,b)=>a+b,0),
    weightedValue,
    score: Math.min(GOAT_V3_POLICY.honors.max, weightedValue*GOAT_V3_POLICY.honors.scorePerWeightedValue)
  };
}

function recordMetrics(player, recordCenter) {
  const sections = recordCenter?.views?.all?.all || {};
  const seen = new Set();
  const counts = { S:0, A:0, B:0 };
  const records = [];
  for (const section of ["single","continuous"]) {
    for (const record of sections[section] || []) {
      if (!record || record.goatEligible===false || record.value == null || !record.holders?.some(holder => holder.playerId === player.playerId)) continue;
      if (NEGATIVE_RECORD_IDS.has(record.id) || seen.has(record.id)) continue;
      seen.add(record.id);
      const tier = S_TIER_IDS.has(record.id) ? "S" : A_TIER_IDS.has(record.id) ? "A" : "B";
      counts[tier] += 1;
      records.push({ id:record.id, name:record.name, section, tier, value:record.displayValue });
    }
  }
  const weighted = counts.S*GOAT_V3_POLICY.records.S + counts.A*GOAT_V3_POLICY.records.A + counts.B*GOAT_V3_POLICY.records.B;
  return { ...counts, recordCount:seen.size, weighted, score:Math.min(GOAT_V3_POLICY.records.max,weighted), records };
}

function playerMetrics(player, matches, honors, recordCenter) {
  const rows = playerMatchRows(player, matches);
  const played = rows.filter(row => row.played);
  const games = played.length;
  const finishValues = played.map(row => row.finishPct);
  const relativeValues = played.map(row => row.relativePct);
  const nonNegativeRate = games ? played.filter(row => row.score >= 0).length / games : 0;
  const finishAverage = mean(finishValues);
  const relativeAverage = mean(relativeValues);
  const performance = {
    finishPercentile: finishAverage,
    relativeScorePercentile: relativeAverage,
    nonNegativeRate,
    finishScore: calibratedShare(finishAverage) * GOAT_V3_POLICY.performance.finishPercentile,
    relativeScore: calibratedShare(relativeAverage) * GOAT_V3_POLICY.performance.relativeScore,
    nonNegativeScore: calibratedShare(nonNegativeRate) * GOAT_V3_POLICY.performance.nonNegativeRate
  };
  performance.score = performance.finishScore + performance.relativeScore + performance.nonNegativeScore;

  const actualMvps = played.filter(row => row.isMvp).length;
  const expectedMvps = played.reduce((total,row)=>total+(row.participants>0?1/row.participants:0),0);
  const mvpRatio = expectedMvps > EPS ? actualMvps/expectedMvps : 0;
  const mvpStars = played.filter(row=>row.isMvp).map(row=>STAR_LEVEL(row.score));
  const averageMvpStar = mean(mvpStars);
  const mvp = {
    actualMvps, expectedMvps, opportunityRatio:mvpRatio, averageStar:averageMvpStar,
    opportunityScore:calibratedShare(mvpRatio*GOAT_V3_POLICY.mvp.expectedMultiplier/GOAT_V3_POLICY.mvp.opportunityAdjusted)*GOAT_V3_POLICY.mvp.opportunityAdjusted,
    starQualityScore:calibratedShare(averageMvpStar/GOAT_V3_POLICY.mvp.starQuality)*GOAT_V3_POLICY.mvp.starQuality
  };
  mvp.score = mvp.opportunityScore + mvp.starQualityScore;

  const honorsRaw = honorMetrics(player,honors);
  const recordsRaw = recordMetrics(player,recordCenter);

  const seasons = [...new Set(matches.map(match=>match.season).filter(Boolean))]
    .filter(season=>seasonNumber(season)>=seasonNumber(player.joinSeason))
    .sort((a,b)=>seasonNumber(a)-seasonNumber(b));
  const seasonRows = seasons.map(season=>{
    const entries = played.filter(row=>row.match.season===season);
    return { season, games:entries.length, finishPercentile:mean(entries.map(row=>row.finishPct)) };
  });
  const validSeasons = seasonRows.filter(row=>row.games>=GOAT_V3_POLICY.validSeasonMinimumGames);
  const seasonCountScore = Math.min(GOAT_V3_POLICY.stability.validSeasons,validSeasons.length);
  const scheduled = rows.length;
  const attendanceRate = scheduled ? games/scheduled : 0;
  const attendanceScore = attendanceRate*GOAT_V3_POLICY.stability.attendance;
  const crossSeasonScore = validSeasons.length>=2
    ? (1-clamp(stddev(validSeasons.map(row=>row.finishPercentile))/0.5,0,1))*GOAT_V3_POLICY.stability.crossSeason
    : (validSeasons.length===1 ? GOAT_V3_POLICY.stability.noEvidenceNeutral : 0);
  const fourRows = played.filter(row=>row.match.matchType==="四人局");
  const fiveRows = played.filter(row=>row.match.matchType==="五人局");
  const fourFinish = mean(fourRows.map(row=>row.finishPct));
  const fiveFinish = mean(fiveRows.map(row=>row.finishPct));
  const formatScore = fourRows.length>=GOAT_V3_POLICY.formatMinimumGames && fiveRows.length>=GOAT_V3_POLICY.formatMinimumGames
    ? (1-Math.abs(fourFinish-fiveFinish))*GOAT_V3_POLICY.stability.formatAdaptability
    : GOAT_V3_POLICY.stability.noEvidenceNeutral;
  const stability = {
    validSeasons:validSeasons.length, seasonCountScore, scheduledGames:scheduled,
    gamesPlayed:games, attendanceRate, attendanceScore,
    seasonFinishPercentiles:validSeasons.map(row=>({...row})),
    crossSeasonScore,
    fourGames:fourRows.length, fiveGames:fiveRows.length,
    fourFinishPercentile:fourFinish, fiveFinishPercentile:fiveFinish,
    formatAdaptabilityScore:formatScore
  };
  stability.score = seasonCountScore+attendanceScore+crossSeasonScore+formatScore;

  const breakdown = {
    performance:{label:"对局竞技表现",score:Number(performance.score.toFixed(2)),max:35,details:{
      average名次百分位:Number((performance.finishScore).toFixed(2)),
      单场相对得分:Number(performance.relativeScore.toFixed(2)),
      正分率:Number(performance.nonNegativeScore.toFixed(2))
    }},
    mvp:{label:"MVP个人影响力",score:Number(mvp.score.toFixed(2)),max:15,details:{
      机会调整MVP:Number(mvp.opportunityScore.toFixed(2)),
      MVP星级质量:Number(mvp.starQualityScore.toFixed(2))
    }},
    honors:{label:"官方荣誉",score:Number(honorsRaw.score.toFixed(2)),max:20,details:{
      H001:honorsRaw.H001,H003:honorsRaw.H003,H002:honorsRaw.H002,H004:honorsRaw.H004,
      加权荣誉值:Number(honorsRaw.weightedValue.toFixed(2))
    }},
    records:{label:"官方历史纪录",score:Number(recordsRaw.score.toFixed(2)),max:10,details:{
      S级:recordsRaw.S,A级:recordsRaw.A,B级:recordsRaw.B,加权纪录值:recordsRaw.weighted
    }},
    stability:{label:"生涯稳定性",score:Number(stability.score.toFixed(2)),max:20,details:{
      有效赛季:stability.seasonCountScore,出勤率:Number(stability.attendanceScore.toFixed(2)),
      跨赛季稳定性:Number(stability.crossSeasonScore.toFixed(2)),赛制适应:Number(stability.formatAdaptabilityScore.toFixed(2))
    }}
  };
  const goatIndex = Object.values(breakdown).reduce((total,item)=>total+item.score,0);
  return {
    playerId:player.playerId, player:player.name, games, scheduledGames:scheduled,
    isRankEligible:games>=GOAT_V3_POLICY.rankMinimumGames,
    rankStatus:games>=GOAT_V3_POLICY.rankMinimumGames?"正式排名":"暂定指数",
    goatIndex:Number(goatIndex.toFixed(1)), rawGoatIndex:goatIndex,
    tier:games>=GOAT_V3_POLICY.rankMinimumGames?goatTier(Number(goatIndex.toFixed(1))):"暂定指数",
    breakdown, performanceRaw:performance, mvpRaw:mvp, honorRaw:honorsRaw,
    recordRaw:recordsRaw, stabilityRaw:stability
  };
}

export function buildGoatV3System(players,matches,honors={},recordCenter={}) {
  const ordered = sortedMatches(matches);
  const rows = (players||[]).map(player=>playerMetrics(player,ordered,honors,recordCenter));
  const eligible = rows.filter(row=>row.isRankEligible).sort((a,b)=>
    b.rawGoatIndex-a.rawGoatIndex ||
    b.breakdown.performance.score-a.breakdown.performance.score ||
    b.breakdown.mvp.score-a.breakdown.mvp.score ||
    b.breakdown.honors.score-a.breakdown.honors.score ||
    String(a.playerId).localeCompare(String(b.playerId))
  );
  let rank=0,previous=null;
  const ranked = eligible.map((row,index)=>{
    if(previous==null||Math.abs(row.rawGoatIndex-previous)>EPS)rank=index+1;
    previous=row.rawGoatIndex;
    return {...row,rank};
  });
  const rankBy = new Map(ranked.map(row=>[row.playerId,row]));
  const finalRows = rows.map(row=>rankBy.get(row.playerId)||{...row,rank:null})
    .sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity)||b.rawGoatIndex-a.rawGoatIndex||String(a.playerId).localeCompare(String(b.playerId)));
  return {
    rows:finalRows,
    methodology:"GOAT：对局竞技表现35分（平均名次百分位15、单场相对得分10、正分率10（0分计入正分））；MVP个人影响力15分（按每场实际参赛人数调整的MVP机会转化率10、MVP星级质量5）；官方荣誉20分（H001赛季总冠军1.0、H003 MOAP赛季MVP1.0、H002巅峰赛冠军0.5、H004正式月最佳0.1；每个自然月最多计一次，得分=min(20,加权值×4)）；官方历史纪录10分（S/A/B分别3/2/1，封顶10，负向纪录不计）；生涯稳定性20分（有效赛季每季1分、最多5；出勤率5；跨赛季稳定性5；四人/五人场适应5）。正式GOAT排名要求至少20场有效正式比赛；样本不足显示暂定指数。竞技和MVP采用固定分段曲线：原始完成率0%/50%/75%/100%对应得分率0%/75%/95%/100%，中间线性插值；MVP机会以实际次数达到理论次数2倍为原始100%，星级以5星为原始100%。纪录和稳定性不变。不进行牌手间Min-Max标准化。",
    policy:GOAT_V3_POLICY
  };
}
