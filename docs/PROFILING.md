# WebGL profiling and optimization

Use `vfx_profile` to investigate expensive moments in an effect, composition or scene. It opens the same headless Chromium renderer as MCP previews. Pass a document in `doc`, or a catalog, workspace or shared editor reference in `ref`. For `editor:active`, supply the revision from `vfx_editor`.

## Capture a baseline

This request samples approach, contact, and recovery in Hoshi Fall.

```json
{
  "ref": "fx:4824",
  "times": [0.57, 0.78, 0.96, 1.35],
  "width": 960,
  "height": 540,
  "repeats": 3,
  "budget_ms": 16.67,
  "draw_call_budget": 80,
  "heatmap": true
}
```

The default is six evenly spaced samples at 640 × 360 and one measured pass. Choose either `frames` or `times` in seconds. Use 1–24 samples, 1–5 repeats, a width of 64–1920 and a height of 64–1080. The optional `settings` object accepts the same editor overrides as a preview. Record the browser, device, dimensions, settings and times when comparing results. Compare equivalent samples on the same machine.

## Read the measurements

The renderer warms each requested time once before timing. Each repetition walks the full sequence. The summary contains arithmetic means and nearest-rank p95 values. The `frames` array contains means per sample. The time and draw-call budgets default to 16.67 ms and 120 calls. The budget flags compare those thresholds with p95.

| Field | Scope |
| --- | --- |
| `backend` | WebGL version and renderer string, with a flag for known software rasterizers |
| `cpuMs` | Elapsed main-thread time to update and submit the stage, including driver stalls |
| `gpuMs` | WebGL 2 elapsed-time query spanning the frame, converted from nanoseconds |
| `syncedMs` | Wall time through a blocking one-pixel readback, including submission and synchronization |
| `drawCalls`, `triangles`, `points`, `lines` | Three.js counters summed across the whole stage and its post-processing passes |
| `overdraw.drawCalls`, `overdraw.triangles` | VFX-only draws and triangles from the main camera on a separate replay |

GPU timing requires `EXT_disjoint_timer_query_webgl2`. An unavailable extension, invalid sample, disjoint clock or timeout clears the GPU results for that run. Inspect `gpu.available`, `gpu.source`, `gpu.samples` and `gpu.reason`. In this case `gpuMs` is null, and `budget.timeSource` reports `syncedMs`. That fallback includes synchronization overhead. It cannot establish GPU execution time. Profiling forces completed frames and cannot predict sustained gameplay FPS.

## Verify a renderer change

Keep the browser, device, dimensions, camera, sample times and preset IDs fixed. Warm both versions and alternate their order across paired trials. Record medians for GPU, CPU and synchronized times separately. Compare the same effect and the same work in each pair. A change to draw count or triangle count needs an explanation even when elapsed time improves.

Use the [catalog and pixel checks](EXTENDING.md#verification--packaging) together. The catalog fingerprints cover geometry, transforms, materials and public uniforms. They report changes to shader text separately. The pixel comparison reports both the number of differing images and the number outside the tolerance. For exact matching, check missing frames, the browser and GPU identities and the number of changed images. If a channel differs by one level, rerun the unchanged source at that time to establish repeatability. Keep both captures.

The editor measurement in `scripts/measure/browser.mjs` waits for a WebGL draw with the selected preset ID in the toolbar before reading back a pixel. Each opening records `waited`, the additional frames after the first frame. A missing selection or draw fails the run. Compare new and old versions with the same measurement code, especially when loading a runtime for the first time. The quick list starts fetching a pack when a search has a single result. The preview still waits for the input to settle.

For changes to blending, fragment rejection or ray marching, also compare isolated RGBA8 and floating-point targets over dark and bright backgrounds. Include grazing camera angles and views from inside the volume. A matched final color can still hide a difference in depth or HDR values that affects a later pass.

## Interpret the heatmap

The diagnostic replay captures the active director camera before it is restored. It renders to a single-sample RGBA8 target. Non-effect meshes still contribute depth. VFX materials retain their own vertex animation, culling, depth testing and shader discards. An additive output counts each surviving write. Green-channel counts identify transparent materials. This replay runs outside the timing interval.

The image shows the sample with the most VFX writes. Read `heatmap.time` and `heatmap.legend`. Disabling `heatmap` omits the PNG while retaining measurements.

| Color | Writes at one pixel |
| --- | --- |
| Navy | 0 |
| Blue | 1 |
| Cyan | 2–3 |
| Amber | 4–7 |
| Red | 8–15 |
| Pink | 16–31 |
| White | 32–255 |

`fragments` counts surviving writes, including zero-alpha shader outputs that did not discard. `coverage` is the covered fraction of the frame. `mean` divides writes by all pixels and `onCovered` divides by covered pixels. `overlap` counts pixels written more than once. `peak` is the highest count across all samples. The counter clamps at 255. When `saturated` is positive, read totals as lower bounds. The diagnostic excludes post effects and does not count rejected fragments, shader instructions, MSAA sub-samples or the cost of the depth-fade sampling pass. A custom shader with an unsupported fragment output returns an error.

## Propose a lower-cost document

Call `vfx_optimize` with the same sample settings. This example keeps 65% of the supported secondary particle budget.

```json
{
  "ref": "fx:1",
  "times": [0.57, 0.96, 1.35],
  "repeats": 3,
  "factor": 0.65,
  "save_as": "dust-lite"
}
```

The optional factor ranges from 0.25 to 0.95. The default is 0.65 when a budget is exceeded or covered pixels average over four writes, and 0.82 otherwise. Put source density in the document so a settings override cannot mask the proposed value. The optimizer targets emitter density and decorative counts such as sparks, embers and droplets. It preserves action counts and event timing. Changed references are inlined locally with provenance in `detached`. Review that list before accepting a proposal.

The second pass uses the same dimensions, settings and times. The proposal requires at least one lower mean VFX count among fragment writes, triangles and calls, with none of the other counts increasing. With two or more repeats, a GPU increase exceeding both 0.25 ms and 20% of the baseline mean also blocks the proposal if GPU p95 rises. Check `verification.timing` for smaller timing differences. A reduced geometry workload alone cannot guarantee a faster frame.

The visual check compares 64 × 36 RGBA thumbnails at matched times. Each frame must retain at least 60% of the source pixel coverage and keep normalized mean absolute error at or below 0.06. Review the full-size result before publishing. The thumbnail check can miss fine details. For matched full-size image differences, use `vfx_compare`.

A successful result includes `before`, `after`, `changes`, `verification` and a validated proposal. The PNGs show each version's busiest sample, which may occur at different times. Use a single shared time for paired heatmaps. Omit `save_as` to avoid writing a draft. A rejected or unsupported candidate returns `proposal:false` with a reason and writes no draft.
