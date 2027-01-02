// Rows and action scores correspond by index. The material code sets a physical
// colour ramp only; the motion, silhouette and timing live in the score below.
// Uppercase = large technique, lowercase = medium, number = tenths of a second.
export function frontierCatalog(){
  const pigments={
    s:['Metal','141c29 f29346 fff3c4'],p:['Metal','1b2b35 96c6d6 ffeaa5'],
    c:['Earth','351e1c cb8550 ffe6b5'],d:['Earth','4c2b21 e7bb6b fff8d8'],
    f:['Fire','420e0d f5490d ffd364'],a:['Fire','370f2b fa7424 fff3ba'],
    w:['Air','1e273c 9dc5c8 fff8d5'],t:['Lightning','29173c 7988f6 cafaff'],
    i:['Ice','0e233e 51bad2 e0ffff'],o:['Water','0b2937 17a6ad a5f8ee'],
    m:['Nature','222517 7fa450 fde690'],v:['Poison','202139 7bb832 f0fc87'],
    n:['Shadow','110e24 8b4974 f7986d'],g:['Light','5d291c f9ac40 fff5ce'],
    b:['Blood','370c1c d33331 f1b98a'],k:['Arcane','181935 5d7cb9 ffc478']
  }
  const rows=`S28|Groaning Gate|Iron jaws close on a shield wedge. Recoil pries up the cobbles.
p20|Bolt Deflection|A bolt skips off a fan of plates and dives into sand.
c25|Skipping Slab|A stone slab skips off the ground and sweeps under the guard.
P27|Veteran’s Shell|Rows of bucklers encircle the impact and repel incoming fire.
s23|Watch Hooks|Paired hooks stretch a steel curtain and tear it sideways.
G28|Bull Front|Two horns knock a strike upward. A headbutt lifts the ground.
c21|Shield Heel|A buried shield rim catapults stones above the guard.
s22|Offered Steel|An open guard catches a spearhead and spins it back at its source.
W29|Drawing Bastion|Air collapses behind a wall of shields and jets through its center.
S31|Breach the Stockade|A wedge forces through two lines of stakes and clears a corridor.
s21|Hip Throw|A low grip swings high and ends in a sideways slam.
B24|Uphill Suplex|A skid sweeps the legs. A backward arch drives a crater into stone.
p24|Elbow Lock|An interlocking grip snaps in a short shoulder twist.
C27|Grapple Mill|A sweeping ground spin turns into an overhead toss and heavy fall.
b19|Tendon Sweep|A low hook buckles the knee and a second blow drives it down.
p23|Bridge Pincers|Twin clamps catch a target before a ripping lift scatters filings.
S28|Saddle Drag|A taut line drags a captive along stone and abruptly lets go.
c24|Lever Roll|A roll shifts weight to the far end of a lever and splits the ground.
n22|Blind Angle|A grip vanishes just before contact. The throw returns from behind.
G32|Double Hoist|Two overhead throws cross and collide in midair.
w17|Falcon Vault|A toe launch leads to a diagonal vault and descending heel.
p19|Breath of the Fist|A squeeze of air shoots through a guard and bursts behind it.
b22|Rib Triangle|Knee, elbow and palm close a triangular trail.
W27|Heel Windmill|Kicks rotate around two rising axes with a fan of dust.
S21|Muffled Clinch|A clinch hides the flash. A delayed wave drives the block away.
c22|Knuckle Press|A fist rakes the paving and lifts a diagonal seam of rubble.
p19|Switch Guard|A hand trail stops at a crossing where a fast hook picks it up.
W24|Inverted Compass|A hand plant anchors two overhead kick arcs of different radii.
b21|Ram Shoulders|A forward burst shoves the guard aside and a spin blocks escape.
C30|Quarry Fist|A palm lifts a pillar, breaks the crown and scatters its core.
s24|Warden’s Pendulum|A chain weight swings twice and grazes the paving in a spray of sparks.
P29|Windlass|Three coils reel in an anchor and cast it backward.
c25|Sand Anchor|A buried hook tears out a block of sandstone and hauls it back.
s26|Parted Chain|A taut chain breaks at the middle. Both loose ends lash the ground.
N28|Hunter’s Noose|A ground snare snaps upward and frays into dark strands.
s23|Cliff Rebound|A weight rebounds off a pillar, winds around another and hits stone.
B29|Two Sharp Ends|Chains fly apart, swing around and cross low.
p21|Hanging Hook|A high hook drives a swinging vault into a long slide.
S31|Chain Cage|Four anchors tighten a cage. One corner releases and pivots the rest.
T30|Conduit Links|Current runs between anchors, blows out the links and calls a sky strike.
D32|Dune Gallop|Hoofbeats converge on a dune crest. The final stride kicks up sand.
S27|Crossfield Lance|A lance skims the dust, snaps and splits into two points.
C30|Axle Bounce|Parallel ruts vanish at a ledge and resume with a heavy landing.
A32|Incendiary Canister|A lobbed shell breaks open and scatters burning fragments.
S30|Ballista Tension|Ballista arms snap forward. A heavy bolt pierces two standing slabs.
D29|Trampled Bank|A rear charge crushes a ridge outward from the middle.
C34|Counterweight Sling|A short swing hurls a boulder above a wall. Debris ricochets back.
F35|Pitch Cask|A rolling cask spills twin trails that ignite from their tips.
S32|Scythed Wheels|Twin rims slice stone, break free and collide on a turn.
G37|The Last Gate|Three ram blows buckle iron doors and shear their hinges.
D31|Mantle of Sand|A gust pulls a sandy curtain upward and opens a narrow passage.
d25|Dune Runner|A serpentine furrow cuts the slope and burrows under the surface.
C34|Sandstone Bridge|Stone teeth form an arch that breaks from its keystone.
d24|Dune Edge|Wind strips the topsoil and exposes a razor ridge.
D31|Caravan Sinkhole|The ground sinks in a spiral. Gravel pours over its broken rim.
D30|Walking Columns|Wandering sand columns meet and braid around a shared axis.
C28|Fault Step|Fault plates slip in opposite directions and eject rubble.
d23|Dry Rain|A gust lifts gravel high. It rains down in a wave from the left.
D32|Buried Edges|A drifting bank exposes a fan of stone blades folding inward.
C36|Canyon Ribs|A crack races down a valley, heaving up curved ribs of stone.
F28|Heart of the Forge|Bellows stir the coals. An angled strike squeezes out a fan of metal.
a25|Split Crucible|Two streams of molten metal escape onto cold stone.
F31|Firebrand Horseshoe|Fire races along a horseshoe and shoots from its open ends.
a25|Quench|A glowing blade dips through the surface and hides in hissing steam.
F33|Burnt Span|A suspended span of flame snaps and falls onto its supports.
f23|Ember Vent|A vent releases a hot jet sheared by a crosswind.
A29|Rolling Mill|Two fiery rollers pinch a strip of hot metal and launch it sideways.
F30|Underground Fuse|Sparks sink underground and light a staircase of burning flues.
a27|Field Furnace|Four tongues of heat draw in air and merge into a plume of sparks.
F35|Flaming Crown|Raised brands lean together and the burning tip bursts outward.
I31|Icefall Break|A split runs through an ice shelf and breaks out its center.
t23|Wet Armor Arc|A flash skates across a curved guard and arcs behind it.
O29|Tidal Flail|A jet rises into a loop and splits into spray at two heights.
I27|Rime on the String|A freezing bowstring snaps and releases diverging ice needles.
T34|Walking Thunder|A discharge skips between iron stakes and grounds at either end.
i24|Icicle Shear|A descending icicle shatters in midair under a side blow.
W30|Mountain Pass Gust|Opposing winds funnel a broad front into a narrow jet.
O32|Dam Break|A wave strikes a rock wedge and curls around both flanks.
T28|Forked Charge|A descending flash splits into low forking streams.
I36|Ridge Prison|A cold wave raises slanted pillars. An inner impact breaks their tips.
m25|Thorn Barb|A rising barb drags tangled roots up from the soil.
V31|Venom Blister|A vapor blister swells in a shallow bowl and pops under a downward jab.
m24|Harpoon Retrieval|A harpoon catches the rim. Its vibrating line pries the point loose.
N28|Ash Walker|Each footprint sinks into dark dust. A silent knife springs from the last.
v23|Toxic Spatter|A thrown vial shatters against stone and covers it with settling mist.
M32|Root Nest|Crawling tendrils weave over loose wood and pin it down.
n26|Shadow Stepover|Rushing tracks cross. Their impacts register a moment later.
V29|Censer Swarm|Smoke spirals upward and releases a swarm of spinning venom needles.
m26|Bent Bough|A loaded branch springs free and sends splinters uphill.
N31|Rook Wings|Two dark veils rise from the battlefield and dive on a shared mark.
G35|Dawn Standard|A standard springs from the soil and unfurls three bands of light.
K34|Astrolabe Turn|Inclined orbits intersect and mark a vertical strike.
S29|Riven Mail|A mesh of metal links pulls apart and opens a central hole.
K32|The Absorber|Incoming projectiles freeze on a thin wall. It returns their energy in one blow.
B30|Crimson Trail|Three stacked trails merge at the base and split a stone slab.
W33|Inverted Hurricane|A broad funnel narrows above and drops in two opposing spirals.
G34|Solar Bracer|A moving lens gathers light into a wedge and burns a fissure into earth.
T33|Lightning Rod|A metal spike rises at the center to intercept lateral discharges.
K36|The Broken Hourglass|Two cones meet in midair. A diagonal slash releases their core.
A39|Siege End|Pillars buckle under fire. A final blast lifts a burning gate off its hinges.`
  return rows.split('\n').map((row,variant)=>{
    const [spec,short,name]=row.split('|')
    const [element,colors]=pigments[spec[0].toLowerCase()]
    return {id:3001+variant,cat:'vanguard-combat',kind:'frontier',short,name,variant,
      duration:Number(spec.slice(1))*.1,loop:false,size:1,energy:1,mods:[],element,
      inspiration:'Vanguard Combat',scaleTag:spec[0]===spec[0].toUpperCase()?'epic':Number(spec.slice(1))<22?'small':'medium',
      colors:colors.split(' ').map(c=>'#'+c)}
  })
}
