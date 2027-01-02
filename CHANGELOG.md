# Changelog

All notable changes to **Eteru-ThreeJS-VFX** are documented in this file.

## [Unreleased]

## [2027.01.3] - 2027-01-02 · Roblox 3D · Motion and depth

- Re-export [Judgment](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4561&view=cinema&repeat=1&seed=4561), [Giant Meteor](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=411&view=cinema&repeat=1&seed=411) or the [duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=normal&repeat=1&seed=5066) as [Roblox 3D](docs/ROBLOX.md). The player keeps trail sections and chain links separate, restores depth to erupting stones and gives the dragon and phoenix more of their original wing shapes.
- The 3D exporter now samples flame and smoke volumes, vortex cores, gates, glowing paths, butterfly wing patterns, fireworks and winter branches. Lightning and star flares keep a narrower core. The animation buffer skips sleeping geometry. Interpolation stops at cuts and particle handovers.
- In the [duel scene](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons&view=normal&t=108.5), press **V** to fly with **WASD** and drag to look around, even on pause. The tornado now occludes beams seen from the other side. Catalog names and artwork open seeded live demos.
- Scenes with a soundtrack open with sound on. If the browser needs a gesture, tap the stage and the mix joins at the current playhead. Press **M** to mute scenes without changing effect previews.

## [2027.01.2] - 2027-01-02 · Butterfly Storm + Duel of the Summons

- Watch [Butterfly Storm](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5108&view=cinema&repeat=1&seed=9) gather up to 980 butterflies into one giant over a lake. Change the seed to vary the flight, wing pattern and final visitor. The [16 species](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&q=lepidoptera) now show finer scales, ribs and fringes as their wings turn in the light.
- Play [Duel of the Summons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=duel-of-the-summons), a 166.4-second scene with optional sound and 13 chapters. The fight between the phoenix and the storm dragon also opens as [preset #5066](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5066&view=cinema&repeat=1&seed=5066).
- Explore 80 new [Watercolor Grove plants](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=grove), including ancient oaks and trees rooted in cliffs. Keep the seed and wind fixed, then raise **Snow cover** to see how added weight changes the swing and recovery of each branch.
- Follow [33 insects](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=insects) from takeoff to landing. A honeybee fills the baskets on her hind legs, an earwig unfolds two fans and a termite sheds its wings after flight. The [cornflower](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5192&view=cinema&repeat=1&seed=5192) and [rain-soaked leaf](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5193&view=cinema&repeat=1&seed=5193) also open as separate effects. The library grows from 5,107 to 5,223 presets.
- The editor prepares shaders, textures and the first frame before the selected effect starts playing. If you switch effects during loading, the new selection takes priority.
- Choose [Roblox · 3D](docs/STUDIO.md#roblox) to export an animated model with depth and vertex colours. The client prepares the model before playback. Published experiences need the Roblox Mesh / Image APIs. Lighting, particles and fine details can differ from the editor.
- Choose [Roblox · 2D](docs/STUDIO.md#roblox) to export a flipbook that faces the camera. A 2 × 2 grid gives short clips 512 × 512 pixels per frame. Larger grids fit more motion on each sheet. The player preloads all sheets and reports missing images before starting the take.

## [2027.01.1] - 2026-12-31 · Storm Dragon

- Try [Refraction](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=refraction), 25 new effects inspired by GameDev-AI. A dragon rises out of a cyclone of leaves, a steel shield catches a lance and a falling star unfolds into a swallowtail. Change the seed to vary each effect's shape and motion. Search for `gamedev-ai` to find the whole set.
- Explore 16 [Butterflies](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&q=lepidoptera). Each flight has its own wing shape, stroke timing and landing. Search for `lepidoptera` to see the full collection.
- In Combat Studio, sword attacks now shift weight before the blade accelerates. A hit, block and miss have different recoveries, including a continuous handoff when a group shield breaks.
- Void portals retain their depth in stylized and toon views. The cartoon camera now renders contact streaks correctly, and thin lightning ribbons no longer produce isolated flashes at their edges.
- Watch the [phoenix](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=419&view=cinema&repeat=1&seed=419) burn like real fire. Its feathers are black at the root and white where they tear, with deep shadow between them, and the sun shines through them. It has a strong breast, a hooked beak, a crest of flames and an eye that finds you, and it looks around, breathes and bristles before it cries. No two wings meet the same air. When it lands, a crust of slag cracks open into a ball of the sun, black billows roll out with embers in their folds, and the crater keeps burning. The peaks catch the light of the sun and of the blow.
- Meet the [Storm Dragon](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5065&view=cinema&repeat=1&seed=5065). It is born in a thundercloud and drags the cloud along. It climbs, folds its wings and falls, turns once around itself with a trail behind it, and throws its wings open to stop above the valley. Lightning feeds it, then it breathes: a needle of light, a river, and a ball of the storm that blows a crater into the ground. It lands there with all its weight and roars. Its wings are simulated skin, its armour is relief you can look into, and its seed changes the side, the turn and the lightning.
- Feel every hit in [Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=orb&variant=direct&seed=179). Fire tears and climbs, ice grows out of the floor and breaks, wind cuts around an empty middle, light draws a golden rosette, the moon takes the weight off the stones, and an eclipse pulls everything into a black sun before it lets go. A cut opens a slit, an arrow goes through. The ground keeps the mark for seconds, and the camera is thrown along the blow.
- Cast matter, not glow. Every spell in flight is one body now, and its tail is drawn out of its head like lava. Fire boils and tears, ice grows as a single crystal, gold runs back in threads that meet again, the moon melts into silk and an eclipse drips black tar. Orbs, volleys, arrows, meteors and flying blades are all made this way. Beams and storms follow their element too, and so does the trail of a dash.
- Raise a shield worth hitting in [Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=volley&variant=fan&shots=20&enemies=4&protector=2&durability=hp&wardHp=100&shell=glass&fractureMs=2500&seed=702). All 213 barriers are rebuilt from what they are: petals fold over the wound, ribs clench, letters are knocked out of orbit, fire is cut open by a blade, eyes wake up and look at the blow. Walls and domes break along their own cracks and the pieces fly, land and slide.
- Watch fights in the dark. The mist takes the light of every spell and no longer washes it out.
- Stand in front of black smoke. Every blast rolls out in dark billows with their own shadows, and the fire looks through the seams between them: soot for fire, a night storm for the moon, steel for ice.
- See the weight. Fire gathers speed, ice is thrown hard and coasts, the moon hangs and falls. A spell stretches in flight and is pressed flat against what it hits. The caster winds up, goes with the throw and is kicked back, and whoever is hit is held for three frames before the body goes.
- Look closer. Outlines are smooth, mist runs softly into every body, sparks are round and thin out. A meteor of fire melts the ground and leaves it to cool, one of ice throws up water that the ground drinks.
- Get hit like in the big anime fights. A strong spell stands as a ball around its target for a few frames: a piece of the sun, a cracking moon, a crystal, a black hole. Then it bursts, burns and closes itself in black smoke. A beam feeds that ball until it goes off.
- See power go on. Fire, frost and moonlight part around the body, close behind it and run on as a streak, and the one who was hit is carried along.
- Call a [Sky Pillar](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=beam&variant=pillar&seed=179) down properly. Stones float, energy climbs around the caster into the sky, the clouds turn and an eye opens over the target before the pillar falls.
- Look at real matter. Fireballs are flames, meteors are broken rock with fire in the cracks, ice is a cluster of clear needles, the moon has craters. Arrows cut the air and leave their wake standing in it: two woven bands for the moon, a sheet of ice that cracks and drops, a black thread that winds itself up.
- Hold your breath for the big ones. A beam finds its target as a thin needle, then breaks loose at full width. The world goes dark around a spell in flight, the blow lights it up again, a rolling cloud with real shadows rises, and the ground shakes.

## [2026.12.31] - 2026-12-31 · Links open sooner

- See the effect sooner when you open a link. All its shaders are prepared at once now, on phones too, and effects built from living surfaces, wings, petals and flames among them, compile in a fraction of the time. They look the same.

## [2026.12.30] - 2026-12-28 · Eteru Starfield Command

- [Eteru Game](https://sunnev.github.io/Eteru-ThreeJS-VFX/?games=1) now offers two games with separate saves. Launch [Eteru Starfield Command](https://sunnev.github.io/Eteru-ThreeJS-VFX/?starfield=1) in your browser and fly the [first contract](docs/STARFIELD.md#fly-the-first-contract) with a mouse, keyboard or touch controls.
- Command one ship at a time across 512 contracts, then continue on free patrol. Refit each hull in port, bring your crew to the next ship and launch fighter squadrons from equipped bays.
- Manage six shield sectors, aim each battery within its own arc and use asteroids for cover. Pause combat to queue orders. A hit can disable a gun or breach the hull. Repair crews restore damaged systems and seal the leaks.
- Inspect each weapon's damage per second against shields and hull, compare crew bonuses and open battle effects in Eteru VFX. The [fleet review](docs/REVIEW.md#fleet-review) lets you compare 23 ship designs and record feedback locally.

## [2026.12.29] - 2026-12-28 · Through the door

- Watch a moth fly like a moth. [Moon Moth](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2849&view=cinema&repeat=1&seed=2849) has three pairs of wings now, and each wing swings on its own hinge with its own weight. They unfold, shiver to warm up, clap over the back and glide, the front pair always a moment ahead of the others. The hardest flap throws off small moths, and at the end the big one falls apart into them.
- Roll the seed for another moth. The rim of every wing, the tails, the scallops, the veins and the bands are drawn anew, with moon phases, eyes, a chain of moons or clear windows painted on them.
- Stand an effect over still water. A scene with `"stage": {"preset": "still-water"}` floods the clearing, and the water shows what stands over it: wings, sparks, sky and ridges. Every blow on the ground sends a ring out that breaks the picture. `depth` lets the lake rise over the rocks, and `petals` fall like leaves, lie down on the water and drift.
- Look through a portal into a real place. Behind all 97 [portals](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2501&view=cinema&repeat=1&seed=2501) and rifts the world has depth now: a ringed planet with a moon and drifting stones, a city in the water with a canal to the sun, a black hole that bends the light, or a storm that turns round the way on. Walk around the opening and near things slide past far ones, come closer and the view opens. The torn edge of a rift is as thick as a wall. Every one of them opens on the world that fits its name, and **Beyond the portal** in Tune changes it.
- Look into a hole that is really black. Mist and light behind [Devoured Star](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4951&view=cinema&repeat=1&seed=4951) no longer shine through its shadow.
- See the drawing of [Moon Medusa](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4955&view=cinema&repeat=1&seed=4955) through her great beat. The light runs along her canals and moons now instead of filling the bell with white.
- See the flames of [Wings of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=433&view=cinema&repeat=1&seed=433) stay short. They no longer curl into thin loops when the wings turn round.

## [2026.12.28] - 2026-12-27 · True to their matter

- See what the wings are made of. [Midnight Plume](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3103&view=cinema&repeat=1&seed=3103) is black like a raven, with a cold gloss that turns violet in the stroke. [Crystal Lullaby](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3167&view=cinema&repeat=1&seed=3167) is cut glass, dark between bright facets. [Exiles' Tears](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3136&view=cinema&repeat=1&seed=3136) is night rain, and the coal of [Ashen Stair](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3127&view=cinema&repeat=1&seed=3127) stays black while the stroke fans its embers.
- Watch cleaner strokes. The thin threads behind the eagle, the night sky and the wings of fire are gone, and the ground under [Crownward Flight](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3180&view=cinema&repeat=1&seed=3180) and [Flight Against Time](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3108&view=cinema&repeat=1&seed=3108) shines in the colour of the wings.

## [2026.12.27] - 2026-12-27 · Sixteen pairs of wings

- Spread sixteen new pairs of wings. [Angelic Wings](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=710&view=cinema&repeat=1&seed=710), [Wings of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=433&view=cinema&repeat=1&seed=433), [Moon Moth](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=2849&view=cinema&repeat=1&seed=2849), [Zenith Wings](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3101&view=cinema&repeat=1&seed=3101), [Storm Fan](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3102&view=cinema&repeat=1&seed=3102), [Midnight Plume](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3103&view=cinema&repeat=1&seed=3103), [Searing Pinions](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3107&view=cinema&repeat=1&seed=3107), [Flight Against Time](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3108&view=cinema&repeat=1&seed=3108), [Ashen Stair](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3127&view=cinema&repeat=1&seed=3127), [Exiles' Tears](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3136&view=cinema&repeat=1&seed=3136), [Letter to the Sky](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3162&view=cinema&repeat=1&seed=3162), [Crystal Lullaby](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3167&view=cinema&repeat=1&seed=3167), [Crownward Flight](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3180&view=cinema&repeat=1&seed=3180), [Night of Endless Flight](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3193&view=cinema&repeat=1&seed=3193), [Star Burial](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3195&view=cinema&repeat=1&seed=3195) and [Foundry Phoenix](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=3678&view=cinema&repeat=1&seed=3678) are drawn anew and take the place of the old ones. Every pair has a material and a flight of its own, and nothing else stands between the wings.
- Feel the great stroke. Matter flies in and turns into feathers, light gathers at the shoulders, and the heaviest stroke beats sparks, stars, drops or pages out of the wings and rolls dust over the ground. At the end the feathers go from the tips inward.
- Roll the seed for another pair: one, two or three wings on each side, the number of feathers, the outline, the rhythm of the strokes and the pattern change with it.
- Walk around the wings. They have a camera of their own that meets them from close below, goes round and is driven back by the gust. The takes last about seven seconds. On a phone held upright the lens is as wide as the pair, so the tips stay in the picture.

## [2026.12.26] - 2026-12-27 · Hear every fight

- Hear every fight in Combat. Press **M** in [Space](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space) or in Fantasy, which was silent until now. 185 new sounds give each weapon, element, shield and explosion a voice of its own, most of them in several takes. Before a reactor blows or a phoenix lands, everything else goes quiet for a moment, and stacked explosions keep their punch.
- Fly around the world on New Year's Eve. The scene [New Year](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=new-year) is one calm flight in a circle now, 67 seconds with music. Rockets burst one after another, their sparks settle into a flag, and each flag says Happy New Year in the language of its country. At the end all eighteen flags stand together, and the new year catches fire.
- Make a flag smaller and it keeps its colours. Its sparks shrink with it now and stay apart, so the stars of the United States stand on blue even on a small flag. Before, they kept their size and ran together to white.
- Lead the look of a camera along a path. A shot of a scene takes `aimPath` beside `path`, each with up to 64 places, so one long flight needs one shot. With `viewWidth` a phone held upright gets a wider lens, and the flags stay whole.
- Read glowing letters without a double. The light that runs out to both sides of a bright shape is soft now. Before, it drew the shape again beside itself, which showed most next to words of fire on a dark sky.
- Let the ground glow evenly under a fire while fireworks burst above it. In a scene without a stage the lamp of the ground stays with the fire that is near, and brighter shells high in the sky no longer take it away.
- Keep the stars of a small flag apart. In the distance the fifty stars of the [United States](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4967&view=cinema&repeat=1&seed=4967) stay fine points on blue. A flag with black in it no longer shows a dark ball before its shell bursts. The rings among the fireworks of [Year of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4965&view=cinema&repeat=1&seed=4965) always open towards you.
- Choose when a flag breaks. Every flag has **Lets go after** now, in seconds, as [Words of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5058&view=cinema&repeat=1&seed=5058) has it. The flag waves at its own pace until then, however short its moment is.
- Watch [Year of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4965&view=cinema&repeat=1&seed=4965) burn out cleanly. After the last blow the figures came back whole for an instant before only their golden wire stayed. In a scene with many lights the six that light the ground most are drawn, not the first six.
- See whole mountains from the air. The ridges around the highland clearing had only the side that the valley sees, so a camera that flew over them found cut-off walls. They have a far side with gullies now, and the view from the clearing is the same.
- Read the damage of a ship in whole points. The panel in Space Combat showed long fractions such as 146.72000000000003.

## [2026.12.25] - 2026-12-26 · Fleets at war

- Command a space battle. [Space Combat](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space) stages five fleets with 23 ships, and every yard builds in its own style: the grey steel of the **Vanguard**, the white and gold of the **Solari**, the furnaces of the **Ironclad**, the living ships of the **Brood** and the crystal of **Prism**. Pick one of 21 battle plans, give every ship its weapon and its shield, and let them fly. Start with [the clash of all five fleets](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=armada&entry=warp&attacker=aureole&leftWing=cathedra,rampart,solstice,heron,splinter&defender=leviathan&rightWing=crucible,thresher,anvil,lamprey,rivet&weaponId=5043&fieldId=5018&returnFire=1&counterWeaponId=5040&counterFieldId=5023&response=break&distance=48&salvos=3&screen=14&camera=cinema&seed=12), [a duel of two giants](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=titans&entry=warp&attacker=crucible&defender=aureole&weaponId=5043&fieldId=5028&returnFire=1&counterWeaponId=5044&counterFieldId=5020&response=break&distance=24&salvos=3&screen=10&camera=cinema&seed=105) or [a last stand](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=space&tactic=laststand&seed=5&camera=cinema). It has sound: press **M**.
- Watch capital ships die in stages. Fires walk along the hull, the windows go dark, the ship holds its breath and the core blows. The ring throws fighters aside, and burning sections drift on. The camera of the cinema view follows the shot, waits at the target and stays for the loss.
- Hide your shields until they are hit. A field at rest is a thin edge of light. A shot wakes it: a white contact, a front of energy around the hull, the whole pattern, and then it fades away. **Shield invisible until hit** in Space Combat and **Invisible until hit** in the effects set how much you see at rest. Six new shields are made for it: [Stillwater](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5059&view=cinema&repeat=1&seed=5059), [Scarab Mail](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5060&view=cinema&repeat=1&seed=5060), [Tempest Meridian](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5061&view=cinema&repeat=1&seed=5061), [Nacre Tide](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5062&view=cinema&repeat=1&seed=5062), [Night Garden](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5063&view=cinema&repeat=1&seed=5063) and [Silent Script](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5064&view=cinema&repeat=1&seed=5064).
- Build your own space game. **Space Game** is a new part of the library with eighteen [force fields](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=space-fields) and sixteen [weapons](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&group=space-weapons), from the [Ruby Lance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5029&view=cinema&repeat=1&seed=5029) and the [Pioneer Missile](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5038&view=cinema&repeat=1&seed=5038) to the [Null Star](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5040&view=cinema&repeat=1&seed=5040). Each has a charge, a flight and a hit, and exports like any other effect. See [Space Game](docs/SPACE-GAME.md).
- Bring the old wards to life. The 49 classic shields and the 40 Bastion defences move now, and answer a hit in their own way: water meets in a crest, feathers scatter, sand falls. See [Animated wards](docs/WARDS.md).
- Write your own words in fire. [Words of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5058&view=cinema&repeat=1&seed=5058) takes any short text, one or several lines, and lets you set when it is written and when it flies apart. Every flag can write Happy New Year in the language of its country with **Greeting**, in the colours of the flag.
- The pickers of an effect, such as **Country**, **Language** and **Year**, change it at once in the editor.
- Wave thirteen more flags made of sparks. [Flags](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=flags) has 64 countries now. [Canada](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5045&view=cinema&repeat=1&seed=5045) lights its maple leaf, [India](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5046&view=cinema&repeat=1&seed=5046) its wheel with twenty-four spokes, [Australia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5047&view=cinema&repeat=1&seed=5047) the Southern Cross, and [Mexico](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5049&view=cinema&repeat=1&seed=5049) its eagle on the cactus. [The Philippines](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5048&view=cinema&repeat=1&seed=5048), [Argentina](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5050&view=cinema&repeat=1&seed=5050), [Indonesia](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5051&view=cinema&repeat=1&seed=5051), [Pakistan](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5052&view=cinema&repeat=1&seed=5052), [Bangladesh](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5053&view=cinema&repeat=1&seed=5053), [Vietnam](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5054&view=cinema&repeat=1&seed=5054), [South Africa](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5055&view=cinema&repeat=1&seed=5055), [Egypt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5056&view=cinema&repeat=1&seed=5056) and [Nigeria](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=5057&view=cinema&repeat=1&seed=5057) are there too. **Parameters → Country** offers all of them in every flag.
- Watch the spells of the archmages on a phone. On a narrow screen their camera backed up behind the mountains and showed only rock. It stays in the clearing now and takes a wider lens. The same holds for the ultimates.

## [2026.12.24] - 2026-12-24 · Happy New Year

- Ring in the new year with three new effects in **Living Wonders**. [Five to Midnight](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4963&view=cinema&repeat=1&seed=4963) hangs a classic golden clock in the night. It ticks twelve times, and with every tick golden sparks stream into its heart. The hands meet, it holds its breath, and it breaks. [Rocket of Wishes](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4964&view=cinema&repeat=1&seed=4964) bursts, and its stars run together and write **Happy New Year** in one of sixteen languages, under the flag of the country, made of sparks. Pick yours under **Language** or let the seed decide. [Year of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4965&view=cinema&repeat=1&seed=4965) burns in huge figures, fire pours from them like water, and the last blow opens a sky of gold. Set any of the next years under **Year**, and take the greetings around it away under **Wishes**.
- Wave a flag made of sparks. The new category [Flags](https://sunnev.github.io/Eteru-ThreeJS-VFX/?library=vfx&cat=flags) has 51 countries: 45 from Europe, from [Poland](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4966&view=cinema&repeat=1&seed=4966) to [Greece](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4994&view=cinema&repeat=1&seed=4994), and the [United States](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4967&view=cinema&repeat=1&seed=4967) with its fifty stars, [Brazil](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4975&view=cinema&repeat=1&seed=4975) with the sky over Rio, Japan, South Korea, China and Thailand. Sparks climb, break and run together to the flag. It waves in the wind, and a second blow turns it into rain. Pick another country under **Country**, or roll the seed for another way to form and to end.
- Watch [New Year](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=new-year) in the scene gallery, 38 seconds with music. The clock breaks at midnight, eighteen rockets write their wishes one after another, each with its flag made of sparks, and the new year catches fire at the end. The scene fits a wide, a square and a tall screen.
- Feel the weight of wings. All wings, feather fans and falling feathers of the library, about 180 effects, fly like those of the phoenix now. The body moves first and the wings are torn after it. They bend from the shoulder to the tip, the heaviest stroke lands on the blow, then they swing over and settle. See [Wings of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=433&view=cinema&repeat=1&seed=433), [Angelic Wings](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=710&view=cinema&repeat=1&seed=710) and [Angel Strike](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4926&view=cinema&repeat=1&seed=4926).
- Check how every effect looks with `npm run look`. It walks through the whole take, turns around the best moment, tries two other seeds and lists effects that are empty, faint, flat, cropped, burnt to white, cut off, jumping at the loop or costly, with a picture of each. `vfx_review` does the same for one effect with `sides:true` and in the final review. See [Look at an effect from every side](docs/MCP.md#look-at-an-effect-from-every-side).
- See effects on a phone as they are. Many phones answer with an error where a desktop squares a number below zero, so the black hole of [Devoured Star](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4951&view=cinema&repeat=1&seed=4951) and parts of other effects were missing or broke into blots. The shared shader step multiplies such powers out now.

## [2026.12.23] - 2026-12-24 · Merry Christmas

- Watch ten new spectacles in **Living Wonders**. A black hole bends the light around it and tears a star into a glowing thread. Two veiltail fish circle with silk fins and strike. A spider lily shoots its fire into the night, lightning freezes into a tree of ice and bursts, a jellyfish of moonlight swims with her young, and a willow of gold hangs in the sky. Sand draws the tone of a bronze bell, two thousand fish close behind a marlin, a soap bubble tears in slow motion and a block of air glitches out of this world.
- Watch a Christmas tree grow in [Christmas Evergreen](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4961&view=cinema&repeat=1&seed=4961). A spark brings the snow, boughs unroll tier by tier, glass runs down them and turns into gifts, and lamps climb back to the top. The night holds its breath, a great star opens, and its fire writes **Merry Christmas**. The camera follows in one move without a cut, and a phone held upright shows the words in two lines.
- Unwrap an [Opening Gift](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4962&view=cinema&repeat=1&seed=4962) beside the lit tree. It drops into the snow and something in it knocks. The lid flies, the walls fall open, and one of the ten wonders grows out of the light and plays its whole story. The seed picks the wonder, the paper and the way the lid flies. Or pick the wonder yourself under **What is inside**.
- Watch [Christmas Eve](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=christmas-eve) in the scene gallery, 49 seconds with music. The tree grows, the star opens on the beat, and ten gifts burst open one after another, each with another living wonder. Press the speaker button to hear it. The scene fits a wide, a square and a tall screen.
- Roll the seed of any of them for another layout, other counts, sizes and patterns. Each has three levels of detail.
- Press **?** in any view to see what is where. Each area lights up, an arrow points at it from a short note, and icons without a caption get their name and key. On a phone the notes come one after another. The dialog with all shortcuts is one click further.
- Find tools faster. The bars are grouped by task in every workspace, each button has its own icon, and gold means one thing: the open workspace or the main action. Help, full screen, export and language end the bar in Creative, VFX, Combat and Scenes.
- Find **Info** next to the library, at the top left. On a wide screen it opens with every visit to the effects view. It tells what the effect is, what happens when, and its tags.
- Read the phases of an effect as a short table with times, without the description repeated in every line.
- Open the 20 spells of the duels from the library again. The studio did not load their code, so [Dawnlance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4931&view=cinema&repeat=1&seed=4931) and its neighbours showed an empty meadow.
- Build scenes with speed ramps: `retime` slows, rushes, cuts or holds an effect inside its window, and a shot can use the camera of an effect with `camera`. See [Scenes](docs/SCENES.md).

## [2026.12.22] - 2026-12-23 · A voice for every spell

- Hear a new sound in both duels. Every spell has its own voice now: ice and glass ring high, lightning snaps, stone and fire carry the weight. The sound stops for a moment before the great blows. A song from Eteru Survival plays under each fight: **Portal of Doom** in the cathedral and **Windswept Dorian** over the meadow.

## [2026.12.21] - 2026-12-23 · Two duels, rebuilt

- Watch [Archmage Gothic Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) in a new cathedral with stained glass, vaults, banners and candles. Walls lose stones, columns break and fall, a window bursts into its panes, the chandelier comes down and the ceiling caves in. What breaks stays broken until the end.
- Watch [Meadow Aqueduct Duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) in a valley with tall grass, flowers, forests and snowy peaks. Shots mow the grass, the aqueduct collapses arch by arch and the last blast tears a hole into the clouds. One flower is left in the ash.
- See the mages as our round figures in full dress: a hat, hoods, coats, mantles and cloaks with signs along their hems. They have no arms and no legs, they hover, and their cloth follows every flight. **Characters → Classic** still shows the plain figures.
- Feel the hits. Every spell gathers first, lets go and lands with a flash, thrown stones, dust and cracks that cool. Fog, grass and debris move away from it.
- Turn on the sound of both duels with the speaker button next to **Mist**. It follows the playhead, the speed and the pause. A recorded clip keeps the sound. There is no music in it.
- Use the spells of the duels in your own work. Twenty new effects from [Dawnlance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4931&view=cinema&repeat=1&seed=4931) to [Weight of Stone](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4950&view=cinema&repeat=1&seed=4950) are in the library, with 13 new blocks for the graph. The [cathedral](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel) plays 51 effects and the [meadow](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=meadow-aqueduct-duel) 35. Open any of them from the scene on its own.

## [2026.12.20] - 2026-12-23 · Phoenix in Roblox

- Take a phoenix to Roblox that looks like the one in the editor. Its feathers burn, flames stream, the sun boils inside a corona and the strike throws up a ball of fire. The export paints 12 images from your seed and colours. Upload them to Roblox once and paste their ids into the script **Pictures**. Without them the phoenix flies in plain colours as before.
- It draws about half as many beams, so it runs lighter, and prepares them before the wings open.
- Every other effect comes out in Roblox much closer to the editor. Glow and faint light no longer vanish, small sparks, snow and rain stay bright, the size matches the README, the effect stands on the ground under its part, and loops repeat without a blink. The export frames the take from the first spark to the last impact and draws only that square, at four times the size, so the picture is sharper.
- Choose the 4 × 4 grid for Roblox to get four sheets and a picture twice as sharp. A take longer than 8 seconds is split over more sheets and moves smoothly. The model has the attributes **Scale**, **Loop** and **Pause**, and your own LocalScript can play one take with `Take.play()`.

## [2026.12.19] - 2026-12-23 · Phoenix

- Summon the [phoenix](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=419&view=cinema&repeat=1&seed=419) in one unbroken sequence of 17 seconds. A burning feather falls out of the night and lights a circle. A bud of wings rises out of the fire and opens row by row. Three heavy strokes throw the bird up, its fire falls into one spark and bursts into a sun with a boiling surface and a corona. The bird shows its full span there, cries and dives: the body falls first, the wings are torn after it, and the weight goes into the strike. One feather rises out of the ash. The new phoenix replaces the original, so there is one version and no switch.
- Roll its seed for another bird: the number of wings and tails, the climb, the dive, the sun and the signs of the circle change with it.
- Watch it on a phone held upright. The camera takes a wider lens there and no longer backs into the mountains behind it.
- Fight with it in Combat Studio. [Summon Phoenix](https://sunnev.github.io/Eteru-ThreeJS-VFX/?combat=special&variant=phoenix) is a new special attack that dives into the middle of the formation.
- Take the phoenix to Roblox. **Export → Engine shaders → Roblox** saves an `.rbxmx` model with Luau scripts that draw the same flight, wings, sun and strike as native 3D. Drag it into Roblox Studio and press **Play**, no picture has to be uploaded. A LocalScript can set the place, a target, the size and the tempo and is told when the bird strikes. Three quality levels include a light one for phones.
- Export every other effect to Roblox as a 1024 px flipbook with a ready ParticleEmitter. See [Roblox](docs/STUDIO.md#roblox).
- See [Lotus of Light](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=721&view=cinema&repeat=1&seed=721) as an actual flower. Petals open one after another around the seed head, settle on a pool among lily pads and dissolve into beads that climb a column of light around the target. The loop closes without a visible seam. Single takes grow from a bud and wilt. The magic circle, spirals and loose leaves are gone.

## [2026.12.18] - 2026-12-22 · Redrawn spells

- See 23 spells in a new look: [Frost Nova](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=454&view=cinema&repeat=1&seed=454), [Lightning Strike](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=501&view=cinema&repeat=1&seed=501), [Lightning Spear](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=511&view=cinema&repeat=1&seed=511), [Raise Skeleton](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=756&view=cinema&repeat=1&seed=756), [Void Tentacles](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=753&view=cinema&repeat=1&seed=753), [Shadow Bolt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=751&view=cinema&repeat=1&seed=751), [Bone Spear](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=771&view=cinema&repeat=1&seed=771), [Tiny Black Hole](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=659&view=cinema&repeat=1&seed=659), [Scouting Eye](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=682&view=cinema&repeat=1&seed=682), [Sword of Heaven](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=731&view=cinema&repeat=1&seed=731), [Golden Bolt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=702&view=cinema&repeat=1&seed=702), [Fireball](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=401&view=cinema&repeat=1&seed=401), [Firebolt](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=403&view=cinema&repeat=1&seed=403), [Wall of Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=407&view=cinema&repeat=1&seed=407), [Black Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=424&view=cinema&repeat=1&seed=424), [Falling Fire Swords](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=443&view=cinema&repeat=1&seed=443), [Ice Lance](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=451&view=cinema&repeat=1&seed=451), [Blizzard](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=459&view=cinema&repeat=1&seed=459), [Ice Bridge](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=470&view=cinema&repeat=1&seed=470), [Thawing Spell](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=486&view=cinema&repeat=1&seed=486), [Rock Spikes](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=552&view=cinema&repeat=1&seed=552), [Tree Awakening](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=594&view=cinema&repeat=1&seed=594) and [Tidal Wave](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=603&view=cinema&repeat=1&seed=603). Energy gathers first, the hit lands with a flash and flat rings, and sparks, ribbons and smoke carry on after it. Shots cover at least ten metres.
- This release added **V1** and **V2** choices for 15 more effects. Try [Angelic Wings](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=710&view=cinema&repeat=1&seed=710), [Glacial Spike](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=463&view=cinema&repeat=1&seed=463&v=2), [Entangling Vines](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=564&view=cinema&repeat=1&seed=564&v=2), [Rain of a Thousand Swords](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=953&view=cinema&repeat=1&seed=953&v=2), [Divine Hammer](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=717&view=cinema&repeat=1&seed=717&v=2), [Meteor Shower](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=410&view=cinema&repeat=1&seed=410&v=2), [Giant Meteor](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=411&view=cinema&repeat=1&seed=411&v=2), [Ice Meteor](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=464&view=cinema&repeat=1&seed=464&v=2), [Flaming Hoofprints](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=445&view=cinema&repeat=1&seed=445&v=2), [Lightning Blast](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=506&view=cinema&repeat=1&seed=506&v=2), [Water Prison](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=605&view=cinema&repeat=1&seed=605&v=2), [Dragon Fire](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=420&view=cinema&repeat=1&seed=420&v=2), [Phoenix Summoning](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=419&view=cinema&repeat=1&seed=419), [Snow Veil](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=472&view=cinema&repeat=1&seed=472&v=2) and [Frozen Wave](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=476&view=cinema&repeat=1&seed=476&v=2). Angelic Wings and Phoenix Summoning now have one edition each. The other links open their redraws with `&v=2`.
- Roll the seed of a redrawn spell for another version of it instead of a small change. The editor lists under **Seed** what it decides: the number of elements, the layout, shapes, paths or order.
- Open **Info**, the first tool tab, for a picture, the course and the tags of an effect, and to copy its name or link. The local editor also takes a score from 1 to 5 and a comment for each version. An AI assistant reads them with the MCP tool `vfx_ratings`.

## [2026.12.17] - 2026-12-22 · Smoother on phones

- Turn the game upright or sideways with a button on the first screen, next to full screen or in the settings. The game remembers your choice and pauses while the phone turns.
- See more to both sides when you hold the phone upright.
- Pinch with two fingers to zoom in and out. Running and dashing with two thumbs works as before.
- Play Eteru Survival on a phone with much less drawing work per frame on Low. Grass, trees and foes look the same.
- Fights no longer stall when Auto raises the detail for the first time. Every shader is ready before the first wave.
- Auto reacts within half a second, takes two steps down at once under heavy load and waits longer before it tries a tier that failed.
- Displays of 120 Hz and more show an even 60 frames per second or better instead of wavering. Choose High for the full rate.
- The Advanced FPS counter also shows how long the processor and the graphics chip work on a frame.

## [2026.12.16] - 2026-12-22 · Survival on your phone

- Play Eteru Survival with two thumbs on a phone or tablet. Drag on the left to run, swipe anywhere on the right to aim a dash by direction and length, tap a spot to land there, and cast the ultimate with the round button at the bottom right.
- Start on a phone with one large button that also opens full screen. An iPhone sees three short steps for adding the game to its Home Screen, where it opens without the browser bars.
- Use lobby, menus and gifts made for small screens in both orientations. The first tap on a gift shows it and the second takes it.
- Read every Survival menu without clipped or broken words in all 16 languages. Text that is too long for its place gets slightly smaller letters, and short menus no longer scroll.
- Phones start on a lighter tier with fewer pixels and drop further under load. The HUD no longer restyles the page in every frame, which also helps desktops.

## [2026.12.15] - 2026-12-22 · Watercolor Grove

- Grow painted plants in the new **Watercolor Grove**: a [tree](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4928&view=cinema&repeat=1&seed=4928), a [spreading tree](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4929&view=cinema&repeat=1&seed=4929) and a [bush](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4930&view=cinema&repeat=1&seed=4930) with a ten-second breath of wind, falling leaves and light veils. The catalog now has 4,930 presets.
- Roll the seed for a different trunk, boughs, twigs and crown. The catalog seed keeps the authored plant.
- Push the leaves with the pointer, open the crown for a figure that walks behind it, and switch from painted to physical light with crown shadows, sky occlusion, light shafts and the ACES curve.
- Meet the same plants in Eteru Survival. Each run grows its own trees and bushes in the colours of the graveyard. Boughs bend in the wind and under blasts, meteors break trees, and a crown that hides you or a foe folds away down to the trunk before you get there. The old lantern trees are gone.
- Switch the FPS counter of Eteru Survival between Off, On and Advanced, which shows the frame time and a small graph.

## [2026.12.14] - 2026-12-21 · 16 languages

- Use the studio and Eteru Survival in 16 languages: English, Polish, German, Japanese, Korean, Chinese, Spanish, European Portuguese, French, Turkish, Thai, Ukrainian, Italian, Czech, Hungarian and Russian. Pick a flag at the bottom of the start screen or use the flag button inside a workspace. The open view changes immediately and keeps your project, selection and run.
- Read effect descriptions, timeline captions and catalog terms in the selected language. Search matches both the original and the translated text. See [Interface languages](docs/LOCALIZATION.md) for the dictionary conventions.
- Face a harder Crimson Wing Count with 10,000 HP, new outlined area attacks and reworked arrival, movement and attack animations.
- Glide the camera from one hero to the next when choosing a character.

## [2026.12.13] - 2026-12-21 · Eteru Survival

- [Play Eteru Survival](https://sunnev.github.io/Eteru-ThreeJS-VFX/?survival=1) in the browser or open **Survival** in the offline edition. Recruit 15 heroes, choose from 19 spells, fight six waves in Graveyard and face the Crimson Wing Count.
- Aim your primary weapon with the mouse. Additional attacks target enemies automatically. Hold the left mouse button or Shift to preview a dash. Upgrade it to Blink or Rift Gate and add elemental trails or shockwaves.
- Find a rare ultimate during a run. Open the Forge, check the bestiary and compare damage, hits and kills in the battle report. See the [Survival guide](docs/SURVIVAL.md) for controls, progression and performance measurements. Combat balance is experimental.
- Try [Angel Strike](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4926&view=cinema&repeat=1&seed=4926) and [Dawn Pillar](https://sunnev.github.io/Eteru-ThreeJS-VFX/?fx=4927&view=cinema&repeat=1&seed=4927) in the VFX catalog at five power levels. There are now 4,927 presets.
- Start the offline Node launcher on a consistent port so the browser can find the same save after a restart. The default is 8080. Existing saves on a custom port are available by setting `PORT` to that number.
- Load Combat on demand and avoid repeated mist work when the field is unchanged. The studio navigation also keeps Survival inside the toolbar on narrow screens.

## [2026.12.12] - 2026-12-20 · Volume Atlas and seed variations

- Explore 100 volumetric presets and 561 reusable minis in Volume Atlas. The catalog now has 4,925 presets.
- Replay a variation using the seed above the camera controls. Share the link to restore the seed. In Carmine Florist, change the bouquet structure and mix petal, foliage and flame palettes independently.
- Choose one to ten Crescent Furrows waves and aim at up to ten opponents. Combat starts at 15 m and supports 4–50 m. The reactive mist field covers 80 × 40 m.
- Open the Eteru logo for the creator profiles and use the version link to visit the repository.
- See [studio visits](docs/STUDIO.md#studio-visits) below the workspace cards and in the README. Only the public GitHub Pages studio reports visits to GoatCounter. Local and offline builds skip analytics.

## [2026.12.11] - 2026-12-20 · Faster catalog search

- Index adjacent letters exactly so short queries skip full-text scans. Longer queries still check the complete word. The Creative Studio and Combat additions from v2026.12.10 are included.

## [2026.12.10] - 2026-12-20 · Creative Studio and Angelic Strike

- Compose a spell in Creative Studio. Edit layers, paths and camera tracks, then save named versions in My FX. The catalog now has 4,825 presets and 46 blocks.
- Choose Special in Combat Studio to try Angelic Strike. The original dummy takes off with one strong wing beat, holds altitude for two strokes, dives and drives four halos up through the mist.
- The local editor supports shared projects, optional automatic edits, visual comparisons, GPU profiling and MP4 capture over MCP. The hosted editor keeps Live disabled.
- For the Bevy atlas, pin a contact time and compare rendered frames with the optional offscreen checker.

## [2026.12.9] - 2026-12-19 · Arrow wakes and faster attack switching

- Arrows and bolts part the mist along their flight path. A weaker wave follows underneath, including after a missed shot. High arcs clear the mist.
- Switching attacks at the same quality reuses GPU textures and shader programs. The studio keeps recent attack previews within a memory budget and resets the mist for each new fight.
- Compare the arrow wake and the hex dome side by side in the README.

## [2026.12.8] - 2026-12-19 · Reactive Mist

- Follow projectiles through eight layers of GPU mist in Combat. A shot leaves a wake at flight height and sends a weaker wave toward the ground. Fighters, shields and domes redirect the flow.
- Tune density, height, gust strength and impact glow in **Attack → Mist settings**. Toggle mist in Combat or Scenes to compare the same shot.
- Replay both duels with low mist that follows the choreography, even after a jump on the timeline. Scenes share shader variants to reduce work at startup.
- Follow smoother sword swings and weapon trails. Try seven new surface reactions and the Compact combat preview.
- Filter the library by action and use the grouped export menu to capture the active effect, fight or scene.

## [2026.12.7] - 2026-12-19 · Combat & Scenes

This public release includes the two development milestones below and the following changes since v2026.12.4.

- Switch between VFX, Combat and Scenes from the same toolbar. Each workspace has its own library and random playback.
- Build attacks from nine types, 33 variants and eleven editable fight plans. Set targets, movement, defense, power and impact independently, then choose the effect and palette.
- Trace a blade through a three-hit combo, break a group barrier or follow a beam as it ricochets. Inspect casts, contacts and knockback on the timeline.
- Play two complete duels in a cathedral and a meadow. Switch cameras, jump to an act and inspect scene effects.
- Save full fights and A–B selections as animated GIFs from the active camera. Export keeps the document and restores the editor framing.
- Explore the eight-layer Heart of the Eclipse composition and use the local MCP tools to edit and preview documents.
- Updated Three.js to r187. The offline download now includes the split browser build and launch scripts for a local server.

## [2026.12.6] - 2026-12-18 (Development milestone · Meadow Aqueduct Duel and shader prewarming)

### Added
- **Meadow Aqueduct Duel (`scenes/meadow-aqueduct-duel.scene.json`)**: Full `62.4s` 12-Act / 29-beat choreography (`Aw_oCuXGMLYwnisp.mp4`) featuring `ivory_mage` (`archmage_ivory` w/ red earrings, crimson shoulder gems, striped tunic, brown boots, ribboned `crescent_staff`) vs `dusk_mage` (`archmage_dusk` w/ white butterfly hairclip, cream jabot, violet grip-wrapped `crystal_staff`).
- **`meadow-aqueduct` Stage (`src/stage/meadowAqueduct.js`)**: `160m` sunset flower meadow, snowy alpine ridges, 4-phase Color Script (`skyShiftAt`, `scorchAt`, `fullBlastAt`, `cloudPartAt`, `ashAt`), 2-stage 7-arch demolition, falling `parkour_boulder`, stationary floating aftermath boulders, and `stage.flower` finale outcrop (`4` stages total).
- **2 Cinematic Blocks (`src/blocks/cinematic.js`) & 3 Motion Clips (`src/actors/clips.js`)**: `blk-cloud-parting-blast` (thermal dome, violet lightning arcs, Wilson ring, analytical cloud-sea parting) and `blk-butterfly-flower` (violet blossom + luminous veined white butterfly landing), bringing totals to **40 native blocks**, **31 MotionClips**, and **7 actor styles**.
- **2-Pane Choreography Catalog & Compact HUD**: Sidebar category browser, stage filter, favorites, search & sort (`src/catalog/scenes.js`, `src/ui/sceneCatalog.js`), bottom-docked 30px `#studioProBar` pill above `#score` (`styles/studioPro.css`), and upfront WebGL shader/buffer `prewarm()` (`src/engine/scene.js`).

### Fixed & Upgraded
- Upgraded `archmage-gothic-duel.scene.json` with `hallScale: 2.5` Moonlit Cathedral and flagship `key:*` pack layers, and fixed catalog preset palette preservation in `src/core/compose.js`.
- Fixed petal vertex clamping in `blk-butterfly-flower` (`NaN` prevention), large outdoor `fogScale` handling, and dark-theme card heading contrast (`var(--ink)` on `.scHeroBody h3`).

## [2026.12.5] - 2026-12-18 (Development milestone · Scene catalog and Archmage Gothic Duel)

### Added
- **Dedicated Scene Catalog (`scenes/`, `src/catalog/scenes.js`, `src/ui/sceneCatalog.js`)**: Separated curated scenes from the 4,812 individual effect presets (`Scenes` button / `Shift+S` / [play the duel](https://sunnev.github.io/Eteru-ThreeJS-VFX/?scene=archmage-gothic-duel)) featuring the 13-Act chapter jump grid for **Archmage Gothic Duel** (`44.0s`, 32 smooth camera shots, 100% live socket-bound choreography inside Moonlit Gothic Cathedral).
- **Graph / Tree Expandable Effect Library (`src/catalog/breakdown.js`, `src/ui/library.js`, `styles/library45.css`)**: Hierarchical node-tree view (plus `⑂ Parts` pill on list cards) collapsing duplicate family variants (e.g., 40 **Meteors** into 8 elemental archetypes under a unified system root), expanding into individual sub-effects (`Sub-Effects Used` with normalized phase bars & Tier 3 parameter drill-down) and variants, with 1-click **Solo 3D** isolation and HUD `#soloBanner` return pill.
- **38 Native VFX Blocks (`src/blocks/`)**: split light metadata (`src/blocks/index.js`) and WebGL runtime builders (`src/blocks/runtime.js`) including 4 signature duel blocks (`blk-homing-ribbons`, `blk-inferno-plume`, `blk-water-serpent`, `blk-twin-vortex`) and **6 prismatic blocks** inspired by MIT-licensed TsubuNova, plus live dual-color `blk-beam-clash`, prism `blk-hex-barrier`, and 3D tilted `blk-runic-ring`.
- **Cinema-Smooth Catmull-Rom Actor & Camera Pipeline**: `src/actors/clips.js` spline keyframing with `0.18` cross-fade blending, 6-segment cloak + 4-segment twin hair (`hairL`/`hairR`), `archmage_ivory` & `archmage_witch` minimalist silhouettes, `crescent_staff` & `crystal_staff` (`11` weapons, `28` clips), causal `planActorBinding` (`Actor: Auto (Bind)` syncing swing/cast/shield-break directly to effect contacts), pro camera `path`/`orbit`/`aimSmooth`/`roll`/`fovTo`/`blendIn`, and Sakuga `impactInk` & `fadeBlack` post-FX inside `src/engine/film.js`.
- **Studio Pro UI & Local Live Sync**: Node Graph (`N`), Multi-Track NLE Sequencer (`T`), Live Debugger & 3D Gizmos (`D` + Seek Determinism checker), Quick Actor dropdown, Scenes & Demos menu, `#doc=` share hashes, and `?live=1` SSE (`/__eteru_vfx/live`) with animated **"AI Cooking..."** pill + 3D summoning rune/ember VFX (`src/engine/cookingVfx.js`).
- **100k/1M Scalability Pipeline**: on-demand pack & block lazy loaders (`src/loaders.js`), 256-bucket sharded catalog index (`scripts/index.mjs`), IndexedDB thumbnail cache (`src/ui/thumbs.js`), ESM code splitting (`scripts/build.mjs`), taxonomy facets & virtualized Library, procedural grammar generator + perceptual OKLab uniqueness filter (`scripts/generate/`), and **MCP v2** (`11` tools incl. `vfx_capabilities` and `vfx_storyboard_render`).

### Changed & Fixed
- Split core shader chunks (`src/core/glsl/`), material factory (`fxMaterial`), geometry primitives, and RNG (`0` layer violations, `base64Bytes: 0`, `idLiterals: 0`).
- Fixed camera quaternion and backdrop visibility restoration in `src/engine/scene.js` when switching out of director-shot scenes.
- Fixed NaN wind propagation on non-legacy compositions/scenes and non-mutating visibility check in `checkSeekDeterminism`.

## [2026.12.4] - 2026-12-18

- Reworked all 100 Relic Vault effects (#2701–2800). Each has a named action track, a continuous camera move, local lighting and a gallery frame.
- Added sculpted chains, faceted settings, folded ribbons, articulated weapons, layered petals, ground shadows and impact trails. The scales and chalices now transfer coins and light along moving paths.
- Aligned contacts with the action track, revisited the 11 looping effects and linked the simplified Canvas preview to the same poses.
- Added a [visual index](docs/RELIC_VAULT.md) and four animated examples.

## [2026.12.3] - 2026-12-18

- Rebuilt Heart of the Tide as a continuous shot. Two koi pull ribbons out of a whirlpool, wrap a pearl and dive. The returning wave feeds the same whirlpool in repeat mode.
- Added eight Water Impacts (#4805–4812), bringing the library to 4,812 effects.
- Added editable phase dividers, undo, reset, a theme-aware Seed field and project persistence. Preview timing carries over to the Three.js module and baked exports.
- Updated relics, collisions, meteor strikes, swords and projectile trails. Added contact shadows, settling fragments and turbulent pressure fronts.

## [2026.12.2] - 2026-12-17

### Fixed
- **Bevy 0.20** exports now pair `Bevy/effect.wesl` with a matching Rust example. This fixes the shader import failure at runtime in both the Bevy and all-engine ZIPs.
- The standalone preview compiles the render pipeline synchronously to keep the start of short effects visible.

### Added
- A separate **Bevy 0.18 · WGSL (legacy)** option keeps the earlier shader format available.
- The workspace shows the release number next to SunneV. Exports stay free of interface labels.
- The README and exported ZIP include setup instructions for the chosen Bevy version.

## [2026.12.1] - 2026-12-17

Initial public release of **Eteru-ThreeJS-VFX** (Three.js r180 / WebGL 2).

### Added
- **4,804 deterministic procedural 3D VFX presets** across **59** categories, **14** elemental schools (`Earth`, `Water`, `Ice`, `Nature`, `Fire`, `Blood`, `Poison`, `Air`, `Shadow`, `Metal`, `Lightning`, `Light`, `Cosmos`, `Arcane`), and **18** themed collections (`3,276` grouped cards).
- **5-pillar English Effect Library** (`Browse`, `Collections`, `Combat & Defense`, `Magic & Space`, `Elements & World`) with instant `#ID` lookup, element/scale/contact filters, thematic shelves, and before-and-after 3D stills.
- **Interactive multi-track timeline** (`Effect`, `Camera`, `Contact`) with backward/forward frame scrubbing, A–B range looping, cadence control (`Native`, stepped fps, `Auto`), and camera storyboards.
- **6 render styles**: `Cinematic`, `Natural`, `Stylized`, `Ink & Glow`, `Cartoon · Smooth`, and `Cartoon · Stepped` (15 fps stepped look with independent smooth camera).
- **Export & integration suite**:
  - Three.js ESM modules (`.mjs`) with `createEffect()` and deterministic `.update(time, windX, windZ)`.
  - JavaScript catalog index export (`Eteru-ThreeJS-VFX-effects.js`) using English keys (`name`, `type`, `description`, `playback`, `durationSeconds`).
  - Engine shader baking (`.zip`) for **Bevy** (`.wgsl`), **Godot 4** (`.gdshader`), **Unity URP** (`.shader`), and **Unreal Engine** (`.hlsl`).
  - Animated GIF, WebM recording, PNG still, transparent PNG (`-alpha.png`), 4×4 sprite sheet, portable JSON project (`eteru-threejs-vfx-v1`), and offline source archive builder (`npm run build`).
- **Quick-start launchers** (`run.bat` and `run.sh`), a local HTTP server (`scripts/serve.mjs`) and automated tests covering geometry across all 4,804 presets, UI interactions, GIF encoding, JS export and licenses.
- **Full-window generator** with draggable settings and effect panels, compact playback and expandable tracks (`T`).
- **Creator links** with a single SunneV signature and X, YouTube and GitHub icons in the preview and **About & Shortcuts** (`?`).
- **Documentation & Showcase**: [README.md](README.md), [docs/SHOWCASE.md](docs/SHOWCASE.md) (3×3 spell GIF gallery, side-by-side 6-style comparisons, stage lighting tests, timeline progression, and full UI tour), and [docs/EXTENDING.md](docs/EXTENDING.md).
