# Eteru Starfield Command

Open **Eteru Game** in Eteru VFX and choose **Eteru Starfield Command**. Direct links use `?games=1`, `?starfield=1` or `?survival=1`. The two games have independent local saves. The flag in the orbital port changes the studio language.

## Fly the first contract

1. Inspect Shrike in the port. Drag to orbit and use the wheel to zoom. **Space** releases the clamps. Press **Space** again to open the route map. Choose **Ilyra** and press **Space** to jump. You can queue the map during departure.
2. Take control as the drive lights at the tunnel exit. The approach gives you about eight seconds to maneuver before the first weapons come into range. Combat eases down to half speed. The ship holds course until you give an order. Click open space to change heading. The amber bar closes as the turn finishes.
3. Press **T** to pursue Rivet or **G** to hold a useful distance for the selected battery. Zoom out or press **M** if you lose sight of the target. An arrow on the upper left diagram shows your bearing relative to its hull. The sector and bar beside it show the shield you are facing.
4. Shift power toward the guns with the lower left triangle. Watch the charge bars under the target. When the facing shield drops, press **R**. A scan costs 12 energy and reveals remaining armor and enemy weapon arcs for 22 seconds at normal combat speed. Hits on that contact do 26% more damage while the scan lasts. A different shield can block a fresh scan when the enemy turns.
5. Click a visible shield arc on the flight plane or a sector in the **E** panel to reinforce it. Spending 18 energy can raise its strength to 150%. The cooldown is nine seconds at normal combat speed. Unavailable or hidden arcs leave the click free for navigation. A rail or torpedo warning marks the predicted attack line. Change course early to evade it.
6. The first victory pays 440 credits. With the 160 starting credits, you can commission Caldera for 520 or invest in the fighter. Repeated victories pay 60%. Defeat costs no credits.

The camera follows the stern throughout manual flight. If the last hit lands outside the view or too far away, the game cuts to the wreck and pulls back as the reactor ignites. The results link opens a staged Space Combat duel with the final opponent, finishing weapon and encounter seed. Each distinct battery effect has one direct editor link.

## The command deck

| Input | Order |
| --- | --- |
| A / D | Turn to port or starboard. Release to hold your heading. |
| W / S, X | Adjust throttle or cut the engines. Large hulls coast longer. Reducing speed tightens your turn. |
| Click open space or the chart radar | Order a planar heading. Traffic automatically separates above and below the flight plane. |
| Click a contact or press Tab | Select a target. Double-click to pursue it. |
| T / G / B | Pursue, hold range for the selected battery or line up broadside mounts. Repeating the order holds your heading. |
| R / Q | Scan through the facing gap or switch all shields on and off. |
| Battery icon | Inspect the battery's arc and range on the grid. A range order follows the new selection. |
| 1–5 or battery name | Select and fire that physical slot. A shot needs a firing solution, charge and a functional mount. Empty slots keep their numbers. |
| Space in flight | Toggle automatic fire. Each battery also has an individual switch. |
| V | Coordinate a salvo. Press again to cancel. A gun that loses its arc or range holds its shot. |
| E / H | Open engineering or toggle accelerated repairs. Click an affected system for priority. |
| Z / P | Toggle quarter speed or pause. Escape closes engineering or opens the retreat menu. |
| Wheel / M / C | Zoom, toggle the tactical chart or preview the cinematic camera. The default camera follows the stern. |
| F | Toggle full screen. |

The helm below your ship shows hull, stored energy, actual speed, heading, available turn rate and throttle. All six shield sectors rotate with the hull. The chart radar points along the bow. The tactical grid shows ranges in the flight plane even when ships rise to avoid a collision.

Drag the point inside the triangle to divide twelve feeds between drive, shields and weapons. Each corner keeps two feeds on each other circuit. Drive power increases speed and turn rate. Shield power improves sector regeneration and module recovery. Weapon power speeds up the battery cycle, including rounds already charging. Use the three alert presets in engineering for quick changes.

The energy reserve limits automatic fire and automatic hull repairs. A manual order can spend the reserve. Hull repairs use energy and finite spare parts. Set the threshold to zero to disable automatic hull repairs. The crew waits briefly after hull damage before resuming work. Repeated breaches can disable individual batteries, reduce thrust or cut generator output. Crews restore modules even with empty stores. The time shown uses the current power and repair settings. Priority speeds up one module by 60%. Manual repairs can double the rate while there is power.

## Build a fleet

Eleven hulls can be commanded. Kestrel trades armor for interception speed. Manta carries standoff torpedoes. Caldera and Arbalest specialize in forward batteries. Vesper, Rampart and Monolith can turn a loaded broadside toward the target. Aerie and Eclipse launch attack groups. Meridian combines a hangar with five weapon slots. An airborne group keeps its assigned target when the flagship changes focus.

Use **Shipyard** to compare the actual plan, gun placements and arcs. In **Outfitting**, select a position on the plan or use its number. Choose any compatible weapon, including multiple copies of the same type. Each position keeps its own firing angle, grade and charge. Only paired broadside positions accept a dedicated broadside battery. Leave unused positions empty to reduce idle power. Fit at least one weapon before leaving port.

Heavy blueprints are bought once. The heavy version hits harder, draws more energy and takes longer to reload. A stronger generator improves stored energy, available output or cycle time. The power summary compares the full salvo with capacity and shows idle draw and net recharge. Refit the generator from the reactor symbol. Drive, armor and shield upgrades apply across the fleet. Earlier purchases can be re-equipped for free.

Eight contracts run from Ilyra to Helion. Victory opens the next route and awards experience to the helmsman, gunnery crew, shield operators, reactor engineers and repair team. Each station can reach level eight. Experience carries over to every ship. Experienced shield teams can deflect a shot back toward its attacker or recover energy in a struck sector. A reflected shot cannot bounce again. The results link back to catalog effects and a [Space Combat](SPACE-COMBAT.md) setup using the flagship and the first opponent.

## Developer checks

Use Node 22 or newer and `npm ci`. Start the local studio with `npm run dev`. Keep private test profiles and review history outside the distributed site.

```powershell
$env:VFX_BROWSER_TESTS='1'
node --test tests/starfield-*.test.mjs tests/game-chooser.test.mjs tests/workspace-nav.test.mjs
npm run i18n:check
npm run ratchet
npm run measure:starfield -- --frames 540
```

The benchmark uses a private Edge or Chrome profile and a fully fitted Meridian at Helion. It records preparation separately, advances through the departure, jump and approach, then measures combat at fixed input intervals. The report includes wall, CPU and GPU timings, draw calls and triangles. GPU timing requires WebGL timer query support. Change the resolution with `--width` and `--height` or specify a different hull using `--ship`.

The campaign stays at `eteru.starfield.command.1` on the current origin. A different hostname or port has its own save. Older saves inherit the stock slots and previously fitted grades. The loader validates hulls, generators, weapons, licenses and crew experience. A blocked storage API leaves the current session playable.

Starfield and Space Combat use the same numbered recordings in `assets/audio/space`. The real-time mixer first requests one take per instrument, then alternates available takes. Separate channels carry warnings and shield failure. The fatal hit detaches the hull. Lances cut the actual geometry and vent hot gas along the seam. The reactor flash, camera kick and blast wait for the hull-specific collapse time, followed by the debris. Keep `src/combat/space/recordings.js` in sync with the audio bank.

Keep balance and catalog references in `src/starfield/catalog.js` and authored mount geometry in `sockets.js`. The renderer and simulation use the same firing points in `discharge.js`. Free shots keep their launch origins. Sustained beams follow moving barrels. The stage prepares the selected destination while the captain is in port. The game uses the same base models as the [fleet reviewer](REVIEW.md) and the [Space Game effects](SPACE-GAME.md). Add translated keys to every `src/i18n/*/starfield.js`.
