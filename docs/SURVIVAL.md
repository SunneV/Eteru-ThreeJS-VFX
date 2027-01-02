# Eteru Survival

[Play Eteru Survival](https://sunnev.github.io/Eteru-ThreeJS-VFX/?survival=1) in your browser.

Run `npm ci` once and `npm run dev` from the editor checkout. Open `/?survival=1` on the printed loopback address. The default port is 8080. To use port `9090` in PowerShell, set `$env:PORT='9090'` before starting the server. Progress belongs to the browser profile and origin, including the port. The offline ZIP launches on `127.0.0.1:8080` by default. To use the same local save as a previous Node launch on another port, close the previous server and set `PORT` to that number before running the launcher.

## Graveyard

Survive six waves and the Crimson Wing Count. Pressure drops near each wave boundary. The Count arrives at 05:15. The clock freezes and the remaining horde disperses without paying gold, XP or kills. The approach lasts 6.94 seconds, including the initial 1.08 seconds of quiet. The first musical hit opens the portal at 1.24 seconds and the roar meets the downbeat at 4.11 seconds. The score continues into the fight. During the approach, the hero turns toward the rift. The camera rises over the hero on wide screens and passes to one side in portrait view. The entrance keeps the arena and portal in 3D throughout the shot. After the roar, the camera restores the chosen zoom and the hero gets a short period of invulnerability. The Count renews his guard and changes patterns at 68% and 33% health. Stay inside the teal opening in a crimson shock wave. The bestiary records sightings and kills and lets you replay enemy attacks without advancing the run.

| Hero | Recruitment | Primary |
| --- | ---: | --- |
| Knight | Free | Eteru Slash alternates sweeping arcs and crosses both edges on every fifth swing. |
| Aether Mage | 1,000 | Fire Orb explodes on impact. Area and casting speed start higher. |
| Wind Ranger | 2,000 | Magic Arrow fires two piercing arrows. Additional arrows gradually spread the fan. |
| Star Weaver | 4,100 | Shard Halo gathers needles overhead. The first target lock comes with the hero. |
| Mist Shinobi | 4,750 | Aether Shuriken follows the pointer in a whirling ring. Start with two dashes. |
| Storm Caller | 5,400 | Storm Spire chains lightning to three more targets. |
| Tide Binder | 6,100 | Tidal Ray pulls foes into its piercing beam. |
| Moon Duelist | 6,800 | Moon Edge splits into two crescents. Steer their return paths by moving. |
| Ash Titan | 7,500 | Cinder Meteor ignites survivors and smashes scenery. |
| Sun Warden | 8,200 | Aegis Hex Shield blocks automatically and sends an aimed shockwave. |
| Rime Breaker | 8,950 | Crescent Furrows splits the first strike into two chilling waves. |
| Amber Keeper | 9,650 | Amber Rain traps foes. Every fourth kill with this attack pays a silver coin. |
| Night Regent | 10,400 | Moon Crown sends enemies charging along the marked lane. The crown passes between survivors. Striking a ward tears off homing blades. |
| Dusk Witch | 10,800 | Soul Scythe pushes enemies back and steals life when the sweep hits at least two foes. |
| Phantom | 11,200 | Moonstep leaves an explosive shade. Dash through its ring for an extra arrow. Echoes recharge the dash. |

Aim the primary weapon with the pointer. Only this weapon drives the body animation. Other attacks choose their own targets and appear from casting circles. A weapon learned as a secondary skill uses its regular form. For example, Moon Crown on another hero draws enemies into an eclipse. Only Night Regent can command a charge.

Aegis Hex Shield intercepts attacks automatically. It regenerates one hit at a time and grows additional shells from level 5. A guided enemy orb can break the outer layer, stall amid its fragments and continue into the next. Quick Mend shortens recharge, Repulsor extends the burst and increases knockback, and Reprisal boosts counter and reflection damage.

### Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Move. |
| Move pointer | Aim the primary attack. When the pointer leaves the arena the hero can auto-target. |
| Left mouse button or Shift | Tap to evade. Hold to preview the landing and release to commit. |
| Wheel | Adjust camera distance. |
| Space or E | Cast a discovered ultimate at full charge. |
| F or the chest prompt | Buy the closest gold chest within 2.6 m using this run’s coins. A red price means the purse is short. |
| 1, 2, 3, 4 and M | Toggle enemy danger, healing, attack guides, dash and shield, and the radar independently. Health stays under the hero. The full-width level bar sits against the bottom edge. |
| Tab, B, Esc | Inspect the build, open the bestiary, pause or go back. Fullscreen is next to Pause. |
| Up or down, left or right, Enter, R | Preview a gift, page through its changes, confirm, or reroll. Number keys 1–3 also select a gift. |

A phone or tablet starts with one large button that opens full screen and begins a run. **Heroes and upgrades** below it leads to the lobby. The game then follows two thumbs:

| Touch | Action |
| --- | --- |
| Drag on the left | Move. The stick appears under the thumb and follows it. |
| Swipe anywhere else | Aim a dash. The direction and length of the swipe set the landing. Let go to dash, or return to the start to cancel. |
| Tap | Dash straight to that spot, as far as the dash reaches. A resting finger shows the landing first. |
| Pinch with two fingers | Zoom in or out. Two thumbs in their own corners never zoom. |
| Round button, bottom right | Cast a charged ultimate. |
| Tap a gift | Show it. Tap it again to take it. |

Every finger works on its own, so the hero keeps running while the other thumb aims, casts or pauses. **Play upright** and **Play sideways** turn the screen where the browser can hold it, which needs full screen. The same button sits next to Pause and in the settings. Other devices follow the way you hold them. Safari on iPhone offers full screen only to installed pages: use Share → Add to Home Screen. The first screen shows those steps on an iPhone only. See [welcome.ts](../src/survival/welcome.ts), [controls.ts](../src/survival/controls.ts) and [touch.ts](../src/survival/touch.ts).

**Dash** stops at enemies and walls. **Blink** crosses enemies. **Rift Gate** also crosses walls when the exit is clear. Elemental upgrades leave fire, frost or earth trails. Repeated frost contacts can freeze ordinary enemies. Elites and bosses retain at least half speed. Long Step adds 1.05 m at each of three ranks. Undertow pulls at departure and Aftershock launches at the destination. Each has three independent damage, radius and force ranks. Learning both with Rift Gate unlocks two ranks of Twin Collapse. The camera widens for a held jump and settles on the landing. The preview and release use the same path test.

### Gifts, relics and the Forge

A new save owns the Knight. Eteru Slash, Fire Orb, Magic Arrow and Aegis Hex Shield are in the initial pool. The Forge sells the other 11 regular skills and four ultimates. Buying a hero always gives that hero their own primary. Buying the spell separately adds it to other heroes’ reward pools. From level 3 a 1% discovery roll can offer a locked spell for that run only. Existing saves from the four-free-spell prototype retain paid spells and receive a one-time 230 gold refund if they paid for Slash. Previously purchased Fire Orb, Magic Arrow and Aegis licenses are refunded once at their previous price (70, 180 and 110 gold).

Six weapon slots and six passive slots are available. The Build screen lists actual timings, damage share, active effects, evolution requirements and the run history. The first level-up offers a different starter weapon, Blink and Aegis. The next level rotates to a different starter school even if the previous one was skipped. A local projectile bonus affects its named skill. From level 3 each fresh ordinary level-up has a 0.5% roll for a global projectile offer, subject to eligibility. Rerolling cannot repeat that lottery. The Ranger’s second starting arrow is specific to Magic Arrow.

Every run begins without an ultimate. A Rare gift can offer one from level 3 or from a gold chest. Every fifth level reserves an eligible offer until discovery. Collecting an elite seal can also grant and charge an ultimate. Without an eligible ultimate, a seal pays 25 run coins. Later upgrades strengthen the one you have.

* Angel Strike uses Combat's angelic Falcon flight and dive, with wing pitch 29°, launch force 154 and a shorter wind-up. Impact restores the shield.
* Meteor Rain follows the falling projectiles from above. Individual impacts break scenery, clear colliders and leave depressions.
* Gravity Hammer uses the catalog’s [gravitational field](../src/packs/atlas/fieldsVoid.ts) (#4875). It pulls unshielded ordinary foes toward the impact, with cover blocking movement.
* Dawn Pillar erupts from the ground and restores a dash charge.

The catalog variants [Angel Strike · #4926](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4926&view=cinema&repeat=1&seed=4926) and [Dawn Pillar · #4927](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4927&view=cinema&repeat=1&seed=4927) preview the spells independently. See the [ultimate spell sources](../src/packs/ultimates/) for their implementation. The playable Angel Strike follows the hero rig and Combat camera. The cast clock drives the expanding hit front, light, mist, audio and camera shake.

A ready shrine sends a beam skyward. Stay in its ring for three seconds to heal 25% of maximum health and charge a discovered ultimate. At full health the blessing adds one protected hit. Each shrine grants one blessing per run. Its beam and map marker go dark permanently, even after a wave change or a trip out of the district. Other shrines remain active. Leaving before the third second resets progress.

The Forge offers 15 permanent upgrades, six starting relics and seven one-time oaths. Equip one relic at a time. Locked heroes can train for 60 seconds with no change to progress. A normal death or victory deposits all unspent run gold and new oath rewards. Leaving early forfeits 90% of the current run purse, rounding retained coins down. Previously banked gold is safe. Settings → New game asks for confirmation before replacing only the Survival save.

The end report ranks skills by damage, hits, kills or strongest hit. Bar length compares each value with the leader. Percentages show the fraction of the total. Damage includes the amount actually removed from shields and health. Best hit uses the largest rolled attack before overkill is discarded. Five-second buckets use simulation time and are combined for long fights. The gold ring shows gross earnings, with purchases deducted before deposit. In a narrow window switch between Combat and Rewards.

## Rendering and diagnostics

* The camera follows a world-locked four-layer mist atlas. At full resolution each layer spans 48 m at 480 × 480 cells (10 cm per cell). Texture limits can reduce resolution and touch devices use 20 cm cells. Surface boundaries, moving shields, gusts, pressure waves and detached eddies feed the same flow sampled by grass. Crescent wakes use the visible blade’s angular sector and height on each layer, with rotating eddies at the two tips.
* Three instanced grass draws cover four distance bands on High. The outer radii are 58 m on High, 46 m on Medium and 36 m on Low. A scrolling track field bends vegetation radially and recovers over time. Scenery streams in seeded districts. Broken landmark IDs survive a return trip within a run.
* Trees and bushes come from the [Watercolor Grove](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=grove) pack ([variant definitions](../src/packs/grove/variants.ts)). The seed of the run grows fourteen shapes, five per tree species and four bushes, and each [district](../src/survival/grove/plots.ts) decides where they stand and in which colours. A place always shows the same plant, a new run grows new ones. Every shape is one instanced draw for its leaves and one for its wood, however many plants use it.
* Leaves hang on the bough that carries them. Wind, the mist flow and pressure waves push a mound of leaves as one body and turn it about the point where its bough leaves the trunk, while the trunk stays almost still. Footsteps part the branches of a bush, strong blows tear off a few leaves, and meteors leave a stump. Trunks are obstacles, bushes are not.
* A crown that hides the hero, a foe within 13 m or an elite within 17 m folds away down to the trunk. The test looks 0.6 seconds ahead along the movement or the prepared dash, so the view is clear before the hero gets there. The circle leans 3 m towards the heading. Bushes duck instead of folding. See [cover.ts](../src/survival/grove/cover.ts).
* Enemy poses, health bars, wards, pickups and orbiting stars use bounded batches. Enemy count is capped at 128. Each shuriken has a four-lobed mist inlet. The evolved ring rotates in the opposite direction. Increasing the count adds instances to the existing draw.
* Labels differ in length by half between languages. [fit.ts](../src/survival/fit.ts) lowers the letters of a crowded part in small steps, never below nine pixels, and lets words break or a panel scroll only when that is not enough.
* Touch devices start on Low, climb no further than Medium by themselves and draw about half the pixels of a desktop tier. Under pressure Auto and Low also have two smaller resolutions, the last one without soft particle edges. A rate below 36 frames per second takes both steps at once, and a step that failed is tried again later each time. On a display of 120 Hz or more, every tier except High draws in even steps of the refresh at no less than 60 frames per second. Low keeps full enemy rigs for bosses and commanded foes, and halves the cloth work of the cape. See [quality.ts](../src/survival/quality.ts).
* Auto quality reacts to sustained slow frames and backs off after an unsuccessful promotion. Full GPU timing is confined to the benchmark. The FPS button in Settings switches the counter between Off, On and Advanced. It averages the browser's animation timestamps over the last second, independently of the quality controller and of the 50 ms limit of a simulation step. Advanced adds the frame time, a graph of the last 5 seconds, where each column is the slowest frame of 80 ms and the line marks 60 FPS, and the script (CPU) and drawing (GPU) time of a frame. The GPU part needs a browser with timer queries. Off measures nothing.
* A frame draws what stands on the ground first and the ground last, so hidden floor is never shaded. Leaves of all shapes come before all wood. Grass is one instance per tile. All plants share one buffer with one upload, and pools that did not change are not sent. Unnamed parts of an outfit that share a limb and a material are [one mesh](../src/survival/heroes/fuse.ts). Every shader is built before the first wave, including those that only higher tiers use.
* The hero walks through the [Spatial Rift](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2501&view=cinema&repeat=1&seed=2501) ([renderer](../src/effects/collections/rift.ts)) in one 6.92 second shot. The camera passes through the same doorway as the hero and switches the clipped view to the hall behind them. Press Escape, Space or Enter to skip. The game clock begins after the transition.
* The Count uses the articulated [Combat wing rig](../src/combat/angelWings.ts) with burning vanes. The [Meridian Door](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4876&view=cinema&repeat=1&seed=4876) ([renderer](../src/packs/atlas/fieldsIce.ts)) frames a separate 3D causeway in front of the Sunken City. The second camera pass runs only while the entrance is open. The Count moves between both passes with one pose and depth-tested occlusion.
* Ordinary hits combine into a capped camera impulse without stopping simulation time. Only ultimate casts and the boss entrance change the combat clock.
* The audio mixer loads the [local Ogg bank](../assets/audio/survival/source.json) after interaction and caps simultaneous voices. The [soundtrack](../assets/audio/music/README.md) loads Windswept Dorian for the hall and Stormy Polonaise for the waves. Portal of Doom is prefetched on wave six. The Web Audio clock queues the first hit and seeks to the matching shot time after a pause or delayed download. A preview uses a separate simulation and mist history on the same renderer.

Run `node --test "tests/survival*.test.mjs"` for the focused suite or `npm test` for the editor. Set `VFX_BROWSER_TESTS=1` for the optional WebGL checks. Run `npm run ratchet`, `npm run golden:check` and `npm run build` before delivery.

### Performance

`npm run measure:survival -- --frames=1500` runs eleven scenes in a private Chromium profile. Each scene warms up for 110 frames. Entry warms up in the hero hall to include the first rendered frame of the passage. Pass scene names, `--width=1920`, `--height=1080`, `--quality=high` or `--no-gpu` to narrow the test. The browser's animation timestamps measure presentation intervals. CPU submission and asynchronous GPU times overlap. A frame over 20 ms counts as a hitch.

The wards and march scenes keep 128 enemies alive with extra ward durability. March holds two movement keys. Salvo deliberately exceeds the normal loadout limit with 13 simultaneous weapons and 128 enemies. Entry follows the uninterrupted hall-to-chapter transition. Arrival triggers the portal with 128 enemies and frees their slots before spawning the boss. Meadow zooms out with 48 enemies and level-eight meteors. The finishers start with 48 enemies and can clear them. Measured values depend on the machine, display, driver and background load.

Example capture on 2026-12-21, Edge 159, RTX 4070, 1920 × 1080, High, 165 Hz. The first run used 1,500 frames without GPU queries per scene. The last column comes from a second timing mode with 1,300 frames per scene and the WebGL timer extension.

| Scene | FPS | p95 ms | p99 ms | Worst ms | Over 20 ms | CPU p95 ms | GPU p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| entry | 164.3 | 6.2 | 6.2 | 18.3 | 0 | 2.3 | 5.68 |
| opening | 164.9 | 6.2 | 6.2 | 12.1 | 0 | 1.6 | 6.43 |
| wards | 164.9 | 6.2 | 6.2 | 12 | 0 | 3.7 | 6.75 |
| march | 164.9 | 6.2 | 6.2 | 12.3 | 0 | 4.3 | 6.15 |
| meadow | 165 | 6.2 | 6.2 | 6.3 | 0 | 3.4 | 7.19 |
| salvo | 164.1 | 6.2 | 6.3 | 18.2 | 0 | 4.9 | 5.74 |
| meteors | 165 | 6.2 | 6.2 | 6.4 | 0 | 3.2 | 5.62 |
| angel | 165 | 6.2 | 6.2 | 6.3 | 0 | 3.9 | 6.71 |
| pillar | 164.8 | 6.2 | 6.2 | 12.1 | 0 | 3.4 | 6.5 |
| gravity | 164.9 | 6.2 | 6.2 | 12.1 | 0 | 3.1 | 6.47 |
| arrival | 164.9 | 6.2 | 6.2 | 12.1 | 0 | 2.8 | 6.76 |

The plants cost 0.3 to 0.5 ms of GPU time and 0.2 to 0.4 ms of CPU time per frame on the same machine, measured on 2026-12-22 by switching them on and off within one session.

These are warmed stress samples. Startup and first shader compilation are outside the sampling window. Results are specific to this capture. All 16,500 presentation intervals without GPU queries stayed below 20 ms. With GPU queries enabled, two out of 14,300 intervals exceeded 20 ms (24.2 ms during entry and 24.1 ms during the march).
