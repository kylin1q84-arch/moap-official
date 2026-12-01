# MOAP GOAT V3.0 — Model Specification

## Status
Approved for production integration on 2026-12-01. The V2 engine remains available for historical comparison. OVR and Supabase source data are unchanged.

## Confirmed official honor weights
- H001 season champion: 1.0
- H003 annual MVP: 1.0
- H002 peak tournament champion: 0.5
- H004 monthly best player: 0.1 per officially confirmed calendar month
- H004 requires `OFFICIAL_AWARDED`, valid `YYYY-MM` scope, and is deduplicated per month.
- Honor score = `min(20, 2 × weighted honor value)`.

## Five dimensions (100 points)
1. Match performance — 35
   - Average within-match finish percentile: 15. Each game is normalized to its actual active roster size. Tied ranks use average rank.
   - Relative single-game score: 10. Per-match z-score is mapped by `clamp(50 + 25z, 0, 100)`, then averaged.
   - Non-negative rate: 10. A score of zero is counted as non-negative.
2. MVP impact — 15
   - Opportunity-adjusted MVP conversion: 10. Expected MVP count is the sum of `1 / active participants` for games played. Score is `clamp(5 × actual MVP / expected MVP, 0, 10)`.
   - MVP star quality: 5. Average star level (1–5) across the player's MVP wins; zero if no MVP wins. Star thresholds reuse MOAP's official 1–5 star rules.
3. Official honors — 20
   - H001 1.0, H003 1.0, H002 0.5, H004 0.1; score capped at 20 as above.
4. Official historical records — 10
   - S/A/B records score 3/2/1, capped at 10. Existing negative-record IDs are excluded. A record shared by multiple holders credits each holder; duplicate IDs are counted once.
5. Career stability — 20
   - Effective seasons: 1 point per season with at least 5 played official games, capped at 5.
   - Attendance: played / scheduled result rows after join season × 5.
   - Cross-season stability: standard deviation of season-average finish percentiles for seasons with at least 5 games; score = `5 × (1 - clamp(stddev / 0.5, 0, 1))`. If exactly one valid season, use neutral 2.5; if none, 0.
   - Format adaptability: if at least 5 four-player and 5 five-player games, score = `5 × (1 - abs(avg four-player finish percentile - avg five-player finish percentile))`. Otherwise use neutral 2.5.
   
## Ranking eligibility
At least 20 valid official games are required for a formal GOAT rank. Below 20 games, the player still receives a provisional index but no formal rank.

## Determinism and fairness
All component formulas use fixed absolute scales; no cohort Min-Max normalization. Adding or removing an unrelated player does not change another player's score. Four-player and five-player games use roster-size-adjusted finish percentiles and per-game standardized score.

## Explicit limitations for shadow review
The relative-score mapping, MVP opportunity multiplier, neutral handling for insufficient longitudinal/format samples, and S/A/B record values are model choices to be reviewed against the historical backtest before any production adoption.

## Historical shadow backtest data reconciliation

The reproducible script `scripts/goat-v3-backtest.mjs` reconstructs canonical official matches by normalizing the certified 65-row source snapshot (64 canonical matches after the S2 split-session merge) and appending confirmed monthly archive evidence through 2026-11-23. It checks all 18 archived months against the exact H004 evidence string before calculating. This is a repository-evidence reconstruction, not a direct live Supabase query. It does not write to the database or production runtime.
