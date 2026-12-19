# Surface reactions

Use the WebGL 2 editor. In Just VFX press **K**, choose **Surface reactions**,
open a card and expand its parameters. **Try in Combat** starts a scripted
example using the current seed and the applicable surface controls. Switch
detail in **Combat → VFX**. **Full** and **Compact** share a combat plan.

| Existing card | Solo controls | Combat trigger | Check |
|---|---|---|---|
| #977 Disintegration | Actor or Cloud | Teleport or Blink | The outline, equipment and body share the cut. The actor is absent at the middle of the approach. |
| #518 Charged Puddle | Island, Strip, Split or Dry | Lightning / Chain | A damp path carries a secondary current. A gap stops it. A miss or shield cannot electrify the ground beneath the target. |
| #476 Frozen Wave | Freeze time and Contact across crest | Blade wave, Ice skin | A moving surface solidifies locally. Hit a breakable barrier twice to detach frost. |
| #317 Perfect Parry | Steel or Glass | Sword against a shield or ward | A blade leaves a directional mark. Select Break and three normal hits to see two contacts followed by a direct hit. |
| #4601 Heart of the Asteroid | Waterline from dry to submerged | Meteor / Comet | Shift the shoreline across the landing. A dome interception creates no ground impact. |
| #678 Mana Drain | Return speed in metres per second | Beam / Channel | Damage sends a pulse to the casting hand. Absorption keeps it on the shield. An evade leaves no pulse. |
| #577 Regrowth | Meadow, Stone or Mixed | Sky volley / Rain | Each damaging hit feeds a seed. Misses interrupt the roots. Stone keeps the seed without growing a plant. |

The inputs describe local preview surfaces. Weather, ground moisture and the
shoreline are procedural, with no external terrain or weather service. The
effects use the resolved defense and damage and add no mana, healing or hits.
For a moving hand, return duration uses the launch distance and a bounded
travel time. The moving ribbon itself is sampled by arc length.

For solo studies, choose Full (LOD 0) or Compact (LOD 2). LOD 3 uses the same
compact response. Combat stores its own `compact` flag in copied links. It
reduces particle counts, ribbon subdivisions and volume sampling. Time and
secondary trajectories are sampled directly during scrubbing. The six classic
studies own their supporting layers. The editor still accepts custom layers.
The software 2D fallback continues to use the original family illustrations.

Local examples can be opened by appending these queries to the editor address.

```text
?fx=476&freezeAt=0.65&freezeX=0.45&lod=2&repeat=1
?fx=518&wetPath=split&repeat=1
?combat=meteor&variant=comet&shore=0&compact=1&seed=179
?combat=volley&variant=rain&shots=9&enemies=3&defenses=hit,evade,hit&soil=meadow
```

Run `node --test tests/*reaction*.test.mjs` to check pairing, timing, dry
surfaces, interception, geometry budgets and out-of-order playback.
