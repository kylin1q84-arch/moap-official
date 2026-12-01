# MOAP GOAT — Model Specification

## Status
Approved for production integration on 2026-12-01. OVR and Supabase source data are unchanged.

## Confirmed official honor weights
- H001 season champion: 1.0
- H003 annual MVP: 1.0
- H002 peak tournament champion: 0.5
- H004 monthly best player: 0.1 per officially confirmed calendar month
- H004 requires `OFFICIAL_AWARDED`, valid `YYYY-MM` scope, and is deduplicated per month.
- Honor score = `min(20, 4 × weighted honor value)`.

## Five dimensions (100 points)
1. Match performance — 35
   - Average within-match finish percentile: 15. Each game is normalized to its actual active roster size. Tied ranks use average rank.
   - Relative single-game score: 10. Per-match z-score is mapped by `clamp(50 + 25z, 0, 100)`, then averaged.
   - Non-negative rate: 10. A score of zero is counted as non-negative.
2. MVP impact — 15
   - Opportunity-adjusted MVP conversion: 10. Expected MVP count is the sum of `1 / active participants` for games played. Raw completion is `clamp(actual MVP / (2 × expected MVP), 0, 1)`; the calibrated share is multiplied by 10.
   - MVP star quality: 5. Average star level (1–5) divided by 5, then apply the calibrated share and multiply by 5; zero if no MVP wins. Star thresholds reuse MOAP's official 1–5 star rules.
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

## Fixed scoring calibration (2026-12-01)
The three performance metrics and two MVP metrics use the same piecewise linear curve on their raw completion fraction: 0 → 0, 0.50 → 0.75, 0.75 → 0.95, 1 → 1. Interpolate between anchors, clamp to [0,1], and multiply by the metric's maximum points. This is a policy choice, not a statistical percentile or forced target rank. Honors use 4 points per weighted honor unit, capped at 20 (5 weighted units). Records and stability are unchanged. Score categories: 95 historical legend; 90–94.9 dominant; 85–89.9 superstar; 80–84.9 elite; 70–79.9 all-star; 60–69.9 excellent; 50–59.9 regular; below 50 ordinary. Fewer than 20 games remain provisional.

## Model calibration notes
The relative-score mapping, MVP opportunity multiplier, neutral handling for insufficient longitudinal/format samples, and S/A/B record values are model choices retained as approved model calibration choices; future changes require explicit review.

## Historical backtest data reconciliation

The reproducible script `scripts/goat-v3-backtest.mjs` reconstructs canonical official matches by normalizing the certified 65-row source snapshot (64 canonical matches after the S2 split-session merge) and appending confirmed monthly archive evidence through 2026-11-23. It checks all 18 archived months against the exact H004 evidence string before calculating. This is a repository-evidence reconstruction, not a direct live Supabase query. It does not write to the database or production runtime.
