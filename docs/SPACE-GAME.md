# Space Game

Open [Space Game](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=space) in the VFX library. The [force fields](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=space-fields) and [space weapons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=space-weapons) each have their own searchable IDs. The links open the public studio. A local editor takes the same addresses after its own origin.

## Compare shield responses

Try the same field with [a charge drawn into the armour](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=731&mode=absorb), [a shock that travels across the cells](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=731&mode=impact) or [a laser passing through the shield](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=731&mode=break). To pick the incoming weapon yourself, open [Space Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space) or see the [fleet guide](SPACE-COMBAT.md).

| ID and field | What to look for |
| --- | --- |
| [5017 Ion Honeycomb](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=5017) | Blue cells lighting up across a sphere |
| [5018 Viridian Bow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5018&view=cinema&repeat=1&seed=5018) | Two green crescents covering the prow |
| [5019 Quasar Lattice](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5019&view=cinema&repeat=1&seed=5019) | Violet light collecting at orbit crossings |
| [5020 Solar Sail](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5020&view=cinema&repeat=1&seed=5020) | Amber ribs around a forward shield |
| [5021 Redoubt Plates](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5021&view=cinema&repeat=1&seed=5021) | A missile exploding against crimson plates |
| [5022 Polar Magnetosphere](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5022&view=cinema&repeat=1&seed=5022) | Charged filaments curving around the poles |
| [5023 Constellation Net](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5023&view=cinema&repeat=1&seed=5023) | Gold strands joining bright stars |
| [5024 Vesper Prism](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5024&view=cinema&repeat=1&seed=5024) | A pulse deflected by diamond facets |
| [5025 Cryo Hull](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5025&view=cinema&repeat=1&seed=5025) | Light following branching fractures |
| [5026 Event Horizon](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5026&view=cinema&repeat=1&seed=5026) | A dark core collapsing at the contact point |
| [5027 Aurora Curtain](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5027&view=cinema&repeat=1&seed=5027) | Emerald ribbons climbing the flanks |
| [5028 Heliocentric Crown](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5028&view=cinema&repeat=1&seed=5028) | Six golden arcs revolving over a second skin |

### Invisible until struck

These six start with nothing but a thin edge of light. Each wakes up in a way of its own.

| ID and field | How it wakes up |
| --- | --- |
| [5059 Stillwater](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5059&view=cinema&repeat=1&seed=5059) | Rings leave the contact, meet at the far side and return, while drops of rain fall behind them |
| [5060 Scarab Mail](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5060&view=cinema&repeat=1&seed=5060) | Folded scales snap flat one after another and close around the hull |
| [5061 Tempest Meridian](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5061&view=cinema&repeat=1&seed=5061) | Lightning crawls to both poles, runs down the meridians and meets at the equator |
| [5062 Nacre Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5062&view=cinema&repeat=1&seed=5062) | A film of oil runs over the hull in fingers and drains off the keel |
| [5063 Night Garden](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5063&view=cinema&repeat=1&seed=5063) | Light climbs hidden stems and opens every bud it reaches |
| [5064 Silent Script](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5064&view=cinema&repeat=1&seed=5064) | Rows of signs are written stroke by stroke, away from the contact |

`veil` sets how well a field hides, from 0 (always in view) to 1 (a breath of light until something lands). It is the **Invisible until hit** slider in the inspector and a part of the link: compare [the honeycomb in view](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=5017&veil=0) with [the same field asleep](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5017&view=cinema&repeat=1&seed=5017&veil=1). The twelve fields above start at 0.7, the six here at 1. A hit gives a white contact, a front that runs around the shell in about 0.35 seconds, the whole pattern behind it, and an ebb that begins at the far side. Hits add up. Heavier weapons light the field brighter and for longer. A field that breaks stands in full for a moment first. `powered`, `still` and the two ends of `raise` keep the field in view, because showing it is what they are for.

Each field defaults to `absorb`. Use `mode=powered` for uninterrupted motion, `impact` to recover after a hit, `break` for penetration, `raise` to build and dissolve the field or `still` to inspect its shape. Break and raise play once by default. In Space Combat, raise also holds the field for 0.76 seconds after the final hit.

For a hit, move the contact with `impactX` and `impactY` in the inspector. Adjust `force` for impact strength, `shockRadius` for the reach of the wave and `spall` for the amount of debris. Zero force leaves the field undisturbed.

## Follow the shot

The gallery gives each shot 0.6 seconds to charge. Set flight time between 0.16 and 2 seconds. For volleys the flight time ends at the first contact.

| ID and weapon | Shape and motion | Default flight |
| --- | --- | ---: |
| [5029 Ruby Lance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5029&view=cinema&repeat=1&seed=5029) | Red laser with a white filament | 0.18 s |
| [5030 Binary Phasers](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5030&view=cinema&repeat=1&seed=5030) | Braided cyan beams | 0.28 s |
| [5031 Arc Dynamo](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5031&view=cinema&repeat=1&seed=5031) | Forked discharges | 0.34 s |
| [5032 Prism Array](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5032&view=cinema&repeat=1&seed=5032) | Five rays that converge at the target | 0.36 s |
| [5033 Gravity Drill](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5033&view=cinema&repeat=1&seed=5033) | Rings travelling down a dark beam | 0.46 s |
| [5034 Helix Cannon](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5034&view=cinema&repeat=1&seed=5034) | A trident whose twin coils spiral out at contact | 0.69 s |
| [5035 Emerald Plasma](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5035&view=cinema&repeat=1&seed=5035) | Green plasma peeling off a sphere | 0.98 s |
| [5036 Sunspot Torpedo](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5036&view=cinema&repeat=1&seed=5036) | Twin streams of solar plasma | 1.14 s |
| [5037 Comet Battery](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5037&view=cinema&repeat=1&seed=5037) | Five comets arriving 70 ms apart | 1.24 s |
| [5038 Pioneer Missile](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5038&view=cinema&repeat=1&seed=5038) | A heavy missile diving into the target | 1.46 s |
| [5039 Kestrel Swarm](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5039&view=cinema&repeat=1&seed=5039) | Six small rockets detonating 95 ms apart | 1.60 s |
| [5040 Null Star](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5040&view=cinema&repeat=1&seed=5040) | An implosion followed by two tilted waves | 1.30 s |
| [5041 Rail Needle](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5041&view=cinema&repeat=1&seed=5041) | A dart tearing through accelerator rings | 0.32 s |
| [5042 Crescent Cutter](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5042&view=cinema&repeat=1&seed=5042) | A pulsing crescent trailing light from each tip | 1.86 s |
| [5043 Pulsar Charge](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5043&view=cinema&repeat=1&seed=5043) | A large star with a broad wake and a second blast | 1.34 s |
| [5044 Photon Fusillade](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5044&view=cinema&repeat=1&seed=5044) | Five golden bolts arriving 110 ms apart | 0.63 s |

Compare [focused rockets](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5039&view=cinema&repeat=1&seed=731&spread=0) with [a wide salvo](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5039&view=cinema&repeat=1&seed=731&spread=1). The first round keeps the selected point. Spread places the remaining contacts around it. The standalone slider uses 0–1 with a default of 0.82. [Space Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&weaponId=5039&fieldId=5018&response=absorb&spread=82&seed=731) uses percentages.

## Drive both effects from one clock

The `spacefield` and `spaceweapon` records use the existing `eteru-vfx/1` document format. Import the lightweight ID lists from `src/packs/space/catalog.js` for menus. Load `src/packs/space/fleet.js` when constructing the scene. The example uses a shared coordinate frame for the gun and the field.

```js
import { Group, Vector3 } from 'three'
import { createSpaceField, createSpaceTargets, createSpaceWeapon } from './src/packs/space/fleet.js'
import { launchDelay, spaceWeapons } from './src/packs/space/catalog.js'

const group = new Group()
const source = {
  id: 5039, seed: 731, spread: 0.82, mode: 'absorb',
  center: new Vector3(5, 2, 0), radii: new Vector3(3, 2, 2),
  point: new Vector3(2, 2, 0), normal: new Vector3(-1, 0, 0),
  from: new Vector3(-9, 2, 0), to: new Vector3(4, 2, 0)
}
const targets = createSpaceTargets(source)
const weapon = createSpaceWeapon(group, { ...source, targets })
const field = createSpaceField(group, { ...source, id: 5017, targets, impact: true })
const { flight } = spaceWeapons.find(row => row.id === source.id)

function seek(seconds) {
  // Update moving anchors in place before recomputing the contacts.
  targets.update()
  const hit = seconds - launchDelay - flight
  field.update(seconds, hit)
  weapon.update(seconds, hit, flight)
}

function dispose() {
  weapon.dispose()
  field.dispose()
}
```

Add `group` to your scene. Pass absolute seconds to `seek`, including when scrubbing backwards. Keep each vector alive. `point` lies on the ellipsoid, and `normal` points out of its surface. For `break`, the shot travels from `point` to `to` in 0.24 seconds. The target set retains each shot's point, normal and destination. Use the same coordinate frame for each set of vectors passed to a renderer.

Pass `veil` to `createSpaceField` to set how well it hides. The default is 1. A fifth argument to `field.update` replaces the contacts of the target set with a list of your own, newest first: `{point, age, weight}` with the point in the frame of the field and the age in seconds. Up to six of them light the shell at once.

For multiple volleys, a third argument to `field.update` sets the signed time since the final hit of the entire sequence. A negative value keeps a raised field active until that hit. Change the palette with `weapon.recolor(['#122457', '#228cff', '#e7ffff'])` or `field.recolor`. Rebuilding with the same seed and seeking to the same time restores the motion. Change the seed to vary the paths, field currents and particle distribution.

## Verify the pack

Run `node --test tests/space.test.mjs` for catalog links, localizations, field timing, moving targets, seek stability and resource cleanup. Use `node scripts/look.mjs --ids 5017-5044 --sheets --out build/space/review` to render contact sheets for the first 28 entries, and `--ids 5059-5064` for the invisible shields.
