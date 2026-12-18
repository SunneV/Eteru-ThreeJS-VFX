// Numeration and titles for the 1,000 original VFX presets.
import {legacyOverrides} from './legacyOverrides.js'
export const categories = [
  'Footsteps & movement',
  'Weather',
  'Wind & pollen',
  'Water & fluids',
  'Environment',
  'Melee combat',
  'Hits & impacts',
  'Ranged weapons',
  'Fire & lava',
  'Ice & frost',
  'Lightning',
  'Earth & nature',
  'Water, blood & poison',
  'Arcane magic',
  'Light & healing',
  'Shadow & void',
  'Barriers & shields',
  'Teleportation',
  'Status effects & auras',
  'Ultimates, bosses & loot'
]

const palettes = {
  gold: 'dc7317 ffc52b fffff1', light: 'e0aa53 fff095 ffffff', fire: 'ee3412 ff9317 fff6a1',
  lava: '600a0b f54007 ffa616', ice: '3977cc 76e1ff f9fffa', water: '1773ce 23c7fa e6ffff',
  wind: '4f96b7 bae9ee ffffff', bolt: '424af5 6dcdff ffffff', storm: '262553 8583cb e5f6ff',
  earth: '583528 a47749 f0c78a', stone: '504a46 908780 e7d6b7', sand: 'b17d45 ecbc71 ffe4ae',
  wood: '6a351c b36d2e fcbe69', leaf: '297439 84c927 e9ff66', mint: '008471 46e99c d2ffef',
  acid: '588a08 abf90d fcff8c', venom: '29480f 6dd020 c5ff59', rose: 'a51842 f04b7c ffc7b8',
  blood: '46050d a40e18 f94b47', red: '980b1c ff3523 ffb976', shadow: '181524 592385 bc7eff',
  void: '0d0915 351769 9258ee', arcane: '6831de c25bff ffcaff', cosmos: '37238e 6952ef fca7ff',
  soul: '16758d 52fcdc e0ffff', metal: '536482 acc9d8 ffffff', white: '9dbac9 e8f7ff ffffff',
  bone: '83777a d8bb93 fff4de', ash: '27232b 6d6770 b4a99e', amber: 'ae3a0d f69220 ffef95',
  cyan: '02719b 07e3ef edffff', ocean: '073a78 009ea7 afffe8', jade: '115638 14ae68 b3ff78',
  blue: '2320b5 3886ff a5f8ff', violet: '5212a9 9855fa eeb5ff', pink: 'cc338f fd81c0 ffeaff',
  rainbow: 'ff4545 fddb3b 42e7fb'
}

// One row per preset. Motion, palette, size/energy (1–9), layers,
// compact label, followed by the unabridged title from the catalogue.
const rows = `dust sand 23 - Dusty Footsteps|Boots kick up dust on dry ground.
dust sand 35 motes Running on Sand|Sand sprays behind each stride.
dust earth 57 smoke Sudden Stop|A thick dust cloud rises as a runner skids to a halt.
splash earth 34 shards Muddy Footsteps|Mud spatters around each footfall.
ripple water 32 - Puddle Steps|Small ripples spread from a walking foot.
splash cyan 46 ripple Puddle Sprint|A tall splash follows a running step.
dust white 32 snow Powder Snow|A boot lifts a soft cloud of snow.
steps ice 44 snow,shards Deep Snow|Each step compresses the snow and scatters clumps.
shards ice 25 crack Ice Scratches|A sliding stop leaves scratches and ice chips.
leaves leaf 33 motes Grass Pollen|Grass parts and releases pollen.
leaves amber 46 - Dry Leaves|Running feet send fallen leaves spinning.
dust ash 34 sparks Volcanic Ash|Footsteps stir up fine ash.
sparks lava 25 smoke Glowing Coals|Hot embers spark underfoot.
splash blood 34 - Blood Puddle|Footsteps splash through a pool of blood.
steps acid 34 smoke Acid Foam|Acid bubbles around a boot sole.
shards stone 35 - Loose Gravel|Small stones bounce away from each step.
dust stone 32 motes Dusty Ruins|Fine dust rises from an ancient stone floor.
shards bone 34 smoke Catacomb Bones|Bone fragments scatter underfoot.
splash white 35 ripple Shallow Surf|Sea foam splashes around wading feet.
motes cyan 43 ripple Underwater Steps|Air bubbles rise from a submerged stride.
steps white 32 smoke Snow Tracks|Fresh prints in snow give off faint wisps of vapor.
steps ocean 34 - Wet Footprints|Damp boots leave marks on stone.
steps blood 35 - Bloody Footprints|Crimson tracks fade after a few steps.
steps fire 46 sparks,smoke Demon Stride|Glowing footprints scorch the ground.
steps ice 43 snow Frost Tracks|A thin layer of frost forms underfoot.
steps leaf 45 leaves,motes Druid Tracks|Grass and tiny flowers spring up behind each step.
dust sand 46 ripple Soft Landing|A low jump raises a small ring of dust.
quake stone 78 crack,smoke Heavy Landing|A hard impact cracks the ground and sends out a shock wave.
trail earth 47 smoke Dust Dodge|A rolling dodge leaves a trail of dust.
wind wind 58 motes Air Dash|A sudden dash pushes air into a cone.
trail shadow 58 smoke Shadow Dash|A blurred streak of dark smoke follows the dash.
trail amber 56 sparks Knee Slide|A sliding trail of dust and sparks.
shards earth 32 motes Rock Climb|Sand and pebbles fall from a handhold.
dust bone 35 shards Wall Jump|A push off the wall dislodges a puff of plaster.
trail water 58 ripple Water Run|A sprint across water leaves foam and ripples.
dust earth 67 smoke Hoofbeats|Galloping hooves raise dense clouds of dust.
sparks amber 38 - Horseshoe Sparks|Iron shoes strike sparks on cobblestones.
quake stone 76 smoke,shards Giant Footfall|A heavy step sends stones and dust bouncing.
wave sand 64 smoke Serpent Trail|A slithering body pushes sand into a ridge.
wind sand 67 leaves,smoke Wingbeat|A circular gust scatters leaves and dust at takeoff.
quake earth 89 leaves,smoke Dragon Landing|A blast of dust tears clumps of grass from the ground.
ripple wind 57 motes Double Jump|A ring of condensation marks the second leap.
trail cyan 44 motes Swimmer’s Wake|Arm strokes leave bubbles and foam.
splash water 67 ripple Diving Splash|A dive sends a column of water skyward.
waterfall water 46 motes Water on Armor|Streams of water drain from emerging armor.
leaves leaf 54 shards Dense Brush|A passage through shrubs shakes loose leaves and twigs.
dust wood 46 shards Rooftop Landing|Dust and splinters jump from wooden roof boards.
mist soul 42 motes Ghost Walk|Low mist swirls without leaving footprints.
burst lava 46 sparks,flame Lava Golem Step|Tiny bursts of magma erupt underfoot.
dust earth 57 shards Downhill Roll|Soil and loose debris tumble down a slope.
rain wind 42 - Drizzle|A light curtain of fine rain.
rain water 78 ripple Downpour|Dense rain splashes against the ground.
rain metal 89 smoke Driving Rain|Gusts drive sheets of rain at an angle.
rain cyan 66 ripple Raindrop Ripples|Small rings overlap on a water surface.
rain white 42 motes Rain on the Lens|Drops run down the camera lens.
rain water 33 motes Rain on Steel|Rainwater streams over armor and rock.
snow white 62 - Light Snow|Individual snowflakes drift slowly downward.
snow ice 98 smoke Blizzard|Dense, windblown snow obscures the distance.
snow white 89 smoke,motes Drifting Snow|Snow sweeps sideways into low drifts.
rain ice 56 shards Small Hail|Tiny ice pellets bounce on impact.
rain white 79 shards,ripple Hailstorm|Large chunks of ice pelt the ground.
rain wind 66 snow Sleet|Wet snow mixes with falling rain.
mist white 72 - Morning Mist|Dense fog hangs close to the ground.
mist jade 63 motes Marsh Mist|A green glow seeps through low fog.
mist blood 74 smoke Demon Fog|A bank of crimson mist heralds an invasion.
smoke ash 72 motes Forge Smog|Thick smoke gathers above an industrial district.
dust sand 88 smoke Sandstorm|A wall of windblown sand advances.
vortex sand 57 smoke Dust Devils|Small columns of sand spin across the ground.
snow ash 63 sparks Ashfall|Volcanic ash drifts from above.
rain fire 77 sparks Shower of Sparks|Glowing embers fall like rain.
rain blood 76 ripple Blood Rain|Red droplets collect in dark puddles.
rain acid 76 smoke,ripple Acid Rain|Raindrops smoke on contact with the ground.
bolt storm 63 smoke Distant Lightning|Flashes illuminate faraway clouds.
bolt bolt 98 sparks Lightning Strike|A powerful bolt reaches the horizon.
vortex wind 77 shards,leaves Tornado|A rotating funnel carries debris aloft.
vortex ocean 86 rain,ripple Waterspout|A spinning column of spray rises over the sea.
beam light 73 motes Golden Hour|Warm shafts of sunlight break through clouds.
beam gold 54 leaves,motes Canopy Light|Sunbeams filter through the treetops.
rainbow rainbow 72 - After the Rain|A rainbow appears as rain clears.
rainbow pink 84 stars,motes Elven Rainbow|A magical double rainbow spans the sky.
aurora soul 83 stars Northern Lights|Luminous curtains ripple across the night sky.
meteor amber 89 sparks Meteor Shower|Falling stars streak across the darkness.
projectile ice 77 stars,smoke Passing Comet|A bright comet trails a long tail.
eclipse fire 74 flame Solar Eclipse|A fiery corona surrounds a dark disc.
eclipse red 63 smoke Blood Moon|A red halo lights the surrounding clouds.
wind sand 42 - Heat Shimmer|Hot air distorts the view above the desert.
aurora sand 63 smoke Desert Mirage|A wavering image hangs over the horizon.
motes ice 64 stars Diamond Dust|Fine ice crystals glint in the air.
mist violet 86 bolt,motes Arcane Storm|Violet storm clouds carry drifting mana.
stars pink 67 rain Fairy Dust|Tiny luminous stars rain down.
smoke storm 88 rain Storm Clouds|Dark clouds race across the sky.
beam white 86 smoke Parting Skies|A gap opens between banks of cloud.
wave ice 87 snow Cold Front|A wave of frost sweeps across the sky.
leaves void 63 motes Black Petals|Withered petals fall through the shadows.
eclipse white 62 stars Lunar Halo|Soft light forms a ring around the moon.
mist ash 72 smoke,sparks Fog of War|Smoke drifts from distant battlefield fires.
mist wind 53 motes Steam After Rain|Sunlight draws vapor from wet ground.
mist venom 64 motes,sparks Toxic Spores|A cloud of spores hangs above the jungle.
sparks bolt 64 motes Charged Air|Tiny sparks rise before a storm.
crack cosmos 99 bolt,shards,beam Sky Fracture|A vast crack splits the sky.
wind wind 65 - Wind Ribbons|Air currents trace flowing ribbons.
wind white 79 motes Canyon Gust|A sudden gust rushes through a ravine.
leaves amber 66 - Autumn Vortex|Fallen leaves dance in a gust.
leaves pink 53 motes Cherry Blossoms|Pink petals drift on a breeze.
motes white 63 - Dandelion Seeds|Downy seeds float over a meadow.
motes light 42 beam Dust in a Sunbeam|Dust motes dance in light from a window.
motes leaf 53 leaves Forest Pollen|Pollen floats through a sunlit woodland.
motes gold 43 - Library Dust|Golden dust hangs between old bookshelves.
fireflies soul 53 motes Cave Spores|Luminous spores float in a cavern.
fireflies gold 64 - Fireflies|Tiny lights blink over a stream at night.
fireflies ash 36 - Gnat Swarm|A cloud of insects hovers over a marsh.
fireflies pink 64 leaves Meadow Butterflies|Butterflies cross an open clearing.
smoke ash 57 - Chimney Smoke|Smoke curls in the wind above a chimney.
wind wood 57 leaves,motes Tumbleweeds|Dry plants roll across the desert.
wind ice 75 snow Snow Ribbons|Narrow streams of snow skim frozen ground.
dust sand 63 motes Shifting Dunes|Sand spills over the crest of a dune.
leaves white 43 - Griffin Feathers|Loose feathers float near a nest.
leaves ash 45 sparks Burnt Paper|Charred scraps drift away from a fire.
smoke ash 64 sparks Forge Soot|A cloud of soot rises over a forge.
shards violet 42 motes Crystal Dust|Tiny crystal fragments float in a mana mine.
vortex wind 67 motes Tower Vortex|A wind current curls around a high tower.
wind earth 58 smoke Gate Gust|A closing gate forces air outward.
mist white 57 motes Thermal Updraft|Hot air rises above a geyser.
wind soul 53 smoke Tomb Chill|A cold draft escapes an opened tomb.
smoke white 13 - Frosty Breath|An exhalation turns to mist in the cold.
smoke wind 35 sparks Steaming Nostrils|Twin puffs of vapor escape a creature’s nostrils.
wind amber 42 motes Lava Haze|Heat ripples distort the air above lava.
dust stone 67 smoke Mine Dust|Dust swirls through a mine after a blast.
snow white 47 - Snow in the Tavern|A gust pulls flakes through an open window.
sparks cyan 44 motes Aether Sparks|Blue sparks drift in a sacred grove.
leaves ash 54 smoke,sparks Infernal Ash|Dark flecks of ash hover around a portal.
smoke stone 45 sparks Campfire Smoke|A breeze bends smoke above a fire.
wind bone 58 leaves Loose Parchment|A gust sweeps parchment off a table.
wind white 89 - Speed Lines|Fast streaks frame the view in flight.
dust white 54 - Flour Cloud|Fine flour hangs in the air inside a mill.
shards wood 35 motes Sawmill Dust|Sawdust swirls around a cutting blade.
leaves gold 43 stars Gold Flakes|Thin flecks of gold float over a hoard.
motes cosmos 74 stars,smoke Nebula Dust|A sparkling haze drifts among floating islands.
smoke violet 32 motes Incense Smoke|A thin thread of smoke coils upward.
mist white 22 - Cauldron Steam|Steam rises from a pot of hot soup.
smoke acid 34 sparks Alchemy Fumes|Vapor leaks from a cracked flask.
web white 54 - Trembling Web|A cobweb quivers in a draft.
leaves amber 45 motes Maple Seeds|Winged seeds spin as they descend.
leaves jade 48 shards Pine Needles|A strong gust shakes needles loose.
wind wind 39 - Arrow Wake|Air curls in the wake of a passing arrow.
wind stone 42 motes Dungeon Draft|A faint current draws dust along a passage.
leaves ash 53 motes Ash Flakes|Pale ash drifts from a burned forest.
wind ocean 65 smoke Sea Breeze|A cool wind carries salty mist.
wind metal 66 motes Wind in the Mane|Air tugs at loose hair and cloth edges.
motes white 51 - Still Air|Pollen hangs motionless in a pocket of calm.
waterfall water 88 smoke,ripple Great Waterfall|A broad curtain of water plunges downward.
waterfall cyan 44 ripple Narrow Falls|A thin stream falls over mossy rock.
mist wind 64 motes Waterfall Mist|Fine spray gathers at the base of a waterfall.
splash white 67 ripple,smoke Churning Foam|White water boils beneath a falling stream.
waterfall water 77 shards,motes Rock Cascade|Water breaks over protruding rocks.
waterfall ocean 64 motes,stars Underwater Falls|A submerged cascade descends into deep water.
waterfall lava 77 sparks,smoke Lava Falls|Molten rock pours into a crater.
waterfall violet 66 stars,motes Mana Falls|Luminous mana cascades through an elven city.
wave water 68 ripple Mountain Stream|A swift current carries white foam.
ripple white 45 motes Foam Around Rocks|A current churns against exposed stones.
wave ocean 72 leaves Lazy River|Soft reflections drift with floating leaves.
splash water 89 smoke,ripple Cliff Spray|Waves throw plumes of water against a cliff.
wave cyan 65 ripple Breaking Surf|A wave breaks and recedes across sand.
ripple white 53 smoke Sea Foam|White bubbles settle along the shore.
wave ocean 99 rain,ripple Storm at Sea|Rough waves shed spray from their crests.
trail white 77 ripple Ship Wake|A foamy trail fans out behind a ship.
splash water 46 ripple Oar Splashes|Oar strokes throw droplets from the surface.
vortex ocean 99 ripple,smoke Maelstrom|A powerful whirlpool draws water inward.
fountain cyan 88 smoke Boiling Geyser|A jet of scalding water shoots skyward.
mist cyan 63 ripple Hot Springs|Thick steam rises over turquoise water.
fountain water 65 ripple Town Fountain|Arched jets splash into a basin.
fountain wind 42 motes Cracked Fountain|Thin streams leak from cracks in stone.
rain cyan 21 - Stalactite Drip|Water drops fall from a cave ceiling.
ripple water 31 rain Rhythmic Ripples|Steady drops send rings across a puddle.
waterfall wind 47 rain Gutter Runoff|Rainwater pours from a roof gutter.
waterfall cyan 55 motes,ripple Water Wheel|Water runs off a turning mill wheel.
splash ocean 34 ripple Well Splash|An object hits the water in a well.
splash cyan 26 motes Leaping Fish|A small splash follows a fish breaking the surface.
waterfall water 99 ripple,smoke,shards Surfacing Beast|Water cascades from a rising sea creature.
motes jade 34 ripple Swamp Gas|Gas bubbles burst at the surface of a marsh.
wave lava 63 crack,smoke Lava Flow|A dark crust forms over slow molten rock.
splash lava 46 flame,sparks Boiling Lava|Bubbles burst in a molten pool.
splash fire 57 sparks Molten Metal|Liquid metal splashes in a foundry.
splash violet 45 motes,smoke Witch’s Brew|A potion bubbles inside a cauldron.
wave venom 64 smoke,motes Poisoned River|Toxic foam and green fumes follow the current.
waterfall acid 33 smoke Acid Trickles|Thin streams of acid run down a dungeon wall.
waterfall amber 33 motes Beer from a Barrel|A foamy stream fills a tankard.
ripple void 43 - Oil Spill|A dark slick spreads from a broken barrel.
waterfall ash 32 - Dripping Tar|Thick tar runs down a defensive wall.
waterfall ice 32 snow Melting Icicles|Meltwater trickles from hanging ice.
wave blood 43 motes Altar Blood|Blood flows from a sacrificial altar.
wave metal 55 stars Liquid Silver|A stream of reflective silver metal.
web cyan 63 motes Water Caustics|A moving net of light plays across the shallows.
wind ocean 74 motes Underwater Currents|Suspended silt traces the flow of water.
fountain wind 77 smoke Steam Vent|A burst of steam escapes an underwater vent.
crack ice 74 snow,stars Freezing Lake|A branching sheet of ice spreads over a lake.
crack white 67 shards Splitting Ice|A drifting ice floe cracks apart.
wave water 99 beam,ripple Parting Waters|A shock wave forces water to either side.
rain ocean 57 ripple Elemental Shield|Water streams down a sea elemental’s shield.
fountain cyan 63 motes Reverse Gravity|Water rises against gravity.
flame fire 34 sparks Wall Torch|A small flame sheds occasional sparks.
smoke ash 22 - Extinguished Torch|A wisp of smoke rises from a spent torch.
flame amber 55 sparks,smoke Campfire|Flames send sparks above glowing embers.
flame fire 88 smoke,sparks Signal Fire|A tall pyre burns as a beacon.
flame light 12 - Candle Flame|A tiny flame flickers in a draft.
rain bone 11 - Dripping Wax|Drops of melted wax fall from a candelabrum.
flame amber 44 sparks Hearth Fire|Flames dance in a tavern fireplace.
flame lava 57 sparks,smoke Forge Embers|Bellows fan a bed of hot coals.
sparks fire 48 - Hammer Sparks|A hammer strike scatters sparks over an anvil.
smoke white 56 motes Quenching a Blade|Hot steel releases a cloud of steam.
flag red 66 motes Castle Flag|A flag snaps in strong wind.
flag blood 57 sparks War Banner|Loose threads and sparks fall from a torn banner.
flag white 76 smoke Billowing Sail|Wind fills a sail amid fine sea spray.
dust amber 33 shards Rusty Cages|Flakes of rust fall from swaying cages.
dust bone 55 smoke Falling Plaster|A tremor shakes plaster from the ceiling.
quake stone 77 shards,smoke Collapsing Column|A stone column breaks into dust and rubble.
burst wood 57 shards,smoke Battered Door|A forced door bursts into splinters.
shards wood 88 smoke,crack Bridge Collapse|A wooden bridge falls apart.
shards rainbow 67 stars Shattered Stained Glass|Colored shards catch the light.
shards earth 46 smoke Broken Jug|Clay fragments scatter through dust.
burst fire 77 shards,smoke,sparks Powder Keg|A barrel of gunpowder explodes.
flame lava 76 smoke Burning Thatch|Thick black smoke rises from a roof fire.
smoke wood 33 sparks Smoldering Beam|A burned timber sheds sparks.
motes soul 44 stars Glowing Mushrooms|Bioluminescent caps pulse and release spores.
crystals cyan 54 stars Cave Crystals|A faint shimmer travels across luminous crystals.
burst violet 57 shards,motes Mana Crystal Fracture|A cracked crystal releases a cloud of energy.
mist acid 44 motes Nectar Cloud|A predatory plant releases an enticing mist.
dust bone 45 leaves Crumbling Book|Old pages disintegrate into scraps and dust.
smoke shadow 66 motes Sarcophagus Vapor|Stale dust and dark mist escape an ancient coffin.
sparks amber 46 - Grinding Gears|Friction throws sparks from old machinery.
crystals metal 57 smoke Spike Trap|Dust bursts from holes as spikes emerge.
smoke venom 57 motes Gas Trap|A wall vent releases a jet of green gas.
flame fire 68 smoke Flame Trap|A stone nozzle spits a stream of fire.
slash metal 67 sparks Pendulum Blade|A swinging blade stirs the air and strikes sparks.
leaves wood 77 shards,smoke Felled Tree|Sawdust and leaves scatter as a tree falls.
leaves leaf 54 - Dislodged Leaves|An impact shakes leaves from a tree.
dust earth 24 leaves,motes Herb Gathering|A plucked plant releases soil and pollen.
shards stone 46 sparks Ore Mining|A pickaxe scatters sparks and rock chips.
sparks gold 33 stars Treasure Glint|Light flashes over a pile of gold coins.
shards metal 57 sparks Broken Chain|Snapped links spray sparks and metal fragments.
aura stone 65 shards,runes Orbiting Boulders|Rock and dust circle a runic obelisk.
runes violet 66 beam Monolith Awakening|Ancient inscriptions flare to life.
orb amber 23 motes Fading Lantern|A streetlight flickers out at night.
fireflies soul 45 smoke Will-o’-the-Wisps|Ghostly lights flicker over the marsh.
web fire 57 flame Burning Web|Fire races along strands of silk.
crack ice 42 snow Window Frost|Frost spreads across a windowpane.
vines jade 65 leaves Ivy on Ruins|Vines rapidly climb ancient stonework.
ripple gold 74 motes Midnight Chime|A wave spreads outward as the clock strikes twelve.
ripple amber 63 smoke Bell Tremor|Vibrations shake loose a veil of dust.
dust stone 65 shards Secret Passage|Dust and pebbles fall from an opening wall.
slash white 45 - Sword Slash|A light blade swing leaves a white arc.
slash metal 76 motes Heavy Slash|A two-handed sword cuts a broad horizontal trail.
slash wind 67 ripple Overhead Slash|A downward strike releases a wave on impact.
trail metal 39 - Rapier Thrust|A quick thrust compresses air into a narrow cone.
trail white 59 sparks Flurry of Thrusts|Several rapid thrusts leave parallel trails.
slash metal 58 sparks Crossed Daggers|Two slashes form an X.
slash wind 77 ripple Spinning Slash|A turning strike draws a complete ring.
slash stone 76 smoke Axe Swing|A heavy axe leaves a dense wake.
quake earth 87 shards,ripple Hammer Slam|A ground strike sends a ring of rubble outward.
slash mint 67 motes Scythe Crescent|A long sweep traces a curved blade of energy.
trail wind 67 ripple Spear Thrust|A twisting current follows the spearhead.
slash gold 49 stars Whip Crack|A tiny flash marks the tip of a snapping whip.
slash metal 55 motes Flail Strike|A swinging chain leaves a spiral trail.
wind white 36 ripple Monk’s Fist|A punch compresses air around the knuckles.
slash wind 57 - Spinning Kick|A turning kick draws a crescent through the air.
slash white 59 stars Katana Draw|A delayed flash follows a quick draw.
slash metal 69 motes Invisible Cuts|A series of fine lines flashes in midair.
slash cyan 78 - Flying Crescent|A curved blade of air travels outward.
slash fire 67 flame,sparks Flaming Slash|A fiery blade trail sheds embers.
slash ice 66 shards,snow Frozen Slash|A frosty arc scatters crystal fragments.
slash bolt 68 bolt Lightning Slash|Electric arcs follow the blade.
slash venom 65 smoke,motes Poisoned Slash|Green venom drips from a smoky trail.
slash blood 67 motes Crimson Slash|A dark red arc trails droplets of blood.
slash gold 66 stars,motes Holy Slash|A golden arc releases luminous dust.
slash shadow 66 smoke Shadow Slash|Black smoke follows a violet sweep.
slash arcane 67 runes,stars Arcane Slash|Runes and geometric flashes trace the swing.
slash wind 67 motes Wind Slash|A blade distorts the air along its path.
slash cosmos 78 crack Dimensional Slash|A cut leaves a fracture in space.
slash acid 66 smoke Acid Slash|A corrosive trail sheds vapor.
trail jade 32 motes Envenomed Blade|A fresh coating glints and drips from a weapon.
trail fire 46 flame Ignited Sword|Fire runs from the hilt to the tip.
crystals ice 33 snow Weapon Frost|Ice crystals grow along the edge.
bolt cyan 46 sparks Charged Blade|Short arcs jump along the weapon.
runes gold 45 stars Weapon Blessing|Runes flash across the blade.
mist shadow 34 runes Cursed Weapon|A dark haze coils around the hilt.
implosion blue 44 motes Attack Charge|Energy gathers at a weapon’s tip.
stars light 36 ripple Fully Charged|A sharp glint signals a ready attack.
stars metal 26 - Weapon Draw|A metal edge flashes as it leaves the sheath.
sparks amber 57 smoke Dragging Blade|A heavy blade scrapes the ground in a shower of sparks.
quake metal 67 ripple,shards Planted Sword|A sword strikes the ground and throws debris outward.
projectile metal 57 ripple Thrown Blade|A weapon spins through the air.
implosion cyan 55 sparks Summoned Weapon|A blade takes shape from sparks.
motes arcane 46 stars Dissolving Weapon|A summoned weapon breaks into glowing dust.
slash bone 68 shards Beast Claws|Parallel trails follow a claw swipe.
wind earth 88 smoke Tail Sweep|A heavy tail strike sends out a blast of air.
trail metal 78 smoke Shield Charge|A rushing shield pushes air into a cone.
slash light 49 stars Counterattack|A sharp trail follows a quick dodge.
burst cyan 46 sparks Projectile Cut|A blade splits a projectile into two streaks of energy.
sparks light 48 shards Piercing Thrust|A focused burst of sparks marks a puncture.
stars red 67 beam Finishing Cut|A dramatic glint runs along the blade.
splash blood 35 - Blade Wound|A shallow cut releases a small spray of blood.
splash blood 58 smoke Critical Slash|A deep cut produces a dense spray and mist.
splash red 47 motes Wall Spatter|Droplets leave marks on nearby surfaces.
dust bone 46 shards Bone Dust|A skeleton sheds pale dust and fragments.
burst soul 45 sparks,motes Ghost Ectoplasm|An impact distorts spectral matter and releases sparks.
shards stone 57 smoke Golem Chips|Stone fragments and dust fly from a hit.
shards ice 46 snow Ice Elemental Hit|An impact scatters frozen crystals.
burst fire 57 sparks Fire Elemental Hit|An impact releases glowing embers.
splash mint 45 motes Slime Splash|Gelatinous droplets burst outward.
splash acid 46 motes Insect Ichor|Green and yellow droplets spatter on impact.
sparks fire 58 - Plate Armor Hit|A hard strike throws hot sparks.
trail metal 49 sparks Ricochet|A glancing blow rebounds from armor.
shards wood 47 - Shield Splinters|Wood chips fly from a struck shield.
sparks metal 23 - Chain Mail Sparks|A muted shower of sparks flickers on mail.
dust wood 35 leaves Torn Leather|Scraps and dust scatter from light armor.
sparks gold 59 stars Weapon Block|Crossed sparks mark a blocked blow.
nova light 68 sparks Perfect Parry|A bright ring sends out waves of sparks.
burst white 68 shards,ripple Guard Break|A glassy fracture releases a wave of force.
burst wood 67 shards,sparks Shattered Shield|Wood and metal fragments burst outward.
stars amber 59 sparks Critical Hit|A starburst and a brief flash mark a powerful hit.
wave stone 56 smoke Blunt Impact|A heavy blow sends out a blunt shock wave.
burst light 47 ripple Stunning Blow|A bright flash ripples through the air.
splash blood 48 - Through Strike|A piercing hit produces a spray on the far side.
trail earth 57 smoke Knockback|A sliding target leaves a trail of dust.
crack stone 67 smoke,shards Wall Crater|An impact cracks a wall and raises dust.
quake earth 68 shards Ground Throw|A ring of force sends small stones bouncing.
burst fire 48 flame,smoke Fire Impact|A flash of flame leaves a puff of smoke.
shards ice 48 smoke Ice Impact|Icicles burst apart and leave a brief layer of frost.
bolt bolt 48 sparks Electric Shock|Current leaps across the target.
burst venom 46 smoke Toxic Bubble|A bubble of poisonous gas bursts.
smoke acid 45 motes Acid on Armor|Corrosive liquid bubbles and smokes on armor.
burst gold 58 stars Radiant Impact|A golden flash burns away the shadows.
implosion shadow 57 smoke Dark Impact|Black smoke collapses inward.
runes arcane 47 ripple Arcane Impact|A ring of runes appears at the point of contact.
shield blue 56 ripple Barrier Impact|Ripples spread across a magical dome.
stars pink 48 sparks Weak Point Hit|A contrasting flash marks a vulnerable spot.
burst stone 32 - Immunity|A dull gray flash signals an ineffective strike.
shards metal 56 crack Armor Fracture|Pieces of metal break away.
sparks amber 79 ripple Weapon Clash|Two heavy strikes produce sustained sparks and a gust.
splash water 78 smoke Foam Column|A blow to water raises a tall plume of foam.
dust white 57 snow Snow Burst|An impact lifts a cloud of powder.
fountain sand 57 motes Sand Burst|An impact sends grains of sand upward.
burst leaf 57 leaves Leaf Burst|Leaves and plant fragments scatter on impact.
sparks amber 68 - Metal Wall Hit|Long sparks bounce from a metal surface.
burst rainbow 57 stars,shards Crystal Shatter|Prismatic glints shine through colored dust.
fountain blood 48 - Blood Jet|A sudden stream of blood erupts at the cut.
shards metal 67 sparks Split Weapon|A broken weapon scatters metal fragments.
burst arcane 57 sparks Projectile Deflection|A sword deflects a magical shot and splits its energy.
implosion cyan 46 ripple Impact Absorption|The target draws the energy of the blow inward.
ripple wind 49 - Space Tremor|A heavy hit briefly warps space around the impact.
projectile white 36 - Arrow in Flight|A faint white wake trails the arrow.
projectile light 48 stars Full Draw|A bright arrowhead leaves a stronger wake.
projectile metal 56 motes Heavy Crossbow Bolt|A dense, turbulent trail follows the bolt.
projectile metal 47 sparks Thrown Dagger|A broken spiral tracks the spinning blade.
slash metal 67 smoke Thrown Axe|A broad swirl of air follows the rotating axe.
trail white 68 - Javelin Throw|A long, narrow wake cuts through the air.
projectile fire 57 smoke,sparks Fire Arrow|A flaming tip sheds smoke and falling embers.
projectile ice 57 snow Frost Arrow|Hoarfrost forms along a blue trail.
projectile bolt 59 bolt Lightning Arrow|Arcs of current leap around the shaft.
projectile venom 56 smoke Poison Arrow|Green mist surrounds dripping venom.
projectile red 58 sparks,flame Explosive Arrow|A sizzling fuse leads to a blast on impact.
projectile ash 55 smoke Smoke Arrow|A dense ball of smoke blocks the view.
projectile light 57 beam Flare Arrow|A bright flash illuminates the surroundings.
projectile amber 58 shards Splinter Arrow|The arrow splits into five smaller arrows in flight.
projectile wind 59 ripple Piercing Arrow|A sonic cone forms behind the arrowhead.
projectile wood 56 sparks Grappling Arrow|A rope uncoils as sparks fly from the hook.
projectile soul 55 motes Spectral Arrow|Translucent energy trails a ghostly wake.
rain metal 88 shards Arrow Rain|Dozens of vertical streaks descend on the target area.
shards wood 36 motes Arrow in Timber|The shaft quivers as wood chips scatter.
projectile stone 47 sparks Stone Ricochet|A spark marks the change in the arrow’s course.
projectile stone 37 smoke Sling Stone|A thin streak ends in a puff of impact dust.
meteor stone 76 crack,shards Siege Boulder|A heavy wake ends in a fresh crater.
meteor fire 77 smoke,flame Flaming Siege Shot|Black smoke trails the shot before fire splashes outward.
projectile wood 78 shards Ballista Bolt|A powerful air cone ends in a burst of splinters.
burst amber 48 smoke,sparks Flintlock Shot|A powder flash throws sparks through thick white smoke.
burst fire 68 smoke,shards Blunderbuss Blast|Fire, smoke and pellets spread in a wide cone.
burst fire 89 smoke,ripple,sparks Cannon Fire|A fireball and smoke ring drive dust backward.
projectile earth 67 smoke,shards Bouncing Cannonball|Each bounce kicks up a fresh burst of soil.
slash ash 67 shards Chain Shot|Linked cannonballs cut through the rigging.
projectile amber 55 sparks Powder Bomb Throw|The burning fuse showers sparks in flight.
burst lava 87 smoke,ripple,flame Powder Bomb Blast|A fireball drives black smoke and a shockwave outward.
burst metal 79 shards,sparks Fragmentation Bomb|Dozens of fast shrapnel trails radiate from the blast.
nova white 78 ripple Flash Bomb|A ring of light surrounds a blinding white flash.
splash fire 56 shards,flame Greek Fire Flask|Shattered glass releases a pool of burning liquid.
mist acid 54 ripple Acid Flask|Corrosive fumes rise from a bubbling pool.
nova ice 68 shards,snow Liquid Frost Flask|The ground freezes instantly where the flask breaks.
mist violet 62 motes Sleep Gas Flask|A violet cloud settles slowly toward the ground.
web wood 65 smoke Cast Net|The net opens in flight with a trace of dust.
slash wind 56 ripple Returning Disc|A continuous disc of air follows a boomerang or chakram.
projectile wind 27 - Blowgun Dart|A thin needle emerges from a faint puff of air.
trail water 67 shards Harpoon Shot|A long trail ends in a splash of water or blood.
projectile gold 59 sparks Bouncing Shot|The projectile ricochets between enemies.
shards metal 59 - Spike Trap Volley|A fan of metallic streaks shoots from the trap.
sparks metal 24 motes Crossbow Reload|The mechanism sparks as the string pulls taut.
implosion light 45 motes Enchanted Bow Draw|An arrow of light forms along the bowstring.
dust bone 27 sparks Snapped Bowstring|A tiny flash and dust mark the break.
burst wood 46 shards,leaves Midair Arrow Clash|Two arrows collide in a burst of splinters and feathers.
trail cyan 65 motes Underwater Projectile|A long tunnel of bubbles follows the shot.
trail wind 67 smoke Shot Through Fog|A projectile parts the mist in its wake.
slash fire 57 sparks,flame Thrown Torch|Flame and sparks trace a spinning circle.
projectile fire 67 flame,sparks Fireball|A burning core drags a tail of flame and sparks.
burst fire 78 smoke,crack,flame Fireball Detonation|A sphere of embers leaves a smoke plume and scorched earth.
projectile fire 49 sparks Firebolt|A sharp needle of flame darts forward.
fireflies fire 58 sparks Seeking Embers|A volley of small flames homes in on the target.
flame amber 78 sparks Flame Jet|A cone of flame streams from the caster’s hand.
laser fire 68 sparks,flame Fire Beam|A concentrated stream of fire forms a continuous beam.
wall fire 77 flame,sparks Wall of Fire|A line of flames rises from the ground.
nova fire 88 flame,ripple Fire Nova|A ring of fire expands around the caster.
beam fire 88 flame,smoke Fire Pillar|A column of fire strikes from above or below.
meteor fire 88 smoke,sparks Meteor Shower|Burning boulders trail black smoke across the sky.
meteor lava 99 crack,shards,flame Giant Meteor|A single impact shakes the ground and leaves a molten crater.
vortex fire 55 sparks Fire Tornado|A fiery funnel draws in ash and burning embers.
fountain lava 78 crack,sparks Lava Eruption|Lava erupts beneath the enemy’s feet.
wave lava 74 smoke,sparks Magma River|Molten rock flows along a chosen path.
wave amber 66 motes Heat Wave|Hot air shimmers without a visible flame.
burst red 68 flame Inner Combustion|Flames erupt from within the target.
runes lava 44 sparks Fire Mine|A glowing rune pulses on the ground.
burst fire 69 ripple,sparks Chain of Blasts|Successive explosions travel in a straight line.
aura fire 78 flame,leaves,beam Phoenix Summoning|A bird of fire takes shape amid glowing feathers.
flame fire 99 sparks,smoke Dragon Fire|A massive stream of flame carries thick black smoke.
flame blue 57 sparks Blue Fire|Intense blue flames burn with magical heat.
flame venom 66 smoke Hellfire|Green flames rise through dark smoke.
flame light 77 stars Solar Fire|A dazzling plasma core burns white.
flame void 66 motes Black Fire|A bright rim outlines a dark flame.
smoke ash 74 sparks Choking Ash|Hot embers drift in a dense cloud of ash.
slash amber 68 flame Flame Whip|A ribbon of fire bends with each movement.
web lava 66 flame Burning Chains|Chains of flame bind the target.
rain lava 77 sparks,shards Coal Rain|Glowing coals fall from above.
aura red 53 smoke Red-Hot Armor|Metal armor heats to a deep red glow.
splash lava 66 shards,sparks Lava Bubbles|Bursting bubbles scatter molten rock.
fountain lava 87 sparks,smoke Magma Geyser|A jet of magma shoots into the air.
trail fire 67 flame Blazing Trail|The running caster leaves fire behind.
aura amber 76 flame,sparks Wings of Fire|Flaming wings unfold from the caster’s back.
aura fire 44 flame Flame Crown|A crown of fire hovers above the head.
flame red 35 sparks Flame Gauntlets|Fire wraps around the caster’s hands.
stars fire 56 flame Orbiting Fire Star|A burning star circles the character.
implosion fire 78 flame,sparks Fire Implosion|Flames rush inward before a massive explosion.
wall amber 64 leaves,flame Grass Fire|A line of fire spreads through the grass.
steps ash 43 smoke Scorched Ground|A smoldering burn mark remains after the spell.
smoke white 54 ripple Doused Flame|White steam billows where water meets fire.
smoke red 77 bolt Volcanic Smoke Bomb|Red lightning flickers inside volcanic smoke.
runes fire 56 sparks Burning Runes|Fiery symbols burn into the air during casting.
meteor amber 78 flame,runes Falling Fire Swords|A circle of burning blades descends from above.
shards lava 78 sparks,smoke Volcanic Glass Burst|Obsidian shards explode through hot embers.
steps fire 67 flame Flaming Hoofprints|A fiery mount or chariot leaves burning hoofprints.
vortex lava 77 flame,sparks Coiling Fire Dragon|A dragon of flame winds around the target.
implosion amber 55 flame Fire Absorption|Nearby flames stream into the caster’s hand.
ripple red 65 motes Elemental Heat Pulse|Heat radiates from a fire elemental’s heart.
sparks fire 52 motes Fading Fire Spell|The spell breaks into slowly falling sparks.
smoke amber 57 sparks Overheat|Steam and sparks vent from the caster’s body.
projectile ice 58 snow Ice Lance|A sharp crystal leaves a trail of frost.
shards ice 58 - Icicle Barrage|Small shards of ice fly in a volley.
orb ice 66 shards,snow Frost Orb|A rotating sphere fires icicles.
nova ice 87 shards,snow Frost Nova|A ring of frost and spikes bursts outward.
trail ice 55 crack Creeping Freeze|Ice spreads across the ground toward the enemy.
wall ice 77 crack,shards Wall of Ice|A solid wall cracks up through the ground.
crystals ice 65 snow Ice Prison|A clear block of ice seals the target inside.
burst ice 77 shards,smoke Frozen Shatter|A frozen target breaks into chunks and icy dust.
snow ice 78 shards Blizzard|Falling chunks of ice swirl in a localized snowstorm.
mist white 66 shards Frost Breath|A cone of white mist carries tiny crystals.
laser ice 68 snow Frost Beam|A continuous beam freezes the target.
crystals ice 67 crack Ice Spike Chain|Ice spikes erupt from the ground in succession.
meteor ice 97 crack,smoke Glacial Spike|A giant mass of ice falls from above.
meteor ice 88 shards Ice Meteor|A frozen meteor breaks into shards on impact.
ripple ice 62 stars Ice Slick|A smooth sheet of ice gleams on the ground.
crack cyan 57 shards Ice Fissure|The ice cracks beneath the enemy’s feet.
vortex ice 77 shards,snow Ice Cyclone|A whirlwind catches snow and ice crystals.
aura ice 42 snow Frosted Armor|Frost slowly coats the armor.
crystals ice 32 motes Frozen Weapon|Growing icicles slow the enemy’s weapon.
steps cyan 55 shards Ice Bridge|A bridge of ice forms beneath each step.
runes ice 65 snow Frost Runes|A circle of icy runes appears in the snow.
mist white 75 snow Snow Veil|A dense cloud of powder snow obscures the view.
shield ice 65 ripple Ice Enclosure|A ring of ice seals and protects an area.
nova white 89 snow,beam Absolute Zero|A sudden flash drains color and leaves frost.
wave white 98 snow,shards Avalanche|A mass of snow sweeps down the slope.
wave ice 65 shards Frozen Wave|A breaking wave turns into an ice sculpture.
shield cyan 56 stars Ice Mirror|A reflective sheet of ice bounces spells back.
crystals cyan 56 snow,stars Crystal Bloom|An icy flower opens at the point of impact.
mist wind 33 motes Casting Chill|Cold vapor curls from the caster’s hand.
motes ice 52 snow Suspended Rain|Raindrops freeze and hang in the air.
slash ice 58 snow Ice Whip|A whip cuts through the air with a frosty edge.
web ice 45 shards Frozen Shackles|Ice binds the enemy’s feet.
burst white 66 smoke,snow Cryogenic Burst|A sudden freeze produces a cloud of vapor.
projectile cyan 58 shards Ice Disc|A disc of ice ricochets between enemies.
crystals ice 77 runes,snow Ice Summoning|Chunks of ice assemble into a wolf or golem.
waterfall ice 44 smoke Thawing Spell|Water drips and vapor rises as the spell melts.
aurora cyan 74 snow Frost Aurora|An aurora shimmers above the spell area.
burst cyan 58 shards,stars Resonant Crystals|Splitting crystals release sharp flashes of light.
orb white 55 snow Rolling Snowball|A snowball grows as it rolls.
aura cyan 54 shards Ice Crown|Floating ice shards form a crown.
wind ice 57 smoke Chilling Gust|Cold air extinguishes nearby torches.
rain ice 67 shards Cavern Icicles|A tremor shakes icicles loose from the ceiling.
trail ice 46 snow Frost Streak|A projectile leaves a frosty mark on a wall.
crystals blue 54 motes Inner Ice Glow|Blue light shines from beneath the ice surface.
stars ice 43 motes Diamond Dust|Fine crystals sparkle after the blizzard clears.
implosion ice 65 runes,snow Heat Drain|An icy circle draws heat from its surroundings.
crack white 45 - Hairline Ice Cracks|White fractures spread just before the ice breaks.
burst ice 58 shards Ice Counterstrike|Ice spikes shoot outward from armor.
wind ice 89 snow,shards Dragon Frost|A dragon’s breath crystallizes everything in its path.
snow white 96 crack,motes Eternal Winter|Snow gradually covers the entire landscape.
bolt bolt 88 smoke,beam Lightning Strike|A vertical bolt hits with a dazzling core and rising smoke.
bolt cyan 48 sparks Lightning Bolt|A fast, branching arc leaps from the caster’s hand.
bolt blue 77 sparks Chain Lightning|Lightning jumps from one target to the next.
laser bolt 68 bolt,sparks Twin Lightning Streams|Continuous lightning pours from both hands.
orb bolt 53 sparks,bolt Ball Lightning|A slow sphere sheds electric sparks.
burst blue 78 ripple,crack Lightning Blast|A blue plasma flash leaves a scorched ring.
nova cyan 87 bolt Shock Nova|An electric wave races across the ground.
web bolt 65 sparks Electric Net|A charged grid stretches between two posts.
smoke storm 63 bolt Targeted Storm Cloud|A storm cloud hovers directly above the target.
bolt storm 99 rain,sparks Lightning Barrage|Bolts strike at random across a wide area.
projectile bolt 68 bolt,ripple Lightning Spear|A spear of pure lightning flies with a thunderclap.
slash cyan 57 sparks,bolt Electric Whip|Every swing throws electric sparks.
implosion blue 65 shards,sparks Magnetic Pull|A magnetic field draws in metal and sparks.
nova bolt 76 sparks Static Repulsion|An electrostatic field pushes objects away.
orb cyan 45 sparks,shards Splitting Ball Lightning|A charged sphere breaks into smaller sparks.
ripple wind 88 smoke Thunderclap|A visible ring of compressed air expands outward.
bolt water 46 ripple Water Conduction|Current jumps between wet enemies.
ripple cyan 44 bolt Charged Puddle|Electric arcs dance across pooled water.
bolt bolt 76 runes Lightning Rod|A planted totem attracts bolts of lightning.
aura white 59 bolt,flame Overcharge|White current envelops the caster.
trail bolt 49 bolt Lightning Dash|The character briefly becomes a bolt of electricity.
sparks cyan 33 motes Strike Warning|Ground sparks rise before lightning hits.
sparks bolt 28 - Short Circuit|Sparks scatter suddenly across armor.
web cyan 45 bolt Electric Bonds|Pulsing arcs connect fixed points.
bolt violet 79 sparks Chaos Lightning|Violet branches split in erratic directions.
bolt gold 85 beam Divine Lightning|Straight golden bolts descend from above.
bolt red 88 smoke,sparks Dragon Lightning|Crimson discharges cut through black smoke.
shield bolt 64 bolt Faraday Cage|Electric arcs form a cage around the enemy.
vortex storm 89 bolt,rain Storm Vortex|Lightning flashes inside a cyclone.
projectile cyan 67 bolt,smoke Plasma Shot|Arcs leap from a sphere of superheated gas.
nova blue 96 ripple Electromagnetic Pulse|A pulse extinguishes lights and magical effects.
aura bone 48 bolt Shock Silhouette|A jolting skeleton flashes into view during a shock.
bolt white 52 - Lightning Afterimage|A bolt lingers briefly as a fading trace.
smoke storm 32 motes Ozone Smoke|A thin plume rises from the strike site.
crystals sand 32 crack Fulgurite|Lightning fuses sand into glass.
sparks bolt 14 - Fingertip Sparks|Sparks leap between the caster’s fingers.
aura blue 76 bolt,sparks Electric Wings|Wings take shape from branching discharges.
shield metal 57 bolt,sparks Lightning Deflection|A metal shield reflects a lightning bolt.
fireflies cyan 46 sparks Spark Satellites|A swarm of charged sparks orbits the target.
beam storm 88 shards,bolt Storm Column|A vertical storm lifts debris and electric arcs.
ripple water 99 bolt,sparks Charged Water Ring|Lightning hits water and sends current across the surface.
crack bolt 76 sparks Ground Lightning|A bolt snakes along the ground.
orb white 78 bolt,beam Colliding Currents|Two beams collide in a blinding sphere.
burst blue 58 sparks Totem Overload|An overloaded totem erupts in blue sparks.
runes bolt 44 sparks Electric Mark|A charged mark detonates after three seconds.
ripple storm 77 motes Thunder Echo|Two expanding rings echo the same shockwave.
sparks blue 21 - Fading Charge|The last sparks die after the spell discharges.
wind storm 88 rain,bolt Storm Gust|A gust brings rain and electric arcs together.
meteor bolt 89 bolt,crack Storm Hammer|A hammer falls from the sky amid lightning.
laser storm 97 bolt Peak Lightning|A lightning discharge bridges two mountain peaks.
crack earth 77 smoke Earth Fissure|A crack travels in a straight line through the ground.
crystals stone 67 crack,shards Rock Spikes|Stone spikes erupt beneath the enemy.
wall stone 84 smoke,crack Stone Wall|A wall of rock rises from the ground.
projectile earth 65 smoke,leaves Boulder Throw|A hurled boulder sheds dust and tufts of grass.
meteor stone 76 shards Rockfall|A shower of stones falls from above.
quake earth 99 shards,crack,smoke Earthquake|Debris shakes as cracks spread through clouds of dust.
orb stone 74 smoke,shards Rolling Boulder|A rolling mass of rock crushes everything in its path.
quake stone 57 crack Stone Fist|A fist of stone rises from the ground.
vortex sand 54 smoke Quicksand|A vortex of sand pulls the enemy under.
wave sand 98 smoke Sand Surge|A wall of sand rolls forward like a tidal wave.
crystals violet 69 shards,sparks Crystal Eruption|Quartz or amethyst crystals burst from the ground.
aura stone 52 shards Petrification|A gray stone shell climbs from the target’s feet.
shards stone 66 smoke Stone Shell Break|The stone shell cracks as petrification ends.
vines leaf 43 leaves Entangling Vines|Vines grow around the enemy’s legs.
slash jade 46 leaves Thorn Whip|A spiked vine lashes through the air.
wall leaf 77 leaves Thorn Wall|Dense thorns spring up in a second.
burst leaf 57 shards,leaves Thorn Burst|Vines shoot spines in every direction.
vines wood 87 crack,shards Breaking Roots|Massive roots force their way through paving stones.
vines jade 85 leaves,stars Enchanted Blossom|A magical tree bursts into bloom.
mist venom 54 motes Dream Spores|A mushroom releases a cloud of hallucinogenic spores.
burst wood 48 shards Seed Burst|Seeds scatter outward like shrapnel.
fireflies amber 58 - Hostile Swarm|Wasps or locusts descend on the target.
wave leaf 68 leaves Razor Leaves|A wave of sharp leaves slices through the air.
vortex rose 55 leaves,motes Petal Vortex|A swirl of petals heals or cuts.
beam gold 78 leaves,sparks Solar Beam|Natural magic focuses sunlight into a beam.
vines venom 44 motes Toxic Mushrooms|Poisonous mushrooms erupt when stepped on.
vines mint 64 leaves,motes Regrowth|Grass and flowers spring up under a renewal spell.
implosion earth 63 leaves,smoke Return to Earth|Roots draw a body underground to decompose.
aura stone 73 shards Floating Slabs|Stone slabs float in a ring around the caster.
implosion stone 68 shards,crack Stone Crusher|Two stone slabs slam together around the enemy.
dust sand 48 smoke Blinding Sandstorm|A local sandstorm obscures the opponent’s vision.
projectile earth 43 motes Mud Ball|Sticky mud coats and slows the target.
fountain earth 68 shards Mud Geyser|A jet of mud erupts from the earth.
shield stone 54 shards Stone Armor|Stone fragments gather into a suit of armor.
crystals metal 66 shards,sparks Metal Spikes|Metal spikes grow from armor or buried ore.
implosion metal 47 sparks Magnetic Disarm|Magnetism tears a sword from an enemy’s grip.
quake earth 87 ripple,crack Seismic Wave|Concentric rings of earth rise in succession.
crack void 96 smoke,shards Opening Chasm|An abyss opens beneath the target.
crystals cyan 83 motes Crystal Platform|A rising crystal pillar creates a platform.
leaves earth 63 smoke Withering|Nearby plants turn brown and crumble into dust.
motes amber 42 - Honey Pollen|Golden pollen drifts through a slowing spell.
fireflies gold 55 motes Guiding Fireflies|A swarm of fireflies leads the way.
aura mint 65 leaves,stars Forest Spirit|Leaves and light form a spectral wolf or stag.
vines wood 77 shards,leaves Tree Awakening|Bark falls away as a tree becomes a living guardian.
rain leaf 58 shards Cactus Spine Rain|A shower of cactus spines descends.
wave stone 76 shards,smoke Stone Surf|Moving earth carries the rider on a wave of stone.
crystals shadow 88 crack,shards Obsidian Blades|Glasslike black blades burst from a fissure.
dust white 43 motes Marble Dust|Fine dust hangs in the air after a statue breaks.
shield stone 83 shards Stone Dome|A protective dome of rock closes around allies.
vines jade 97 beam,motes,leaves Forest Awakening|Glowing veins of energy spread along tree trunks.
projectile water 46 ripple Water Bolt|Compressed water leaves a fluid trail and splashes on impact.
slash cyan 57 - Water Whip|A jet of water cuts like a blade.
wave ocean 98 ripple Tidal Wave|A wall of water sweeps enemies away.
fountain water 78 ripple Water Geyser|A powerful jet launches the enemy into the air.
orb water 55 motes Water Prison|A floating bubble traps the target underwater.
splash cyan 69 ripple Water Sphere Burst|Droplets scatter in every direction.
vortex ocean 76 ripple Whirlpool|A rotating current pulls targets inward.
laser water 68 rain Hydro Pump|A high-pressure jet of water shoots forward.
rain cyan 64 stars Healing Rain|Blue droplets fall with a soft glow.
mist water 73 - Cloaking Mist|Water mist conceals nearby allies.
aura water 44 motes Droplet Shield|Suspended droplets form a shield around the character.
smoke white 57 ripple Scalding Steam|Dense white steam burns targets in its path.
aura ocean 44 rain,ripple Water Double|A watery clone collapses into a puddle when struck.
projectile blood 46 motes Blood Bolt|A thick dark streak trails drops of blood.
crystals red 54 sparks Blood Blades|Blades of blood form in midair.
trail blood 55 motes Blood Drain|A red ribbon flows from the enemy to the caster.
burst blood 79 shards,ripple Corpse Explosion|A burst of blood and debris spreads outward.
ripple blood 63 motes Blood Pool|The caster dissolves into a moving pool of blood.
rain blood 65 ripple,motes Blood Rain|Red rain heals a vampire and harms enemies.
crystals blood 67 ripple Blood Spikes|Spikes grow from spilled blood.
runes blood 75 motes Blood Ritual|Liquid blood traces a glowing pentagram on the ground.
mist blood 54 smoke Blood Mist|Red mist drains life from nearby targets.
orb red 43 ripple Blood Heart|A heart of blood pulses above the altar.
web blood 55 - Blood Chains|Two targets share damage through a crimson link.
projectile acid 36 ripple Acid Spit|Green venom arcs through the air and splashes.
smoke venom 74 motes Poison Cloud|A dense cloud of green gas spreads.
ripple venom 53 smoke,motes Toxic Pool|A poisonous puddle bubbles and steams.
rain acid 77 smoke Corrosive Rain|Acid drops dissolve armor.
burst venom 68 smoke Plague Burst|An infected mass ruptures and spreads disease.
fireflies venom 47 - Venom Swarm|Venomous spiders or insects swarm the target.
smoke venom 22 - Poisoned Wound|Green smoke seeps from a poisoned wound.
laser acid 67 crack,smoke Acid Ray|An acidic beam burns a trail into the ground.
motes acid 45 sparks Sludge Bubbles|Toxic bubbles pop in midair.
mist venom 63 motes Miasma|A murky yellow-green haze clings to the ground.
shards venom 47 - Poison Needles|Venomous needles fan out in a cone.
trail venom 57 smoke Contagion|Strands of gas leap to nearby targets.
wave acid 77 smoke Acid Wave|A corrosive wave dissolves obstacles.
mist acid 33 shards Hatching Fumes|Monster eggs open and release a poisonous mist.
heal mint 55 smoke Poison Cleanse|Green smoke evaporates into white vapor.
waterfall venom 32 ripple Serpent Venom|Venom drips from a giant snake’s fangs.
nova blood 88 ripple Blood Nova|A crimson shockwave spreads outward.
fountain red 76 rain Blood Fountain|Blood jets from the ground beneath the enemy.
shards red 46 sparks Crystallized Blood|Liquid blood hardens into ruby shards.
vines water 66 ripple Water Tentacles|Watery tendrils rise from a puddle.
wave shadow 63 ripple Oil Wave|Flammable black liquid spreads across the ground.
burst venom 37 motes Infected Blisters|Blisters burst across a mutant’s body.
splash acid 46 smoke Acid on Shield|Green acidic saliva splatters against a shield.
rain metal 55 ripple Mercury Rain|Liquid silver droplets fall from above.
orb water 52 stars Water Lens|A sphere of water reflects light like a lens.
smoke blood 44 motes Blood Vapor|Blood evaporates into a red haze.
projectile arcane 46 stars Arcane Missile|A violet-blue trail follows a homing missile.
meteor arcane 78 sparks Arcane Volley|Ten arcane projectiles follow curved paths.
burst arcane 78 runes,sparks Arcane Blast|A ring of runes surrounds a flash of energy.
laser violet 88 sparks Disintegration Ray|Ribbons spiral around a thick beam of pure mana.
runes arcane 54 ripple Casting Circle|Runic rings rotate beneath the caster’s feet.
runes violet 75 stars,motes Arcane Mandalas|Layered magical patterns hover in front of the caster.
laser rainbow 77 stars Prismatic Split|Light separates into rainbow-colored beams.
crack cosmos 88 shards Shattered Reality|Glasslike fractures spread across the view.
eclipse void 45 motes Tiny Black Hole|A small event horizon bends the surrounding light.
implosion cosmos 74 shards,motes Gravity Well|Gravity draws loose objects and dust inward.
beam violet 65 shards Reverse Gravity|Rocks float upward beside vertical energy streaks.
meteor blue 75 stars Starfall|Blue and silver streaks fall from the sky.
nova light 99 stars,beam,ripple Supernova|A brief stillness separates an implosion from a burst of light.
web cosmos 64 stars Written in Stars|Lines of light trace a constellation above the target.
beam white 64 motes Moonbeam|Glittering dust floats inside a silver pillar of light.
wave cosmos 76 smoke,stars Cosmic Wave|A nebula swirls inside a wave of energy.
nova ice 82 runes Time Stop|Colors invert as a wave freezes space.
shield arcane 72 runes Slow Dome|Gears and a clock face mark a bubble of slower time.
shield gold 79 sparks,runes Time Acceleration|Golden trails and fast sparks fill a bubble of accelerated time.
trail violet 56 ripple Rewind|Afterimages retrace the character’s steps.
aura arcane 54 ripple Temporal Echo|A translucent double repeats the same attack.
dust earth 47 shards Rapid Aging|Rust and dust cascade from an aging object.
aura violet 43 motes Telekinetic Lift|An aura of energy and dust surrounds a levitating object.
wave wind 67 - Force Push|A transparent distortion wave pushes outward.
implosion arcane 66 ripple Telekinetic Crush|A sphere of distorted space contracts.
shards arcane 57 runes Counterspell|Hostile runes shatter in midair.
nova white 75 sparks Dispel|A spreading wave extinguishes hostile auras.
trail blue 55 motes Mana Drain|A blue ribbon of energy flows toward the caster.
burst blue 67 sparks,runes Mana Burn|Blue sparks scatter as runes crack.
aura cyan 56 stars Mirror Image|The character splits into three illusions.
smoke violet 46 sparks Broken Illusion|A struck illusion dissolves in violet smoke and sparks.
orb violet 32 runes Scouting Eye|A magical eye floats in the air.
wall cyan 65 sparks Invisible Barrier|A wall of force flashes into view on contact.
runes red 57 beam,sparks Rune Trap|Stepping inside triggers an eruption of bright glyphs.
portal cosmos 68 crack,stars Spatial Cleave|A sword opens a narrow cosmic rift.
projectile rainbow 48 sparks Arcane Ricochet|The projectile changes color with every bounce.
web violet 45 runes Arcane Tether|A magical chain binds the target to a point on the ground.
orb rainbow 57 bolt Chaos Orb|An unstable sphere shifts shape and color unpredictably.
crystals arcane 56 shards Arcane Crystals|Geometric crystals take shape in flight.
ripple wind 88 motes Sonic Boom|Concentric rings distort the air.
wave violet 53 smoke Warped Perception|The edges of the view ripple.
runes cosmos 53 stars Mark of Fate|A rotating astrolabe hovers above the target.
stars cosmos 86 sparks,motes Stardust Burst|Thousands of sparks fade slowly after a burst.
runes gold 46 motes Open Spellbook|Glowing letters and runes fly from the pages.
laser violet 34 - Mind Control|A violet thread links two minds.
burst white 36 stars Spell Copy|A mirrorlike flash appears in front of the caster’s hand.
trail arcane 82 runes Arcane Bridge|Condensed magical light forms a bridge.
orb cosmos 65 stars Orbiting Moons|Small moons circle the caster as stored charges.
ripple arcane 75 runes Detect Magic|A scanning pulse reveals hidden secrets.
bolt arcane 79 sparks,shards Artifact Discharge|An overloaded artifact releases erratic arcs.
beam light 88 ripple,sparks Holy Smite|A pillar of holy light strikes from the sky.
projectile gold 46 stars Golden Light Bolt|A golden projectile leaves a brilliant, clean trail.
heal mint 45 sparks Healing Flash|Green and gold sparks rise from a warm flash.
laser mint 53 motes Healing Link|A continuous beam connects a priest to an ally.
nova gold 86 ripple Healing Nova|A golden ring spreads across the ground.
runes gold 73 motes Consecrated Ground|Golden tiles shine through a haze of light.
burst white 79 stars Blinding Flash|A star of white light flares suddenly.
flame light 66 sparks Sacred Fire|Gold and white flames burn without dark smoke.
aura gold 32 - Paladin’s Halo|A luminous halo floats overhead.
aura light 76 leaves,stars Angelic Wings|Wings of pure light shed glowing feathers.
beam light 99 motes,ripple,runes Resurrection Pillar|Souls and rings rise through a towering shaft of light.
wave white 87 smoke Exorcism|A white wave burns away black smoke.
vortex gold 55 smoke Curse Cleansing|A golden vortex sweeps away violet vapors.
runes light 46 flame Divine Emblem|A sacred symbol burns into the air.
web gold 57 sparks Chains of Justice|Golden chains bind a demon.
beam gold 75 stars Party Blessing|Beams of light fall over the entire party.
meteor light 88 crack,sparks Divine Hammer|A hammer of light strikes from above.
shield rainbow 55 stars Stained Glass Shield|A luminous stained glass shield forms before a priest.
laser gold 87 flame Dawn Ray|A broad beam carries the heat of the sun.
fountain mint 76 stars,ripple Fountain of Life|Gold and green healing energy erupts in a geyser.
heal rose 64 leaves Lotus of Light|A luminous lotus blooms under the healing target.
splash white 55 smoke Holy Water|Silver droplets and white steam erupt on contact with the undead.
leaves light 72 motes Falling Radiance|Glowing feathers settle over the battlefield.
orb light 32 motes Dungeon Light|A floating orb follows the player through darkness.
wave light 75 smoke Dispel Darkness|A wall of darkness recedes before lamplight.
ripple gold 66 stars Sacred Bell|Golden sound waves spread healing to allies.
rain gold 32 motes Anointing|Golden drops run down a suit of armor.
runes amber 35 flame Heretic’s Brand|A golden mark burns on the enemy’s brow.
laser light 57 sparks Reflected Radiance|A beam rebounds from a shield in a cone of light.
burst gold 88 stars,ripple Solar Crown|Eight rays burst from a solar corona.
meteor light 68 beam Sword of Heaven|A shining sword drops like a guillotine.
mist gold 82 motes Restorative Mist|Fine golden mist surrounds the camp.
heal light 65 ripple Heart of Light|A healing wave pulses once a second.
web gold 45 motes Healing Touch|Golden veins spread from the point of contact.
fireflies gold 55 leaves Golden Flight|Butterflies or birds of light stream from a wand.
burst amber 76 beam,motes Relic Awakening|Warm light pours from a chest or altar.
runes light 76 ripple Sanctuary Circle|A sacred ring pushes the undead away.
motes gold 32 - Quiet Prayer|Gold flecks drift upward around a kneeling figure.
rain light 66 stars,ripple Goddess’s Tears|Falling drops of light extinguish flames.
beam white 76 runes Ray of Truth|A revealing beam exposes invisible enemies.
trail gold 57 sparks Paladin’s Ricochet|A thrown shield leaves a golden trail as it rebounds.
nova light 89 sparks,beam Martyr’s Light|A holy explosion marks a martyr’s death.
burst light 45 runes Sacred Pages|Light flashes as a holy book opens.
runes gold 54 stars Runes of Healing|Golden runes orbit a patient during healing.
wave light 64 motes Harmony|Flowing waves of white and gold connect allies.
dust gold 43 stars Angel’s Wake|Gold dust lingers after an angel passes.
heal cyan 55 ripple Purified Waters|A cleansing flash turns poisoned green water blue.
beam gold 98 smoke,ripple Divine Intervention|A beam breaks through parting storm clouds.
implosion light 67 runes Seal of Light|A luminous seal closes a dark portal.
crystals gold 85 beam,ripple Healing Obelisk|A golden monument descends and radiates healing.
projectile shadow 46 smoke Shadow Bolt|A violet rim and black smoke surround a dark projectile.
nova shadow 87 smoke Shadow Nova|A wave of darkness travels across the ground.
vines void 76 runes,smoke Void Tentacles|Tendrils emerge from a black portal underfoot.
trail soul 55 motes Soul Drain|A blue-green streak draws the soul out of the body.
burst soul 67 motes,smoke Burst of Souls|Wailing spectral skulls fly from the fallen.
crack jade 66 shards,smoke Raise Skeleton|Green mist rises from cracked earth as bones assemble.
smoke shadow 55 motes Summon Wraith|Black smoke gathers into a spectral silhouette.
smoke jade 98 beam,crack Army of the Dead|Columns of green smoke rise across a graveyard.
mist venom 74 - Death Cloud|A sickly haze hangs close to the ground.
aura shadow 32 smoke Curse of Weakness|A dark skull appears above the enemy.
runes blood 54 smoke Death Mark|A crimson and black seal pulses.
wave shadow 76 smoke,sparks Nightmare Wave|Red eyes flicker in a wave of black smoke.
portal void 65 motes Void Rift|A violet tear draws in the surrounding light.
laser void 78 bolt Void Beam|A turbulent violet halo surrounds a black laser.
orb shadow 73 - Sphere of Darkness|An opaque dark sphere extinguishes torches.
crystals shadow 57 smoke Shadow Spikes|Spikes emerge from the victim’s own shadow.
runes shadow 53 crack Pinned Shadow|A shadow is pinned to the ground to halt its owner.
aura shadow 55 smoke Shadow Double|Black smoke assumes the shape of a duplicate.
trail shadow 46 smoke Melt into Shadow|A flattened shadow glides along the ground.
web soul 54 motes Phantom Chains|Spectral chains drag a soul downward.
projectile bone 56 smoke Bone Spear|A white streak leaves bone dust in its wake.
wall bone 66 crack Bone Prison|A cage of ribs rises around the target.
shield bone 57 shards Bone Shield|Bone shards whirl around the necromancer.
projectile jade 58 flame,smoke Burning Skull|A flying skull explodes in necrotic fire.
leaves shadow 77 smoke Shadow Ravens|Dark ravens scatter into feathers and smoke.
leaves void 58 - Vampire’s Swarm|Bats pour out of a vampire’s cloak.
fireflies ash 45 smoke Rot and Decay|Dark patches and flies gather on the target.
nova void 89 crack Negative Energy|Colors invert as a black shock wave bursts outward.
vines bone 46 crack Hands of the Dead|Hands reach through the soil to seize ankles.
ripple storm 78 smoke Banshee’s Cry|Distorted blue-gray sound waves radiate outward.
implosion soul 47 sparks Possession|A spirit enters the chest as the victim’s eyes flash.
shards soul 47 motes Soul Fracture|An ethereal crystal cracks over the heart.
implosion jade 54 runes Soulstone|A stone absorbs the essence of a defeated foe.
flame void 76 smoke,sparks Abyssal Flames|Black and violet fire curls upward.
snow ash 74 shards Ashes of Souls|Black ash and broken souls rain down.
implosion void 66 runes Void Brand|A dark mark collapses after a delay.
slash shadow 68 shards Shadow Blades|Blades of shadow dart from the walls.
wind shadow 64 smoke Dread Presence|Dark streaks flee from a demon’s feet.
orb soul 55 smoke,runes Soul Cage|Trapped apparitions circle inside a sphere.
vortex soul 43 smoke Spectral Noose|Ethereal mist coils into a hanging loop.
smoke shadow 35 - Veil of Blindness|Black smoke closes around the enemy’s head.
slash jade 77 motes Soul Scythe|An ethereal scythe sweeps a broad green trail through a soul.
portal shadow 73 smoke Shadow Mirror|Monsters emerge through a dark reflective surface.
vortex shadow 78 motes Shadow Passage|A tunnel of darkness opens for rapid travel.
orb shadow 89 shards,smoke Demon Collapse|A demon implodes into a black hole.
rain shadow 76 ripple Cursed Rain|Black droplets fall in a cursed downpour.
burst jade 78 smoke,shards,crack Sarcophagus Burst|Necrotic energy erupts from a cracking sarcophagus.
vines shadow 45 - Bind Will|Dark ribbons coil around the head and shoulders.
mist ash 83 smoke Mist of Oblivion|A dense gray veil drains the surrounding colors.
portal shadow 83 crack Abyss Below|A seemingly bottomless black chasm opens underfoot.
shield blue 55 - Arcane Bubble|A translucent blue dome forms a spherical ward.
shield cyan 56 sparks Hex Shield|A hexagonal mesh lights up at the impact point.
shield arcane 94 runes Party Dome|A protective canopy covers the whole party.
shield cyan 45 sparks Runic Buckler|A flat disk of runic energy guards the forearm.
shield gold 65 runes,stars Cathedral Ward|Gold light forms a stained glass pattern.
shield fire 67 flame Flame Barrier|A rotating ring of fire scorches attackers.
shield ice 54 snow Ice Barrier|A transparent crystal shell covers the wearer.
shield bolt 58 bolt Lightning Barrier|Electric arcs crackle across a sphere.
vortex wind 67 leaves Wind Barrier|A swirling current deflects arrows.
shield water 55 ripple Water Barrier|A liquid surface absorbs incoming blows.
shield shadow 53 smoke Shadow Barrier|A dark, smoky shell absorbs light.
shield blood 56 motes Blood Barrier|A crimson membrane pulses around the target.
shield stone 45 crack Stone Skin|A cracked rock texture spreads over the skin.
shield ice 45 shards,snow Ice Armor|Icicles and frost plates cover the shoulders.
shield bone 56 shards Bone Armor|Ribs and shields of bone circle the body.
shield wood 54 leaves Bark Armor|Roots and bark form a protective shell.
aura light 55 stars Light Armor|A glowing outline traces a suit of armor.
shield metal 56 stars Spell Reflection|A mirrored barrier sends spells back to their caster.
shield rainbow 55 motes Spell Absorption|A ward takes on the color of an absorbed spell.
shield white 47 crack Cracking Ward|Bright fissures spread across a weakened dome.
shards cyan 68 sparks Barrier Shatter|The shield bursts into glowing glasslike shards.
shield mint 54 motes,ripple Ward Renewal|The protective mesh closes from the bottom up.
shield cyan 56 ripple Shield Ripples|Ripples spread across a ward after a projectile hit.
wall wind 76 leaves Projectile Wall|A wall of wind blocks ranged attacks.
aura wind 43 - Invisibility|The silhouette fades into transparent refraction.
burst white 44 motes Fade In|A short flash and falling dust reveal a hidden figure.
leaves leaf 55 smoke Forest Camouflage|The silhouette blends into a cloud of leaves.
shield gold 67 beam Invulnerability|An intense golden shell surrounds the wearer.
aura soul 43 motes Ghost Form|The silhouette turns translucent blue.
shield lava 56 flame,sparks Volatile Shell|A fiery shell explodes when destroyed.
shield arcane 66 motes Orbiting Shields|Three rotating runic shields each block one blow.
wave cyan 77 ripple Repulsion Wave|A defensive pulse pushes attackers away.
shield rose 56 leaves Petal Shield|Flower petals or feathers gather into a shield.
wall blue 54 shards Suspended Shots|Projectiles hang in a force field before falling.
laser light 45 motes Shared Damage|A bright thread links a protector to an ally.
crystals leaf 57 sparks Thorn Counter|Thorns flare with each incoming hit.
aura metal 54 ripple Liquid Metal Armor|A flowing chrome sheen coats the skin.
aura arcane 47 - Displacement|The silhouette trembles slightly out of alignment.
shield ash 72 - Dome of Silence|Colors appear muted inside a silent bubble.
aura amber 42 - Thermal Ward|A faint warm or cool aura resists extreme temperatures.
shield bone 56 leaves,runes Flying Library|Books or scrolls orbit as a protective screen.
vortex sand 56 shards Sand Barrier|Whirling sand forms a defensive wall.
shield red 65 runes Runic Door Lock|A red lattice appears when someone tries to open the door.
shield blue 66 motes Dismiss Barrier|The protective dome contracts to a single point.
shield violet 58 sparks Barrier Overload|A flickering ward showers warning sparks.
shield ocean 54 motes Air Pocket|A bubble of air protects the wearer underwater.
aura gold 56 sparks,runes Sacred Armor|Holy armor repels darkness with a flash on every hit.
shield cosmos 65 ripple,runes Time Barrier|A strike reverses at the point of contact.
smoke ash 56 - Smoke Cloak|A cloak of smoke conceals the target.
shield light 84 runes,motes Camp Ward|A protective seal encircles the campsite.
trail arcane 59 sparks Arcane Blink|An energy trail links two brief teleport flashes.
smoke shadow 57 ripple Shadowstep|Teleportation in a billow of black smoke.
bolt bolt 68 shards,ripple Lightning Step|A body dissolves into electricity and reassembles in a flash.
burst fire 68 flame,smoke Flame Step|Fire and ash burst from a teleport.
leaves rose 57 stars Petal Step|A cloud of petals or leaves hides the transition.
leaves shadow 67 sparks Flock Step|Ravens or bats scatter during teleportation.
portal water 56 rain,ripple Pool Step|The traveler sinks into one puddle and emerges from another.
portal stone 57 shards,crack Stone Step|Stone splinters as the traveler dives into solid rock.
portal blue 76 runes Town Portal|A rotating oval of runes opens a way back to town.
portal cosmos 87 sparks,crack Dimensional Tear|The air splits along sparking edges.
portal arcane 65 motes Arcane Gateway|A deep, swirling surface draws dust inward.
portal lava 77 flame,sparks,smoke Infernal Gateway|An arch of fire showers embers and black smoke.
portal rainbow 65 motes,stars,smoke Faerie Gateway|Bright mist glitters with rainbow pollen.
portal void 76 crack Void Gateway|A black and violet fracture opens in space.
portal arcane 78 ripple Portal Collapse|The gateway snaps inward and releases a gust.
portal violet 68 sparks,shards Unstable Portal|A flickering gateway ejects sparks and debris.
portal arcane 56 ripple Portal Crossing|A flash distorts the passing silhouette.
runes arcane 65 motes Summoning Circle|Runes draw themselves across the ground.
beam lava 88 crack,flame,smoke Summon Demon|Flames and sulfurous smoke rise from fractured earth.
beam gold 88 leaves,stars Summon Angel|A golden pillar descends in a burst of feathers.
implosion fire 67 flame,sparks Call Fire Elemental|Flames gather into a living silhouette.
fountain water 76 ripple Call Water Elemental|A column of water rises from the ground.
implosion stone 76 shards Call Earth Elemental|Floating rocks assemble in midair.
vortex wind 76 motes Call Air Elemental|A whirlwind gathers into a living form.
burst mint 35 sparks Call Familiar|A small flash of sparks announces a magical companion.
dust light 65 runes,stars Call Mount|A flash underfoot draws dust into the shape of a mount.
trail cyan 56 sparks Dismiss Summon|A stream of sparks returns to the caster.
smoke pink 56 stars Polymorph|A comic puff of smoke and stars marks a change into a sheep or frog.
burst pink 57 smoke Undo Polymorph|A flash disperses the smoke as the original form returns.
wave blood 77 smoke,bolt Werewolf Shift|Blood mist, tearing energy and gusts of wind surround the change.
vortex jade 66 leaves,beam Druid Shift|Leaves and green light whirl into a bear or wolf form.
mist blood 66 leaves Vampire Shift|A cloud of red mist and bats replaces the body.
wave fire 98 flame,smoke Dragon Shift|A powerful wave of fire casts an expanding shadow.
burst red 88 smoke,flame Demon Shift|Wings emerge from a red and black explosion.
aura soul 65 beam,motes Astral Shift|A luminous soul separates from its body.
trail cosmos 68 stars Trade Places|An energy ribbon links two figures as they swap positions.
implosion violet 57 motes Arcane Pull|A magic chain or streak draws the target inward.
aura blue 66 runes,beam Recall|Spinning rings lift a traveler back to a checkpoint.
sparks arcane 68 shards,runes Broken Teleport|The teleport circle breaks into erratic sparks.
runes cyan 55 beam Waypoint Awakening|A dormant travel stone comes to life.
portal metal 65 ripple Mirror Gate|The traveler passes through a rippling mirror.
portal cosmos 35 stars Pocket Dimension|A small rift opens to retrieve a stored item.
web gold 46 stars Materialize Item|Golden lines assemble an object out of thin air.
shards violet 56 stars Pixel Dissolve|The form scatters into luminous cubes or pixels.
smoke ash 48 shards Assassin’s Escape|Smoke clears to reveal a falling piece of wood.
wall wind 56 ripple Phase Walk|A wall ripples as the traveler passes through it.
mist soul 84 beam Ghost Ship|A spectral ship emerges from dense fog.
eclipse amber 87 runes,beam Ritual of Hours|Shadows and light race through a change of time.
slash metal 47 sparks Weapon Shift|A flash turns a sword into a whip or axe.
implosion light 78 beam,stars Fusion|Two streams of light spiral into a single being.
flame fire 45 smoke Burning|Small flames and smoke cling to the body.
rain blood 33 - Bleeding|Red drops and streaks fall at regular intervals.
mist venom 44 motes Poisoned|Green bubbles rise through toxic haze.
crystals ice 53 smoke Frozen|A thick layer of ice releases cold vapor.
aura ice 32 snow Chilled|A light blue tint and thin frost edge the silhouette.
sparks bolt 36 bolt Shocked|Sparks jump unpredictably across the body.
bolt gold 38 sparks Paralysis|Yellow-white arcs lock the body in place.
stars gold 35 - Stunned|Stars or a ring of sparks whirl overhead.
vortex violet 34 - Disoriented|A violet spiral turns above the head.
smoke shadow 33 sparks Blinded|Smoke or a sharp glare blocks vision.
aura void 36 smoke Fear|A ghostly violet skull trails trembling dark streaks.
motes pink 34 stars Charmed|Pink sparks and hearts drift upward.
runes ash 32 - Silenced|A crossed rune or sealed ring covers the mouth.
aura blue 32 motes Slowed|Heavy blue streaks fall around the legs.
vines wood 43 runes Rooted|Roots, ice or runes hold the feet in place.
trail wind 58 motes Haste|Afterimages and wind trails follow the runner.
smoke red 57 sparks Berserk|Red vapor, glowing eyes and embers signal a frenzy.
heal mint 43 sparks Health Recovery|Green sparks and small crosses rise slowly.
motes blue 44 - Mana Recovery|Blue motes of energy drift upward.
aura fire 45 sparks Attack Boost|Red and orange chevrons rise through an aura.
aura gold 44 runes Defense Boost|Golden plates pulse around the wearer.
aura violet 43 smoke Weakened|Gray and violet streaks sink toward the ground.
runes metal 45 shards,smoke Armor Break|A cracked shield sheds dust.
runes shadow 44 flame Cursed|A dark circle and small black flames form underfoot.
fireflies venom 34 smoke Diseased|Flies gather in a putrid green haze.
motes violet 32 - Asleep|Bubbles and lazy violet sparks drift overhead.
aura red 47 ripple Taunt|Red lines pulse in a sign of anger.
implosion blood 35 motes Lifesteal|Red motes return to the attacker after each blow.
rain water 43 - Soaked|Water drips from the entire body.
rain shadow 34 stars Oiled|A dark gloss sheds drops of black oil.
runes red 34 - Marked Target|A rotating reticle or rune singles out the target.
ripple light 74 motes Paladin’s Aura|A soft circle of light surrounds the party’s feet.
mist shadow 54 smoke Death Knight’s Aura|Black vapors crawl underfoot.
aura fire 55 sparks Fire Aura|Heat ripples and glowing embers rise.
mist ice 54 snow Frost Aura|White vapor settles low around the body.
wind wind 55 motes Speed Aura|Light gusts spin close to the ground.
motes gold 43 stars Royal Aura|Faint gold dust surrounds a charismatic hero.
smoke white 32 rain Exhaustion|Heavy breaths turn to vapor as sweat falls.
mist red 56 ripple Critical Health|Red veins and mist pulse around the body.
runes light 23 stars Death Ward|A small luminous angel or rune hovers near the heart.
orb cyan 46 motes Elemental Charges|One to five spheres orbit the wearer.
trail white 37 - Winged Boots|Winglike streaks trail from the ankles.
aura rainbow 43 stars Magic Resistance|A pearly iridescence covers the skin.
runes fire 34 sparks Elemental Weakness|A glowing symbol marks vulnerability to fire or ice.
shield shadow 32 - Stealth|A thin edge of shadow outlines a darkened figure.
aura white 42 - Counter Stance|A calm white aura signals readiness to strike back.
motes amber 33 smoke Intoxication|Bubbles rise through gently swaying vapors.
aura red 45 smoke Overheated Gear|Weapons or armor glow red and vent steam.
implosion cyan 54 motes Channeling|Motes flow continuously from the surroundings to the caster.
burst light 33 motes Buff Expiry|A soft flash releases falling particles.
slash light 99 crack,smoke,beam Sky Splitter|A colossal slash parts the clouds and tears the ground.
nova cosmos 99 beam,sparks,stars Arena Supernova|Light drains from the arena before a colossal explosion.
meteor light 99 shards,sparks Rain of a Thousand Swords|Glowing blades fill the sky and fall in a volley.
beam light 98 runes,stars,ripple Cathedral of Light|Giant columns of light rise across the battlefield.
eclipse void 99 rain,shards,flame Doom Eclipse|A black disk darkens the sky as meteors fall.
fountain lava 99 crack,flame,smoke Volcano Awakening|The arena fractures into dozens of lava geysers.
wave ice 98 snow,shards,crack Ice Age|A wall of extreme cold freezes the entire area.
bolt storm 99 sparks,rain,ripple Wrath of the Storm|Giant lightning strikes converge at the center.
meteor gold 99 beam,crack,stars Last Judgment|A giant luminous sword falls from the heavens.
crack void 99 shards,bolt,smoke Fractured Arena|The arena cracks like a mirror to reveal the void.
wave shadow 99 smoke,motes Shadow Legion|Spectral warriors charge through a wave of smoke.
heal jade 98 leaves,beam,stars World Reborn|Greenery, flowers and golden rays revive the party.
wave lava 99 flame,sparks,smoke Dragon Apocalypse|A colossal dragon sweeps past in a torrent of fire.
slash white 99 bolt,sparks,shards Thousand Cuts in Stilled Time|Color drains away as countless cuts flash at once.
orb void 99 crack,shards,bolt Abyssal Black Hole|A vast gravity vortex tears up the terrain.
ripple wind 99 crack,smoke Boss Roar|Repeated sound rings distort the view.
nova violet 88 sparks,runes Second Phase|An aura erupts as the lighting and surrounding particles change.
burst red 89 flame,ripple Boss Enrage|A violent red burst ignites the boss’s eyes.
ripple red 74 runes Area Warning|A red circle fills on the ground before an area attack.
trail red 75 - Line Warning|A red path with arrows marks the strike direction.
wave red 75 - Cone Warning|An expanding fan marks the danger zone.
runes red 57 sparks Unblockable Warning|A sharp red flash and rune appear above the boss.
sparks gold 35 stars Parry Window|A gold or blue glint flashes on the enemy’s weapon.
smoke soul 32 - Enemy Defeat|A faint wisp of energy escapes.
dust ash 56 smoke,sparks Death by Fire|The body turns to ash and scatters in the wind.
shards ice 58 snow Death by Frost|The frozen body shatters into ice crystals.
motes light 56 stars Disintegration|A body dissolves into rising points of light.
implosion lava 78 flame,smoke Demon’s End|Fire and sulfur collapse inward.
shards bone 56 motes Undead Defeat|Blue eye light fades as bones crumble.
nova soul 99 beam,stars,shards Boss Finale|A series of internal flashes ends in an explosion of souls.
beam white 64 smoke,motes Player Defeat|Colors fade as a soul rises and dust settles.
beam gold 88 runes,ripple,sparks Level Up|A golden pillar, spinning runes and a wave of energy mark a new level.
burst cyan 57 sparks,stars Skill Unlocked|Sparks burst from a book or skill tree.
beam blue 42 - Common and Rare Loot|A subtle white or blue beam marks a dropped item.
beam violet 55 motes Epic Loot|A violet pillar pulses with floating motes.
beam amber 76 sparks,ripple Legendary Loot|A golden-orange beam erupts as the item lands.
trail gold 35 stars Item Pickup|A small flash sends a streak toward the player.
dust amber 45 motes Open Chest|Dust and warm light pour out of a chest.
fountain gold 77 beam,sparks,runes Legendary Chest|A seal breaks in a shower of sparks and shafts of light.
orb cyan 35 motes Experience Orbs|Glowing spheres arc toward the player.
flame amber 66 ripple,sparks Checkpoint Bonfire|A bonfire catches with a powerful heat wave.
motes gold 68 beam Fast Travel|The traveler dissolves into a stream of golden particles.
trail wind 64 stars Guiding Wind|A fine ribbon of wind or light points the way.
stars white 22 - Collectible Glint|A subtle glint periodically highlights an item.
ripple cyan 76 motes Hunter’s Scan|A pulse reveals tracks and enemies.
burst gold 66 stars,motes Quest Complete|Golden motes flare in celebration.
sparks gold 57 runes Upgrade Success|Gold sparks and runes burst from the forge.
smoke ash 46 sparks Upgrade Failure|Black smoke and sputtering sparks mark a failed upgrade.
wind light 63 motes Location Discovered|Pollen drifts by as the horizon brightens.
nova light 99 beam,ripple,stars Artifact Destroyed|A vast wave of light cleanses the land as the dark artifact breaks.`
const scale = [0, .55, .68, .8, .9, 1, 1.05, 1.12, 1.2, 1.25]

export const effects = rows.split('\n').map((line, i) => {
  const id = i + 1
  const [recipe, name] = line.split('|')
  const [kind, palette, levels, layers, ...words] = recipe.split(' ')
  return {
    id, name, short: words.join(' '), cat: Math.floor(i / 50), kind,
    colors: palettes[palette].split(' ').map(value => '#' + value),
    size: scale[levels[0]], energy: .375 + .125 * Number(levels[1]),
    mods: layers === '-' ? [] : layers.split(','),
    ...legacyOverrides[id]
  }
})
