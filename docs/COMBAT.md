# Combat Studio

Open the middle workspace card, select **Combat** on the editor toolbar, or open [a heavy blade wave](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=wave&power=heavy&wave=rift&skin=eclipse&motion=dash&count=3&enemies=3&defenses=ward,hit,evade). Click the dummy head on the toolbar to return to the workspaces. The browser tab uses the same SVG icon. The previous preset, document and timeline layout remain available. **Just VFX** includes the earlier effect library, grouped by use. Pick a preset and use **Context** for its original equipment preview.

The arena switch selects **Fantasy Combat** or [**Space Combat**](SPACE-COMBAT.md). Use Fantasy for characters and Space for starships. Both have a configurable attack catalog, Shuffle and seeded rerolls. Switching back restores the current setup in the other arena.

## Directing an attack

Press **K** for the [attack catalog](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=attacks). It groups 39 variants into Blade, Magic, Ranged and Special. Search in English or Polish. **L** picks an attack from the current results. **Shuffle** changes attacks after each take. **Reroll** keeps the attack and changes the seed.

Choose **Special → Angelic Strike** or open [the full attack](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=special&variant=angelic&power=ultimate&seed=733&impact=launch&force=154&mist=true). **Forward tilt** adjusts the wing roots by 0–60° while airborne. The same dummy and sword sockets drive takeoff, two slower strokes at the apex and the dive. A direct hit launches a vertical wave through four rings over the target. An evade or guard prevents the eruption. In Creative, use [the Angelic Strike project](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=angelic) and open **Motion** to tune the wing and mist settings.

A fresh Combat workspace starts with a random attack, Shuffle on and NPC behavior set to Random. Each new draw gets a fresh opponent seed. Turn Shuffle off to repeat the current fight. Explicit catalog examples, fight plans and copied recipe links keep their authored settings. The address bar includes `shuffle=1` during automatic playback, while Copy shares just the current attack. Editing attack parameters stops Shuffle so the next draw cannot overwrite the edit.

Open **Fight plans** for twelve editable sequences. **The Third Cut** breaks a guard with two cuts and launches the defender on the third. **Siege** alternates bursts between two shields with different breaking points. **Sunbreak** uses the Tactical rule to break a shield and hit the exposed target before switching.

| Attack | Variants |
| --- | --- |
| Special | Angelic Strike with Falcon dive, Wing beats or Butterfly motion, Summon Phoenix |
| Sword | Chain, Rising, Dive, Thrust |
| Blade wave | Straight, Swerve, Corkscrew with independent Crescent, Cross or Rift shape |
| Beam | Channel, Pulse, Vortex, Sweep, Sky pillar |
| Lightning | Arc, Chain, Sky strike, Storm cloud, Arc Urchin, Thunder Kiln |
| Meteor | Skyfall, Comet, Cataclysm |
| Fireball | Straight, High arc, Spiral, Blast, Supernova, Glass Orchard |
| Sky volley | Crown, Fan, Rain |
| Bow | Hunter, High arc, Seeker |
| Crossbow | Bolt, Rail shot, Triple |

Choose **Targets → Starting distance** for a 4–50 m arena. The default is 15 m from the attacker's starting position to the center of the formation. A melee fighter closes that distance before swinging. Projectile travel times follow the firing position and target. Side view fits the formation. Cinema follows the attack. The distance is stored in the link and retained across catalog changes.

**Blade Waves → Crescent Furrows** fires 1–10 ground-cutting crescents per swing. Choose **Waves per swing** independently of the combo length. **Rotate** sends each wave to the next opponent before reusing a target. Each contact deals 14 damage at normal power before defenses. Pulses run from the ground to the upper horn. The mist solver samples three points along each curved edge.

[Volume Atlas](VOLUME_ATLAS.md) also adds three direct-hit responses. **Arc Urchin** forks along a hemisphere, **Thunder Kiln** lifts a flaming vortex and **Glass Orchard** grows a shattering frost crown. A dodge, block or intact ward suppresses the eruption. Their normal damage is 34, 46 and 37 per hit respectively. Personal wards can display Cipher Vault, Prism Rampart, Sunstone Parry, Pulse Mantle and Winter Buckler at the resolved contact surface.

The bow releases a fletched arrow from a deforming string. The crossbow has a separate stock, limbs, string and bolt. Triple fires three bolts per attack. The **Tactical** option uses a deterministic priority rule. It commits to a breakable shield, follows a break with one hit and then favors fresh targets.

| Panel | Choices | What changes |
| --- | --- | --- |
| Attack | Sword, Blade wave, Beam, Lightning, Meteor, Fireball, Sky volley, Bow, Crossbow | The movement clip, socket, windup and flight |
| Attack | Quick, Normal, Heavy or Ultimate, 1–6 actions | Timing, sweep, mass and recovery. A heavy direct hit breaks the floor |
| Attack | Crescent, Cross or Rift | The shape and orientation of the wave leaving the blade |
| Attack | Step, Dash, Blink, Teleport | Travel time, route and visibility during the approach |
| Attack | 1–24 projectiles per sky volley | Formation above the staff, staggered launches and independent arrival times |
| Targets | 1–10 opponents, Rotate, Focus, Scatter or Tactical | Who receives each attack. Focus uses an explicit opponent |
| Targets | Take hit, Block, Barrier, Time dodge per opponent | The actual contact surface or a miss. Dodge slows the incoming attack while the defender moves |
| Targets | Crack or Break | Crack fails on the last incoming strike. Break intercepts two normal attacks or one heavy attack. Later hits reach the exposed opponent |
| Impact | Stagger, Knockback or Launch, 30–180% force | Displacement and debris on direct hits. A block or a miss leaves the ground intact |
| VFX | Fire, Wind, Light, Ice, Eclipse, Moon | Material, turbulence and four to six editable color channels |
| Seed | Enter a number or reroll | Enemy positions, route, spacing, curvature, size and secondary detail |

Set opponents individually in **Custom**. **Random** uses a separate opponent seed and **Every loop** changes their behavior for each take. Select a protector to place a dome around the formation. The dome can absorb 1–40 contacts or 50–1500 HP. A normal Crown projectile costs 8 HP and a heavy Cataclysm costs 150 HP. The shield meter and timeline use the chosen unit. One meteor spends the shield budget once even when several NPCs are under it.

The **Barriers** library includes [Storm Kite](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5089&view=cinema&repeat=1&seed=5089) and the other catalogue shields. See [Shields](#shields) for how each material reacts to a hit. Group domes use Hex, Glass, Prism or Tide with the selected palette. Adjust the fracture duration from 0.35 to 3 seconds. Try [a volley against a shared dome](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=volley&variant=fan&shots=20&enemies=4&protector=2&durability=hp&wardHp=100&shell=glass&fractureMs=2500&seed=702).

**VFX** shares the library’s color wheel, five harmony choices and six palette presets. The wheel sets the full ramp. Edit a channel separately using its swatch. Recoloring updates the existing material uniforms while preserving playback position.

The same seed reproduces the same take for a given recipe. Changing the element or palette preserves the choreography. Use **Export → Copy attack link** to share the recipe and style. **PNG still** captures the current frame at 1920 × 1080. **Animated GIF** captures the entire take or the A–B selection. The viewer can orbit and zoom. To move the inspector, drag its header. Double-click the header to dock it. The panel button hides it.

## Shields

A shield is almost invisible until it is hit. The blow switches it on from the contact outward, most of the way within three frames, and how it was hit decides how it gives way: a cut opens a slit, an arrow a point, an orb leans on it with its whole front.

| Shield | What it is | What a blow does |
| --- | --- | --- |
| Block | Iron filings on a ringing plate | They jump into three figures, one for each note, and fall |
| Barrier | Letters on orbits around a drawn star | They light up one after another, are knocked out of orbit and find their way back |
| Time dodge | A dial on the ground with standing numerals | The hands slow to a stop while the attack passes, then catch up and the numerals fall like dominoes |
| Crack | A thick crystal pane | Cracks run from the contact and stay. The last blow breaks it exactly along them |
| Break | Bronze scales that slam shut over the contact | The first blow tears some out, the second blows the rest away |
| Hex dome | Deep cells that never repeat | Struck cells are driven in, their neighbors come out like pistons, burnt ones stay missing |
| Glass dome | One thin blown wall | It rings, collects cracks, and falls as panes that are dust at the wound and large far from it |
| Prism dome | Cut facets with raised points | Each facet turns once and throws its own color |
| Tide dome | Running water | A crater, a crown of drops and rings of waves. It bursts as a hole that runs open |

The barriers of the library combine 23 sheets (fire, water, wind, sand, storm, web, stained glass, script, eyes, a black hole) with bodies such as stones, scales, ribs, petals, feathers, pages, mirrors and seals. Petals fold over the wound, ribs clench, mirrors turn to it, pages crowd in front of it, ice grows thicker where it was hurt. The seed changes the counts, the layout and the order.

The code lives in `src/combat/wards/`. A pane is one geometry of solid pieces, so what cracks is what flies later. `styles/table.js` names the sheet and the body of every barrier. Everything is a function of time, contact and seed.

## Strikes

Every contact is a strike with its own size. A quick hit reaches 2.5 m, an ultimate one 6.6 m, and the seed varies both. The element decides how it lands:

| Element | The hit | What stays on the ground |
| --- | --- | --- |
| Fire | Tears loose and climbs, sparks rise with the heat | A net of embers that cools plate by plate |
| Ice | Crystals shoot up, stand and break into slabs | Frost that creeps outward |
| Wind | Crescents race around an empty middle and carry dust | Swept grooves |
| Light | Even rays and a tall column | A rosette drawn from the middle |
| Moon | Stones hang in the air, crescents open like phases | Silver craters, the light drains inward |
| Eclipse | Pulls everything in for 0.11 s around a black sun, then lets go | A hole with streaks running into it |

A spell of at least normal power has more in it than a body can take. For a few frames it stands as a ball around the one it hit: a piece of the sun, a crystal, combed air, plain light, a moon with craters, a hole. Then the skin tears and the explosion comes out, all fire at first, until soot closes over it. What flies along the ground also goes on: it parts in front of the body, lies close around it, meets again behind it and runs out as a streak. A beam feeds its ball as long as it lasts, and the ball goes off when the beam ends. A strong spell carries its victim along, as far as there is time before the next blow.

The weapon shapes it as well. A cut opens a slit and sprays in its own plane, an arrow goes through, an orb bursts. The place goes dark while a spell is on its way, the more so the stronger it is, and only what shines itself stays bright. The blow lights everything up, a cloud with its own shadows rolls out of it and light stands in the dust. The camera leans in, is thrown along the blow, shakes and swings back. It trembles as long as a beam pushes.

A beam starts as a needle that finds its target. Then its whole width breaks loose behind it, tears rings out of the air and swells when it hits. A heavy eclipse turns the picture inside out for two drawn frames, at most once in 1.1 s. With `prefers-reduced-motion` the camera stays still and the drawn frames are left out.

`src/combat/strike/` holds the layers: flash, splinters, crown, embers, scar and `wrap.js` for the stream around a body. Matter that every effect may use lives in [`src/core/matter/`](../src/core/matter/): `plume.js` for smoke, `rubble.js` for flying rock, `dome.js` for the ball of power, and `blast.js`, which puts the three together into one blow for any effect of the library. The stream is the exact flow around an egg, so nothing goes through whoever stands in it. `plume.js` marches through the cloud of a strike in 34 steps, 18 on low quality, and `hush.js` says how dark the place is. All live strikes share one table of uniforms and one draw per layer. An element in `strike/natures/` supplies short GLSL parts for the paths, outlines, materials and the mark. Everything is a function of the time since the contact, so a strike looks the same after a seek.

## Ground mist

Use **Mist ON / OFF** in the top toolbar. It starts on when WebGL 2 supports renderable floating-point textures. A disabled button indicates missing GPU support. Toggling keeps the attack, camera, A–B selection and playhead. The link stores the setting, including `mist=false`. The current mist appears in PNG and GIF captures.

Open **Attack → Mist settings** for four percentage sliders. **Density** and **Impact glow** update while dragging. **Height** moves the simulation layers, changing which projectiles touch them. **Gust strength** adjusts how strongly the attack moves the mist. Both physical controls recompute the flow on release and keep the playhead fixed. **Reset** returns all four values to 100%. The settings survive shuffle and are included in copied links.

Arrows and crossbow bolts split the mist to either side of the swept trajectory. A weaker wave travels down at 12 m/s. The shader blends samples spaced 40 cm apart over the first 2.4 m of descent. Each sample follows the original path, including bends and the tail of a missed shot. An arc above the mist leaves a gap in the trail. Launch and impact send separate gusts.

Switching attacks at the same quality reuses the GPU flow targets. The next cast replaces obstacles and forces and starts with a fresh simulation. The studio keeps up to eight recent attack previews within a 20 MiB estimate, or three within 8 MiB on low-memory devices. Manual play bypasses the preview cache. Leaving Combat releases the cached previews.

Each tick builds a signed distance field from the posed bodies, shields, raised barriers and formation dome. The solver reflects inward velocity and preserves tangential flow. It also clips the expanding source so the wave cannot respawn behind cover. The dome sweeps mist into an outer rim during deployment. Its interior remains clear until the breaking hit finishes its hold. Cosmetic fragments do not keep blocking the air.

Dashes drag the fog into two side vortices. A swing follows the weapon tip, a bolt cuts through the air at its flight height and a sustained spell stirs a channel. Each launch pushes air back toward the caster. Contact sends a wave forward. The upper front leads the base, which lags by up to 45 ms. A guard reflects part of the wave. A shattered barrier releases a stronger pulse. A meteor creates a single ground blast even when it strikes several opponents. **Power** and **Force** change the extent and strength of the disturbance.

The GPU simulation follows the ground-flow approach in Atelier Eteru. Combat uses an 80 × 40 m mist field. The 80 m axis runs along the attack. At the maximum 50 m starting distance the field extends another 15 m past each end. Three low slices and five lighter overhead slices store horizontal velocity, density and glow in an RGBA16F atlas. Their centres are 13.5, 40.5, 67.5, 96.5, 129.5, 166.5, 207.5 and 252.5 cm above the ground. [Force inputs](../src/combat/mistForces.js) come from the deterministic cast and event times. [GPU passes](../src/combat/mist.js) inject swept capsules and moving pressure fronts, advect the fields, relax pressure and project velocity at 60 Hz in Auto and Ultra or 30 Hz in Eco. Playback interpolates adjacent steps. Up to nine GPU snapshots accelerate repeat seeks. A first seek into a long take can require replaying earlier steps.

[Rendering](../src/engine/mistVolume.js) samples the eight layers along camera rays up to the scene depth. A cubic B-spline reconstructs the medium across the nonuniform heights before evaluating one continuous density envelope. The ray marcher takes additional samples at grazing angles. Eco, Auto and Ultra use 288 × 144, 480 × 240 and 640 × 320 cells per layer respectively, subject to the device texture limit. Switching mist off releases the flow and volume targets. No CPU fluid fallback runs.

## Playback

- Scrub in seconds or select a clip. Motion, charge, flight or strike and impact share the scene timeline. **Sequencer** adds an individual track per NPC. The marker tooltip gives the precise time for each projectile.
- **Space** toggles playback. **R** restarts. Comma and period step by 1/60 s. **I**, **O** and **P** select and loop a range. **T** folds the tracks. **C** toggles the side and cinematic cameras. **0** resets the camera.
- **M** or the speaker turns on the sound. It follows the playhead, the speed and the pause, and a recorded clip keeps it. Every element has its own voice when it gathers, leaves the hand and lands. A guard rings, a barrier cracks before it breaks, and heavy blows are followed by the ground. The recordings come from [the local bank](../assets/audio/combat/source.json).
- The preview plays the configured sequence automatically. Manual WASD control is disabled. A shared link includes the combat recipe and look.

## Implementation and extension

The cast records each outgoing guard once, including the torso, head, hands and local weapon rotation. [Recovery](../src/actors/recovery.js) blends into the next approach and ends by the ready pose so contact stays on the planned beat. Dashes start and finish with zero travel velocity. [Blade trails](../src/combat/spell/blade/swing.js) use the precomputed blade path and end exactly at the live tip.

[The spells](../src/combat/spell/index.js) cover everything from the start of a cast to the contact: charge, launch, body, wake and the marks on the floor. Every projectile is one row of a [float map](../src/combat/spell/table.js) with its times, its size and 48 samples of the path it really flies. The layers read this map in the vertex shader. A rag shed half a second ago still knows where it came off, any time can be sampled out of order, and a volley of 24 costs as many draws as one orb. The body itself is a [mass](../src/combat/spell/mass.js): one ray march per projectile through a box around the last third of a second of its way. Head and tail are distance fields that run into each other with a smooth minimum, so there is no seam between them. [masses.js](../src/combat/spell/masses.js) lists the layers of each element from the inside out, for example rock and the blaze around it, and [arrows.js](../src/combat/spell/arrows.js) those of an arrow. Their noise comes from one shared [32³ lattice](../src/core/matter/grit.js), because sums of sines look like wax. An arrow tows nothing: the pattern of its wake is fixed to the air and only opens and wears with its age. Loose rock everywhere has the same [shape and surface](../src/core/matter/stone.js), and [blade/masses.js](../src/combat/spell/blade/masses.js) draws the same matter out along an edge. Volleys and low quality take about half of the steps. Any other layer is a recipe for motion plus a [painter](../src/combat/spell/matter.js) for the matter of the element. To add a moving thing, build rows for it and pick the layers. Colours are premultiplied with real opacity, so overlapping pieces cover each other and do not burn out to white. Eteru Survival uses the older `flight.js`, `meteor.js`, `lightning.js` and `volume.js`. Keep their exports as they are.

Weight lives in the motion. `gaits` in `src/combat/plan.js` give each element its own pace to the contact, and `pacePlan` sets it when the scene is built, so a change of element never changes the plan of a fight. Arrows have a pace of their own and drop as far as anything falls in the time they fly. The mass stretches with its own speed and is pressed flat at the contact, except ice, stone and blades. The [smoke of a strike](../src/core/matter/plume.js) is marched in short steps along its skin and lit by the slope of every billow. Each element sets its darkest and palest tone there. [blend.js](../src/core/matter/blend.js) lets thin edges hand their depth over to what stands behind them, so the mist does not cut them out.

Play [Sky Pillar](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=beam&variant=pillar&seed=179) in one shot. Stones around the caster lose their [weight](../src/combat/spell/levity.js), three arms of matter climb around them and bend into the sky, clouds wind up over the target and an eye opens in them ([shader source](../src/combat/spell/beam/heaven.js)). Its light finds the one below, everything holds its breath, and the pillar comes down. Stones also rise around every ultimate spell of a staff.

The action planner in `src/combat/plan.js` produces beats, targets and a stream of events in seconds. Keep release order for emitters and sort events by arrival for reactions. In `cast.js`, sample the actual actor pose at release and impact. Aim at the torso, shield or barrier. The slash is solved at 85% of the blade and its wake follows the segment between base and tip. A dodge leaves a path through the vacated position.

### Sword timing

Choose **Sword** and compare Chain, Rising, Dive and Thrust. A rising cut stays
upward on either shoulder and a plunge finishes downward. The pawn shifts
its weight before the wrist accelerates. A clean strike pauses briefly,
a firm guard checks the blade, and an evasion lets the swing travel farther.
When a group shield breaks, the protector holds through contact and releases
the pose over 0.35 s. The covered allies recover personal guard and movement
over the same interval.

[Stroke profiles](../src/combat/swordMotion.js) solve the wrist, blade and
weight shift in the attacker's local frame. Both hands and the weapon use
the same [rig sockets](../src/actors/grip.js). [Defence windows](../src/combat/swordDefense.js)
divide the interval between consecutive arrivals. This keeps the pawn in
the same pose when seeking through a fast combination in either direction.
The regression cases in [combat-motion.test.mjs](../tests/combat-motion.test.mjs)
cover 60 and 120 Hz, mirrored contacts, retiming, group protection and framing.

`runtime.js` combines the existing actor rig with new combat-specific geometry and materials. Shields come from `wards/`: `personal.js` places the ones that defenders hold, `dome.js` the one over a formation and `defenses.js` the walls that break. The renderer reads the same plan as the UI and MCP. The bounded volume shader in `volume.js`, used by blasts and the two specials, integrates density along the view ray, blends signed distance fields and tests depth against the first dense sample. The timeline and shader clocks can be sampled out of order. `crater.js` shares a cutout with the stage mesh and pools stones across repeated hits on a target. Terrain damage lasts for that take.

The Three.js dependency is pinned in the lockfile. Regenerate the browser copies with `node scripts/three-vendor.mjs` after installing the pinned version. Three.js r187 normalizes the terminal lathe normal. The reviewed normal-only changes affect preset IDs 2711, 2732, 2761, 2778 and 4325.

The editor uses the MIT-licensed NixieFX 0.1.25 math subset for curl flow, variation and charge curves. The optional NixieFX renderer has its own Three.js peer range. To regenerate the independent vendor module, install `nixie-fx@0.1.25` in a scratch directory with `npm install --prefix <scratch> --ignore-scripts --save-exact nixie-fx@0.1.25`, then run `node scripts/nixie.mjs <scratch>/node_modules/nixie-fx`. See [third-party components](../THIRD_PARTY.md).

Use `node --test tests/combat*.test.mjs` for focused checks. For the MCP preview contract see [MCP](MCP.md).
