# Watercolor Grove

In [Creative Studio](STUDIO.md), search for **Watercolor Grove**, a plant name or an ID. The original tree, spreading tree and bush keep their original seeds and controls at 4928–4930.

## Explore the collection

Each of the 80 new plants has a ten-second wind cycle and three growth stages. Choose **Young**, **Adult** or **Mature** in **Parameters**. Several plants change both their branching and the density of their crown as they grow. **Roll** changes the seed. Return to the numeric ID as the seed to restore the catalog specimen.

| Group | IDs | Examples |
| --- | --- | --- |
| Conifers | 5109–5115 and 5188 | Scots pine, stone pine, spruce, fir and larch |
| Weeping and sculpted trees | 5116–5123 | Willow, weeping birch, cedar and olive |
| Broadleaf trees | 5124–5131 | Oak, beech, maple, ash and horse chestnut |
| Ornamental and fruit trees | 5132–5139 | Cherry, apple, magnolia and wisteria |
| Palms | 5140–5147 | Coconut, date and fan palms |
| Tropical and subtropical plants | 5148–5155 | Baobab, acacia, bamboo and mangrove |
| Shrubs | 5156–5163 | Hazel, juniper, boxwood and holly |
| Flowering shrubs | 5164–5171 | Hydrangea, lilac, wild rose and lavender |
| Ancient oaks | 5172–5179 | Luminous hollows, a double arch, a broken limb and hanging gardens |
| Cliff trees | 5180–5187 | Pine, juniper, oak, maple and cherry anchored on stone |

**Snow cover** adds weight and changes how quickly the branches sway. Compare the same seed at zero and full cover, keeping the camera, growth stage and wind fixed. Follow the first gust at 1.4 seconds, the release of powder, the brief upward stroke and the return to rest. Set wind to zero to see the static load. The cycle gradually restores the snow for the next loop.

**Natural light** mixes physical shading into the original watercolour palette. Try it on a side view of the bark. **Paper grain**, **Leaf glow**, **Wind ribbons** and **Crown delay** control the paint and movement. A pointer can displace the crown in Studio. Use **Walk-behind preview** to inspect the cutaway.

The standalone Studio preview fits ancient oaks into its mountain clearing at one eighth scale. It scales both the plant and the view, preserving branch proportions and the size of the walk-behind figure relative to the tree. Saved effects and authored scenes retain world scale.

## Local review

Run `npm run review:grove` from the VFX checkout with Node, the installed dependencies and a Chromium browser. Open `build/grove-review/stan.html`. Pass a different output directory with `npm run review:grove -- <directory>`. The optional `--atelier` flag includes links to the neighbouring effects gallery and feedback board. Generated portraits, bundles and reviews stay in the output directory.

The review is in Polish. Choose a plant, then drag to orbit, scroll to zoom, or use the camera buttons above the plant. Hold Shift while moving the pointer to touch the leaves. Use the selectors at the lower left for close views and light. The snow comparison links both cameras and synchronises the wind. Space pauses playback, the arrow keys change specimens and Escape leaves the expanded view.

A link can recall the specimen, for example `stan.html#5172/5172/2/0/2.4/0/1/45`. The fields are ID, unsigned seed, stage (0–2), snow percent, wind (0–4.8), paired view (0 or 1), optional close view (0–3) and optional light percent (0, 45 or 100). A saved seed describes the same plant across camera changes and mesh detail levels.

## Renderer notes

- [Catalog](../src/packs/grove/garden/list.js) binds public records to garden variants. The [pack](../src/packs/grove/pack.js) supplies the shared controls, phases and wind cycle. Species definitions and growth functions live together under [families](../src/packs/grove/garden/families/). Preserve existing IDs and variant order when extending the collection.
- [Layout](../src/packs/grove/garden/plan.js) caches at most twelve plant plans. Independent random streams keep branches in place when mesh detail changes. The seed and growth stage select the plan. Snow, the clock and the camera do not reseed it.
- [Framing](../src/packs/grove/garden/framing.js) fits the actual branches, foliage, flowers and cliff faces into the field of view. Studio uses one cached envelope for the entire shot. The review fits the same shapes at the current orbit angle.
- [Structure](../src/packs/grove/garden/structure/) accumulates loads from tips towards the trunk. Shared knots transmit deflection to their children. A bounded cantilever approximation gives each part a sag, extra load, drag and delay. The [wind shader](../src/packs/grove/garden/paint/wind.js) evaluates these at an absolute time for repeatable playback. This is a stylised response, without a rigid-body solver or branch-to-branch collisions.
- [Meshes](../src/packs/grove/garden/mesh/) follow splines with transported cross sections. Large folds displace real wood vertices. Normals follow the slopes between neighbouring rings, including the texture seam. The [shared bark map](../src/packs/grove/garden/paint/relief.js) stores fine tangent normals, relief and crack depth. Fronds, needles, hanging sprays, snow shelves and rock strata have geometry. The soft crowns place instanced sprays at staggered points throughout each lobe. Two triangles meet at a raised diagonal rib that flattens under load. A [shared atlas](../src/packs/grove/garden/paint/impressions.js) holds four painted shapes for oval leaves, oak leaves, needles and petals. Each spray has depth while individual leaves within it are brush marks.
- [Light](../src/packs/grove/garden/paint/volume.js) uses a local 3D field of direct transmission, sky exposure, density and lateral visibility. The alpha channel combines four horizontal rays for reflected light under the canopy. The canopy, bark, ground and shafts share that field. It is calculated once at rest, so broad shadows remain stable as tips move. Resolution falls from 48 to 20 cells per axis over four detail levels. A second [shared 3D field](../src/core/matter/grit.js) breaks up the pigment and patches of snow in the plant’s resting coordinates, including on horizontal branches viewed from above.
- [Rendering](../src/packs/grove/garden/render.js) batches parts by material. At close range an optional alpha-tested depth pass shares the foliage mesh where coverage is high and the extra work fits. The first nonzero snow value allocates the snow mesh. Subsequent changes use the same buffers. `quality: 'eco'` selects at least detail level 2. Call `disposeTree` to release local resources. Atlases are shared.

Run `node --test tests/grove.test.mjs tests/garden.test.mjs tests/survival-grove.test.mjs` to check layout, seeds, resource lifetime, shading data, attachment, pointer response, review framing and mesh budgets. Set `VFX_BROWSER_TESTS=1` to check rendered frames across seed changes and reverse seeks in WebGL.
