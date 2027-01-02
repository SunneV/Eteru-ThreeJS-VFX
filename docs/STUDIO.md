# Studio guide

[Gallery and features](../README.md)

## Run locally

**Windows x64 portable** · Extract the entire `-windows-x64.zip` archive and double-click `run.bat`. The archive includes its own runtime. Keep the terminal open while editing. If another program uses port 8080, the launcher prints a different loopback address. Browser saves belong to the port where you made them.

**From source** · Use **Node.js 20+** and npm. On Windows, `run.bat` installs missing dependencies, compiles the project and starts the studio. The [TypeScript guide](DEVELOPMENT.md) covers development, tests and packaging. For a shared browser address, see [Docker](docker.md).

```sh
npm ci
npm run dev
```

Open the address printed by the server, usually `http://127.0.0.1:8080`. To replay the [dome shot](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true) locally, append everything from `?` onward to your local address.

**Offline** · Download the `-offline.zip` file from the [latest release](https://github.com/SunneV/Eteru-ThreeJS-VFX/releases/latest) and extract the entire archive. Open `run.bat` on Windows or run `sh run.sh` on macOS or Linux. The launcher needs Node.js 20+ or Python 3. Keep the terminal open while using the studio.

Use **Fantasy Combat** for the [character arena](COMBAT.md) or **Space Combat** to stage a [fleet engagement](SPACE-COMBAT.md). Open the [review dashboard](REVIEW.md) locally to compare changes, add notes and watch the 1080p montage.

**Opening Combat Studio** · The editor loads the arena when you point to, focus or select a Combat control. Direct Combat links load it alongside the initial effect. Opening the parameters of a surface reaction also prepares **Try in Combat** unless the browser requests data savings. The first selection can take longer on a slow connection. To cancel a pending switch, press **Esc** or choose another workspace.

**Opening an effect** · The editor waits for the selected effect’s assets, prepares its shaders and textures and draws its first frame before the playback clock advances. A complex effect can take longer to open. Selecting a different effect cancels the previous preparation. Reopening an effect already in the cache can skip this work.

## Studio visits

The [public studio](https://sunnev.github.io/Eteru-ThreeJS-VFX/) records one visit request per page load through [GoatCounter](https://www.goatcounter.com/help/pixel). All presets and shared links use the same path. Local previews, offline copies, other hosts and browsers requesting Do Not Track or Global Privacy Control skip tracking and counter reads.

For GoatCounter, set **Your site** to `sunnev.github.io`. Check **Pages** for `/Eteru-ThreeJS-VFX`. Under **Campaigns**, the `studio` campaign groups new visits as `x`, `github`, `other` or `direct-or-unknown`. Some apps omit the referrer, so direct traffic cannot always be distinguished from private shares. Past visits cannot be reclassified.

When sharing on X, append `?src=x` to a studio link or `&src=x` after existing parameters, before any fragment. README links use `src=github`. The studio recognizes only X, Twitter and GitHub source labels from `utm_source` or `src`. A known referring host, including `t.co`, takes priority over a copied source tag. The request uses fixed source labels and at most the canonical X or GitHub origin. It omits credentials, the actual referrer, effect options, project data and fragments.

Home and the README badge read the same [all-time project counter](https://sunnev.goatcounter.com/counter/%2FEteru-ThreeJS-VFX.json). The first visits were recorded on December 20, 2026. Reading the counter never records a visit. Home requests the count on opening, when returning to the tab and every ten seconds while visible. On a network error it keeps the last known value and backs off before retrying. Closing Home stops polling.

The [public counter](https://www.goatcounter.com/help/visitor-counter) is cached upstream for up to four hours and can show an older value while the provider refreshes it. Shields and GitHub cache the README image separately. The [private dashboard](https://sunnev.goatcounter.com/) shows newer data. Keep API credentials off the public site.

## Creative Studio

Choose **Creative Studio** on the home screen or open [a new project](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=new) to start with a clean grid at 0 s. **New** clears the workspace and keeps saved projects in **My FX**. You can delete every track, including the last one. **Ctrl+Z** restores a deleted track.

* **Library → Minis** lists 561 reusable [Volume Atlas](VOLUME_ATLAS.md) clips. Filter by material, source name, element or phase. Drag a result to the grid or timeline. Each instance has its own palette, clock and transform. Use **Motion** to morph the shape, set gravity or move an attractive or repulsive point. In the full preset editor these controls appear under **Study and physics**. Hover over Parting Veil to push fog or Cinder Deflection to aim the fire. Pointer history lasts for the current take and is omitted from exported settings.
* **Library → Presets** lists all 5,223 effects. **Blocks** contains 59 building blocks. Search by name or ID. Hover to preview. Drag onto the grid for placement or onto the timeline to choose a start time.
* **Parts** lists 200 elements from the blocks. Search for sparks, a beam core, foam or a portal rim. For the individual parts of any preset, use the layers icon beside its ID. Preview and drag each part independently. **B** or **K** focuses the same library even when folded.
* **My FX → History** opens stored versions. Preview a version and restore it as the current edit. Export JSON to keep a copy outside the browser.
* **Insert** shows the time range for a click. **Entire timeline** fills the project, **From playhead** starts at the current time and **At impact** starts at the contact marked on the camera track. Drag the clip edges to adjust its length.
* **Effect** shows the individual tracks. Open [Tunnel Threads](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=4736) to edit gates, braided threads, rings, embers, air distortion and rays separately. The eye beside the group name toggles the group. The eye on each track hides just that part. Use **S** to isolate it or **Ctrl+D** to clone it with the same seed and motion.
* Use **Merge group** to make a single clip or Ctrl-click colored dots in the inspector and choose **Merge selected**. Hover over a dot to see its track name. **Split group** restores the individual tracks. It asks for confirmation before removing motion, copies or fades added to the group itself.
* **Beats** lets you name, color and time markers. Drag a marker to move its linked layers together. Add hit stop, bloom or ink and drag each clip or trim its edges on the timeline. Use the numeric fields for exact start, duration and strength. Each cue has its own visibility, copy and delete controls.
* **Camera** opens at the same playhead position. Choose **Orbit**, **Pan**, **Zoom** or **Thirds** with **1–4**. Set eye and target coordinates, field of view and roll. **Add key** or **Shift+K** records the first pose. Move the playhead and change the framing to create another key. Drag diamonds to retime them. Smooth, Linear or Hold controls how each key leads into the next. The camera track holds up to 64 keys.
* In **Camera**, set the contact time and hit stop and drag the lens, shake and blur curves. Open the [Hoshi Fall camera track](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=4824&tracks=camera&keyframe=impact) at 0.78 s. **Normal** returns to the free view.
* Under **Layer → Transitions**, set the entrance and exit independently in seconds. Fade, Linear, Scale, Pop, Spiral and Rise combine with the authored motion. **Group** and **All** copy the same timing proportions. Drag the upper corners of a clip to adjust the fades. A project can contain up to 64 tracks.
* Use **1–4** to select, move, rotate and scale. Press **P** and choose **Draw path**. Draw in the camera plane or choose XY, XZ or YZ. Edit up to 16 control points and Shift-click a segment to insert a point. Hold Shift to snap transforms. **X** toggles the guides.
* Drawn paths face the direction of travel by default. Chevrons show the route from **START** to **END**. Set **Front** to the local axis of the model. **Flip front** swaps the nose and tail while **Reverse path** swaps the endpoints.
* **Motion → All heights** shows a dashed ruler from each control point to the floor. Readings are in metres and become negative below the floor. The active point is highlighted. Switch **All heights** off to measure just that point.
* **Bend along path** curves the geometry of a long effect around the spline. It starts enabled for beams, ribbons, trails and other recognized long shapes. Choose it manually for other parts or disable it for rigid projectiles. Smooth bending depends on the number of vertices along the shape. The Beam Tube uses extra lengthwise subdivisions in this mode.
* Drag with the middle mouse button to pull the ground under the cursor. Use **WASD** to move across the grid, wheel to zoom, **0** to reset. Drag a panel header to move it, drop at an edge to dock and drag the bottom corner to resize. Drag the top of the timeline to change its height.
* The library and inspector float over the scene by default. Double-click a panel header to restore its floating position. **T** expands or folds the bottom tracks.
* Preview playback loops by default. The project keeps its own loop setting. **My FX** saves changes automatically in this browser (IndexedDB). **Save** or **Ctrl+S** opens the project name dialog, including for an empty project. Click the title or the pencil in **My FX** to rename a project in place. Export the editable JSON before clearing site data or moving to a different browser, host or port.

## Angelic Strike

Open [Angelic Strike in Creative Studio](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=angelic) or choose **Combat Studio → Special → Angelic Strike**. Both views use the Combat dummies, the same shoulder sockets and the same reactive mist. In Creative, select the track and open **Inspector → Motion** to adjust the power, wing motion, wingspan, forward tilt, target halos and mist.

| Ultimate | Action |
| --- | --- |
| 0–1.12 s | The wings unfurl and load for takeoff. |
| 1.12–2.04 s | One downstroke lifts the attacker. The wrists and outer feathers trail the shoulders. |
| 2.04–4.62 s | Two broad strokes hold the attacker aloft. |
| 4.62–5.24 s | The wings fold behind the back for the dive. |
| 5.24–7.24 s | The blade hits and the shock clears the mist. Four halos rise from the impact and settle at 3, 4, 5 and 10 m in order of increasing radius. A guard or dodge prevents the eruption. |

Use [Butterfly](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=angelic&wingMotion=butterfly) for a softer stroke or [Flutter](https://sunnev.github.io/Eteru-ThreeJS-VFX/?creative=angelic&wingMotion=flutter) for a shorter stroke. **Quick**, **Normal**, **Heavy** and **Ultimate** change the timing, height, wingspan and impact.

## Arcane Forms

Press **?**, open the keyboard shortcuts and choose **Review nine Arcane Forms**, or open [the Hoshi Fall impact frame](https://sunnev.github.io/Eteru-ThreeJS-VFX/?review=legends&fx=4824&actor=off&view=cinema&repeat=1&seed=4824&tracks=impact). Use **Replay** to watch the motion and **Key frame** to pause at a characteristic pose. Drag the viewport to check the silhouette.

The nine studies below draw inspiration from [Shio VFX Lab by NourMtir0722](https://github.com/NourMtir0722/shio-vfx-lab/tree/6d145119fc4d87a97f531a712bac0d7eebbe893f). Select a spell to play it in Studio. The last column opens the original reference clip. The Eteru versions use procedural geometry and materials built for WebGL 2. The character and animation assets from Shio are excluded.

| ID | Play a spell | Inspect | Inspiration |
| ---: | --- | --- | --- |
| 4817 | [Fire Sweep](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4817&view=cinema&repeat=1&seed=4817) | The curl of the hot sheet and the embers breaking free | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/fire.webp) |
| 4818 | [Ice Ridge](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4818&view=cinema&repeat=1&seed=4818) | The advancing fracture, faceted spires and falling shards | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/ice.webp) |
| 4819 | [Kitsunebi](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4819&view=cinema&repeat=1&seed=4819) | The overlap of the tails as they turn into a single strike | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/kitsunebi.webp) |
| 4820 | [Akai Ito](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4820&view=cinema&repeat=1&seed=4820) | The ruby and the strands passing in front of and behind it | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/akai-ito.webp) |
| 4821 | [Tsukuyomi](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4821&view=cinema&repeat=1&seed=4821) | Craters and the exposed cross section of the split moon | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/moon.webp) |
| 4822 | [Ryūmon](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4822&view=cinema&repeat=1&seed=4822) | The dragon's jaw, fins and the lag of its tail | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/dragon.webp) |
| 4823 | [Kintsugi Quake](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4823&view=cinema&repeat=1&seed=4823) | Gold seams in the lifted plates and their landing | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/quake.webp) |
| 4824 | [Hoshi Fall](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4824&view=cinema&repeat=1&seed=4824) | The descending star, impact pause and crater rim | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/star.webp) |
| 4825 | [Koi Ascension](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4825&view=cinema&repeat=1&seed=4825) | Staggered jumps, banking, tail lag and intersecting wakes | [Reference clip](https://github.com/NourMtir0722/shio-vfx-lab/blob/6d145119fc4d87a97f531a712bac0d7eebbe893f/media/koi.webp) |

Mark **OK** or **Revise**, leave a note and use **Next open** to continue. Reviews stay in this browser for this site and port. Use **Save JSON** and **Load** to transfer them. **Reset** clears the current verdict and keeps its note.

Set **Duration** to 0.10–120.00 seconds for an individual effect. **Tracks** (`T`) opens the full-width timeline below the panels. For Hoshi Fall, choose **Cinematic** and the automatic shot. Drag the three curve handles or enter values for lens travel, camera shake and impact blur. The default 3 s take holds the spell for 135 ms at 0.78 s while the camera keeps moving. Moving the phase boundary moves the contact. Scenes and combat keep their own clocks.

The studio prepares a preview after hovering over a result or narrowing a search to one preset. WebGL copies opaque depth once on the first participating transparent draw. Point particles, instanced billboards and explicitly marked translucent materials fade at surfaces. The fade uses the active projection. Renderers without a compatible depth target keep hardware depth testing. For a reproducible 60-layer test in Highland Pass, run `node scripts/measure/spells.mjs` with Edge or Chrome installed. The report in `build/reports/spells/` compares a fixed view with square flares and culling disabled against the optimized view. Timings include a blocking pixel read.

### From a preset to a fight

The library groups 5,223 presets into 3,695 cards across 75 categories. Use **Filters → Visual action** to [find electrical effects](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&visual=conduct) or search in English or Polish. An exact ID such as `#518` works across filters.

Open [Butterfly Storm](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=9) and switch from seed 9 to [seed 12](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=12). The swarm changes direction and the giant butterfly takes a different shape. For a closer look, browse the [16 butterfly species](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&q=lepidoptera), [33 insects](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=insects) and [two meadow studies](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=meadow).

Search for **Living Wonders** to find ten spectacles that each tell a short story: [a star torn apart by a black hole](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4951&view=cinema&repeat=1&seed=4951&src=github), [two veiltail fish in a duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4952&view=cinema&repeat=1&seed=4952&src=github), [a spider lily](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4953&view=cinema&repeat=1&seed=4953&src=github), [a frozen bolt of lightning](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4954&view=cinema&repeat=1&seed=4954&src=github), [a moonlit jellyfish](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4955&view=cinema&repeat=1&seed=4955&src=github), [a willow of gold](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4956&view=cinema&repeat=1&seed=4956&src=github), [sand that draws the tone of a bell](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4957&view=cinema&repeat=1&seed=4957&src=github), [a silver shoal](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4958&view=cinema&repeat=1&seed=4958&src=github), [a giant soap bubble](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4959&view=cinema&repeat=1&seed=4959&src=github) and [a block of air that glitches](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4960&view=cinema&repeat=1&seed=4960&src=github). **Seed** changes the layout, counts, sizes and patterns, and in most of them the paths.

Play [Christmas Evergreen](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4961&view=cinema&repeat=1&seed=4961&src=github) in the same collection for one unbroken take of 20 seconds: a tree grows out of the snow, glass, gifts and lamps cover it, and a star writes **Merry Christmas** with its fire. The words stand on both sides of the star in a wide picture and in two lines above it in a tall one. **Seed** changes the boughs, the colours and patterns of the baubles, the gifts, the garland, the star and the swashes of the script.

Open the [Opening Gift](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4962&view=cinema&repeat=1&seed=4962&src=github) to unwrap one of the ten wonders beside the lit tree. **Parameters → What is inside** picks the wonder. With **The seed decides** the seed picks it. The seed also changes the paper, the bow and the flight of the lid. **Place → Only the gift** leaves the tree out. The scene [Christmas Eve](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=christmas-eve&src=github) plays the tree and all ten gifts to music. Sound is on by default. If your browser blocks it, tap the stage to listen.

Search for **New Year** to find three effects for the last night of December. [Five to Midnight](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4963&view=cinema&repeat=1&seed=4963&src=github) is a classic golden clock. It ticks twelve times, takes in a stream of golden sparks with every tick, holds its breath and breaks. [Rocket of Wishes](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4964&view=cinema&repeat=1&seed=4964&src=github) writes **Happy New Year** with its stars, and sparks gather to the flag of the country above the words. **Parameters → Language** picks one of sixteen languages, and with **The seed decides** the seed picks it. American English and Brazilian Portuguese have a flag of their own. **Flag → Hidden** leaves the words alone. [Year of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4965&view=cinema&repeat=1&seed=4965&src=github) burns the number under **Year** into the night, with the greetings turning around it. **Wishes → None** leaves the figures alone.

Open [Words of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5058&view=cinema&repeat=1&seed=5058&src=github) to write a title of your own in golden fire. Type it under **Parameters → Text**, a new line begins a new line. **Written after** and **Lets go after** are its two moments in seconds, and **Beat** is a bar of your music: a gleam runs through the letters three times in it.

Open [Flags](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=flags&src=github) or search for **Flags** to find 64 national flags made of sparks: [Poland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4966&view=cinema&repeat=1&seed=4966&src=github), [the United States](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4967&view=cinema&repeat=1&seed=4967&src=github), [Germany](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4968&view=cinema&repeat=1&seed=4968&src=github), [the United Kingdom](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4969&view=cinema&repeat=1&seed=4969&src=github), [Japan](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4970&view=cinema&repeat=1&seed=4970&src=github), [South Korea](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4971&view=cinema&repeat=1&seed=4971&src=github), [China](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4972&view=cinema&repeat=1&seed=4972&src=github), [Spain](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4973&view=cinema&repeat=1&seed=4973&src=github), [Portugal](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4974&view=cinema&repeat=1&seed=4974&src=github), [Brazil](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4975&view=cinema&repeat=1&seed=4975&src=github), [France](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4976&view=cinema&repeat=1&seed=4976&src=github), [Turkey](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4977&view=cinema&repeat=1&seed=4977&src=github), [Thailand](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4978&view=cinema&repeat=1&seed=4978&src=github), [Ukraine](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4979&view=cinema&repeat=1&seed=4979&src=github), [Italy](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4980&view=cinema&repeat=1&seed=4980&src=github), [Czechia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4981&view=cinema&repeat=1&seed=4981&src=github), [Hungary](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4982&view=cinema&repeat=1&seed=4982&src=github), [Russia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4983&view=cinema&repeat=1&seed=4983&src=github), [the Netherlands](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4984&view=cinema&repeat=1&seed=4984&src=github), [Belgium](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4985&view=cinema&repeat=1&seed=4985&src=github), [Sweden](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4986&view=cinema&repeat=1&seed=4986&src=github), [Norway](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4987&view=cinema&repeat=1&seed=4987&src=github), [Denmark](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4988&view=cinema&repeat=1&seed=4988&src=github), [Finland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4989&view=cinema&repeat=1&seed=4989&src=github), [Ireland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4990&view=cinema&repeat=1&seed=4990&src=github), [Iceland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4991&view=cinema&repeat=1&seed=4991&src=github), [Switzerland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4992&view=cinema&repeat=1&seed=4992&src=github), [Austria](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4993&view=cinema&repeat=1&seed=4993&src=github), [Greece](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4994&view=cinema&repeat=1&seed=4994&src=github), [Croatia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4995&view=cinema&repeat=1&seed=4995&src=github), [Slovakia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4996&view=cinema&repeat=1&seed=4996&src=github), [Slovenia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4997&view=cinema&repeat=1&seed=4997&src=github), [Serbia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4998&view=cinema&repeat=1&seed=4998&src=github), [Bosnia and Herzegovina](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4999&view=cinema&repeat=1&seed=4999&src=github), [Montenegro](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5000&view=cinema&repeat=1&seed=5000&src=github), [North Macedonia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5001&view=cinema&repeat=1&seed=5001&src=github), [Albania](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5002&view=cinema&repeat=1&seed=5002&src=github), [Kosovo](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5003&view=cinema&repeat=1&seed=5003&src=github), [Bulgaria](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5004&view=cinema&repeat=1&seed=5004&src=github), [Romania](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5005&view=cinema&repeat=1&seed=5005&src=github), [Moldova](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5006&view=cinema&repeat=1&seed=5006&src=github), [Lithuania](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5007&view=cinema&repeat=1&seed=5007&src=github), [Latvia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5008&view=cinema&repeat=1&seed=5008&src=github), [Estonia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5009&view=cinema&repeat=1&seed=5009&src=github), [Belarus](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5010&view=cinema&repeat=1&seed=5010&src=github), [Luxembourg](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5011&view=cinema&repeat=1&seed=5011&src=github), [Malta](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5012&view=cinema&repeat=1&seed=5012&src=github), [Cyprus](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5013&view=cinema&repeat=1&seed=5013&src=github), [Georgia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5014&view=cinema&repeat=1&seed=5014&src=github), [Armenia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5015&view=cinema&repeat=1&seed=5015&src=github), [Azerbaijan](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5016&view=cinema&repeat=1&seed=5016&src=github), [Canada](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5045&view=cinema&repeat=1&seed=5045&src=github), [India](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5046&view=cinema&repeat=1&seed=5046&src=github), [Australia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5047&view=cinema&repeat=1&seed=5047&src=github), [the Philippines](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5048&view=cinema&repeat=1&seed=5048&src=github), [Mexico](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5049&view=cinema&repeat=1&seed=5049&src=github), [Argentina](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5050&view=cinema&repeat=1&seed=5050&src=github), [Indonesia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5051&view=cinema&repeat=1&seed=5051&src=github), [Pakistan](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5052&view=cinema&repeat=1&seed=5052&src=github), [Bangladesh](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5053&view=cinema&repeat=1&seed=5053&src=github), [Vietnam](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5054&view=cinema&repeat=1&seed=5054&src=github), [South Africa](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5055&view=cinema&repeat=1&seed=5055&src=github), [Egypt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5056&view=cinema&repeat=1&seed=5056&src=github) and [Nigeria](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5057&view=cinema&repeat=1&seed=5057&src=github). Sparks climb from the ground, break and run together to the flag. It waves for almost four seconds, and a second blow turns it into rain. **Parameters → Country** shows another flag in the same take. **Seed** changes how the flag forms and how it ends, the number of rising sparks, the folds and the gusts of wind. **Greeting → Under the flag** writes Happy New Year in the language of the country, in fire and in the colours of the flag. **Large, with the country** is for a flag high in the air: large letters right under it, and its name in gold.

Search for **Archmage Duel** to find the 20 spells of the cathedral and meadow duels, from [Dawnlance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4931&view=cinema&repeat=1&seed=4931&src=github) to [Weight of Stone](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4950&view=cinema&repeat=1&seed=4950&src=github). **Seed** decides the number, layout, path and order of what flies. In **Parameters**, **Reach** sets how far a shot travels and **Weight of the hit** how hard it lands.

[Watercolor Grove](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=grove) includes 80 seeded plants with **Growth stage** and **Snow cover** controls. Grow a [willow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5116&view=cinema&repeat=1&seed=5116), compare the loads on a [spruce](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5112&view=cinema&repeat=1&seed=5112) or orbit an [ancient oak](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5172&view=cinema&repeat=1&seed=5172) to see its hollow and roots. Set the same seed and growth stage before comparing the response to wind.

Search for **Watercolor Grove** to find a painted [tree](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4928&view=cinema&repeat=1&seed=4928&src=github), a [spreading tree](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4929&view=cinema&repeat=1&seed=4929&src=github) and a [bush](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4930&view=cinema&repeat=1&seed=4930&src=github). **Roll** grows a new trunk, boughs and crown from the seed. Move the pointer over the leaves to push them. In **Parameters**, turn on **Walk-behind preview** to see the crown open for a figure behind the plant, or raise **Natural light** for physical shading and shadows.

Search for **Survival Ultimates** to find [Angel Strike](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4926&view=cinema&repeat=1&seed=4926&src=github) and [Dawn Pillar](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4927&view=cinema&repeat=1&seed=4927&src=github). In **Parameters**, change **Ultimate level** from 1 to 5 and scrub the timeline to compare the wings or the rising beam. **Density** controls sparks and falling feathers independently of the shockwave radius. At normal speed, the strike lands at 1.15 seconds and the wave reaches its full radius at 1.57 seconds.

Seven existing presets now react to the surface they hit. Open [Surface reactions](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=responses), pick a card and choose **Parameters → Try in Combat**. Keep the seed fixed and change one condition at a time.

| Effect | Experiment |
| --- | --- |
| [Charged Puddle · #518](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=518&view=cinema&repeat=1&seed=518) | Change the wet path from **Strip** to **Split**. A gap stops the secondary current. |
| [Frozen Wave · #476](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=476&view=cinema&repeat=1&seed=476) | Move the freezing point across the crest. Break a barrier to release the frost. |
| [Perfect Parry · #317](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=317&view=cinema&repeat=1&seed=317) | Switch between steel and glass and inspect the mark left by the blade. |

### Retime a spell

1. Open [Heart of the Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1&seed=4767&scene=night). At **6.36 s** the koi surround the pearl. It strikes at **7.29 s**.
2. Press **T** and drag the divider before **Cavity** in the Effect track. The adjacent phases share the same total duration. Camera cues and contact markers follow the edit.
3. Press **I** and **O** to set the start and end of the shot, then **P** to loop it. Save a JSON project to keep the new timing.

<details>
<summary>Preview the editor, style comparison and timing tracks</summary>

[![Heart of the Tide with floating controls and the Effects list](media/ui-editor.png)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1&seed=4767&scene=night)

Drag a panel by its header. Double-click the header to reset its position. Press **H** to hide the controls, **C** to change the camera and **?** to see what is where. All shortcuts are one click further.

[![The same moment rendered in six styles](media/ui-style-compare.png)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1&seed=4767&scene=night)

Open **Style → Compare 6 styles**. Cartoon Stepped samples the effect at 15 fps while the camera can move smoothly.

[![Conductor chain with Effect, Camera and Contact tracks](media/ui-tracks.png)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4792&view=normal&repeat=1&seed=4792&scene=night)

Open [Conductor chain](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4792&view=normal&repeat=1&seed=4792&scene=night) and scrub to **1.74 s**. Step through its jumps with `,` and `.`. Arrow keys on a divider move it by 0.01 s. Hold Shift for 0.1 s.

</details>

## Replay a variation

Enter a **Seed** above **Normal / Cinematic**, or use the dice to roll and replay. The link button copies the preset ID, seed, camera mode, repeat flag, environment and look. **Tune** also shows the seed and undo history. Use a project file for the full set of edits.

The seed accepts all 4,294,967,296 unsigned 32-bit values. Some choices may look similar. Set the seed to the preset ID to recover its original composition. A new seed can change particle counts, turbulence, width, depth and the arrangement of a volume. Targeted attacks preserve contact anchors. See the [Carmine Florist guide](VOLUME_ATLAS.md#carmine-florist) for a side-by-side example.

Select the Eteru logo for the workspace chooser and creator links. The version opens the project repository.

<details>
<summary>Open a preset with URL parameters</summary>

Append a query to the server URL to start with a particular effect, camera and environment.

```text
https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4767&view=cinema&repeat=1&seed=4767&scene=night
```

| Parameter | Values |
| --- | --- |
| `fx` | Preset ID from `1` through `5223`. Include it when using the options below. |
| `review=legends` | Open the Arcane Forms dashboard. Optional `fx` selects one of the nine spells. |
| `creative=4736` | Open a preset as editable parts on the studio grid. |
| `tracks=impact` | Start a review at its key frame with the timeline open. |
| `seed` | Whole number from `0` to `4294967295` for repeatable variations. |
| `theme` | Carmine Florist palette and flame preset. Use `carmine`, `ice`, `amber` or `violet`. |
| `petals`, `leaves`, `aura` | Override individual rose materials with a theme name or three comma-separated RGB hex codes without #. |
| `flame` | `fire` or `ice` for rose flame motion. |
| `view` | `cinema`, `normal` |
| `scene` | `day`, `dusk`, `night`, `slate`, `studio`, `none` |
| `style` | `cinematic`, `natural`, `stylized`, `ink`, `cartoon`, `toon` |
| `mode` | [Animated wards](WARDS.md) support `powered`, `impact`, `absorb`, `break`, `raise` and `still`. |
| `wardBreak` | With `mode=break`, select `burst`, `implode` or `cleave`. |
| `wardShape` | Select `lotus` or `peony` on #833. |
| `repeat` | Set to `1` to loop playback. |

</details>

## Reactive mist

| Fireball vs. Hex Dome | Arrow through mist |
| :---: | :---: |
| [<img src="media/combat-mist.webp" alt="A fireball breaks a hexagonal dome and pushes mist out in a ring" width="100%">](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true) | [<img src="media/arrow-mist.webp" alt="An ice arrow parts the mist at flight height, then a weaker wave reaches the ground" width="100%">](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=130&mistGust=100&mistGlow=75) |
| **[Break the dome](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=1&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true)** · [Keep it intact](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&camera=cinema&shell=hex&motion=dash&protector=1&fortitude=12&aim=focus&impact=push&force=140&skin=fire&seed=179&mist=true) | **[Follow the arrow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=130&mistGust=100&mistGlow=75)** · [Lower the mist](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=bow&variant=direct&camera=side&motion=dash&power=normal&count=1&enemies=1&defenses=hit&force=120&skin=ice&seed=179&mist=true&mistDensity=130&mistHeight=40&mistGust=100&mistGlow=75) |

Watch the dome push mist to its rim. When it breaks, fog rolls back in. In the second clip, the camera moves closer and playback slows down during flight. Follow the two ridges on either side of the arrow, then watch the ground underneath. Lower the mist to let the same shot pass above it.

Open **Combat → Attack → Mist settings**. Turn **Mist** off and on to compare the same frame. Try these three experiments with the camera fixed.

| Try | What to watch |
| --- | --- |
| [Crossbow burst](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=crossbow&variant=burst&camera=side&count=1&enemies=1&motion=dash&seed=308&skin=fire&mist=true) | Lower **Height** to 40%, then restore it to 100%. The bolts skim over the low bank and leave tracks in the taller one. |
| [Three sword cuts](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=slash&variant=chain&motion=dash&power=normal&count=3&enemies=1&defenses=shatter&aim=focus&impact=launch&force=140&skin=eclipse&seed=179&mist=true) | Raise **Gust strength**. Follow the dash, the shield break and the final upward strike. |
| [Moon Spiral](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=wave&variant=spiral&motion=blink&power=heavy&count=1&wave=rift&enemies=1&skin=lunar&defenses=fracture&seed=302&mist=true) | Turn **Impact glow** down to zero. Adjust **Density** to see how the front folds around the defender. |

Combat simulates eight layers on the GPU at **60 Hz** in Auto and Ultra, or **30 Hz** in Eco. The upper layers lead the ground by up to 45 ms. A disabled Mist switch means the browser lacks the required floating-point render targets. [How the flow works](COMBAT.md#ground-mist)

## Scenes

[Open the scene gallery](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=scenes) and expand an act to start at a specific shot. Press **C** to switch between the directed camera and a side view. The **Mist** button toggles a low bank that follows movement, incoming spells and impacts. Each shot samples the action at the playhead, so you can jump straight to a late cut.

| [Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) | [Meadow Aqueduct Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) |
| :---: | :---: |
| [![Gold and blue beams collide in the cathedral nave](media/duel-clash.gif)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) | [![Ivory ducks under a staff, their beams meet and a glass shield breaks](media/duel-counter.gif)](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) |
| **52 seconds** · 14 acts · 38 shots | **62.4 seconds** · 12 acts · 34 shots |
| [Shield volley · 6.60 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&t=6.6) · [Beam clash · 40.49 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel&t=40.49) | [Mist and impact · 5.85 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=5.85) · [Counter · 32 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel&t=32) |

Try looping **5.85–6.52 s** in the meadow. Follow the bolts into the hexagonal panels, then watch the mist curl back toward the caster. [Scene guide](SCENES.md)

The cathedral and meadow duels draw inspiration from clips by [@Yandii01](https://x.com/Yandii01/status/2133815234880213404) and [@HoshiiiNooooo](https://x.com/HoshiiiNooooo/status/2134020667087667472).

[Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons) follows the phoenix and storm dragon for 166.4 seconds above a moonlit lake. Pick one of 13 chapters or jump to [the final charge at 151.2 s](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&t=151.2). Press **M** or the speaker button to mute the scene mix. Open [preset #5066](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=cinema&repeat=1&seed=5066) in VFX to tune or export the effect.

## Export

The menu follows the active workspace. An arrow opens settings, a download icon saves immediately and **Back** returns to the last format.

| Workspace | Save or share |
| --- | --- |
| **All workspaces** | **Animated GIF** captures a full take or a marked range. **PNG still** saves the current frame. Both use the selected camera and omit editor controls. |
| **Combat** | **Copy attack link** keeps the recipe, seed, style and mist controls. |
| **VFX** | **Three.js module** runs the effect in 3D. **Engine shaders** packages an RGBA atlas and shaders for Bevy, Godot 4, Unity URP or Unreal Engine, or a [Roblox 3D model or 2D flipbook](#roblox). |
| **VFX** | **WebM recording** saves a full cycle in supported browsers. **Transparent PNG** isolates the effect. **Sprite sheet** saves 16 frames in a 4 × 4 grid. |
| **VFX** | **JSON project** preserves editable settings. **Full generator ZIP** includes the editor and source. **JS** (`J`) exports a searchable preset list. |
| **Scenes** | **Document JSON** preserves the choreography and the Mist switch. Reopen it with **VFX → Export → Load JSON project**. |

### Roblox

Open a preset in **VFX → Export → Engine shaders**. Choose **Roblox · 3D** when the camera moves around an effect. Choose **Roblox · 2D** to keep one rendered view and its glow, for example when a spell always faces the player. Set a range with **I** and **O** to export just the part you need.

#### Animated 3D models

1. Choose **Roblox · 3D**, save the ZIP and extract it. Drag `Eteru3D.rbxmx` into **Workspace** in Roblox Studio. Single [Watercolor Grove](WATERCOLOR_GROVE.md) plants use `EteruGrove.rbxmx`.
2. Position the anchor and press **Play**. The client prepares the embedded animation before its clock starts. Move the camera around the effect to check its depth. The model needs no image uploads.
3. Adjust **Scale**, **Speed**, **Loop** and **Pause** on the anchor. To trigger the animation from a client script, turn off **AutoPlay** and follow the README in the ZIP.

The general exporter samples the moving geometry and vertex colours into animated MeshParts. Grove uses skinned meshes and embedded bark and leaf textures. Reduction, lighting, transparency, fine particles and glow can change the look. Check your take on the devices you support. If the model does not appear, check **Output**, the client's available memory and the [Mesh / Image API requirements for published experiences](https://create.roblox.com/docs/reference/engine/classes/EditableMesh).

For your own Three.js object, [`convertThree`](../src/api/index.ts) accepts an `Object3D` and options including `duration`, `fps`, `update`, `renderer` and `camera`. The update function receives absolute seconds and must support seeking backwards. The result includes `spec`, `files` and `notes`.

#### Camera-facing 2D flipbooks

1. Choose **Roblox · 2D** and a **Grid**. The editor picks a starting grid from the take length. Each PNG sheet measures 1024 × 1024 pixels. For a crisp outline during fast motion, turn off **Blend frames**.
2. Extract the ZIP. Upload `atlas.png` or all numbered PNGs with Asset Manager. Drag `EteruEffect.rbxmx` into **Workspace**.
3. Under **EteruEffect → Centre**, set **Texture** on **Sheet1** to the image ID in the form `rbxassetid://123456`. For multiple sheets, match the number of each PNG to the emitter number.
4. Press **Play**. The client [preloads the sheets](https://create.roblox.com/docs/reference/engine/classes/ContentProvider#PreloadAsync) before starting the take. If a sheet fails, check **Output**, the image IDs and the experience's permission to use them.

| Grid | Pixels per frame | Starting choice |
| --- | ---: | --- |
| 2 × 2 | 512 × 512 | Close-ups up to 2 seconds |
| 4 × 4 | 256 × 256 | More than 2 seconds and up to 24 seconds |
| 8 × 8 | 128 × 128 | Longer takes |

The sheet count is capped. For smoother motion at high resolution, shorten the range. The ZIP README lists the frame count and effective frame rate. **Scale**, **Loop** and **Pause** control playback. To trigger it yourself, remove **Player**, require `workspace.EteruEffect.Take` from a LocalScript, call `Take.load()` during setup and use `Take.play()` when needed.

#### Existing API integrations

See [Roblox geometry and the Three.js API](ROBLOX.md) for examples. The full Phoenix also offers **Roblox · 3D · Phoenix (Luau)** in the editor.

Set `robloxMode` to `'3d'` or `'2d'` when exporting to `'roblox'`. Calls that omit the mode keep the previous default. The full [Phoenix Summoning](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=419&view=cinema&repeat=1&seed=419) uses its dedicated Luau player in `EteruPhoenix.rbxmx`, with optional artwork from the `pictures/` folder. Other effects default to a 2D flipbook.

### Save a fight as a GIF

Pause at the first frame and press **I**. Move to the final frame and press **O**. Choose **Export → Animated GIF**, check the A–B duration, select a width and frame rate, then click **Export GIF**. Long captures may use fewer frames per second to fit the frame budget.

## Use in Three.js

Export a preset as a **Three.js module** and save it as `effect.mjs`. It imports `three` from your app. The studio uses `three@0.187.0`.

```js
import { createEffect } from './effect.mjs'

const effect = createEffect()
scene.add(effect.group)

const start = performance.now()
renderer.setAnimationLoop(() => {
  const seconds = (performance.now() - start) / 1000
  effect.update(seconds)
  renderer.render(scene, camera)
})
```

Call `effect.dispose()` when you remove the effect. To override the wind for a frame, pass its horizontal components as an array, as in `effect.update(seconds, [windX, windZ])`.

## Use in Bevy

Choose **VFX → Export → Engine shaders → Bevy 0.20 · WESL**. Select a grid and tile size, then click **Export ZIP**. The material plays a transparent flipbook on a plane with the camera, lighting and motion baked into the atlas.

<details>
<summary>Set up a Bevy project</summary>

```sh
cargo new eteru_vfx_demo
cd eteru_vfx_demo
cargo add bevy@0.20
mkdir assets
```

Copy the files from the extracted ZIP into the new project.

| ZIP file | Project path |
| --- | --- |
| `Bevy/main.rs` | `src/main.rs` |
| `Bevy/effect.wesl` | `assets/effect.wesl` |
| `atlas.png` | `assets/atlas.png` |

Run `cargo run` and press **Space** to replay. Keep the `.wesl` extension for shader imports. The package also offers **Bevy 0.18 · WGSL (legacy)** with its own `Bevy/README.md`. Reopen `project.json` in the studio to edit and bake the effect again.

</details>

## Build and extend

| Command | What it checks or produces |
| --- | --- |
| `npm run watch` | Compiles changed TypeScript modules while you edit |
| `npm run typecheck` | Checks the application, scripts, MCP server and tests |
| `npm test` | Tests for rendering, timing, controls, documents and exports |
| `npm run measure:scenes` | First and repeat loads, program counts and document requests in Edge or Chrome |
| `npm run look -- --ids 419,4931-5058 --sheets` | Effects that are empty, flat, cropped, burnt out, cut off or costly, with a picture of each |
| `npm run golden:check` | Preset geometry, transforms, materials and uniforms against reference data |
| `npm run build` | Split browser bundles in `dist/` and an offline ZIP in `build/` |
| `npm run build:windows` | Also packages a Windows x64 runtime for a machine without Node.js |
| `npm run release` | Type checks and tests followed by the website and offline build |

Start with the [extension guide](EXTENDING.md), [preset example](../examples/preset.ts) or [effect pack example](../examples/pack.ts). The [Pages workflow](../.github/workflows/pages.yml) publishes `dist/` after a successful release build on `main`.

<details>
<summary>Composition tools</summary>

Open [Heart of the Eclipse](https://sunnev.github.io/Eteru-ThreeJS-VFX/?sceneDoc=assets/showcase/heart-of-the-eclipse.vfx.json) and press **N** to inspect its eight layers. The `eteru-vfx/1` document format describes a single effect, a composition of layers or a scene with actors, events and shots.

[Node graph](NODE_GRAPH.md) · [Block reference](BLOCKS.md) · [Scene recipes](SCENE_RECIPES.md)

</details>

## Local MCP server

The local server exposes 24 tools. `vfx_playback` controls the shared timeline. `vfx_video` renders silent H.264 MP4 clips up to 15 seconds with FFmpeg on PATH.

1. In a source checkout, run `npm ci` once and start the editor with `npm run dev`. Open the loopback address printed in the terminal. The hosted demo and standalone build omit Live.
2. Click the plug icon next to **Live**. Copy the JSON or TOML into your MCP client. The client launches `node mcp/server.mjs` over stdio. The editor and server must use the same `VFX_WORKSPACE`.
3. Open **Live → Connect Live**. **AI activity** shows the last 30 calls. **Share project** gives the client the current document, playhead and selection. **Share My FX** separately enables read-only access to the browser library and saved versions.
4. Ask the client to read `vfx_editor` and use its revision to edit `editor:active`. Turn on **Auto apply** to send matching single edits directly to the main viewport. Switch it off for manual review. **Split** compares two versions and **Undo AI** reverts the last applied edit while the document is unchanged.

The [MCP guide](MCP.md) covers setup, access and exports. See [Director, variants and handles](AUTHOR.md) for choreography and [GPU profiling](PROFILING.md) for measurements and optimization. Use `vfx_review` for a contact sheet, `vfx_compare` for image differences and `vfx_shader` for a generated WebGL2 material. Build the optional Bevy atlas checker with `npm run bevy:build` before using `vfx_bevy_parity`.
