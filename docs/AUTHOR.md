# Creative Studio authoring over MCP

Use `vfx_gizmo` for a precise change, `vfx_director` to stage one spell, and `vfx_variants` to compare takes. All three accept a catalog or workspace `ref`, or an inline `doc` in the `eteru-vfx/1` format. Supply exactly one source. These tools operate on effects and compositions. For a scene, extract a timed effect with its `scene-fx:<scene>/<actor>` reference or edit the scene document with `vfx_edit`.

A published effect becomes an editable composition with its original catalog reference in `origin`. The catalog stays unchanged. A batch produces one validated proposal. Pass `save_as` to store the first result as a workspace draft. Use a fresh name to keep previous drafts.

## Work on the selected layer

1. In Creative Studio, connect Live and share the project.
2. Call `vfx_editor`. Read the current revision, layer alias and document.
3. Send the revision with `ref: "editor:active"`. The default layer is the shared selection. Specify `layer` to target another alias. An individual edit can override that choice with a different alias or `"$selected"`.
4. Review the proposal in Live. After a conflict, read the current revision again and rebase the changes.

For example, the following `vfx_gizmo` request shifts the complete trajectory across the floor, then rotates and scales the shared selection. Replace the revision with the one from `vfx_editor`.

```json
{
  "ref": "editor:active",
  "revision": "revision-from-vfx-editor",
  "edits": [
    {"handle": "move", "axis": "xz", "delta": [1.25, -0.5]},
    {"handle": "rotate", "axis": "y", "value": 35},
    {"handle": "scale", "value": 1.15}
  ]
}
```

Outside Live, a single layer or the main layer of a published preset is selected automatically. For a composition with several independent layers, pass its exact `layer` alias. All inputs refer to the document being edited. Camera and timeline operations can be combined with layer operations.

## Gizmo reference

`edits` accepts 1–64 operations in order. Coordinates use metres with Y up. For anchored layers the transform is relative to the anchor. Rotation and camera roll use degrees at the tool boundary. Layer rotation is stored in radians. A time fraction of 0.6 in a five-second take is three seconds. All indices start at zero.

Use `value` to set an absolute value or `delta` for a relative scalar or vector. Supply one number for `x`, `y` or `z`, a pair for `xy`, `xz` or `yz`, and a triple for `xyz` or `free` (the default). Structured values merge with the existing properties. Use `vfx_schema` for the renderer's parameter ranges and document fields.

| Handle | Operation |
| --- | --- |
| `move`, `rotate`, `scale` | Apply an axis, plane or free transform. Move translates every explicit path endpoint and knot. A scalar scale applies uniformly. |
| `radius`, `spread` | Set a radius in metres or the fan arc in degrees. Radius edits the array, the effect's radius parameter or the viewport scale proxy in that order. Spread creates a three-way fan when necessary. |
| `array` | Merge an array specification such as `{"pattern":"ring","count":6,"radius":2.5,"stagger":0.04}`. |
| `motion` | Merge flight settings including `mode`, `ease`, `frontAxis`, `orientToPath`, `bend`, `detachAt`, `swerve`, `spinDeg` and orbit parameters. |
| `from`, `to`, `apex` | Move an endpoint or set the arc height. An orbit uses `to` as its centre. |
| `path` | Set 2–16 XYZ knots or use `action:"reverse"`. The first and last points stay synchronized with the trajectory endpoints. |
| `stroke` | Fit 2–1024 world-space samples to a freehand path with up to 16 knots. The editor's simplifier preserves endpoints and prioritizes large bends. Use `path` for exact points. |
| `knot` | Move the knot at `index`, optionally on an axis. Use `action:"insert"` after an existing index with a new XYZ value or omit the value for an interpolated point. Use `action:"remove"` to delete a knot. |
| `clip`, `start`, `end`, `speed` | Set a normalized `[start,end]`, slide it with a scalar `delta`, trim either boundary or set the child speed multiplier. |
| `duration` | Set the composition length in seconds. Normalized windows and keys keep their relative timing. |
| `marker` | Set a beat by `id` and fraction, or pass `{"at":0.6,"label":"Hit","color":"#ffbe56"}`. Moving it shifts linked clips. An edit that would push them outside the take fails. Removing a beat detaches its clips. |
| `camera` | Set `at`, `shake`, `travel`, `impactBlur`, `holdMs` or the static `eye`, `aim`, `fov`, `roll`. Use `action:"remove"` to reset the track. |
| `cameraKey` | Select by `at` or `index`. Set eye, aim, FOV, roll and ease in `value`. A partial key samples the current pose. Move a key with its index and new `at`. Use `insert` to reject a collision or `remove` to delete a key. |
| `postFx`, `timeWarp` | Append a cue with `value.at:[start,end]`, or edit by `index`. Actions include `insert`, `duplicate` and `remove`. Warp cues require a positive `rate`. |
| `envelope` | Set entry/exit styles, fade fractions, intensity and scale curves. |
| `params`, `colorDirector` | Merge inline renderer parameters or the composition's color settings. |
| `layer` | Edit `anchor`, `beatAnchor`, `group`, `mute`, `solo` or `colorRole`. To unlink an optional field, assign null. Use `action:"remove"` to remove the track. |
| `duplicate`, `reorder` | Copy the target with an optional new alias in `id`, or move it to the destination `index`. The response lists resulting aliases in `edited`. |
| `merge`, `split` | Group an array of layer aliases from `value` into a nested composition or split the targeted group into its child tracks. |

This batch creates a spline, adjusts a single control point, and sets an impact pose and timed bloom in one proposal.

```json
{
  "ref": 4813,
  "save_as": "loom-arc",
  "edits": [
    {"handle":"path","value":[[-2,1,0],[0,2,1],[2,0.2,0]]},
    {"handle":"knot","index":1,"axis":"y","delta":0.4},
    {"handle":"motion","value":{"ease":"sineInOut","orientToPath":true}},
    {"handle":"clip","value":[0.15,0.62]},
    {"handle":"marker","id":"impact","value":0.62},
    {"handle":"camera","value":{"at":0.62,"holdMs":135,"shake":0.54,"impactBlur":0.8}},
    {"handle":"cameraKey","at":0,"value":{"eye":[0,3,9],"aim":[0,1.3,0],"fov":42}},
    {"handle":"cameraKey","at":0.62,"value":{"eye":[4,2,6],"aim":[2,0.2,0],"fov":38}},
    {"handle":"postFx","value":{"at":[0.58,0.66],"bloomSpike":1.1}}
  ]
}
```

## Choose a purpose

Both `vfx_director` and `vfx_variants` accept `purpose`. The default `projectile` keeps the source renderer and stages a flight. The other five purposes use `to` as the ground centre in metres. By default they use the selected layer's X and Z at ground level. Only a projectile accepts `from` or `path`.

**Stationary purposes replace the selected renderer** with a native block while keeping its alias, palette and seed. This allows a single ground warning to use a single quad even when the source is a complex explosion. Set `preserve_core:true` to keep the original renderer at the centre in addition to the purpose layers. Its original appearance and rendering cost remain. Unrelated tracks, camera keys at other times and existing post-processing clips are retained.

| Purpose | Choreography | Native layers for the directed part |
| --- | --- | --- |
| `projectile` | Charge, travel, contact, release | Source plus four accents |
| `detonation` | Contracting fuse, hot core, pressure wave and rising smoke | Flash, seal, ring, volume plume |
| `healing` | Inward seal and rising wisps with soft local light | Aura, seal, one light without a flare |
| `shield` | A fixed perimeter and a growing unbroken dome | Barrier and seal |
| `ground-marker` | A steady overhead warning with a clear deadline | One horizontal ring, no extra lights |
| `atmosphere` | Low drifting volume in a faint shaft of dust | Volume plume and dust shaft |

For example, call `vfx_variants` with `{"ref":4813,"purpose":"shield","styles":["swift","heavy"],"to":[0,0,1]}`. Inspect `plan.purpose`, `plan.choreography`, `plan.lighting` and `plan.core` for the staging and source decision. For stationary takes `plan.roles` lists each native layer. The `impact` fraction marks the deadline, full guard or illumination peak in quiet takes. Their camera has no added shake, hold or impact blur.

## Direct a projectile and compare takes

`vfx_director` stages the target as a single cast. It replaces that layer's flight and timing, sets the take to one-shot playback, and adds four native layers for charging, the wake, contact and release. It updates launch and impact markers, places five camera keys and adds a post-processing cue. Existing keys at other times and unrelated layers are retained. The target must be visible, unanchored, and have room for four more layers. A timeline with too few free camera keys is rejected.

```json
{
  "ref": 4813,
  "name": "Sun lance",
  "duration": 4,
  "style": "heavy",
  "from": [-2.4,1.3,0],
  "to": [2.4,0.28,0],
  "impact": 0.6
}
```

Optional `impact` is a display-time fraction from 0.2 to 0.86. An explicit `path` of 2–16 world-space points replaces the optional `from` and `to`. The returned `plan` gives the targeted layer, added aliases, launch and contact fractions, impact time in seconds, hold length and key count. For existing time warps the layer windows use `simLaunch` and `simImpact`, while the camera and post cue use display time.

| Style | Direction |
| --- | --- |
| `precise` | A shallow rise, smooth release and short hold. Default for a single cast. |
| `swift` | A low, accelerating approach and quick recovery. |
| `heavy` | A high arc, stronger contact and longer hold. |
| `spiral` | A curved, winding approach and a more pronounced camera roll. |

`vfx_variants` accepts the same staging parameters with `styles` instead of `style`. Supply two to four distinct styles. Each take starts from the same source, seed and palette. The default comparison uses swift, heavy and spiral.

```json
{"ref":4813,"duration":4,"styles":["precise","heavy","spiral"],"save_as":"loom-first"}
```

The first take is the proposal and optional saved draft. Each entry in `variants` includes `name`, `doc` and `plan`. To compare the frames, pass each `doc` to `vfx_preview` using the same display times, or use its own `plan.impactSeconds` for contact. Pass a fixed `impact` to align the strikes across all takes.
