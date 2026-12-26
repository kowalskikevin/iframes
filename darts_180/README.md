# One Hundred and Eiiiiightyyyy! (frame opened from Board)

A forecasting game. Every month a player throws three darts: Revenue, Costs, Cash.
Every quarter is a leg of 501, and the last dart is a double.
**All players, figures and betting sites are fictitious.**

| Page | What it is |
|---|---|
| `app/2.0.0/index.html` | The page used in Board. The pictures of the hall were drawn beforehand, so it stays smooth on a PC without a graphics card. The board, the darts and the points are drawn from the figures Board sends. |
| `app/2.0.0/live.html` | The same evening drawn live in 3D. It needs a graphics card. |
| `app/1.0.0/index.html` | First edition. |

A Board Web Viewer builds the address from the Cubes:

| Parameter | Content |
|---|---|
| `m` | month, for example `Dec.26` |
| `p` | player |
| `fr`, `fc`, `fh` | forecast of Revenue, Costs, Cash |
| `ar`, `ac`, `ah` | actual of Revenue, Costs, Cash |
| `left` | optional: what is left of 501 before this month |

The first time a player is chosen, he or she walks on. Then the forecast goes through the Cubes and becomes three darts.
Without parameters the page plays December 2026 of the fictitious season.

## Points

| Forecast / actual | Treble 20 | Treble 19 | Double 12 |
|---|---|---|---|
| below 0.80 | 0 | 0 | 0 |
| 0.80 to 0.95 | 5 | 3 | 9 |
| 0.95 to 0.99 | 20 | 19 | 12 |
| 0.99 to 1.01 | 60 | 57 | 24 |
| 1.01 to 1.05 | 20 | 19 | 12 |
| 1.05 to 1.20 | 1 | 7 | 5 |
| 1.20 and above | 0 | 0 | 0 |

The double only counts when the books tie: revenue minus costs minus cash is within 0.5% of revenue. Otherwise it scores 12.

## Sources and licences

- Board and throwing line sizes: World Darts Federation, Playing and Tournament Rules, 20th revised edition, 28 February 2018, rules 4.01, 6.01 and 6.02.
- Body shapes: base meshes of the MakeHuman project (https://github.com/makehumancommunity), released under CC0 1.0. Clothes, faces, hair, movements, hall and crowd were made for this project.
- three.js (MIT), Anton and Mulish fonts (SIL Open Font License 1.1).
- Music, crowd and sounds were composed for this project. Voices were synthesised with Kokoro (Apache 2.0); they imitate nobody.
