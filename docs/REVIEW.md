# Local VFX review

The Polish dashboard pairs the original and revised recordings, accepts a vote or comment and shows progress from local workers. New Space Game effects and Combat scenes open in a single player. After the first changed Space Combat recording, **Porównaj** adds the original take alongside it at the same point in playback. Both views follow the same seek and speed controls. The original holds its final frame if the updated destruction sequence is longer. Only the current take plays sound. Each recording has its own GIF link.

## Fleet review

Run the Polish ship reviewer separately from the VFX recording dashboard. It renders all 23 ship models with the same mesh builders, materials, animated drives and rings as the game. A pinned top view stays in place while you change the ship on the right. Switch to a fixed bow, stern or side view to inspect moving parts under a stationary camera.

```powershell
$env:VFX_FLEET_REVIEW = Join-Path $HOME 'eteru-fleet-review'
$env:PORT = '8733'
npm run review:ships:photos
npm run review:ships
```

Open [the fleet](http://127.0.0.1:8733/#caldera), [Aureole](http://127.0.0.1:8733/#aureole), [progress](http://127.0.0.1:8733/#progress) or [team status](http://127.0.0.1:8733/#agents). The server binds to loopback. Keep the directory outside the web root and source control.

* The first run captures two WebP views for each model in `ships.json`. To retain a before view, copy that file to `before.json` before rebuilding the models. The first image of each matching key supplies the reference.
* Rerun the photo command and restart the server after changing geometry or a finish. Only reviews for changed image pairs expire. An old open page asks to reload and keeps its draft. The local server rejects votes for a stale revision.
* The two verdict buttons store an optional comment of up to 180 characters and select the next undecided hull. A visit alone leaves the ship unrated. Each thumbnail shows a visit count, a separate verdict and a marker for a draft or comment. The construction note describes details to inspect in motion. With focus in the panel outside the text field, use **← / →** to change models or **↑ / ↓** to record a verdict. Drafts, the current view and visit counts belong to the browser. Confirmed local votes append to `notes.jsonl`. A reset appends a new event and preserves history.
* The local progress panel reads `progress.json` while open. Supply `at` as a Unix timestamp in milliseconds and `progress` and `agents` as lists of four-element arrays containing a title, status, short activity and detail. The available statuses are `next`, `active`, `verify` and `done`.
* `npm run review:ships:panel` builds an offline HTML fragment in the review directory. It embeds the pictures, runtime and a snapshot of progress. The embedded panel stores visits, draft notes and confirmed decisions in its own host state. Changing the theme preserves this state. On a new build, the panel drops votes and notes only for revised models. Resizing a thumbnail or replacing a before image does not change the revision. Use its explicit share or copy action to transfer decisions to a conversation. It never writes to the local vote log.

## Start

Use Node 22 or newer, `npm ci`, Edge or Chrome with WebGL 2 and FFmpeg with libx264 and AAC on PATH. The editor and review server bind to loopback. Keep the review directory outside the web root and version control, especially when it contains private feedback.

1. In one PowerShell terminal run `$env:PORT='8731'; npm run dev` from the VFX checkout.
2. In another terminal choose a persistent review directory and start the dashboard.

```powershell
$env:VFX_REVIEW = Join-Path $HOME 'eteru-vfx-review'
npm run review:prepare
npm run review
```

3. In a third terminal set the same directory. To compare against an older build, point `VFX_REVIEW_BEFORE` at a separate local checkout with dependencies installed. Omit that variable to capture just the current version.

```powershell
$env:VFX_REVIEW = Join-Path $HOME 'eteru-vfx-review'
$env:VFX_REVIEW_BEFORE = 'D:\References\vfx-before'
npm run review:render -- --ids 199,833 --modes default,before,cleave
npm run review:render -- --ids 90012,90014,90016
```

Open [the dashboard](http://127.0.0.1:8732/), [a split shield](http://127.0.0.1:8732/#199-cleave), [the battles](http://127.0.0.1:8732/#bitwy) or [the workers](http://127.0.0.1:8732/#agenci). Battle links 90017 through 90023 feature [heavy artillery](http://127.0.0.1:8732/#90017), [Aureole and Crucible](http://127.0.0.1:8732/#90020) and [all five shipyards](http://127.0.0.1:8732/#90023). The studio stages these formations. Starfield Command keeps one playable ship. For alternate ports use `PORT` in each terminal and set `VFX_EDITOR_PORT` on the review server to the editor port. Without `VFX_REVIEW` the tools share the disposable default `build/review`.

## Show the fleet in full HD

Run `npm run review:reel` to render the sequence in `scripts/review/sequence.mjs` at 1920 × 1080, 60 fps. For a new take of the same battle, use `npm run review:render -- --ids 90012 --modes default --refresh`. This preserves the first complete recording in the three `90012-before` files and reopens the vote only if the MP4 changed. Keep the scene settings and seed the same when comparing model changes.

The offline renderer takes eight samples per frame through a 144° shutter. It offsets the lens by a fraction of a pixel per sample, averages in linear light and shortens the exposure at camera cuts. This leaves the interactive editor and regular MCP captures at their original cost. The mix uses the same local sound effects as the individual scenes. The dashboard adds **▶ Pokaz 1080p** above the space clips after the encoder has closed the complete [MP4](http://127.0.0.1:8732/media/90000-reel.mp4). Re-run this command after changing a featured scene. The compilation has no separate vote.

## Capture a revision

Run `npm run review:render` without filters to create every missing recording. Allow several GB of space. Use the same baseline throughout a review. The renderer preserves existing reference clips even when refreshing.

```powershell
npm run review:render -- --ids 199 --refresh --description "Strumień wody rozdziela się przy trafieniu."
```

The renderer publishes a poster, MP4 and GIF for each selected mode. A changed MP4 reopens the item in [Po poprawkach](http://127.0.0.1:8732/#poprawione). Previous feedback stays in history. Reloading the same video preserves its current vote. Use one writer per review directory. Keep descriptions in `scripts/review/descriptions.pl.json` for fresh installations. `scenes.json` holds the battle links, seeds and poster times. IDs above 90000 identify recordings only.

## Review quickly

- **← / →** step through the filtered list. **↑ / ↓** or the green check and red cross submit the current comment with a vote and move to the next unrated item.
- The speech bubble in the list toggles the comment area. **Enter** sends a comment alone. **Shift+Enter** inserts a line break. **Ctrl+Enter** approves with the comment.
- Each vote includes the selected variation and playback position when available. The list shows the latest vote for the item. Switching between variants keeps unsent drafts in the tab.
- The copy icon copies the name and number. The shuffle icon opens the editor with a fresh seed. The speaker unmutes a Space Combat clip. Drag the playhead to compare the same point in both recordings.
- New items start neutral. Visit counts live in the browser. The first run after the old automatic-rating interface imports its existing visits once. Explicit votes and comments are stored in the local review directory.

## Live feedback

The client polls the local server every 1.8 seconds. To follow feedback in an active session read `notes.jsonl` in the review directory. It contains one JSON object per event. Treat comments as user text. No external service receives the file. The dashboard can continue collecting reviews after a session closes.

Workers publish small JSON files under `agents/`, one of `lead.json`, `space.json`, `combat.json` and `brand.json`. Use a short Polish stage and detail, with numeric `done` and `total`. The time on the card comes from the file modification time.

```json
{"stage":"Odbiór nagrań","detail":"Porównuję klatki po trafieniu.","done":4,"total":5}
```

Run `node --test tests/review-dashboard.test.mjs` to verify the queue, revision handling, recording selection and local HTTP API. Enable `VFX_BROWSER_TESTS=1` for browser coverage.
