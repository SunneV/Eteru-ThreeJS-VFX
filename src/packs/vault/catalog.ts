import {vaultPhases} from './score.js'

interface PreviewHints {
  reliquaryMode?:string
  markStyle?:string
  contacts?:unknown[]
  note?:Record<string,string>
}

// One entry per score, with a matching scene in the renderer. The spell's
// identity is its geometry and timing, independently of the visible palette.
export function vaultCatalog(){
  const pigment={
    au:'Light 673706 f0a339 fff6ca', dusk:'Shadow 140825 9e48dc f59fbb', sky:'Air 173a70 56cbf4 ffeece',
    ruby:'Blood 3b0413 d92448 ffc572', jade:'Nature 052e31 0ec8a7 d8fd93', rose:'Arcane 501048 f05092 fff7ad',
    ice:'Ice 10254b 60b5e7 effaff', iron:'Metal 1a2539 7d9bb5 ffe3a1', red:'Fire 500915 f95117 ffc354',
    sea:'Water 022954 07a2bd f7fdff', star:'Cosmos 1b0e45 6854ef 77fff8', sun:'Light 562617 ffbd56 fffbdf',
    sand:'Earth 32101a c17741 ffe6b3', spell:'Arcane 291464 a478ff ffb78d', storm:'Lightning 133771 49a8ff ecfff1',
    ash:'Shadow 110d23 605773 ccabc8', venom:'Poison 132e32 94c828 fcff99', umber:'Fire 361020 d94826 ffd199'
  }
  const stories=`au 4.7|Crown of the Oath|A crown rises from an unspooled chain and folds its points over a seal.
iron 3.9|Crossed Fetters|Fetters hook into opposite corners and pull a seal taut.
ruby 4.4|Truce Knot|A blood ribbon ties two reliquaries into a figure eight and snaps at its crossing.
storm 3.6|Lightning Catcher|A rising anchor draws a storm down its dangling chain.
dusk 5.3|Price of Freedom|Three suspended locks burst in sequence and release a captive shadow.
sea 4.6|Tide Hunter|A twin barb pierces the swell and tugs on its return line.
jade 5.4|Verdant Yoke|Ground shackles sprout leaves as a flower climbs out of their loop.
ash 6.2*|Exile Crossing|A spectral bridge carries a spark between two shifting pillars.
rose 4.9|Thread of Fate|A radiant needle stitches two strands and pulls out a knot.
venom 4.3|Venom Link|Venom races along a coiled chain and springs a poisoned trap.
sun 5.6|Dawn Chalice|A goblet catches drops of sunlight and overflows onto the ground.
star 5.9|Atlas of Night|An open book releases a rotating chart of the stars.
rose 5.1|Reliquary Heart|Armor plates open around a heart as it beats twice.
sky 5.8*|Wind Lantern|A swinging lantern sweeps the ground with a cone of light.
ice 4.8|Mirror of Silence|An inverted blade breaks through a mirror from within.
spell 6.1|Oracle Breath|A censer exhales smoke that gathers into a watchful eye.
red 3.7|Victor’s Torch|A tilted torch lights a ring of fire in one sweep.
iron 5.2|Bell of Reprisal|A clapper strikes a mechanical bell and sends cones of resonance outward.
ruby 4.3|Usurper’s Stamp|A heavy signet stamps a scarlet mark into an altar.
jade 5.7|Rebirth Seed|A branch splits a stone seed and lifts its two halves apart.
au 6.1*|Imperial Clock|Three hands advance while the clock’s outer mechanisms turn back time.
sand 5.4|Inverted Hourglass|An hourglass overturns and its sand starts to rise.
spell 4.2|Stolen Seconds|A clock hand pulls the numerals from its face and threads them into a spiral.
ice 5.2|Frozen Hour|An icy dial arrests falling fragments and releases them all at once.
star 6.6*|Fragile Equilibrium|Pendulums of unequal length weave overlapping temporal arcs.
dusk 4.1|Echo of a Cut|Delayed echoes retrace a cut back to the blade.
storm 3.5|Recoil Spark|A bolt joins two clocks as they exchange hands.
iron 5.9*|Eternal Ratchet|A latch knocks interlocking gears forward one tooth at a time.
rose 4.6|Memory Replay|A swinging loop sheds bright impressions of its past positions.
sky 4.8|Meridian|A ray scans a tilted sundial and locks onto its zenith.
au 5.6|Vault Lock|A giant key turns nested tumblers and unlocks a vault door.
sun 4.2|Tribute|Coins arc between two scales and tip the balance.
spell 5.2|King’s Prism|A prism splits one concentrated beam into a razor fan.
ruby 4.1|Treasure from Ash|A chest throws off its lid and launches a spinning ruby.
sea 6.8*|Pearl of the Deep|An open shell balances a pearl on a rising jet.
storm 3.7|Conductor’s Arch|Current skips between the ribs of an arch and strikes the ground.
ash 5.8|Stone Curtain|Stone slabs part to expose a beam from the abyss.
red 4.6|Mint Surge|Hot dies collide and press a spray of molten coins.
jade 4.9|Horn of Plenty|An ivy horn spills a spiraling stream of seeds and leaves.
ice 5.1|Frost Casket|Crystal walls unfold into a flight of ice stairs.
iron 3.5|Phantom Forge|A hammer tempers a blade that rises above the anvil.
red 3.1|Comet Edge|A spinning axe falls along a steep arc and unleashes a wave of heat.
sky 3.8|Bow of Seven Winds|A bent longbow releases an arrow wrapped in a slipstream.
ruby 3.4|Oath Lance|A scarlet lance pierces a ring of thorns and becomes trapped.
star 4.3|Eclipse Buckler|A shield turns aside a diagonal ray and scatters it into a crescent.
sun 4.6|Trial of Steel|A horizontal sword turns upright and cleaves a runic circle.
dusk 3.9|Scythe of Oblivion|A sickle of dark mist carves through billowing veils.
sea 4.1|Abyssal Trident|A trident surfaces and raises three wave crests.
storm 3.2|Gale Whip|A chain cracks like a whip and sheds lateral discharges.
rose 4.4|Parting Daggers|Twin daggers circle an arc and cross at the hilt.
sand 5.6|Bastion Maze|Sliding walls reveal a spiral path into a fortress.
spell 4.9|Triangular Snare|Three corners draw a snare tight around a floating crystal.
sea 5.3|Gate Beneath the Wave|Twin waves rise as pillars and meet above a passage.
ice 5.2|Gallery of Mirrors|Rotating mirrors pass a single bright reflection between them.
storm 4.7|Induction Cage|Moving bars capture and compress an arc of electricity.
jade 6.2*|Temple Roots|Roots entwine hollow pillars and lift a hanging vault.
ash 5.2|Shadow Causeway|Bridge slabs assemble in the footsteps of a wandering light.
red 4.7|Iron Portcullis|A grille of incandescent bars drops and scatters embers along its base.
sky 5.8|Stairway of Wind|Translucent steps lift apart and unwind into a vortex.
star 6.1*|Tower of Spheres|Bands of orbs travel along a rising ribbon around a tower.
au 5.7|Scales of Judgment|Scales weigh a dark stone against a flame of light.
ruby 3.8|Mark of Rebellion|A crimson stroke cancels a seal and tears its sectors apart.
sky 4.3|Quill of Truth|A quill leaves a luminous signature on an unfolding scroll.
jade 5.4|Warden’s Laurel|Two branches weave a leafy wreath around a pulsing star.
iron 4.5|Seven Seals|Discs slide one at a time into sockets along a massive rim.
dusk 4.4|Broken Covenant|A tablet splits in two and sheds its words in sparks.
sun 5.1|Ray of Mercy|Fans of light converge into a single vertical ray.
spell 5.6|Runic Accord|Glyphs flow from twin orbits into one closed seal.
rose 5.7*|Crystal Arbiter|A moving pupil peers through the facets of a suspended diamond.
sand 4.2|Law of Weight|Suspended stones fall in sequence and lever a shield out of the ground.
star 6.5*|Armillary Sphere|Inclined orbits intersect around a star with a shifting pole.
sun 5.6|Rising Sun|A half-disc rises over the horizon and unfolds a fan of long rays.
ruby 5.3|Moon of Dusk|A dark orb passes over a disc and leaves a narrow crimson crescent.
storm 4.1|Starfall Thunder|Stars trace an arrowhead and release a bolt straight down.
ice 4.8|Cold Conjunction|Two chunks of ice converge on opposite orbits and split open.
sea 6.4*|Tidal Dance|A moon orbits an anchor and draws a wake of waves.
sky 5.2|Sky Sail|Starlight threads billow like a sail in a gust.
rose 4.5|Chalice Star|Light fills a cup and unfolds into a five-pointed star.
red 4.3|Meteor Heart|A falling fireball sheds its shell and slams its hot core into the ground.
au 6.2|Heaven’s Rim|A zodiac disc slides down a tilted axis of light.
venom 4.5|Earthen Fangs|Spikes erupt from the ground and bite down on a poisoned gem.
ice 4.3|Northern Rampart|Ice crystals rise in sequence and knit their points into a wall.
ruby 4.2|Scarlet Web|A mesh catches a falling drop and sags toward its center.
iron 3.6|Smith’s Clamp|Toothed jaws snap shut over a steel plate.
spell 5.6|Lens Trap|Rotating lenses focus their beams on a moving point.
red 4.1|Ember Fault|A fault races across the ground, venting fire along its path.
jade 4.8|Thorn Buds|Sharp buds close around an axis and bloom in layers.
ash 5.1|Prison Shadow|A collapsing cube of dark edges seals off its core.
sky 5.7|Gust Rings|Hidden vents redirect lateral pressure waves upward.
sea 5.4|Abyssal Sink|An anchor drops through concentric levels of spinning water.
sun 6.9|Throne of Radiance|Pillars and rays assemble a throne beneath a rising crown.
storm 5.8|Storm Muster|Storm banners snap taut and call down cascading lightning.
star 6.8|Nebular Edge|Galactic arms turn around a sword and collapse into the blade.
dusk 5.7|Night Diadem|A closed eye opens under a ring of inverted crystals.
rose 6.2|Contract Rose|A vortex of petals opens a rose around a burning rune.
sand 6.8|Pillar of Ages|Broken tiers of a stone monument rise and rotate independently.
sky 5.3|Wings of Return|Rings split open into wings of metallic feathers.
red 5.6|Eternal Crucible|Giant hammers forge a glowing core and throw up a crown of fire.
spell 6.4|Cathedral of Light|Vault ribs meet high above an opening passage.
au 7.2|Final Investiture|A crown, a blade and flying banners converge in a pillar of light.`
  const reliquaryModes={10:'cup',31:'tribute',60:'scales',77:'cup-star'}
  return stories.trim().split('\n').map((line,variant)=>{
    const [key,short,name]=line.split('|')
    const [tone,length]=key.split(' '),[element,...colors]=pigment[tone].split(' ')
    const duration=parseFloat(length),loop=length.endsWith('*')
    const baseEntry={id:2701+variant,cat:'relic-vault',kind:'vault',short,name,colors:colors.map(x=>'#'+x),
      phases:vaultPhases(variant,loop),mods:[],size:1,energy:1,duration,loop,variant,element,scaleTag:duration>5.35?'epic':duration<3.6?'small':'medium',inspiration:'Relic Vault',influence:variant<50?'Relics & Seals':'Blade Arsenal'}
    const entry:typeof baseEntry & PreviewHints=baseEntry
    if(reliquaryModes[variant])entry.reliquaryMode=reliquaryModes[variant]
    if(variant===32){
      entry.markStyle='vault-prism'
      entry.contacts=[
        {at:1.26/5.2,type:'impact',power:.39,span:.171,x:0,y:.87},
        {at:3.9/5.2,type:'blast',power:.98,span:.36,x:.05,y:-.54}
      ]
      entry.note={
        Condensation:'Light condenses into a narrow beam.',
        Contact:'The beam hits the centre of the prism.',
        Crown:'A luminous crown forms around the impact.',
        Splitting:'Six spectral blades fan out from the prism.',
        Volley:'The blades accelerate away from the crown.',
        Blast:'A blast disperses the remaining energy.'
      }
    }
    return entry
  })
}
