# Eteru Starfield Command

Open **Eteru Game** in Eteru VFX. Choose **Eteru Starfield Command** for the shipyard or **Eteru Survival** for the arena. When running locally, append `?games=1`, `?starfield=1` or `?survival=1` to the studio address. The two games have separate local saves. The flag in the shipyard header changes the language of the entire studio.

## Fly the first contract

1. Drag the Shrike to inspect it. Select a gun in the right column to see its mounting point, range and opening. Choose **Galaxy**, select **Ilyra** and jump.
2. Watch the drive light after the jump. The ship travels straight ahead until you give an order. Press **T** for pursuit or steer into range. The radar always points along the bow. Its gold marker is your current target.
3. Switch to attack power. Wait for the enemy's facing shield to collapse, then press **R**. The scan costs 12 energy and reveals weapons, angles, remaining armor and all six shields for 11 seconds. Damage against that contact increases by 26% during the scan. Another shield sector can block a new scan when the enemy turns.
4. Click the shield facing the incoming fire. Spending 18 energy can raise its strength to 150%. The reinforcement circuit needs 4.5 seconds to recover. Watch the warning for an incoming rail or torpedo attack. A change of course can take a small hull clear of its predicted path.
5. The first victory pays 440 credits. With the 160 starting credits, you can commission Caldera for 520 or invest in the fighter. Repeated victories pay 60%. Defeat costs no credits.

## The command deck

| Input | Order |
| --- | --- |
| A / D | Turn to port or starboard. Release to hold your heading. |
| W / S, X | Adjust throttle or cut the engines. Large hulls coast and turn more slowly. |
| Click open space or the radar | Order a planar course. Traffic automatically separates above and below the flight plane. |
| Click a contact or press Tab | Select a target. |
| T / B | Toggle pursuit or line up broadside batteries when fitted. |
| R / Q | Scan through the facing gap or switch all shields on and off. |
| 1–5 | Select and fire the corresponding battery. A manual shot still needs a firing solution and energy. |
| Space | Toggle automatic fire. Each battery also has an individual switch. |
| V | Hold automatic fire and coordinate a salvo. Press again to cancel. A gun that loses its arc or range holds its shot. |
| H | Start or cancel manual repairs. |
| Z / P | Toggle half speed or pause. Escape also opens the retreat menu. |
| Wheel / M / C | Zoom, toggle the tactical chart or preview the cinematic camera. The default camera follows the stern. |
| F | Toggle full screen. |

The helm shows actual speed, maximum speed at current engine power, heading and available turn rate. The right-hand display projects the actual armor geometry and hardpoints from above. Its gold arc follows the selected battery. After a successful scan, switch between the two vessels to compare firing angles. The diagram does not fire a weapon.

The three power sliders share twelve feeds. Giving a circuit more power takes feeds from the others. Drive power increases speed and turn rate. Shield power shortens sector recovery. Weapon power speeds up the battery cycle, including rounds already charging. Use the three presets as shortcuts and trim the balance while turning.

The energy reserve limits automatic fire and automatic hull repairs. A manual order can spend the reserve. Repairs consume energy and a finite supply of parts. Set the repair threshold to zero to disable automatic repairs. The crew waits briefly after hull damage before resuming work.

## Build a fleet

Eleven hulls can be commanded. Kestrel trades armor for interception speed. Manta carries standoff torpedoes. Caldera and Arbalest specialize in forward batteries. Vesper, Rampart and Monolith can turn a loaded broadside toward the target. Aerie and Eclipse launch attack groups. Meridian combines a hangar with five weapon types. An airborne group keeps its assigned target when the flagship changes focus.

Each weapon has a standard and heavy variant. Compare shield damage, hull damage, cost, recharge time, range and angle before mounting it. Heavy variants consume more energy and take longer to cycle. Refit the generator to change capacity, output and cycle time. Drive, armor and shield upgrades apply across the fleet. Earlier purchases can be re-equipped for free.

Eight contracts run from Ilyra to Helion. A victory opens the next route. The result screen links back to the actual catalog effects and a [Space Combat](SPACE-COMBAT.md) setup using the flagship and the first opponent.

## Developer checks

Use Node 22 or newer and `npm ci`. Start the local studio with `npm run dev`. Keep private test profiles and review history outside the distributed site.

```powershell
$env:VFX_BROWSER_TESTS='1'
node --test tests/starfield-*.test.mjs tests/game-chooser.test.mjs tests/workspace-nav.test.mjs
npm run i18n:check
npm run ratchet
npm run measure:starfield -- --frames 540
```

The benchmark uses a private Edge or Chrome profile and a fully fitted Meridian at Helion. It records preparation time separately, waits for the jump to finish, advances the game by one simulation step per animation frame and reports wall, CPU and GPU timings along with draw calls and triangles. GPU timing requires WebGL timer query support. Change the resolution with `--width` and `--height`, or specify a different hull using `--ship`.

The campaign is stored at `eteru.starfield.command.1` on the current origin. A different port has its own save. The game validates purchased hulls, installed generators and unlocked weapon levels before loading. A blocked storage API leaves the current session playable.

Starfield and Space Combat use the same numbered recordings in `assets/audio/space`. The real-time mixer first requests one take per instrument, then alternates available takes and reserves separate channels for panel warnings and shield failure. The fatal hit detaches the hull. The reactor flash, camera kick and blast wait for the hull-specific collapse time, followed by the debris. Keep the counts in `src/combat/space/recordings.js` in sync with the audio bank.

Keep balance and catalog references in `src/starfield/catalog.js`. Simulation code emits commands and confirmed hit events independent of the renderer. The stage builds the chosen formation and prepares the relevant effect materials at route selection. The game uses the same models as the [fleet reviewer](REVIEW.md) and the [Space Game effects](SPACE-GAME.md). Add translated keys to every `src/i18n/*/starfield.js`.
