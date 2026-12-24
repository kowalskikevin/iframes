# Board Framy: web frames opened from Board

Proof of concept of a Board France project. The frames are web pages opened in Board Web Viewers; Board drives them through their address, and data entries travel between the frame and Board in both directions.
**All data is fictitious**: no link with the results, sites or organisation of any company.

## What is active

| Folder | What it is | Used by |
|---|---|---|
| `multiframe_02/app/0.27.0-v3/` | reference frame | capsule *Board Framy - Multi-frame V3* |
| `multiframe_02/app/0.28.0-xmas/` | same frame and data with the Christmas theme, and the animated scenes (`scene.html`) | capsule *Board Framy - Christmas Edition* |
| `multiframe_02/data/` | data of both frames (`current.json` points to the published run) | both frames |
| branch `board-exchange`, `multiframe_02/exchange/` | entries, values and control totals exchanged with Board | frames, relay, Board |
| `.github/` | relay with Board, tests, workflows | GitHub Actions |

Older, kept for reference and no longer updated: `multiframe_02/app/0.27.0/`, `multiframe_01/`, `src/` (first Web Viewer test page).

## How an entry travels

1. The user types a change in the frame. The frame reads the last values published by Board, then writes `inbox/<entry>.json` with the value read and the new value.
2. The workflow **Board exchange** controls the file, writes `pending.json` and calls the Board public API to run `PLN - LOAD - Frame Entry`.
3. Board reads the file, refuses the whole entry when a value has changed since it was read, keeps the audit (who, when, before, after), then recalculates only the stores, months and versions of the entry.
4. The relay publishes `live.json` (values), `control.json` (totals by version and month) and `status.json` (audit) in one commit. The frame shows the values and compares its totals with those of Board.

An entry typed in the Board screen follows the same way back: Board sends the event `board_refresh`.

## Automatic runs

| Workflow | When | What it does |
|---|---|---|
| Board exchange | entry, change in Board, every day at 05:17 UTC | exchange with Board, at most 480 calls a day |
| Frame tests | every change of the frames or of the relay, every day at 05:47 UTC | 11 tests of the relay with a simulated Board, 15 groups of views opened in Chrome, totals compared with Board |

A failed run sends an e-mail to the owner of the repository.

## Secrets

`BOARD_CLIENT_ID` and `BOARD_CLIENT_SECRET` are stored in the secrets of the repository. No secret is in the code or in the published pages. The user types a personal GitHub token in the frame; it stays in the browser tab.

## Publish a new version of a frame

1. Upload the files to a new folder `multiframe_02/app/<version>/`.
2. Wait for the workflow **Frame tests**.
3. In Board, change the version in the block *Frame* of the Web Viewer layouts. The previous folder stays available to go back.
