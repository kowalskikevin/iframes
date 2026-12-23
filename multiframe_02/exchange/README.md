# Exchange folder between the frame and Board

Branch `board-exchange` only. Fictitious demonstration data.

| File | Written by | Read by |
|---|---|---|
| `inbox/<entry>.json` | the frame (data entry) | the GitHub Actions relay |
| `pending.json` | the relay, one entry at a time | the Board procedure `PLN - LOAD - Frame Entry` (REST API call, GET) |
| `status.json` | the relay | the frame (result of the last entries) |
| `live.json` | the relay, from the Board API query | the frame (button "Refresh from Board") |
