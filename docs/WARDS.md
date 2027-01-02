# Animated wards

The 49 classic wards and 40 Bastion defenses keep their original IDs. Forty classic previews that used a single frame now start animated. The other nine classic defenses have distinct structures, including a charged kite, a fractured shell and a woven restoration spell. Each existing link, saved composition and MCP reference addresses the same catalog entry.

## Try a shield

Open a preset in the [editor](https://sunnev.github.io/Eteru-ThreeJS-VFX/). Keep the seed fixed while changing its response, then reroll to vary the motion and detail.

| Preset | What to look for |
| --- | --- |
| [Elemental Shield #199](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=199&view=cinema&repeat=1&seed=199&mode=impact) | Streams of water meet in a crest and separate after contact. |
| [Hex cells #802](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=802&view=cinema&repeat=1&seed=802&mode=break&wardBreak=implode) | Fragments converge on the hit. |
| [Wind #809](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=809&view=cinema&repeat=1&seed=809&mode=impact) | The projectile turns as it meets the spinning wall. |
| [Crossed swords #828](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=828&view=cinema&repeat=1&seed=828&mode=break&wardBreak=cleave) | A cut separates the two sides. |
| [Lotus](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=833&view=cinema&repeat=1&seed=833&wardShape=lotus) and [peony](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=833&view=cinema&repeat=1&seed=833&wardShape=peony) | Two petal arrangements share #833. |
| [Sand Barrier #842](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=842&view=cinema&repeat=1&seed=842&mode=impact) | Falling sand and sandstone pillars guard the central hourglass. |
| [Raven #4507](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4507&view=cinema&repeat=1&seed=4507&mode=raise) | Individual feathers assemble, hold and disperse. |

## Controls

The editor URLs use `mode`. Saved settings, published document inputs and compositions use `shieldMode`.

| Value | Motion |
| --- | --- |
| `powered` | Sustained movement, without a projectile. Older `active` links also select it. |
| `impact` | Intercept and recover. Reflecting shields redirect the shot. |
| `absorb` | Draw the energy into the defense. |
| `break` | Break the defense and let the incoming shot through. Select `wardBreak` for fragments (`burst`), inward collapse (`implode`) or a split (`cleave`). |
| `raise` | Assemble, hold and disperse. |
| `still` | Freeze the ward for a still. |

The editor plays `raise` and `break` once by default. Append `&repeat=1` to loop a recording. The input `wardShape` is available on #833 only. For ship defenses see [Space Game](SPACE-GAME.md).

## MCP and implementation

Inspect the published `inputs` using [MCP](MCP.md) and `vfx_get`. An explicit `with` block in a composition can select a response. Without an override, edited `render.params` values survive resolution.

```json
{"with":{"shieldMode":"break","wardBreak":"implode","wardShape":"peony"}}
```

The shared controls live in `src/core/wardModes.js`. Classic designs and search terms live in `src/effects/wards/catalog.js`. The WebGL renderer binds a shape to its impact site, motion and projectile. The Canvas fallback draws simplified silhouettes at the same playback phase. Bastion keeps its own shape collection. Use `node --test tests/classic-wards*.test.mjs tests/bastion*.test.mjs` to check both families and [compare recordings](REVIEW.md) when changing a silhouette.
