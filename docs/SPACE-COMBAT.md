# Space Combat

Open [Combat → Space Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space) to stage two mixed fleets. **Fantasy Combat** returns to the [character arena](COMBAT.md). Switching arenas preserves both setups until you leave Combat Studio. Links with a tactic and no explicit roster load the matching formation. Existing links with a ship or weapon and no fleet controls still open a duel.

Try the [carrier group](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=orbit&entry=warp&attacker=aerie&leftWing=kestrel,kestrel,manta&defender=meridian&rightWing=caldera,shrike&response=impact&distance=39&salvos=2&weaponId=5041&fieldId=5021&returnFire=true&counterWeaponId=5043&counterFieldId=5019&screen=14&seed=391), a [six-missile attack on a bow shield](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&weaponId=5039&fieldId=5018&response=absorb&attacker=arbalest&defender=manta&seed=731) or the [siege of a mothership](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&weaponId=5042&fieldId=5028&response=break&attacker=arbalest&leftWing=caldera,manta,shrike&defender=meridian&tactic=wing&entry=pulse&salvos=4&screen=6&distance=23&camera=cinema&seed=143).

## Fleet and flight deck

All 23 hulls use the same local forward axis and model keys across Combat, the [fleet reviewer](REVIEW.md#fleet-review) and [Starfield Command](STARFIELD.md). Caldera carries a counter-rotating rangefinder. Arbalest moves twin coils along its exposed rails. Vesper vents heat along the flanks, Aerie lifts aircraft to its twin launch paths, and Rampart carries a rotating induction drive. The Meridian titan has two independently turning races around an accretion disk on each face. These parts share instanced meshes across the fleet. Compact rendering reduces the detail of the moving parts. The broad Eclipse and vertical Monolith give the camera different profiles at long range. The two Aureole rings rotate in opposite directions and keep moving under a stationary camera.

Keep new turret pivots, muzzle lengths and recoil limits aligned with the plated surface. The fleet batches rotating batteries and engine exhaust. Starfield Command uses its own per-weapon limits and a stern-facing plume while preserving the fleet viewer's default exhaust.

## Stage a battle

**Plans** offers 21 starting formations. Start with **Clash of five fleets**, where every yard sends its ships, **Duel of titans** for two giants alone or **Last stand** for one flagship against a fleet. Try **Broadside** to fire side batteries, **Squadron attack** for a flyby, **Carrier wings** to launch fighters or **Line of battle** for a long-range exchange between a mothership and a carrier.

| Flight plan | What to watch |
| --- | --- |
| [Clash of five fleets](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=armada&entry=warp&attacker=aureole&leftWing=cathedra,rampart,solstice,heron,splinter&defender=leviathan&rightWing=crucible,thresher,anvil,lamprey,rivet&weaponId=5043&fieldId=5018&returnFire=1&counterWeaponId=5040&counterFieldId=5023&response=break&distance=48&salvos=3&screen=14&camera=cinema&seed=12) | Two walls of ships close in. Shields wake under the first volleys, fighters pass low over the hulls, and two capital ships break apart. |
| [Duel of titans](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=titans&entry=warp&attacker=crucible&defender=aureole&weaponId=5043&fieldId=5028&returnFire=1&counterWeaponId=5044&counterFieldId=5020&response=break&distance=24&salvos=3&screen=10&camera=cinema&seed=105) | A beam duel at close range. Watch the loser: hits walk along the hull, the windows fail, and the core goes last. |
| [Last stand](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=laststand&seed=5&camera=cinema) | A flagship and what is left of its escort against a whole fleet. |
| [Asteroid belt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=belt&seed=105) | Opposing wings climb and dive around drifting boulders. The layout reserves space for the hulls and active firing lanes, including the lateral sweep of a missile volley. |
| [Dreadnought raid](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=raid&seed=269) | Four armed fighters lead twelve escorts against one vertical Monolith. They round its flanks and turn their nose guns toward the shield for each pass. |
| [Vertical pincer](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=pincer&seed=391) | One pair dives under a Meridian and a second pair climbs above it. Watch the second salvo strike from behind as the pairs bank for home. |
| [Eclipse crossfire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=eclipse&seed=247) | A wide, crescent-shaped Eclipse banks under a vertical Monolith. The lead pair and their escorts trade volleys, taking turns to fire first. |
| [Carrier wings](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=orbit&seed=391) | The light wing circles the opposing formation in separate inclined orbits. Its carrier retains the slower cadence of a capital ship. |

After a jump the drive cuts out. Small craft restart first. A heavier hull coasts longer before the engines build thrust. Scrub across arrival to inspect the restart or select **Skip** to begin in formation.

| Panel | Controls |
| --- | --- |
| Weapon | Pick the left flagship's weapon. With return fire enabled, the selector above the grid sets the right flagship's weapon. Spread separates a volley on the curved shield. Each ID link opens the individual effect. |
| Shield | Select the right fleet's field and the contact response. With return fire, the upper selector assigns a field to the left fleet. **Shield invisible until hit** (`veil`, 0 to 100, default 100) hides the shields between hits: [asleep until struck](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=duel&attacker=cathedra&defender=crucible&weaponId=5029&fieldId=5027&response=absorb&seed=5&camera=cinema&salvos=2&returnFire=1&counterWeaponId=5038&counterFieldId=5025), [flowers against runes](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=duel&attacker=aureole&defender=leviathan&weaponId=5029&fieldId=5063&response=absorb&seed=5&camera=cinema&salvos=2&returnFire=1&counterWeaponId=5038&counterFieldId=5064), [always in view](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=duel&attacker=cathedra&defender=crucible&weaponId=5029&fieldId=5027&response=absorb&seed=5&camera=cinema&salvos=2&returnFire=1&counterWeaponId=5038&counterFieldId=5025&veil=0). |
| Fleet | Set tactics, arrival, return fire, the fighter screen, salvos, tempo, camera distance, formation distance and impact force. Select each flagship, then assign each wing slot a hull and a weapon. |
| VFX | Adjust the left flagship's weapon palette. Reset restores the weapon colors. Compact reduces particles and geometry detail. |

**C** switches between a fixed side view and a moving cinema camera. The side view keeps a constant position, angle and lens through the entire fight. The cinema camera chooses a pass from the tactic, firing ship and seed. It can bank behind a fighter, sweep along the gun ports in a broadside or rise over a carrier. On a long shot it follows the outgoing weapon. On a quick beam it opens the frame to show the impact.

When both fleets fire, the camera can follow a reply from the other side. The two fleets keep their screen direction. If a ship breaks apart, the camera prioritizes that event over a later shot at an already drifting wreck. Seeking backward or returning from the side view reconstructs the same camera at the same instant.

**K** opens the weapons panel. **L** draws a new formation and loadout. **Shuffle** draws the next setup after each loop. When the selected plan includes a left wing, the lead ship stays with that formation so the wing has room to maneuver. The seed determines the sequence. **Reroll** keeps the chosen ships and effects while changing the environment, flight paths, engine trails, field patterns and debris.

| Class | Hull | Role in the formation |
| --- | --- | --- |
| Interceptor | Kestrel | Smallest escort, fast rolls |
| Fighter | Shrike | Swept wings for close passes |
| Bomber | Manta | Wide flying wing |
| Frigate | Caldera | Armored center with counter-swept fins |
| Destroyer | Arbalest | Long central gun and four armor vanes |
| Cruiser | Vesper | Side gun stations for broadside fire |
| Battleship | Rampart | Heavy armor and staggered gun stations |
| Carrier | Aerie | Launch deck for the fighter screen |
| Carrier | Eclipse | Twin crescent wings, eight gun mounts and two open launch lanes |
| Mothership | Meridian | Ring drive and a long shield over the flight decks |
| Dreadnought | Monolith | Vertical armored hull, twin towers and a tall shield |

These eleven belong to the Vanguard: grey steel with blue livery and lit windows. Four more yards build ships of their own style, each with a small craft, a cruiser and a giant.

| Yard | Style | Hulls |
| --- | --- | --- |
| Solari | White porcelain, gold ribs and sails that turn | Heron, Solstice, Aureole |
| Ironclad | Riveted iron, cranes and an open furnace | Rivet, Anvil, Crucible |
| Brood | Living ships with fins, ribs and glowing veins | Lamprey, Thresher, Leviathan |
| Prism | Crystal from ice blue to rose | Splinter, Prisma, Cathedra |

A capital ship does not vanish in one flash. Fires walk along the hull, the lights go out, the ship holds its breath, and the core blows with the hull as a silhouette in front of it. The ring of the blast throws fighters aside, and burning sections drift on.

Each side has one to six individually armed ships. The fighter screen adds up to 16 small craft per side. In **Dreadnought raid** only the attacking side launches a screen. These fly cover and fire supporting tracers. Only the individually configured ships have health and damage events. Mass affects recoil and hull capacity. If the requested formation distance would place the shields too close, the director increases it to leave a safe gap.

## Sound and camera

Press **M** or use the speaker in the editor to enable sound. The first gesture loads the required sounds from [the local bank](../assets/audio/space/source.json). Each shot, engine restart, flyby, fracture and explosion gets a time and position from the battle. Heavier craft ignite later. Overlapping launches share a voice when they happen close together. Most voices come in two to four takes, so a long salvo does not repeat one file. When a capital ship dies, everything else holds its breath before the core blows. Both arenas share one mixer, `src/combat/mixer.ts`, with an echo of the place and a limiter that keeps the attack of stacked explosions. The [review dashboard](REVIEW.md) mixes the same cues into its stereo MP4 recordings. GIFs and MCP video exports are silent.

For offline production only, `node scripts/combat-sfx.mjs <private-env-file> <space|combat> <new-output-folder> <effect-ids...>` generates missing, named effects through ElevenLabs using `ELEVENLABS_API_KEY` from that file. This optional step consumes account credits. Keep credentials outside the checkout. Normal playback, capture and tests use the bundled audio.

The camera first establishes the opposing lines. It then moves alongside the firing ship, leads its projectile and gives the impact room on screen. The trajectories preserve the direction of the attack, and the camera checks for nearby hulls and rocks. These choices draw on the accounts of [the ILM crew](https://www.ilm.com/rogue-one-scarif-star-wars-interview-knoll-leo-falls-ellis/) and [animation supervisor Hal Hickel](https://www.artofvfx.com/rogue-one-a-star-wars-story-hal-hickel-animation-supervisor-industrial-light-magic/). The flight paths, shot timings and ship designs are original.

## Read the hit

| Response | Timeline and meters at 100% tempo |
| --- | --- |
| Absorb | The shield intercepts the shot and spends charge. Hull HP stays unchanged. |
| Hit and recover | The field takes the hit, then recovers charge after the last contact. |
| Breach | The shield breaks. A hidden field flares under the first salvos and breaks on the middle one, a field in view breaks on the first. The shot continues for 0.24 seconds to an armor plate. The second impulse lifts glowing fragments from the hull and reduces HP. |
| Raise and disperse | The shield assembles before launch, intercepts the volley and holds for 0.76 seconds after the final hit before dispersing. |

Each projectile has its own launch and contact marker. Use the timeline to seek to an individual hit or loop the breach. At zero spread, every projectile in a volley aims at the same spot. At the default 82%, subsequent shots hit different points on the moving ellipsoid. Shield flares, hull strikes, debris and the camera response follow these points.

Moving turrets use the same muzzle position for the barrel and departing shot. Each missile keeps its own launch position. Armor impacts are resolved in local coordinates so glowing scars remain on the struck plate while the ship banks. The six most recent distinct sites cool independently. The final hit starts a rupture at the struck plate, and separated panels inherit the ship's motion.

Salvos are an upper limit. Once a ship runs out of HP it cannot start another salvo. It finishes an already committed burst, then breaks apart. Incoming projectiles still in flight track the drifting wreck. When the opposing fleet is gone, the scene plays out the last impacts. Seeking backward restores the intact ships and their shields.

## Preview with MCP

For a quick test, send `{"combat":{"type":"space","tactic":"belt","seed":105},"frames":6}` to `vfx_preview`. Substitute `raid`, `pincer` or `eclipse` to load the other formations.

Use `vfx_search` with `{"scope":"fleets","query":"carrier"}` or `{"scope":"attacks","filters":{"type":"space"}}`. Results include a reusable `combat` configuration, tags, duration and a `previewUrl`. Search by translated class or formation names, a ship, a weapon or an effect ID. The Space Game catalog provides 18 fields (5017–5028 and 5059–5064) and 16 weapons (5029–5044).

Both `vfx_preview` and `vfx_video` accept a `combat` object. Use `vfx_capabilities` for current ship classes, effect IDs and reaction names. Transparent captures omit the orbit background.

```json
{
  "combat": {
    "type": "space",
    "tactic": "line",
    "entry": "rift",
    "attacker": "meridian",
    "leftWing": ["vesper", "caldera", "shrike"],
    "weaponId": 5040,
    "leftArms": [5034, 5037, 5030],
    "defender": "aerie",
    "rightWing": ["rampart", "arbalest", "kestrel"],
    "fieldId": 5017,
    "returnFire": true,
    "counterWeaponId": 5036,
    "rightArms": [5032, 5041, 5031],
    "counterFieldId": 5026,
    "response": "break",
    "distance": 46,
    "screen": 8,
    "salvos": 2,
    "spread": 82,
    "camera": "cinema",
    "seed": 731
  },
  "times": [0.62, 1.28, 2.44, 3.55, 4.7, 6.7],
  "size": 384
}
```

| Request field | Values |
| --- | --- |
| `attacker`, `defender` | Lowercase hull names from the table above |
| `attackers`, `defenders` | 1–6 including the flagship. Omit to infer the size from the wing. |
| `leftWing`, `rightWing` | Up to five escort hull names on each side |
| `leftArms`, `rightArms` | Weapon IDs for the corresponding wing slots. An omitted slot uses the class default. |
| `tactic` | `duel`, `intercept`, `wing`, `broadside`, `line`, `orbit`, `evasion`, `belt`, `raid`, `pincer`, `eclipse`, `titans`, `armada`, `laststand` |
| `entry` | `warp`, `rift`, `pulse`, `none`. Use `none` to skip the 1.28 second opening at normal tempo. |
| `response` | `absorb`, `impact`, `break`, `raise` |
| `camera`, `cameraRange` | `side` or `cinema`, 65–150% viewing distance |
| `distance`, `force`, `tempo` | 12–100 metres, 30–180% impact force, 60–160% tempo |
| `screen`, `salvos`, `spread` | 0–16 fighters per side (left only for `raid`), 1–4 salvos, 0–100% dispersion |
| `veil` | 0–100, how well the shields hide between hits. Default 100 |

The same seed, controls and playhead reproduce the same flight and camera motion. Example seeds show an ocean planet (731), rings in shadow (391), a gas giant and its moon (105), a volcanic world (621), an eclipse (247) or stellar flares (269).

## Verify changes

Run `node --test tests/combat-space*.test.mjs` to check links, catalog coverage, contact geometry, timing, deterministic seeking, language packs, camera clearance and MCP schemas. For an isolated WebGL test on Windows, set `$env:VFX_BROWSER_TESTS='1'` in PowerShell first. The browser test uses a separate profile and a free local port.
