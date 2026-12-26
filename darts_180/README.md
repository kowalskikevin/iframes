# One Hundred and Eiiiiightyyyy! (frame opened from Board)

A forecasting game. Three darts a month: Revenue, Costs, Cash. A forecast within 1% of actuals scores 60; all three score 180.
**All players and figures are fictitious.**

The frame is one HTML file, `app/1.0.0/index.html`. A Board Web Viewer builds its address from the Cubes:

| Parameter | Content |
|---|---|
| `m` | month, for example `Dec.26` |
| `p` | player |
| `fr`, `fc`, `fh` | forecast of Revenue, Costs, Cash |
| `ar`, `ac`, `ah` | actual of Revenue, Costs, Cash |
| `view=cubes` | opens on the dataflows |

Without parameters the page plays the demo story.

## Data

`data/` holds the fictitious 2026 season read by the Board data readers: `season_2026.csv` (actual and forecast by month, measure and player, k EUR), `crowd_2026.csv` (what happened in the venue each month) and `players.csv`.

Music, voices, crowd and 3D scene were made for this project. Third-party components: three.js (MIT), Anton and Mulish fonts (SIL OFL 1.1). Voices synthesised with Kokoro (Apache 2.0).
