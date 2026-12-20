# Volume Atlas

Open **Creative → Library → Minis**. Search for a source spell or combine words such as **ice facets**, **ring hit** and **flame build**. Drag a result to the grid or the timeline. Each mini has an independent transform, palette and time window. Open the corresponding **Preset** for the complete choreography. The layers button exposes the original draw groups. **Blocks** conversion maps the motifs below to editable native approximations.

The [00GameDevs gallery by @00vchannel](https://00gamedevs.com/en/) listed 99 effects on 2026-12-20. Each row links to its reference. Aurora Loom is an additional Eteru study. The pack uses original geometry, shaders and timing. The default build contains no website modules or reference images.

## What to reuse

- **Four volume materials** integrate glow, vapour, flame or a hollow wave through rotated ellipsoids. The depth pass clips the integration interval against opaque scenery. Low detail uses six samples per ray and full detail uses twelve.
- **Seven geometry channels** supply rings, light trails, facets, fragments, beads, tiles and spikes. Isolated geometry carries its own local density. Three single-material smoke studies already work as complete units.
- **561 minis** are drawn from the 97 multi-channel studies. Build and Hit clips isolate the lead-in and release. A repeated motion appears once on the shelf. Run `node scripts/atlas-minis.mjs` to check the index or append `--write` after editing choreography.
- **Combat** uses the Crescent Furrows attack, three direct-hit responses and five native wards. See [Combat Studio](COMBAT.md). Other entries remain reusable VFX and Creative layers.

Try **Hoarfrost Pike** for an assembled projectile with a separate shatter and frost front. The older **Ice Lance** carries a simple trail. **Rime March** sequences the collapse of each spire through fog, while **Ice Ridge** follows a running ground fracture. **Storm Tether** keeps both endpoints connected, while **Chain Lightning** jumps between targets.

## Carmine Florist

[Watercolor Rose](https://00gamedevs.com/en/effects/watercolor-rose/) by [@00GameDevs](https://x.com/00GameDevs) inspired the layered brushwork. The stem sockets, petal surfaces and flame volumes are built procedurally.

| Take | Roses | Petals on flowers | Leaves |
| --- | ---: | ---: | ---: |
| [Carmine · Seed 15](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&seed=15&theme=carmine&view=cinema&repeat=1) | 2 | 51 | 17 |
| [Ice · Seed 4868](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&seed=4868&theme=ice&view=cinema&repeat=1) | 3 | 75 | 27 |
| [Amber · Seed 2025](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&seed=2025&theme=amber&view=cinema&repeat=1) | 4 | 94 | 33 |
| [Violet · Seed 98](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&seed=98&theme=violet&view=cinema&repeat=1) | 5 | 101 | 38 |

Four satellite counts, twelve central petal counts and eight central leaf counts give **384 combinations** before varying placement, tilt, branch size, opening time and loose petals. The published seed retains its original three-flower arrangement. The renderer uses the same sockets at every quality level.

Use **Colors** to apply a whole palette, then adjust petals, leaves or aura independently. Ice adds rising crystal shards, low mist and a cold flame core. Try [crimson petals, amber foliage and ice](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4868&seed=98&leaves=amber&aura=ice&flame=ice&view=cinema&repeat=1). Changing colors preserves the seed.

## Motion and interaction

**Study and physics** in the preset editor and **Motion** in Creative expose gravity, a shape morph, signed point force and local XYZ. Gravity softens at the floor. A positive point force pushes material away and a negative one attracts it. The controls deform stroke endpoints and the axes of density volumes. Changing the speed within a phase keeps the authored contact time. Light, fire and vapour have separate release curves.

**Helios Crucible** lasts 21 seconds. The blade dissolves from the tip down. Its particles move along streamlines of interacting vortex filaments, gather into a four-petal core and ignite. The beam moves from first contact at 13.18 s through the end of the sweep at 17.7 s. Six bursts run along the hot seam and cool into smoke. The vortex model is a reduced flow simulation with prescribed lift and gathering.

Hover over **Parting Veil** to part the mist along the ground or **Cinder Deflection** to steer new flame parcels around the target. Drag to orbit. Leaving the canvas restores automatic motion after the trail fades. Recent gestures live in the current preview only.

## Optional local comparison

Set the VFX_ATLAS_REFERENCES environment variable to a trusted local directory with catalog.json and originals/<slug>.js, then run node scripts/build.mjs and node scripts/serve.mjs --dir dist. Open /compare/index.html?fx=4832 on the local server. The optional build includes the 99 MIT modules in a separate comparison page with independent cameras and clocks. It verifies the local files against their declared SHA-256 values. The default editor and standalone Eteru exports work independently.

## Interpretation limits

The two impact frames use scene-space ink, rays and expanding shells. They do not recolour the whole viewport. The glass cuts and singularities bend paths and split facets without sampling the background image. The weapon studies use a demonstration blade. Parting Veil follows a repeatable path when the pointer is outside the preview. Use Combat mist for live interactions.

## Index

The preset column gives Eteru IDs. The last column lists motifs for editing. Mini counts exclude shared channels already available under an earlier study.

### Beams, projectiles and blades

| Preset | Reference | Use | Motion and depth | Minis | Motifs |
| --- | --- | --- | --- | ---: | --- |
| 4826 · Copper Loom | [Threadwoven Beam](https://00gamedevs.com/en/effects/continuous-beam/) | beam | Fine wires wind around a white trunk and unwind into a shower of red sparks at the far end. | 4 | beam, trail, sparks |
| 4827 · Pulse Relay | [Ringpulse Ray](https://00gamedevs.com/en/effects/pulse-beam/) | beam | Pulses leap between light wells as hoops of plasma slide along the beam. | 5 | beam, orb, wave |
| 4828 · Dawn Cannon | [Charged Light Cannon](https://00gamedevs.com/en/effects/charged-beam/) | beam | A dense reservoir of light snaps open and drives expanding shock fronts into a target. | 10 | orb, beam, impact, wave |
| 4829 · Daybreak Lens | [Solar Halo Beam](https://00gamedevs.com/en/effects/radiant-beam/) | beam | A golden aperture focuses a column of light that unfurls into overlapping petals at contact. | 5 | beam, runes, flower |
| 4830 · Hollow Veins | [Dark Energy Siphon](https://00gamedevs.com/en/effects/soul-siphon/) | beam | Dark pulses spiral back from the target and accumulate in a slowly swelling reservoir. | 5 | beam, orb, trail |
| 4831 · Bile Fountain | [Corrosive Venom Jet](https://00gamedevs.com/en/effects/venom-stream/) | beam | A twisting jet of poisonous vapour carries droplets in a high arc that breaks into spray. | 4 | beam, trail, sparks |
| 4832 · Helios Crucible | [Starblade Cataclysm](https://00gamedevs.com/en/effects/starblade-cataclysm/) | beam | A sword unravels into a vortex of stars. Four petals ignite, sweep a beam across the ground and trigger six eruptions. | 10 | blades, vortex, flower, beam, cracks, impact, smoke |
| 4833 · Cinder Deflection | [Anime Flame Flow](https://00gamedevs.com/en/effects/anime-flame-shield/) | beam | Aim with the pointer. The fire stream wraps around the sphere, sheds sparks and cools into smoke. | 9 | beam, shield, smoke |
| 4834 · Event Horizon Lance | [Dark Annihilation Beam](https://00gamedevs.com/en/effects/dark-annihilation-beam/) | beam | A dark sphere gathers spiralling energy and vents a red jet above a trail of shattered stone. | 9 | orb, vortex, beam, cracks |
| 4835 · Forked Current | [Forked Lightning Stream](https://00gamedevs.com/en/effects/arc-ray/) | lightning | A sharp plasma channel forks into short branches that jump out of the main plane. | 4 | beam, lightning, sparks |
| 4836 · Storm Tether | [Sustained Arc](https://00gamedevs.com/en/effects/sustained-arc/) | lightning | Spherical electrodes hold a braided arc across a cloud of ionized air. | 4 | orb, beam, lightning |
| 4837 · Coal Comet | [Blazing Fireball](https://00gamedevs.com/en/effects/fireball/) | projectile | A hot shell draws a rolling tail behind the core and opens into arcs above glowing fissures. | 6 | orb, trail, sparks, cracks |
| 4838 · Ion Needle | [Plasma Dart](https://00gamedevs.com/en/effects/plasma-bolt/) | projectile | A dart pierces the air between twisting filaments and leaves a wake of charged gas. | 5 | lightning, trail, sparks |
| 4839 · Rime Splinter | [Frostcrystal Dart](https://00gamedevs.com/en/effects/ice-shard/) | projectile | A cluster of ice points spins inside a cold wake and sheds smaller fragments on its way down. | 5 | crystals, trail, smoke |
| 4840 · Trinity Cipher | [Runic Crystal Missiles](https://00gamedevs.com/en/effects/arcane-missile/) | projectile | Three crystals orbit a common axis, drawing helical runes through a veil of violet light. | 7 | crystals, runes, trail |
| 4841 · Glacier Saw | [Crystal-Toothed Ice Wheel](https://00gamedevs.com/en/effects/frost-wheel/) | projectile | An open rotor scatters ice dust from a spinning crown of teeth set in a frosted rim. | 6 | crystals, wave, trail |
| 4842 · Umbral Return | [Afterimage Glaive](https://00gamedevs.com/en/effects/shadow-glaive/) | projectile | A crescent rolls forward in a purple haze, each receding echo shedding slivers of shadow. | 3 | blades, trail, smoke |
| 4843 · Zephyr Drill | [Spiraling Wind Spear](https://00gamedevs.com/en/effects/spiral-gale/) | projectile | Tapered streams braid into a wind spear around a pressurized core and scatter on arrival. | 4 | vortex, trail, wave |
| 4844 · Thunder Fletching | [Golden-Bladed Lightning Arrow](https://00gamedevs.com/en/effects/electric-magic-arrow-strike/) | projectile | A gilded arrow charges inside electric coils and discharges through two crossing rings. | 6 | lightning, trail, wave |
| 4845 · Hoarfrost Pike | [Ice Lance](https://00gamedevs.com/en/effects/ice-lance-study/) | projectile | Shards lock around a frozen shaft, then break free in a billow of cold air on impact. | 6 | crystals, trail, smoke, impact |
| 4846 · Vesper Fire | [Flame Magic Bolt](https://00gamedevs.com/en/effects/flame-magic-bolt/) | projectile | Orbiting coals shed violet flame before a four-point flash swells into smoky embers. | 4 | orb, trail, sparks, smoke |
| 4847 · Glass Divide | [Rift-Shattering Slashes](https://00gamedevs.com/en/effects/dimensional-rend/) | slash | Intersecting cuts push a cloud of suspended glass shards apart and draw it back together. | 3 | blades, cracks, crystals |
| 4848 · Azure Orbit | [Azure Blade Sweep](https://00gamedevs.com/en/effects/azure-sweep/) | slash | A blue edge wraps around a tilted orbit, holds briefly and dissolves from the tail. | 2 | blades, wave, trail |
| 4849 · Parallax Cut | [Riftblade Sweep](https://00gamedevs.com/en/effects/spatial-sweep/) | slash | Offset glass fins split a curved cut into two rippling contours with a translucent core. | 2 | blades, wave, crystals |
| 4850 · Crescent Furrows | [Energy Sword Wave](https://00gamedevs.com/en/effects/energy-sword-wave/) | slash | Pulses climb three upright crescents as their tips carve luminous channels between banks of debris. | 5 | blades, cracks, sparks |
| 4851 · Vermilion Flurry | [Thousand Slashes](https://00gamedevs.com/en/effects/thousand-slashes/) | slash | Rapid cuts intersect at changing depths above a widening network of red cracks. | 6 | blades, sparks, cracks |
| 4852 · Cerulean Reprise | [Gleaming Blade Trail](https://00gamedevs.com/en/effects/weapon-smear/) | trail | A sword swing fans out a blue wake with a bright outer edge and a fading interior. | 2 | blades, trail, sparks |
| 4853 · Glass Afterstroke | [Riftblade Trail](https://00gamedevs.com/en/effects/spatial-smear/) | trail | An inclined sword draws a serrated wake of glass teeth through a thin ribbon of mist. | 2 | blades, trail, crystals |
| 4854 · Breaker Volley | [Azure Blade Barrage](https://00gamedevs.com/en/effects/energy-blade-flying-slash/) | volley | A staggered volley of upright crescents releases smaller cuts and tumbling chips at each strike. | 5 | blades, trail, impact, sparks |

### Fields, shields and portals

| Preset | Reference | Use | Motion and depth | Minis | Motifs |
| --- | --- | --- | --- | ---: | --- |
| 4855 · Cipher Vault | [Runic Mesh Barrier](https://00gamedevs.com/en/effects/magic-barrier/) | barrier | A domed ward lifts off its rune track with rows of luminous tiles on the expanding shell. | 4 | runes, shield |
| 4856 · Prism Rampart | [Prismatic Crystal Bulwark](https://00gamedevs.com/en/effects/prism-guard/) | barrier | Turquoise plates unfold in sequence along a concave field and hinge back into the arc. | 4 | shield, crystals |
| 4857 · Sunstone Parry | [Prismatic Crystal Block](https://00gamedevs.com/en/effects/prism-parry/) | barrier | A cutting flash strikes a small amber guard and knocks a cone of sparks off its front face. | 6 | shield, crystals, impact, sparks |
| 4858 · Pulse Mantle | [Aegis Weave](https://00gamedevs.com/en/effects/aegis-weave/) | barrier | Blue latitude rings orbit a spherical field crossed by a traveling heartbeat. | 5 | shield, wave, sparks |
| 4859 · Winter Buckler | [Crystal Ice Shield](https://00gamedevs.com/en/effects/ice-shield-study/) | barrier | A frost shell sprouts a toothed crown before its curved plates splinter and tumble to the floor. | 8 | shield, crystals, smoke |
| 4860 · Clover Bank | [Windswept Meadow](https://00gamedevs.com/en/effects/painterly-grass/) | environment | A traveling gust ripples through tufts of grass and white flowers above pockets of ground haze. | 6 | flower, smoke |
| 4861 · Chain Eclipse | [Darkchain Sigil Rupture](https://00gamedevs.com/en/effects/darkchain-detonation/) | explosion | Two opposing seals draw chains into a smoky core that collapses and lashes out with crimson forks. | 8 | orb, chains, runes, smoke, lightning, impact |
| 4862 · Ember Script | [Flame-Etched Ground](https://00gamedevs.com/en/effects/burning-ground/) | fire | Branching seams vent columns of fire at different heights inside a copper seal. | 3 | runes, cracks, smoke, sparks |
| 4863 · Spectrum Pyre | [Rainbow Flame](https://00gamedevs.com/en/effects/rainbow-flame/) | fire | A rainbow of dancing flame plumes flares above a rune dial and sheds rising four-point stars. | 4 | runes, sparks, smoke |
| 4864 · Scarlet Radius | [Red Circle Spell Indicator](https://00gamedevs.com/en/effects/spell-indicator-circle/) | ground-mark | A rising red pulse fills a circular footprint beneath a fixed perimeter of warning posts. | 3 | warning, wave |
| 4865 · Scarlet Fan | [Red Sector Spell Indicator](https://00gamedevs.com/en/effects/spell-indicator-sector/) | ground-mark | A wedge of glowing vapor advances between two guide rails toward a fan of danger marks. | 3 | warning, wave |
| 4866 · Scarlet Corridor | [Red Rectangle Spell Indicator](https://00gamedevs.com/en/effects/spell-indicator-rectangle/) | ground-mark | A curtain of red light sweeps along a rectangular lane and raises each rung in turn. | 2 | warning, wave |
| 4867 · Briar Diadem | [Thornvine Blossom Crown](https://00gamedevs.com/en/effects/thorn-crown/) | growth | Spiraling briars wind around a seed halo and flower on thorned stems at staggered heights. | 7 | runes, flower |
| 4868 · Carmine Florist | [Watercolor Rose](https://00gamedevs.com/en/effects/watercolor-rose/) | growth | Layered crimson roses unfold among gold lights and curling washes of pink fire. | 5 | flower, sparks, smoke |
| 4869 · Wellspring Cross | [Healing Sigil](https://00gamedevs.com/en/effects/healing-field/) | heal | Pulses travel across an engraved halo under crosses rising through a green column. | 5 | runes, wave, sparks |
| 4870 · Petal Resurgence | [Vitality Blossom](https://00gamedevs.com/en/effects/revival-bloom/) | heal | A low pink glow swells into a lotus with three tiers of opening petals and a rising pollen plume. | 4 | flower, wave, sparks |
| 4871 · Spring Embrace | [Verdant Restoration](https://00gamedevs.com/en/effects/verdant-restoration/) | heal | A pair of luminous tendrils cross around a column of soft light carrying leaves upward. | 4 | runes, trail, sparks |
| 4872 · Glacier Bloom | [Ground Ice Eruption](https://00gamedevs.com/en/effects/ground-freeze-study/) | ice | A radial bed of tilted blue spires rises out of ground mist and breaks into tumbling splinters. | 5 | crystals, smoke, impact |
| 4873 · Rime March | [Ice Pillar Skill](https://00gamedevs.com/en/effects/ice-pillar-skill/) | ice | A narrow front of ice travels down a frosty lane, each pillar rising and shattering in turn. | 3 | crystals, smoke, trail |
| 4874 · Ivory Keystone | [Sacred Relic Descent](https://00gamedevs.com/en/effects/sacred-relic-descent/) | impact | A gilded pyramid drops point first, kicking stones above a turning seal and sending out rings of dust. | 10 | runes, crystals, impact, smoke, wave |
| 4875 · Gravity Hammer | [Dark Gravity Sphere](https://00gamedevs.com/en/effects/dark-gravity-sphere/) | impact | Rocks lift into a lightning-wrapped sphere before its plunge fractures the ground under concentric waves. | 12 | orb, vortex, lightning, impact, cracks, wave |
| 4876 · Meridian Door | [Gate of Astral Tracery](https://00gamedevs.com/en/effects/astral-gate/) | portal | Stone segments assemble around a tunnel of starlight with a rotating throat and a deep violet rim. | 5 | portal, crystals, sparks |
| 4877 · Orbit of Glass | [Luminous Vortex Black Hole](https://00gamedevs.com/en/effects/black-hole/) | rift | Light wraps above and below a dark sphere as a hot accretion disk feeds its rim. | 5 | orb, vortex, trail |
| 4878 · Chromatic Quasar | [Rainbow Black Hole](https://00gamedevs.com/en/effects/rainbow-black-hole/) | rift | A slanted spectrum disk swallows crystal streams and vents two opposed jets before dissolving into stars. | 13 | orb, vortex, crystals, sparks |
| 4879 · Hoarfrost Compass | [Sixfold Frost Sigil](https://00gamedevs.com/en/effects/frost-field/) | seal | Six branching frost needles trace a compass while crystals climb out of the frozen haze. | 4 | runes, crystals, sparks |
| 4880 · Suspended Cipher | [Floating Rune Matrix](https://00gamedevs.com/en/effects/arcane-matrix/) | seal | Crystal keys slide between elevated cells as light draws a square lattice under them. | 3 | runes, crystals |
| 4881 · Violet Shackles | [Hooked Binding Sigil](https://00gamedevs.com/en/effects/binding-curse/) | seal | Three hooked seals reel curved bands inward around a tightening vapor knot. | 4 | runes, chains, vortex |
| 4882 · Dune Triangle | [Sand-Gathering Sigil](https://00gamedevs.com/en/effects/quicksand-seal/) | seal | Three heaving dunes trade sand through a low, inward spiral of grit inside a triangle. | 4 | runes, smoke, vortex |
| 4883 · Viper Cauldron | [Bubbling Venom Sigil](https://00gamedevs.com/en/effects/venom-pool/) | seal | Hollow green bubbles break through a toxic cloud and leave small rings behind. | 4 | runes, smoke, wave |
| 4884 · Parting Veil | [Interactive Ground Fog](https://00gamedevs.com/en/effects/interactive-ground-fog/) | smoke | Move the pointer across the mist. Banks roll away from the wake and close as the disturbance settles. | 4 | smoke, trail |

### Air, mist and vortices

| Preset | Reference | Use | Motion and depth | Minis | Motifs |
| --- | --- | --- | --- | ---: | --- |
| 4885 · Furnace Twister | [Flame-Swept Vortex](https://00gamedevs.com/en/effects/fire-vortex/) | fire | Braided flames climb out of a dark smoke skirt and shed incandescent fragments. | 3 | vortex, smoke, sparks |
| 4886 · Thunder Kiln | [Lightning Fire Tornado](https://00gamedevs.com/en/effects/lightning-fire-tornado/) | lightning | A broad fire spiral drives a pressure ring as cold lightning jumps from crown to ground. | 2 | vortex, lightning, smoke, wave |
| 4887 · Cipher Cyclone | [Runic Ring Vortex](https://00gamedevs.com/en/effects/energy-vortex/) | seal | Broken hoops with orbiting diamond glyphs trace the expanding wall of a violet funnel. | 4 | vortex, runes, trail |
| 4888 · Kiln Stack | [Billowing Smoke Column](https://00gamedevs.com/en/effects/smoke-column/) | smoke | Successive smoke lobes drift downwind and expand into a dark, billowing crown. | 0 | smoke, trail |
| 4889 · Valley Blanket | [Ground-Hugging Mist](https://00gamedevs.com/en/effects/ground-fog/) | smoke | Flattened banks of mist cross at different heights, leaving lanes of clear air between them. | 0 | smoke, wave |
| 4890 · Pressure Vent | [Rising Steam Jet](https://00gamedevs.com/en/effects/steam-jet/) | smoke | A pinched steam jet opens into a luminous mushroom of vapour and spits condensation. | 2 | smoke, beam, sparks |
| 4891 · Chalk Bloom | [Dispersing Smoke Puff](https://00gamedevs.com/en/effects/smoke-puff/) | smoke | A single puff balloons in all directions, then separates into translucent lobes. | 0 | smoke, wave |
| 4892 · Eteru • Aurora Loom | Eteru original | summon | Three counter-rotating aurora braids stitch a pearl around a rising prism and unwind into droplets. | 4 | trail, orb, vortex, crystals |
| 4893 · Birch Spindle | [Leaf-Swept Vortex](https://00gamedevs.com/en/effects/wind-vortex/) | wind | Leaves tumble inside a leaning funnel and sweep up dust from the skirt. | 1 | vortex, trail, smoke |
| 4894 · Ochre Gyre | [Sand-Swept Vortex](https://00gamedevs.com/en/effects/dust-devil/) | wind | Sand wraps an open axis in broad rising bands, flinging stones beyond the lip. | 1 | vortex, smoke, crystals |

### Impacts, storms and volleys

| Preset | Reference | Use | Motion and depth | Minis | Motifs |
| --- | --- | --- | --- | ---: | --- |
| 4895 · Cinder Bell | [White-Hot Fireburst](https://00gamedevs.com/en/effects/fire-explosion/) | explosion | A hot sphere swells above a torus of smoke and cools into suspended charcoal. | 7 | orb, smoke, wave, sparks |
| 4896 · Glass Orchard | [Shattering Frostburst](https://00gamedevs.com/en/effects/ice-shatter/) | explosion | Lightning creeps across a cluster of ice spires before the outer needles break into frost. | 8 | crystals, cracks, smoke |
| 4897 · Orrery Collapse | [Astral Ring Detonation](https://00gamedevs.com/en/effects/astral-convergence/) | explosion | Tilted orbits fold into a pearl and scatter into a sphere of starlight. | 8 | orb, vortex, trail |
| 4898 · Charcoal Comet Bloom | [Billowing Airburst](https://00gamedevs.com/en/effects/billowing-airburst/) | explosion | An elevated fireball ejects radial smoke fingers with glowing tips that fall under gravity. | 5 | orb, trail, smoke |
| 4899 · Solar Cross | [Starfire Explosion](https://00gamedevs.com/en/effects/starblade-explosion/) | explosion | Four diagonal plumes flare from a solar core over a bed of rolling ash and broken stone. | 7 | sparks, cracks, smoke |
| 4900 · Coal Avalanche | [Rolling Flame Burst](https://00gamedevs.com/en/effects/rolling-fireburst/) | explosion | Banked lobes of fire roll away from the core and dissolve from the floor upward. | 5 | smoke, sparks, wave |
| 4901 · Umbra Spindle | [Dark Pillar Burst](https://00gamedevs.com/en/effects/dark-pillar-burst/) | explosion | Fine filaments wind into a black column as three pressure rings drive rock outward. | 8 | vortex, lightning, wave, smoke |
| 4902 · Opal Caldera | [Rainbow Meteor](https://00gamedevs.com/en/effects/colorful-big-explosion/) | explosion | A prismatic bolide opens into scalloped clouds with colored lightning between the lobes. | 13 | orb, lightning, wave, crystals |
| 4903 · Chrysanthemum Night | [Fireworks Bloom](https://00gamedevs.com/en/effects/fireworks-bloom/) | explosion | Three rockets burst at different depths and bend their sparkling trails into golden rain. | 9 | trail, sparks, rain |
| 4904 · Stellar Cascade | [Stellar Explosion Magic](https://00gamedevs.com/en/effects/stellar-explosion/) | explosion | A star column descends through five suspended rings and pushes dust out in a broad gust. | 9 | runes, beam, sparks, wave |
| 4905 · Silhouette Punch | [Impact Frame](https://00gamedevs.com/en/effects/impact-frame/) | feedback | An ink silhouette hangs inside a pulsing shell before a second starburst throws spikes into depth. | 8 | orb, impact, sparks |
| 4906 · Whiteout Puncture | [Impact Frame 2](https://00gamedevs.com/en/effects/impact-frame-2/) | feedback | A needle pierces a collapsing monochrome sphere through five tilted shock fronts and scatters white streaks. | 6 | orb, sparks, impact |
| 4907 · Furnace Fan | [Surging Flame Tide](https://00gamedevs.com/en/effects/flame-surge/) | fire | A fan of fire curls up a moving front and spits embers past the crest. | 5 | wave, sparks, smoke |
| 4908 · Furnace Procession | [Hellfire Pillar](https://00gamedevs.com/en/effects/hellfire-pillar/) | fire | A spiral furnace steps out of a summoning circle and leaves a trail of molten fractures. | 8 | runes, vortex, cracks, smoke |
| 4909 · Basalt Wound | [Molten Vein Fissure](https://00gamedevs.com/en/effects/magma-fissure/) | impact | A jagged lava seam lifts dark stones in sequence and breathes heat from below. | 7 | cracks, smoke, sparks |
| 4910 · Sumi Talons | [Comic Ink Arcs](https://00gamedevs.com/en/effects/comic-ink-arcs/) | impact | Tapered ink strokes curl around a smoky well in staggered planes and thin at their tips. | 3 | blades, trail, smoke |
| 4911 · Slagfall | [Meteor Strike](https://00gamedevs.com/en/effects/meteor-strike/) | impact | An oblique stone burns through a tail of gas and punches a ring of debris from the floor. | 10 | orb, trail, smoke, cracks |
| 4912 · Mountain from Orbit | [Colossal Doomsday Meteor Impact](https://00gamedevs.com/en/effects/doomsday-meteor/) | impact | A colossal stone parts a cloud bank before a blast column opens inside the smoke ring. | 11 | orb, smoke, beam, wave, cracks |
| 4913 · Sword of the Zenith | [Fire God Sword Descent](https://00gamedevs.com/en/effects/fire-god-sword/) | impact | A burning blade drops through a tiered seal and plants its tip in a vertical eruption. | 10 | blades, runes, beam, cracks |
| 4914 · Arc Urchin | [Lightning Arc Burst](https://00gamedevs.com/en/effects/energy-burst/) | lightning | Forks jump from a plasma bead to points across a hemisphere and flicker out independently. | 7 | orb, lightning, sparks |
| 4915 · Tempest Needle | [Vortex Lightning Strike](https://00gamedevs.com/en/effects/thunder-strike/) | lightning | Spirals tighten into a storm eye that discharges through a branching vertical channel. | 7 | vortex, lightning, sparks |
| 4916 · Oxblood Storm | [Dark Lightning](https://00gamedevs.com/en/effects/dark-lightning/) | lightning | A low ceiling of dark vapor discharges red forks into a glowing ring of flying stones. | 5 | lightning, cracks, wave, smoke |
| 4917 · Five Thunder Nails | [Ultimate Thunder Lance Array](https://00gamedevs.com/en/effects/five-thunder-lances/) | lightning | Five lances pin a circular seal and ignite separate golden columns around its rim. | 10 | lightning, runes, beam |
| 4918 · Ochre Tremor | [Dust-Raising Shockwave](https://00gamedevs.com/en/effects/shockwave/) | shockwave | A low dust front opens a hollow center while tumbling stones describe ballistic arcs. | 6 | wave, smoke, impact |
| 4919 · Rime Barrage | [Falling Frost Spear Array](https://00gamedevs.com/en/effects/frost-lance-rain/) | volley | A spiral of falling ice lances breaks into chips above lingering pockets of cold mist. | 5 | crystals, smoke, impact |
| 4920 · Gilded Fetters | [Golden Chain Rain](https://00gamedevs.com/en/effects/golden-chain-rain/) | volley | Three volleys of linked gold plunge diagonally into a fractured seal and scatter fragments. | 7 | chains, cracks, sparks |
| 4921 · Quills of Dusk | [Arcane Arrow Rain](https://00gamedevs.com/en/effects/arcane-arrow-rain/) | volley | Gold arrows plant four-point flares across a violet field and send feather shards aloft. | 11 | rain, sparks, wave |
| 4922 · Sovereign Arrow | [Celestial Arrow Rain](https://00gamedevs.com/en/effects/celestial-arrow-rain/) | volley | A halo of arrows precedes a massive final shaft that turns into a pillar over a split seal. | 10 | rain, runes, beam, cracks |
| 4923 · Rift Archers | [Hyperdimensional Meteor Arrow](https://00gamedevs.com/en/effects/hyperdimensional-meteor-arrow/) | volley | Three elevated gates fire converging bolts through violet wakes into a fractured target. | 9 | portal, rain, impact, cracks |
| 4924 · Shoal Breaker | [Breaking Tidal Surge](https://00gamedevs.com/en/effects/tidal-surge/) | water-flow | A blue breaker rolls along an arc and sheds spray over its curling lip. | 8 | wave, trail, sparks |
| 4925 · Cloudbreaker | [Thunderstorm](https://00gamedevs.com/en/effects/thunderstorm/) | weather | Slanted rain passes through a shelf of storm clouds as successive strikes send out low ripples. | 7 | rain, lightning, smoke, wave |
