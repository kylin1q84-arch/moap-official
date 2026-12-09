export const PEAK_MATCH_RULES = Object.freeze([{season:"S1",round:5,format:"split_long"}]);

export function matchFormatKey(match) {
  if (match?.isSplitSession) return "split_long";
  return PEAK_MATCH_RULES.find(rule => rule.season === match?.season && rule.round === Number(match?.round))?.format || "regular";
}
export function isPeakMatch(match) { return matchFormatKey(match) === "split_long"; }
export function matchFormatLabel(match) { return isPeakMatch(match) ? "巅峰赛" : "常规场"; }
export function filterMatchesByFormat(matches=[],format="all") {
  return format==="all" ? matches : matches.filter(match=>matchFormatKey(match)===format);
}

// Display only. Persisted match_type values remain compatible with the original database.
export function matchTypeLabel(type){return type==="四人局"?"四人场":type==="五人局"?"五人轮换场":String(type??"—");}
