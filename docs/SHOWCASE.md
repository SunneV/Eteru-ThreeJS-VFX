# Eteru VFX — Visual Showcase

These previews show WebGL 2 frames rendered by **Eteru VFX** in headless Chromium. Run `npm run dev` and append a preset query such as `?fx=4767` to the local URL to try an effect.

**SunneV** · [X](https://x.com/_SunneV_) · [YouTube](https://www.youtube.com/@SunneV) · [GitHub](https://github.com/SunneV) · [Back to README](../README.md)

---

## Butterfly Storm and Duel of the Summons

| [Butterfly Storm · seed 9](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=9) | [Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons) |
| :---: | :---: |
| [![Butterflies rise over a lake and form a giant butterfly](media/butterfly-storm.webp)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=9) | [![A phoenix and a storm dragon meet above the water](media/duel-of-the-summons.webp)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons) |
| [Try seed 12](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=12) to see the swarm turn the other way. | [Jump to the return of the phoenix](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&t=125.6) or [open the effect](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=cinema). |

## Relic Vault

All **100 relics** have a 3D preview and a timeline with named phases. Search for an ID from **#2701** to **#2800**, or filter the still gallery by **Relic Vault** to open a preset at the pictured moment.

| [Crown of the Oath](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2701&view=cinema&scene=night&repeat=1) | [Dawn Chalice](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2711&view=cinema&scene=night&repeat=1) | [Comet Edge](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2742&view=cinema&scene=night&repeat=1) | [Wings of Return](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2797&view=cinema&scene=night&repeat=1) |
| :---: | :---: | :---: | :---: |
| ![Crown of the Oath](media/spell-2701-crown-of-the-oath.gif) | ![Dawn Chalice](media/spell-2711-dawn-chalice.gif) | ![Comet Edge](media/spell-2742-comet-edge.gif) | ![Wings of Return](media/spell-2797-wings-of-return.gif) |

[View all 100 relics and their live links](RELIC_VAULT.md)

## Water Impacts

![Broadside rolls across the pool before breaking into spray](media/spell-4806-broadside.gif)

| Preset | Motion |
| --- | --- |
| #4805 Undertow Well | A draining vortex rebounds in a thin central jet. |
| #4806 Broadside | A rolling wall tips over and sweeps sideways. |
| #4807 Fault Spring | Three vents burst open along a diagonal fault. |
| #4808 Tidal Scissors | Offset sheets cross and shear apart. |
| #4809 Glass Nautilus | A suspended shell uncoils into the water. |
| #4810 Rain Harp | Ridges in a curtain of rain fall into a traveling wave. |
| #4811 Manta Current | Two wings skim the surface before folding in. |
| #4812 Riptide Relay | Staggered crests strike from three positions. |

### Retime a water impact

Open [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&scene=night&repeat=1) to follow two koi from a whirlpool to a suspended pearl in one continuous shot. Open **Tracks** with `T` and drag the divider before **Cavity**. The first splash, camera movement and contact marker move together. **Reset** on the Effect row restores the original timing.

![The two wakes close around the pearl with editable phase dividers below](media/ui-water-timing.png)

## 1. Animated Spell Gallery (3×3)

Nine signature procedural effects spanning sky judgments, water choreography, light vaults, meteors, lightning, dimensional fractures, living fire, weapon clashes, and multi-element combinations.

| `#4561` · Judgment from Heaven (`8.00 s`) | `#4767` · Heart of the Tide (`10.40 s`) | `#4761` · Golden Firmament (`3.15 s`) |
| :---: | :---: | :---: |
| ![Judgment from Heaven](media/spell-4561-judgment-from-heaven.gif) | ![Heart of the Tide](media/spell-4767-heart-of-the-tide.gif) | ![Golden Firmament](media/spell-4761-golden-firmament.gif) |
| **Sky Judgments** · `?fx=4561` | **Water Choreography** · `?fx=4767` | **Light Vaults** · `?fx=4761` |

| `#4601` · Heart of the Asteroid (`8.60 s`) | `#4785` · Summit Thunderstorm (`4.60 s`) | `#4721` · Firmament Cleaver (`5.60 s`) |
| :---: | :---: | :---: |
| ![Heart of the Asteroid](media/spell-4601-heart-of-the-asteroid.gif) | ![Summit Thunderstorm](media/spell-4785-summit-thunderstorm.gif) | ![Firmament Cleaver](media/spell-4721-firmament-cleaver.gif) |
| **Meteors** · `?fx=4601` | **Electricity** · `?fx=4785` | **Dimensional Fractures** · `?fx=4721` |

| `#4773` · Cinder Sphere (`12.28 s`) | `#2141` · Comet Cross · Crown (`2.18 s`) | `#4549` · Falcon Downpour (`3.78 s`) |
| :---: | :---: | :---: |
| ![Cinder Sphere](media/spell-4773-cinder-sphere.gif) | ![Comet Cross · Crown](media/spell-2141-comet-cross.gif) | ![Falcon Downpour](media/spell-4549-falcon-downpour.gif) |
| **Living Fire** · `?fx=4773` | **Sword & Weapon Clash** · `?fx=2141` | **Combinations** · `?fx=4549` |

---

## 2. Six Render Styles — Side-by-Side Comparison

Every effect in **Eteru VFX** switches live between six post-processing and cadence profiles without changing geometry or deterministic timing:

- **Cinematic** (`?style=cinematic`): high-contrast bloom, dark atmospheric framing, dramatic rim glow.
- **Natural** (`?style=natural`): balanced exposure and neutral tonal curve for grounded engine lighting.
- **Stylized** (`?style=stylized`): heightened chroma and crisp emissive separation.
- **Ink & Glow** (`?style=ink`): comic contour edge lines layered over luminous VFX highlights.
- **Cartoon · Smooth** (`?style=cartoon`): stepped cel luminance bands paired with smooth native frame interpolation.
- **Cartoon · Stepped** (`?style=toon`): stepped cel bands plus 15 fps stepped effect cadence while keeping camera orbits smooth.

### `#4561` · Judgment from Heaven (`t = 4.68 s`)

| Cinematic | Natural | Stylized |
| :---: | :---: | :---: |
| ![#4561 Cinematic](media/style-4561-cinematic.png) | ![#4561 Natural](media/style-4561-natural.png) | ![#4561 Stylized](media/style-4561-stylized.png) |
| Ink & Glow | Cartoon · Smooth | Cartoon · Stepped |
| ![#4561 Ink & Glow](media/style-4561-ink.png) | ![#4561 Cartoon Smooth](media/style-4561-cartoon.png) | ![#4561 Cartoon Stepped](media/style-4561-toon.png) |

### `#4721` · Firmament Cleaver (`t = 2.82 s`)

| Cinematic | Natural | Stylized |
| :---: | :---: | :---: |
| ![#4721 Cinematic](media/style-4721-cinematic.png) | ![#4721 Natural](media/style-4721-natural.png) | ![#4721 Stylized](media/style-4721-stylized.png) |
| Ink & Glow | Cartoon · Smooth | Cartoon · Stepped |
| ![#4721 Ink & Glow](media/style-4721-ink.png) | ![#4721 Cartoon Smooth](media/style-4721-cartoon.png) | ![#4721 Cartoon Stepped](media/style-4721-toon.png) |

---

## 3. Stage & Lighting Environments (`#4761` · Golden Firmament at `t = 1.80 s`)

Switch backdrop geometry, horizon mist, and ambient lighting polarity on the fly (`?scene=slate|night|dusk|day|studio|none`) to preview readability against both dark fantasy skylines and bright daylight terrain.

| Slate (`?scene=slate`) | Night (`?scene=night`) |
| :---: | :---: |
| ![Slate Stage](media/scene-4761-slate.png) | ![Night Stage](media/scene-4761-night.png) |
| Dusk (`?scene=dusk`) | Day (`?scene=day`) |
| ![Dusk Stage](media/scene-4761-dusk.png) | ![Day Stage](media/scene-4761-day.png) |

---

## 4. Deterministic Timeline Progression (`#4561` · Judgment from Heaven)

Scrubbing any timestamp recomputes exact procedural state with zero accumulated error, making it easy to inspect wind-up glyphs, descent geometry, ground detonation, and lingering shock waves frame by frame.

| Phase 1 · `1.20 s` (Summon Seal) | Phase 2 · `3.95 s` (Sky Convergence) |
| :---: | :---: |
| ![Phase 1](media/phase-4561-1.png) | ![Phase 2](media/phase-4561-2.png) |
| Phase 3 · `4.68 s` (Impact Core) | Phase 4 · `5.55 s` (Shock Wave) |
| ![Phase 3](media/phase-4561-3.png) | ![Phase 4](media/phase-4561-4.png) |

---

## 5. Generator controls

### Full-window preview
**Heart of the Tide** (`#4767`) at 4.48 s. The preview fills the window behind the controls. Open **Wind** to adjust airflow, or choose another preset from **Effects**. Drag either panel by its header and double-click the header to reset its position.

![Heart of the Tide with compact playback and two floating panels](media/ui-editor.png)

### Parameters and playback tracks (`T`)
**Conductor chain** (`#4792`) at 1.74 s. Use **Tune** to adjust voltage, arc thickness and branch count. Open **Tracks** to inspect the timing of the effect, camera and contacts. Set a range with `I` and `O` and press `P` to loop it.

![Conductor chain with Tune open and all three playback tracks visible](media/ui-tracks.png)

### 5-Pillar Effect Library (`K`)
Search by `#ID`, element, scale or contact. The library groups 5,223 presets into 3,695 cards across 75 categories.

![Effect Library](media/ui-library.png)

### Style Picker & Live Thumbnail Previews
Choose **Style → Compare 6 styles** to compare the same frame of Heart of the Tide across all six render styles.

![Style Comparison UI](media/ui-style-compare.png)

### JavaScript Catalog Modal (`J`)
Filterable English JSON/JS index (`name`, `type`, `description`, `playback`, `durationSeconds`) across all 5,223 presets.

![JavaScript Catalog](media/ui-js-catalog.png)

### About & Shortcuts Dialog (`?` → **Keyboard shortcuts**)
The help window lists shortcuts and links to the source code and licenses. The X, YouTube and GitHub icons beside **SunneV** link to the creator profiles.

![About and Shortcuts](media/ui-about.png)
