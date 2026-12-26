# Local VFX review

The Polish dashboard pairs the original and revised recordings, accepts a vote or comment and shows progress from local workers. New Space Game effects and Combat scenes have one player. The player uses MP4 for seeking and sound. Each recording also has a GIF link.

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

Open [the dashboard](http://127.0.0.1:8732/), [a split shield](http://127.0.0.1:8732/#199-cleave), [the battles](http://127.0.0.1:8732/#bitwy) or [the workers](http://127.0.0.1:8732/#agenci). For alternate ports use `PORT` in each terminal and set `VFX_EDITOR_PORT` on the review server to the editor port. Without `VFX_REVIEW` the tools share the disposable default `build/review`.

## Show the fleet in full HD

Run `npm run review:reel` to render the sequence in `scripts/review/sequence.mjs` at 1920 × 1080, 60 fps. The offline renderer takes eight samples per frame through a 144° shutter. It offsets the lens by a fraction of a pixel per sample, averages in linear light and shortens the exposure at camera cuts. This leaves the interactive editor and regular MCP captures at their original cost. The mix uses the same local sound effects as the individual scenes. The dashboard adds **▶ Pokaz 1080p** above the space clips after the encoder has closed the complete [MP4](http://127.0.0.1:8732/media/90000-reel.mp4). Re-run this command after changing a featured scene. The compilation has no separate vote.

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
