# Board Framy, multiframe_02 (frame opened from Board)

Active versions: `app/0.27.0-v3/` (reference) and `app/0.28.0-xmas/` (Christmas theme, add `theme=xmas`). See the README at the root for the exchange with Board.

One web frame, 42 screens, opened from Board Web Viewers. **All data is fictitious**: it has no link with the results, sites or organisation of any company.

URL: `https://kowalskikevin.github.io/iframes/multiframe_02/app/0.27.0-v3/index.html?host=board&lang=en&views=pnl,balance,costs&month=Nov.26`

| Parameter | Values |
|---|---|
| `host=board` | hides the menu, the filters and the calendar: the Board capsule holds them |
| `group` | `home`, `geo`, `fin`, `ops`, `ana`, `plan`, `fleet`, `esg`: section opened by the Board screen |
| `screen` | first view of the section (optional) |
| `continent`, `country`, `sector`, `site`, `formats` | one or several members, code or description, comma separated; `All` = no filter |
| `month` | `202611` or the Board description `Nov.26` |
| `version`, `compare` | scenario code or description |
| `family`, `subfamily`, `brand` | one member |
| `bare=1`, `bg=142245` | 3D scene only, on the given background colour |

Beyond ten members Board sends a ratio (`12/76`). The frame accepts it when it equals a complete higher level, otherwise it shows a warning.

## Third-party components
Apache ECharts 6.1.0 and @echarts-x series (Apache 2.0), d3 (ISC), three.js r128 (MIT), fflate 0.8.4 (MIT), Lucide 0.460.0 (ISC), world-atlas (ISC), Natural Earth (public domain), Our World in Data (CC BY 4.0), searoute-js 0.1.0 (MIT, derived from Eurostat SeaRoute, EUPL 1.2).
