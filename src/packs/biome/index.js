import * as T from 'three'

// Each line is a hand-scored performance. A negative length marks sustained
// fields. Cues use "shape:onset:release[:scale[:rotation]]" in percent of the
// cycle, scale and degrees. The shape definitions live alongside the renderer.
export function biomeCatalog(){
  const dyes={
    glow:['Nature','061836 0ab0a6 bbffb8'], pollen:['Nature','232003 9bd143 fff39d'], moss:['Nature','022229 33ac60 e5ffab'],
    orchid:['Nature','271156 bf5dda ffc8c0'], rose:['Nature','52152c f26080 ffe395'], sea:['Water','061b49 007aae 88fcff'],
    teal:['Water','041335 09ad9e c2fff8'], foam:['Water','0a2238 2e92b8 eefaff'], snow:['Ice','082451 80d3ff eefcff'],
    air:['Air','22365c 86bbc6 fffce9'], sand:['Earth','351809 c68d55 fce1ac'], rock:['Earth','18132b 957463 f5d695'],
    lava:['Fire','420e0a f55a11 ffc478'], fire:['Fire','600f08 fc7511 fff5a1'], sun:['Light','693205 ffa529 fff9cf'],
    sky:['Lightning','23124f 576dff c4f2ff'], violet:['Arcane','210942 9547ed ffa483'], poison:['Poison','142814 87cd19 eaff83'],
    eclipse:['Shadow','110c2f 6442b7 f4b2f6'], star:['Cosmos','180a29 6455bd 52feec'], iron:['Metal','141c35 6787ad ffe6ac']
  }
  const score=[
    // Fluorescent jungle and symbiotic growth
    ['Heart of the Lightbloom','Root veins unfold a luminous flower and spores lift off the stamens.','glow',5.2,'creep:0:72 lotus:13:91 stamen:27:99 swarm:48:100'],
    ['Night Canopy','Two trunks meet overhead and lower luminous vines.','orchid',-7,'trunk:0:79 arch:15:84 hanging:35:100'],
    ['Carnivore Chalice','A maw of shoots snaps shut and spits venom.','poison',3.65,'fern:0:69 jaws:13:80 spit:45:99'],
    ['Seed Memory','Seeds descend in spirals before a grove of light sprouts.','pollen',5.8,'fall:0:46 creep:22:90 grove:31:100'],
    ['Underground Accord','Mycelium transmits light pulses between fungal colonies.','glow',-5.7,'grove:0:80 mushroom:14:100 web:24:93:.83'],
    ['Pollinator Mantle','Leaves shelter a circling swarm pierced by a golden pollen trail.','pollen',-4.9,'hood:0:100 swarm:8:93 lance:23:82:.8:25'],
    ['Orchid Falls','Hanging flowers shed petals in a cascading veil.','orchid',5,'hanging:0:80 spray:18:75:.82:180 petals:38:100'],
    ['Briar Passage','Two thorned arms untangle to release a wave of green.','moss',4.4,'braid:0:68 arch:15:88 tide:45:100'],
    ['Leaf Constellation','Luminous branches span a star map between leaves.','star',-6.7,'branch:0:95 lattice:14:89:.87 fern:33:99:.85'],
    ['Final Fruit','A hanging pod ripens, ruptures and scatters a crown of light.','rose',5.8,'tether:0:68 cocoon:11:72 burst:49:98 crown:61:100'],
    // Rainforest kinetic arts
    ['Bamboo Fist','Bundled bamboo bends and springs forward like a drawn bow.','moss',2.45,'grove:0:58 bow:12:70 dart:39:89 shards:56:100'],
    ['Thorn Reprisal','Low thorns guide two counter-rotating slashes.','poison',2.95,'spine:0:86 sickle:18:64 twin:38:94'],
    ['Vine Cast','A coiled vine shoots out, catches and snaps back.','glow',3.1,'coil:0:47 whip:13:79 snare:51:97'],
    ['Root Cradle','An earthen basket grows to absorb incoming bolts.','pollen',3.9,'basket:0:100 dart:10:53:.74:15 inward:30:89'],
    ['Bark Wound','A trunk splits to expose a pulsing seam of resin.','sun',4.15,'trunk:0:92 cut:23:68:.84:25 split:37:100'],
    ['Spider Ambush','A web shrinks around a spinning target and fires fine needles.','eclipse',3.74,'web:0:83 spiral:14:58:.55 needles:36:100'],
    ['Fern Rake','A fern fan folds into a scythe sweeping across the clearing.','moss',3.35,'fern:0:63 claw:21:74 sickle:44:100:1.04:-14'],
    ['Scarlet Trap','Converging petals strike the earth and become a cage.','rose',3.75,'petals:0:57 crash:19:65 basket:41:99'],
    ['Kernel Split','A seed of compressed green energy splits into branching spears.','pollen',3.25,'inward:0:48 cocoon:9:60:.61 fork:38:91 shards:56:100'],
    ['Green Surge','A leafy crest rolls over a mat of tangled roots.','glow',4.45,'creep:0:98 tide:9:82 frond:27:94 petals:43:100'],
    // Tidal and abyssal light
    ['Manta Sail','Two rippling fins rise from foam and dive into crossing wakes.','teal',4.88,'surf:0:63 wing:10:84 wakes:42:100'],
    ['Abyssal Bell','A glowing bell rises on jellyfish tendrils, spilling plankton.','sea',-6.2,'bell:0:100 hanging:12:88:.84 swarm:27:97:.76'],
    ['Instant Reef','A watery trident forks into coral branches and bubbling fountains.','rose',5.3,'trident:0:65 branch:13:93 spring:40:100:.8'],
    ['Abyssal Shelf','A tabletop of water rises and splits under a falling torrent.','foam',4.2,'shelf:0:81 cataract:18:68 crash:39:91 spray:52:100:.8'],
    ['Nautilus Scroll','Water outlines a shell cross section before a jet escapes.','sea',3.86,'spiral:0:83 rib:11:66 whip:45:100:1:-28'],
    ['Current Core','An updraft lifts twining strands over a luminous channel.','glow',-6.3,'wakes:0:93 helix:13:88 veil:25:99:.82:17'],
    ['Breathing Atoll','A broken reef draws in water and releases it in broad arches.','teal',5.9,'crown:0:98 inward:8:54 fountain:36:100'],
    ['Tail Slap','A sweeping fin cuts the surface and throws up a V of spray.','foam',2.9,'tide:0:51:.67 fan:17:65:.93:85 wakes:33:88 spray:46:100'],
    ['Plankton Spark','A pulse skimming the seabed divides a luminous shoal.','glow',3.5,'shoal:0:92 split:20:57:1:90 burst:37:100:.61'],
    ['Lagoon Glass','Sharp edges rise from a glassy pool and rain back down.','snow',4.26,'pool:0:90 shards:13:71 needles:37:100:1:180'],
    // Hydraulic attacks
    ['Water Knot','Opposing jets tie a knot and cinch it tight.','sea',3.3,'twin:0:66 knot:15:87 inward:43:100:.72'],
    ['Tidal Ram','A crest twists into a horizontal drill that bursts into foam.','foam',2.84,'tide:0:52 auger:14:71 fan:43:98:.86:-75'],
    ['Flood Barrier','A column raises a curtain that drains in vertical sheets.','teal',4.7,'spring:0:67 veil:13:87 cataract:39:100'],
    ['Monsoon Mirror','Upward rain feeds a lens that discharges toward the earth.','sea',4.1,'needles:0:55 hood:18:77 crash:39:100'],
    ['Deepwater Lance','Braiding currents forge a blade with a twisted tip.','teal',3.28,'wakes:0:70 braid:9:67:.68 lance:28:91:.97:31 spit:52:100'],
    ['Storm Reversal','A watery scythe breaks halfway through its swing and returns diagonally.','foam',2.7,'sickle:0:63 break:17:72 cut:42:98'],
    ['Rain Eater','Rain funnels into a whirlpool and erupts through its throat.','sea',4.3,'rain:0:62 pool:14:89 twister:39:99'],
    ['Subsurface Tremor','Submerged fractures spawn a row of geysers.','foam',3.7,'pool:0:81 fissure:12:69 geysers:28:99'],
    ['Surf Bow','Foam bends into a drawn bow that fires a fan of droplets.','sea',3.2,'surf:0:63 bow:17:72 needles:39:100:1:-80'],
    ['Downpour Bridge','Two fountains meet in midair and form an overflowing span.','teal',5.1,'geysers:0:75 arch:18:91 cataract:50:100:.83'],
    // Stone and metal
    ['Fault Plates','Stone strata slide past a fault and lift debris.','rock',3.65,'fissure:0:74 plates:13:84 shards:47:99:.8'],
    ['Basalt Flight','Jagged columns leave the ground to form suspended islands.','rock',-6.5,'spine:0:74 islands:17:90 fall:31:100:.67'],
    ['Iron Filings','Metal filings trace magnetic lines, then assemble into blades.','iron',4.18,'field:0:73 braid:9:58 trident:42:100'],
    ['Gorge Jaws','Rock wedges thrust inward and snap over their target.','sand',3.6,'plates:0:68 jaws:13:88:1:90 crush:47:100'],
    ['Sandglass','Suspended sand drains through a vortex into dunes.','sand',-5.7,'glass:0:98 fall:21:83:.72 dunes:35:100'],
    ['Echo Cavern','Cavern ribs answer successive tremors with light.','iron',4.77,'rib:0:95 arch:15:83 tremor:37:100'],
    ['Comet Boulder','A boulder ignites a tail that scatters at impact.','lava',3.6,'cocoon:0:61:.83:-42 comet:11:74 crush:46:100'],
    ['Rampart Breaker','A sideways blow fractures an earthen rampart into falling layers.','rock',3.72,'grove:0:73 lance:15:54 split:26:67 rain:38:98'],
    ['Dune Serpent','A ridge ripples under sand, trailing a fan of grains.','sand',4.25,'dunes:0:97 spine:19:74 spray:34:100:1:-30'],
    ['Stone Funnel','Curved slabs spiral inward and disappear into a fissure.','rock',4.21,'islands:0:64 auger:12:86:.74:90 fissure:44:100'],
    // Wind and thermals
    ['Feathers of the Gale','Wind spreads wings whose flight feathers detach and cut the air.','air',4.4,'wing:0:68 frond:8:66:.7 sickle:33:73 needles:39:100:.91:40'],
    ['Basin Gust','A rolled cloud crosses a basin and abruptly sinks.','foam',4.06,'hood:0:69 coil:12:58:1:81 crash:37:89 surf:57:100'],
    ['Vacuum Cage','Ribs of air lock around a dying vortex.','air',3.48,'twister:0:68 basket:15:93 rib:24:76:.82 inward:45:100'],
    ['Dive Wake','A diving spiral accelerates and shears off above ground.','air',2.4,'comet:0:57 helix:7:65:.82:180 wakes:37:100'],
    ['Wind Switch','A crosswind splits a stream and sends both halves upward.','foam',3.13,'lance:0:61 split:17:58:.85:90 fork:38:100'],
    ['Updraft Well','Air steps lift leaves that drift down behind a wind wall.','pollen',-5.92,'stairs:0:91 leaves:7:84 veil:28:100'],
    ['Ravine Whistle','A narrow blast bores through a ribbon of mist.','air',3.53,'veil:0:88:.9:12 auger:16:65:.84:-15 bow:40:93:.72:180'],
    ['Thermal Passage','Two opposing thermals rotate a knotted stream.','sun',-6.72,'geysers:0:89 knot:17:83 helix:30:100:.75'],
    ['Desert Wind','A crescent strips sand off dunes and turns into a wall of dust.','sand',4.82,'dunes:0:75 sickle:12:62:.88:24 veil:36:100'],
    ['Isobar Slice','Four air layers separate ahead of a horizontal strike.','air',2.6,'shelf:0:56 field:8:70 cut:37:90:1:-33'],
    // Fire and lightning
    ['Flame Temple','Embers raise burning steps beneath an arch of fire.','fire',5.14,'creep:0:71 stairs:13:92 arch:29:98 plume:40:100:.67'],
    ['Lightning Division','An electric charge races through roots and bolts upward.','sky',2.87,'bolt:0:49:1:180 creep:17:67 fork:30:88 burst:45:100:.66'],
    ['Furnace Throat','Lava plates part above a billowing tongue of flame.','lava',4.55,'plates:0:78 split:11:74 plume:21:93 spit:47:100:1:18'],
    ['Ember Talon','Burning talons seize and drag a braid of embers.','fire',3.12,'claw:0:64 snare:14:71 braid:35:98:.81:74'],
    ['Double Corona','Opposing plasma coronas fire arcs into a central collision.','sky',4.36,'crown:0:78 crown:12:82:.8:180 bolt:31:71:1:66 burst:46:99'],
    ['Forest Fever','Fire crosses thin branches and scatters burning leaves.','lava',4.8,'branch:0:87 frond:10:57 leaves:30:100'],
    ['Storm Hunt','Lightning chases sky trails and meets in a closing trap.','sky',3.41,'shoal:0:56 bolt:12:74:.83:-64 snare:34:97'],
    ['Fire Sowing','Arcing shots ignite a row of fires.','fire',4.1,'spit:0:69:.97:31 fissure:24:84 geysers:40:100:.72'],
    ['Thunder Spine','Plasma barbs line a discharge before it shatters.','sky',3.63,'bolt:0:72 spine:15:68:.8:90 shards:43:99'],
    ['Rebirth Mantle','A charred husk opens above a burning wing and scatters into sparks.','sun',5.6,'cocoon:0:64 wing:19:89 plume:31:84:.75 burst:51:100'],
    // Frost and spirit medicine
    ['Frozen Root','Frost crosses the soil and seals vines in crystal.','snow',4.41,'creep:0:76 braid:14:67 prism:38:100'],
    ['Hail Hammer','Hailstones strike a shield and ricochet outward.','snow',3.62,'rain:0:74 hood:11:78 burst:30:99:.86'],
    ['Icicle Organ','Opposing icicles frame a travelling sound wave.','snow',-5.54,'spine:0:93 spine:12:89:.8:180 tremor:21:100:.8:18'],
    ['Glass Trail','Drifting feathers freeze into steps and disintegrate in their wake.','snow',4.51,'leaves:0:64 stairs:13:82 break:47:100'],
    ['Healing Needle','A narrow ray stitches light strands together and sprouts a leaf.','moss',3.92,'lance:0:61:.8:90 lattice:13:71:.7 fern:34:99:.82'],
    ['Restoration Dew','Dew slides down a closed bud before a canopy of leaves unfurls.','glow',5.21,'cocoon:0:74 rain:12:62:.6 lotus:31:87 hood:49:100:.87'],
    ['Milk Mist','Pinpricks of light pass through a veil and gather at a single point.','foam',4.04,'veil:0:93 needles:10:64:.61:-41 inward:33:100'],
    ['Bay Pulse','A pulsing inlet fires fountains along a returning wave.','teal',-5.84,'pool:0:93 tremor:9:74 fountain:23:100'],
    ['Moon Relay','A crescent lowers silver threads into a living spring.','star',5.2,'sickle:0:86:.83:-31 tether:14:74 spring:32:100:.78'],
    ['Pollen Ward','A swarm folds into a layered shield that sprouts tendrils.','pollen',-5.49,'swarm:0:94 basket:13:83 frond:21:100:.8'],
    // High canopy
    ['Forest Lungs','A tree crown inhales dust and exhales it through twin vents.','moss',5.7,'inward:0:53 trunk:6:84 hood:18:79 geysers:42:100'],
    ['Star Spores','Radiant caps release spirals of suspended dust.','star',-6.65,'mushroom:0:98 spiral:18:74:.86:19 swarm:21:93'],
    ['Island Migration','Rocks drift above treetops, trailing a mesh of roots.','glow',-7.6,'islands:0:97 hanging:11:88 grove:23:100:.69'],
    ['Conductor Tree','Lightning races down branches and magnetizes the trunk.','sky',4.1,'trunk:0:86 branch:12:82 bolt:22:62:.89:180 field:38:100'],
    ['Vine Spindle','Thin shoots coil around hanging roots and stretch into a web.','glow',4.78,'tether:0:77 helix:4:66 web:27:100'],
    ['Inverted Garden','Arching flowers hang upside down and send dust skyward.','orchid',-6.2,'arch:0:100 lotus:11:82:.83:180 stamen:19:93:.76'],
    ['Night Vigil','Luminous shoots shelter a swarm that fires a warning ray.','eclipse',3.72,'grove:0:79 swarm:11:68 lance:35:82:1:70 fork:51:99:.7'],
    ['Falling Crown','Snapped boughs turn in the air and scatter across the ground.','sand',3.82,'branch:0:65:.94:180 fall:20:79 crush:44:100'],
    ['Sundew Web','Venom beads outline a web that snares a fleeing stream.','poison',4.52,'web:0:83 spring:7:72:.71 snare:30:98'],
    ['Cloud Roots','A vortex lifts trailing vines into a tree in the clouds.','air',-6.73,'twister:0:97 hanging:14:83 branch:21:94:.77'],
    // Confluences
    ['Double Confluence','Two ribbons plunge through crossing currents into one well.','violet',5.04,'twin:0:68 knot:11:79 glass:31:89 pool:54:100'],
    ['Star Fracture','A trapped star breaks its crystal ribs and scatters rays.','star',5.66,'prism:0:73 field:5:57 break:33:86 burst:46:100'],
    ['Lunar Garden','A falling moon halts above flowers and raises a wave of pollen.','orchid',6.32,'comet:0:57:.74 lotus:15:82:.73 surf:34:89 leaves:51:100'],
    ['Frost Inferno','Steam tears a wedge of ice apart to expose hidden streams.','snow',4.85,'prism:0:59 plume:11:84 split:25:67 fountain:43:100'],
    ['River Breach','A wave strikes rock plates and carves a channel for floodwater.','foam',4.68,'plates:0:78 tide:6:57 crush:34:88 wakes:47:100'],
    ['Sky Net','Rising spears unfurl a shield that rains down starlight.','sky',5.26,'trident:0:65 hood:17:78 lattice:26:88 rain:49:100'],
    ['Magma Bloom','The ground splits, scattering incandescent petals over a lava crown.','lava',4.89,'fissure:0:73 crown:10:84 lotus:18:92 petals:48:100'],
    ['Equinox Crossing','Twin crescents cross a deep arch, leaving a spinning echo.','eclipse',5.1,'arch:0:88 twin:14:67 cut:31:72:.96:45 spiral:49:100'],
    ['Storm Junction','Discharges wrap a shared core and send out branching forks.','sky',4.72,'knot:0:72 bolt:12:64 field:25:86 fork:43:100'],
    ['Biosphere Awakening','Light races through roots, branches and blooms before the canopy erupts in spores.','glow',7.4,'creep:0:78 trunk:5:86 branch:16:92 lotus:29:85:.77 burst:51:100 swarm:54:100']
  ]
  return score.map(([short,name,dye,span,cues],variant)=>{
    const [element,hex]=dyes[dye]
    return {id:2901+variant,cat:'living-biomes',kind:'biome',short,name,colors:hex.split(' ').map(s=>'#'+s),mods:[],size:1,energy:1,duration:Math.abs(span),loop:span<0,variant,element,scaleTag:Math.abs(span)>4.4?'epic':Math.abs(span)<3.15?'small':'medium',inspiration:'Living Biomes',cues}
  })
}

// A path is sampled once, not rebuilt while the camera or playhead changes.
// Each definition gives strand count, sweep mode, half-width and centerline.
// Coordinates are relative to a pivot 2.45 metres above the source.
export function biome(group,r){
  const {sin:S,cos:C,PI,abs:A,pow:P}=Math,Tau=PI*2
  const w=x=>S(x*PI), arch=x=>4*x*(1-x)
  const radial=(a,h,r)=>[C(a)*r,h,S(a)*r]
  const wall=(a,h,r)=>[C(a)*r,S(a)*r,h]
  // args: length ratio, azimuth, signed ordinal, stable random, side, index
  const shapes={
    // Storm school. Vapor enters the kernel along curved inlets, while
    // short-lived compressed bolts follow a different ballistic envelope.
    dew:[39,5,.092,(u,a,q,b)=>radial(a+.37*S(u*5+q),(-2.31+4.41*b)*(1-u),.15+(2.2+q*.6)*P(1-u,1.52))],
    funnel:[23,5,.125,(u,a,q,b)=>radial(a+6.6*u,-2.36+2.35*u+.59*S(u*7+a)*w(u),.19+(2.3+b*.53)*(1-u))],
    cap:[26,3,.229,(u,a,q,b)=>radial(a+.46*w(u),1.81+.22*S(6*u+a)-.71*u*u+.3*q,.13+(2.39+b*.62)*u)],
    hail:[43,4,.119,(u,a,q,b)=>[q*2.85+.84*u,2.52-6.64*u+2.34*u*u,.88*S(a)-1+u*1.94]],
    orbit:[11,1,.085,(u,a,q,b,d)=>[2.34*C(u*Tau+a),1.82*S(u*Tau+a)*d,.93*q+.62*C(u*Tau)]],
    slug:[16,2,.157,(u,a,q,b)=>[6.22*u-3.15,C(a+u*6.4)*.79*P(w(u),2),S(a+u*6.4)*.79*P(w(u),2)]],
    ash:[33,3,.076,(u,a,q,b)=>[6.61*u-3.23,q*1.38-.59+.85*S(5.2*u+a*.35),1.63*C(a)+.21*S(u*7)]],
    pressure:[25,2,.113,(u,a,q,b)=>radial(a+.27*u,.35*C(u*3)*q-.34*u,.13+3.33*u)],
    river:[18,3,.17,(u,a,q,b)=>[1.57*S(u*6.6)+1.16*q,-1.92+.19*w(u)+.31*S(u*9+q*.7),5.44*u-2.67]],
    flare:[25,2,.169,(u,a,q,b,d)=>radial(a+u*.44,d*u*(2.56-.63*b),.12+.92*w(u)+.63*u*b)],
    // Fencing. Distinct trajectories for attack, deflection, reaction and
    // fragments. Pair members are displaced in depth to keep both visible.
    cross:[14,7,.16,(u,a,q,b,d)=>[(5.92*u-2.93)*d,3.54*u-1.74+.28*q,.18*d+.19*C(a)]],
    edge:[9,7,.148,(u,a,q)=>[(2.92+.24*q)*C(3.75*u-.23),2.43*S(3.75*u-.23)-1.12,-.9+1.79*u]],
    ward:[16,0,.074,(u,a,q,b,d,j)=>j<8?wall(a,.24*(1-u),1.76*u):wall((u*2-q)*PI,.34*C(6*u),1.81+.09*q+.13*C(8*PI*u))],
    drill:[14,7,.13,(u,a,q,b,d)=>[6.49*u-3.26,d*(.15+(1.77+b)*(1-u)*(1-u))+.17*q,.59*S(a)]],
    parry:[14,7,.153,(u,a,q,b,d)=>[d*(2.69*A(2*u-1)+q*.32),1.38-3.22*u+.11*q,.34*S(a)]],
    axe:[14,7,.211,(u,a,q,b,d)=>[(2.64+.32*q)*S(u*3.1-1.53),2.35*C(u*3.1-1.53)-1.22+.83*q,.25*d]],
    wedge:[19,0,.188,(u,a,q,b,d)=>[q*(1.72+.41*u),-2.38+u*(4.61-2.75*A(q)),.43*S(a)+1.07*u*q]],
    sabre:[6,7,.248,(u,a,q,b,d)=>[-3.13+6.25*u,q*.31+.55*C(6*u)-.8+1.67*u,-1.37+3.39*w(u)]],
    counter:[10,7,.151,(u,a,q,b,d)=>[-2.84+5.88*u,.21*q+1.31*C(u*5.4),.47*d+.47*w(u)]],
    steel:[29,2,.143,(u,a,q,b,d)=>[2.86*q+.86*d*u,2.42-4.77*u,1.03*S(a)+.42*u]],
    creep:[17,0,.063,(u,a,q,b)=>radial(a+.12*S(12*u+b*20),-2.37+.11*S(4*u+a),.1+u*(1.9+b))],
    lotus:[17,0,.38,(u,a,q,b,d,j)=>radial(a,-1.28+u*(2.5+d*.73)+.6*w(u),.1+(.9-.35*d)*(u*1.6+.26*w(u)))],
    stamen:[29,0,.044,(u,a,q,b)=>radial(a+.45*u,-1.13+u*(2.65+b*.93),.13+.75*u*u+.14*w(u))],
    swarm:[45,1,.054,(u,a,q,b)=>radial(a+1.12*u,q*1.77+.42*S(6*u+a),1.4+b*.88+.31*w(u))],
    trunk:[13,0,.105,(u,a,q,b,d)=>[d*(.66-.37*w(u))+.25*C(a+u*5)+.22*S(4*u),4.15*u-2.39,.38*S(a+u*5)]],
    arch:[10,0,.139,(u,a,q,b,d)=>[2.62*d*C(u*1.57)+.25*C(a),-2.31+4.4*S(u*1.57)+.34*S(a),.34*S(a+u*3)]],
    hanging:[31,3,.06,(u,a,q,b)=>[q*2.52+.17*S(5*u+a),1.9-u*(2.23+b*1.93),S(a)*1.12+.31*S(u*5.)]],
    fern:[28,0,.18,(u,a,q,b,d,j)=>[d*(.06+(1.51-.93*q)*u),q*1.84+.19*w(u)+1.2*u,.15*S(a)+.42*u]],
    jaws:[19,6,.22,(u,a,q,b,d)=>[q*2.5,d*(2.28-.9*q*q-u*(1.48-.64*q*q)),S(a)*.4+u*.58]],
    spit:[27,2,.079,(u,a,q,b)=>[q*u*3.1,-.4+arch(u)*(1.56+b*1.13)-1.8*u,3.*u+b*.73]],
    fall:[34,4,.05,(u,a,q,b)=>radial(a+u*3,2.52-4.8*u,(2.25-1.6*u)*(.4+b*.9))],
    grove:[24,0,.13,(u,a,q,b)=>[2.95*q+.22*S(a+u*3)*u,-2.39+u*(1.56+2.86*b),1.06*S(a)]],
    mushroom:[38,0,.19,(u,a,q,b,d,j)=>{const k=j%4,g=3.35-.56*k;return [(k-1.5)*1.39+C(a)*P(u,4)*1.12,-2.4+g*S(2*u),S(a)*P(u,4)+C(k*2)]}],
    web:[19,0,.054,(u,a,q,b,d,j)=>j<9?wall(a+q+.27*S(8*u),.3*C(6*u),u*2.77):wall(u*Tau,.11*S(36*u),.28+(j-9)*.209)],
    hood:[19,0,.34,(u,a)=>radial(a,2.14-1.63*u,2.5*S(1.67*u))],
    lance:[9,7,.13,(u,a)=>[-3.29+6.56*u,.31*S(a+u*11)*w(u),.31*C(a+u*11)*w(u)]],
    spray:[48,2,.055,(u,a,q,b)=>[q*3*u,-1.84+u*(4.4-1.96*q*q)*(.64+.46*b),1.17*u*S(a)]],
    petals:[37,4,.23,(u,a,q,b)=>radial(a+u*1.42,2.48-u*(3.28+b*1.83),.2+1.65*w(u)+b)],
    braid:[9,0,.14,(u,a,q,b,d,j)=>[d*.87*S(8.*u)+.17*C(a),u*4.54-2.29,d*.87*C(8.*u)+.12*S(a)]],
    tide:[14,3,.31,(u,a,q,b)=>[-3.3+6.6*u,-1+q*.81+1.48*S(u*4.8-.6+q*.51),q*1.24+.32*C(4*u)]],
    branch:[33,0,.083,(u,a,q,b,d,j)=>[.21*S(a+u*13)+2.71*q*u,-1.56+u*(3.85-1.86*q*q)+.14*S(a*4+10*u),S(a*3)*u*1.18]],
    lattice:[14,0,.048,(u,a,q,b,d)=>[6*u-3,1.77*q+d*.56*S(u*10),S(a)*.58]],
    tether:[6,3,.067,(u,a)=>radial(a+u*11,2.56-3.63*u,.2+.43*u)],
    cocoon:[18,1,.129,(u,a)=>radial(a+u*3.64,-1.53+3.16*u,.12+1.18*w(u))],
    burst:[47,2,.084,(u,a,q,b)=>wall(a,.95*S(q*19)*u,(.22+u*(1.14+b*1.57)))],
    crown:[21,0,.155,(u,a,q,b,d)=>radial(a+u*.34,-2.33+u*(2.37+d*.9),1.5+.89*u*u)],
    bow:[9,7,.12,(u,a,q)=>[2.19*w(u)-1.4+.34*q,4.81*u-2.37,.42*S(a)]],
    dart:[16,2,.116,(u,a,q,b)=>[-3.7+7.13*u,q*(2.-1.84*u)+b*.18,.55*C(a)*u]],
    shards:[43,4,.16,(u,a,q,b)=>radial(a+q*u,(-1.68+3.77*u)*(b+.37),.42+u*(1.44+S(3*a)*.69))],
    spine:[15,0,.195,(u,a,q,b)=>[2.87*q+.31*u,-2.31+u*(1.73+1.67*b)+.68*w(A(q)),A(q)*1.32-.28]],
    sickle:[8,7,.23,(u,a,q,b)=>wall(-1.36+3.91*u,q*.44,2.27+.44*q)],
    twin:[10,7,.14,(u,a,q,b,d)=>wall(-.72+3.46*u+d*PI*.5,q*.76,1.99+.39*q)],
    coil:[8,1,.163,(u,a,q)=>radial(16*u+a*.15,-1.83+2.7*u+.28*q,1.6-.5*u+.23*q)],
    whip:[6,7,.125,(u,a,q)=>[5.7*u-2.8,1.94*S(8.*u)*w(u)+q*.24,.87*S(5*u)]],
    snare:[10,5,.094,(u,a,q)=>radial(8*u+.64*q,1.79*q+.34*S(a+u*3),2.65-2.5*u)],
    basket:[22,0,.082,(u,a,q,b,d)=>radial(a+2.62*u*d,-2.17+3.9*u,1.24+1.23*w(u)-.58*u)],
    inward:[32,5,.088,(u,a,q,b)=>wall(a+.93*u,q*1.12*(1-u),.09+(2.2+.67*b)*(1-u))],
    cut:[5,7,.227,(u,a,q)=>[6.28*u-3.14,.28*q+3.72*u-1.84-.5*w(u),.5*q]],
    split:[12,7,.11,(u,a,q,b,d)=>[.53*q+.26*S(u*13)+.6*d*w(u),4.86*u-2.4,q*.53]],
    spiral:[5,1,.129,(u,a,q)=>wall(u*14+.083*q,.47*q,.1+2.44*u)],
    needles:[36,2,.068,(u,a,q,b)=>[2.3*q*(1+u*.35),-2.37+4.72*u,1.14*S(a)]],
    claw:[12,7,.116,(u,a,q,b,d,j)=>[2.61-5.22*u,(j%3-1)*.52+1.5*C(3.43*u)+q*.12,.72*S(a)+.6*w(u)]],
    crash:[16,2,.15,(u,a,q,b)=>radial(a+.69*u,2.34-4.67*u,1.74-.88*u+.47*C(a*3))],
    fork:[17,0,.087,(u,a,q,b)=>[2.91*q*P(u,1.7)+.09*S(a+16*u),-2.38+u*(4.95-q*q),S(a*3)*u]],
    frond:[24,0,.20,(u,a,q,b)=>radial(a+u*.51,-.85+1.53*w(u)+q*u*1.31,.1+2.16*u)],
    surf:[20,3,.181,(u,a,q,b)=>[q*2.91,-2.1+u*(1.68+b)+.58*S(3*q+u*2),1.8*w(u)-u*2.14]],
    wing:[32,0,.153,(u,a,q,b,d)=>[d*(.3+2.97*u),1.53*w(u)+q*u*1.87-.45,.5*S(a)+u*.54]],
    wakes:[20,7,.081,(u,a,q,b,d)=>[d*(.12+u*2.64)+q*.58,-1.89+.31*S(4*u+a),2.84*u-1.34]],
    bell:[29,1,.106,(u,a,q,b)=>radial(a+.34*u,2.31-1.31*u*u+.2*S(6*a)*u,1.46*S(u*1.76))],
    trident:[15,0,.14,(u,a,q,b,d,j)=>[(j%3-1)*1.64*u+.23*S(a+u*9),-2.39+u*(4.78-(j%3===1?0:.91)),.28*C(a+u*9)]],
    spring:[6,3,.108,(u,a,q)=>radial(a+u*8,-2.39+4.62*u,.15+u*.56)],
    shelf:[15,0,.15,(u,a,q)=>[u*6.-3.,.18+q*.69+.13*S(u*6),q*1.76]],
    cataract:[33,4,.118,(u,a,q,b)=>[2.68*q+.17*S(3*u+a),2.17-4.63*u,-1.13+1.6*u+.38*S(a)]],
    rib:[19,0,.089,(u,a,q)=>[2.42*C(PI*u),-1.28+3.3*w(u)-q*.68,2.15*q]],
    helix:[13,1,.13,(u,a,q,b,d)=>radial(u*13+d*1.56+.38*q,-2.22+4.48*u,1.47+.28*q)],
    veil:[20,3,.39,(u,a,q)=>[q*3,-1.76+3.61*u+.3*S(a*2),.57*S(6*q+u*3)]],
    fountain:[24,0,.095,(u,a,q,b)=>radial(a+.2*u,-2.28+arch(u)*(3.1+1.66*b),.07+u*2.67)],
    fan:[22,2,.142,(u,a,q,b)=>[q*u*3.25,.04+(1.-q*q)*2.59*u,.65*u*S(a)]],
    shoal:[32,2,.093,(u,a,q,b)=>[6.1*u-3.06,1.3*q+.63*S(u*6.+a),.92*C(a+u*3)]],
    pool:[14,1,.085,(u,a,q,b)=>radial(a+4*u,-2.29+.086*S(a+u*11),.19+u*2.39)],
    knot:[6,1,.114,(u,a,q)=>[1.23*S(u*Tau)+1.4*S(2*Tau*u)+q*.19,1.11*C(Tau*u)-1.18*C(2*Tau*u),-.85*S(3*Tau*u)+.18*q]],
    auger:[8,7,.129,(u,a,q)=>[6*u-3,C(u*14+a*.42)*(1.8-u*1.51),S(u*14+a*.42)*(1.8-u*1.51)]],
    break:[22,2,.14,(u,a,q,b)=>[q*(1.26+u*2),1.23*S(5*q)+.88-u*2.68,1.1*u*S(a)]],
    rain:[50,4,.057,(u,a,q,b)=>[3*q+.53*u,2.48-4.92*u,S(a)*1.4]],
    twister:[18,1,.1,(u,a,q,b)=>radial(a+11*u,-2.33+4.82*u,.2+u*(1.25+.94*b))],
    fissure:[12,7,.081,(u,a,q,b)=>[5.7*u-2.86,-2.36+.07*w(u),q+.3*S(u*19.+6*q)+.12*S(52*u+a)]],
    geysers:[24,0,.097,(u,a,q,b,d,j)=>[(j%3-1)*1.91+.45*C(a)*u,-2.41+u*(2.85+b*1.77),.74*S(a)*u]],
    plates:[18,0,.39,(u,a,q,b,d)=>[q*3.14+d*.37*u,-2.37+u*(2.+1.89*b),d*(.93-.65*u)]],
    islands:[17,1,.19,(u,a,q,b)=>[2.32*q+.62*C(Tau*u),q*.94+.88+.51*w(u),S(a)+.48*S(Tau*u)]],
    field:[22,1,.06,(u,a,q)=>radial(a,-1.83+3.63*u,.26+w(u)*(2.12+.43*C(a*4)))],
    crush:[27,2,.138,(u,a,q,b)=>radial(a,-2.39+1.79*b*arch(u),.26+2.54*u)],
    glass:[16,1,.109,(u,a)=>radial(a+7.71*u,-2.28+4.51*u,.21+1.67*A(2*u-1))],
    dunes:[17,3,.15,(u,a,q)=>[u*6.48-3.24,-1.62+.54*S(u*9+4*q)+.19*q,2.14*q]],
    tremor:[8,7,.064,(u,a,q)=>[6.2*u-3.1,.69*S(25*u+q)*w(u)+.38*q,.6*S(a)]],
    comet:[12,2,.169,(u,a,q)=>[5.38*u-2.69+.38*q,2.73-5.04*u*u+.29*q,.41*S(a+u*8)]],
    stairs:[11,0,.153,(u,a,q)=>[4.9*u-2.45,q*1.86,q*-1.94]],
    leaves:[35,4,.165,(u,a,q,b)=>[q*2.86+.74*S(5*u+a),2.34-4.72*u,.84*C(6*u+a)+S(a)]],
    plume:[15,3,.216,(u,a,q,b)=>radial(a+4*u+.42*S(7*u+q),-2.17+u*(3.32+1.76*b),.39+1.2*u*b)],
    bolt:[6,7,.094,(u,a,q)=>[.53*S(8*u)+.19*S(32*u)+.1*S(70*u+a)+.43*q,4.98*u-2.36,.27*C(u*16+a)]],
    prism:[11,0,.098,(u,a)=>radial(a,-2.09+4.58*u,(1.-A(u*2-1))*1.78)]
  }
  // Geometry is immutable. A single time uniform drives the whole performance,
  // including detached sparks, which sample the same curves as the filaments.
  const film=r.style==='cinematic',nat=r.style==='natural',brush=r.style==='stylized',cel=r.style==='toon'
  const lod=r.lod|0,detail=[1,.77,.53,.33][lod]||1
  const nStars=Math.max(42,Math.round((film?1180:nat?720:brush?446:215)*(r.density||1)))
  const seed0=(r.seed||r.id)>>>0
  let z=seed0
  const rand=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296)
  // Spend samples where the path bends. Preserve the same centre lines
  // through LOD transitions, including each member of a mirrored pair.
  const dense=new Set('spiral helix twister auger coil knot braid whip comet trident orbit tether fork tremor glass bolt fissure web'.split(' '))
  const straight=new Set('lance dart stakes rain needles hanging crown veil burst pressure hail crash spit parry drill cut cross'.split(' '))
  const cues=(r.cues||biomeCatalog()[r.variant].cues).split(' ').map(item=>{
    const [id,lo,hi,size=1,angle=0]=item.split(':')
    const [count,mode,width,path]=shapes[id]
    const b=angle*PI/180,cs=C(b),sn=S(b)
    const budget=(film?72:nat?64:brush?52:42)*(dense.has(id)?1.46:straight.has(id)?.57:1)
    const segments=Math.max(dense.has(id)?37:15,Math.round(budget*detail))
    let keep=Math.min(count,Math.max(5,Math.round(count*(.26+.74*detail))))
    if(count%2===0&&keep%2)keep++
    const pick=j=>{
      if(keep===count)return j
      const pairs=Math.floor(keep/2)
      if(j>=pairs*2)return count-1
      const slot=Math.floor(j/2)*(Math.floor(count/2)-1)/(pairs-1)
      return Math.round(slot)*2+(j%2)
    }
    return {start:lo*.01,end:hi*.01,count:keep,segments,mode,pick,width:width*(brush?1.46:cel?1.62:nat?.88:1),sample(u,j){
      const a=Tau*j/count
      const [x,y,w]=path(u,a,j/(count-1)*2-1,((j+13)*.61803+seed0*.139)%1,j%2?-1:1,j)
      return [size*(x*cs-y*sn),2.46+size*(x*sn+y*cs),size*w]
    }}
  })
  // Allocate the final GPU buffers directly. A strip has two vertices per
  // point and shares its end vertices with the following segment.
  function builder(vertices,quads){
    const g=new T.BufferGeometry()
    const attr=(name,n)=>{
      const a=new Float32Array(vertices*n)
      g.setAttribute(name,new T.BufferAttribute(a,n))
      return a
    }
    const p=attr('position',3),t=attr('axis',3),e=attr('profile',4),c=attr('schedule',4)
    const idx=vertices<65535?new Uint16Array(quads*6):new Uint32Array(quads*6)
    g.setIndex(new T.BufferAttribute(idx,1))
    let vi=0,ii=0
    return {geometry:()=>g,vertex(point,dx,dy,dz,u,side,width,seed,lo,hi,mode,k){
      const i=vi*3,j=vi*4
      p[i]=point[0];p[i+1]=point[1];p[i+2]=point[2]
      t[i]=dx;t[i+1]=dy;t[i+2]=dz
      e[j]=u;e[j+1]=side;e[j+2]=width;e[j+3]=seed
      c[j]=lo;c[j+1]=hi;c[j+2]=mode;c[j+3]=k
      vi++
    },quad(){
      const i=vi-4
      idx[ii++]=i;idx[ii++]=i+1;idx[ii++]=i+2
      idx[ii++]=i+2;idx[ii++]=i+1;idx[ii++]=i+3
    }}
  }
  const spans=cues.reduce((n,c)=>n+c.segments*c.count,0)
  const strands=cues.reduce((n,c)=>n+c.count,0)
  const points=Math.floor(nStars/cues.length)
  const lines=builder((spans+strands)*2,spans),dust=builder(points*cues.length*4,points*cues.length)
  for(const [k,cue] of cues.entries()){
    const {mode,start,end,width,sample,segments}=cue
    for(let j=0;j<cue.count;j++){
      const index=cue.pick(j)
      z=(seed0+Math.imul(k+1,2246822507)+Math.imul(index,2654435761))>>>0
      const tag=j/(cue.count-1),seed=rand(),shift=tag*.16+seed*.06
      const a=start+shift*(end-start)
      let previous=sample(0,index),point=previous
      for(let i=0;i<=segments;i++){
        const f=i/segments,next=sample(Math.min(1,(i+1)/segments),index)
        for(let side=-1;side<=1;side+=2)
          lines.vertex(point,next[0]-previous[0],next[1]-previous[1],next[2]-previous[2],f,side,width*(.71+.62*seed),seed,a,end,mode,k)
        if(i>0)lines.quad()
        previous=point;point=next
      }
    }
    z=(seed0+Math.imul(k+13,2654435761))>>>0
    for(let i=0;i<points;i++){
      const f=rand(),j=cue.pick(Math.floor(rand()*cue.count))
      const point=sample(f,j),seed=rand(),tag=rand()
      for(let p=0;p<4;p++)dust.vertex(point,p%2?1:-1,p>=2?1:-1,tag,f,seed,.004+P(tag,4)*.025,seed,start,end,mode,k)
      dust.quad()
    }
  }
  const uni=value=>({value})
  const uniforms={
    seconds:uni(0),phase:uni(0),sustain:uni(r.loop?1:0),style:uni(film?0:nat?1:brush?2:3),drift:uni(new T.Vector2()),
    base:uni(new T.Color(r.colors[0])),tint:uni(new T.Color(r.colors[1])),light:uni(new T.Color(r.colors[2])),
    chaos:uni(r.turbulence??1),mode:uni(r.kind==='duel'?2:r.kind==='tempest'?1:0)
  }
  const common=`
    uniform vec3 base,tint,light;
    uniform vec2 drift;
    uniform float seconds,phase,sustain,style,chaos,mode;
    varying vec4 v,d;
    varying float front;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    mat2 turn(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
    vec2 polar(float a){return vec2(cos(a),sin(a));}
  `
  const move=`
    attribute vec3 axis;
    attribute vec4 profile,schedule;
    void main(){
      float f=profile.x, s=profile.w,m=schedule.z;
      float t=seconds, h=(phase-schedule.x)/(schedule.y-schedule.x);
      float wave=sin(phase*tau-s*tau+schedule.w);
      if(sustain>0.)h=.52+.19*wave;
      float live=smoothstep(.0,.09,h)*(1.-smoothstep(.72,1.,h));
      float x=sat(h);
      float first=smoothstep(.0,.57,x);
      float hit=1.-abs(2.*x-1.);
      float spark=exp(-19.*abs(first-f));
      vec3 p=position;
      float center=2.46;
      float width=profile.z;
      float sweep=smoothstep(-.05,.05,first-f);
      float spin=0.;
      float bending=(.052+.11*chaos)*sin(f*5.7+s*tau+t*2.7)*smoothstep(.05,1.,p.y);
      if(m<.5){
        p.y*=.82+.18*first;
        p.xz*=.77+.23*first;
        p.x+=bending*f;
      }else if(m<1.5){
        spin=t*.61+f*.23;
        p.xz*=.88+.12*hit;
        p.y+=bending;
      }else if(m<2.5){
        float head=x*1.52;
        sweep=smoothstep(-.08,.06,head-f)*(1.-smoothstep(.2,.6,head-f));
        spark=exp(-11.*abs(head-f));
        p.z+=.24*x;
      }else if(m<3.5){
        p.x+=bending*2.1;
        p.z+=.24*sin(5.2*f+t*1.67+s*6.);
        width*=1.+.22*sin(f*16.-t*4.5+s);
      }else if(m<4.5){
        float head=sustain>.5?fract(.26*t+s)*1.46:1.75*x*x;
        sweep=smoothstep(-.07,.04,head-f)*(1.-smoothstep(.09,.34,head-f));
        p.x+=bending;
        p.xz+=drift*f*f*.093;
      }else if(m<5.5){
        sweep*=1.-smoothstep(.15,.83,x-f);
        spin=.7*x;
      }else if(m<6.5){
        p.xy=vec2(0.,center)+(p.xy-vec2(0.,center))*(1.34-.82*smoothstep(.14,.66,x));
      }else{
        sweep=1.-smoothstep(.0,.16,f-x*2.2);
        sweep*=1.-smoothstep(.06,.68,x-.38*f);
        spark=exp(-13.*abs(2.2*x-f));
      }
      if(sustain>.5&&m!=4.)sweep=.9+.1*wave;
      p.xz=turn(spin)*p.xz;
      p.xz+=drift*.019*max(p.y,0.);
      p.y=max(.042,p.y);
      v=vec4(f,profile.y,s,live*sweep);d=vec4(spark,x,schedule.w,m);
      float scale=length(modelViewMatrix[0].xyz);
  `
  function draw(label,g,vs,fs,order,blend){
    const material=new T.ShaderMaterial({name:'Biome '+label,uniforms,side:T.DoubleSide,
      transparent:true,blending:blend,forceSinglePass:true,depthWrite:false,
      vertexShader:common+move+vs+'}',fragmentShader:common+fs+`
        #include <colorspace_fragment>
      }`
    })
    const mesh=new T.Mesh(g,material)
    mesh.name='Biome · '+label;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
  }
  draw('flow',lines.geometry(),`
    vec3 guide=axis;guide.xz=turn(spin)*guide.xz;
    vec2 dir=(modelViewMatrix*vec4(guide,0.)).xy;
    dir/=max(length(dir),.00001);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    front=clamp(.5+(modelViewMatrix*vec4(p-vec3(0.,2.46,0.),0.)).z/(6.*scale+.0001),0.,1.);
    float taper=pow(max(.0001,sin(f*3.141592)),.53);
    float stretch=width*(.02+.98*taper);
    mv.xy+=vec2(dir.y,-dir.x)*v.y*stretch*scale;
    gl_Position=projectionMatrix*mv;
  `,`
    float hash(vec2 p){
      vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),a=fract(p);a=a*a*(3.-2.*a);
      return mix(mix(hash(i),hash(i+vec2(1,0)),a.x),mix(hash(i+vec2(0,1)),hash(i+1.),a.x),a.y);
    }
    void main(){
      float filtering=clamp(fwidth(v.y)*.65,.002,.68);
      if(v.w<.002) discard;
      float f=v.x,y=v.y,s=v.z;
      vec2 st=vec2(f*6.-seconds*1.98,y*3.1+s*113.);
      float billow=noise(st);
      float body=abs(y+(billow-.5)*.24*chaos);
      float n=.66*billow+.34*noise(st*3.2);
      float fluting=pow(.5+.5*cos(y*18.+billow*7.+s*18.),11.);
      float strands=mix(fluting,.15,smoothstep(.04,.31,filtering));
      float edge=1.-smoothstep(.33,1.,body);
      float vein=exp(-body/(.052+.48*filtering))/(1.+filtering*4.4);
      float glint=exp(-abs(body-.47-.13*n)*10.)*n;
      float bright=pow(.5+.5*cos(f*11.-seconds*3.51+s*5.),8.);
      float flow=(.23+.72*n+strands*.41+bright*.25);
      float sharp=mode==2.?1.:.0;
      float spark=(d.x*.87+vein*(1.+sharp)+.5*bright)*edge;
      vec3 c=mix(base,tint,sat(.25+flow*.71))*flow;
      c+=light*(spark+strands*.38)*(.48+s);
      float alpha=v.w*edge*(.49+.4*n)*(.73+.38*front);
      c+=light*(.28*glint+.052*edge);
      c*=.77+.47*front;
      if(mode==2.&&mod(d.z,2.)>.5)c=base*(flow*1.47+spark)+mix(base,vec3(1.),.61)*(vein+strands*.5);
      if(style<.5)c*=1.33;
      if(style==1.){
        c=mix(base,c,.57+n*.31)+tint*.08*glint;
        alpha*=.76+.38*n;
      }
      if(style==2.){
        c=mix(tint,light,.25*spark+.29*step(.62,n));
        c*=.81+floor(flow*3.)*.14;
        alpha=v.w*smoothstep(.01,.29,edge)*.87;
      }
      if(style==3.){
        c=body>.72?base*.36:body<.19||spark>1.17?light:tint;
        alpha=step(.24,v.w)*step(body,.94);
      }
      gl_FragColor=vec4(c,sat(alpha));
  `,6,T.NormalBlending)
  draw('pollen',dust.geometry(),`
    float key=axis.z;
    float age=fract(s*.59+key+seconds*(.36+.35*key));
    if(sustain<.5)age=(x-.33*f-.04-s*.16)*1.8;
    float fly=sat(age);
    float strength=live*smoothstep(.0,.092,age)*(1.-smoothstep(.5,1.,age));
    vec3 force=vec3(cos(key*63.),.31+s*2.13,sin(s*48.));
    if(m==5.)force=-normalize(p-vec3(0.,2.46,.0)+.001)*1.31;
    if(m==4.)force.y=-1.24;
    if(m==7.)force.x+=1.46;
    p+=force*fly;
    p.xz+=drift*.18*fly*fly;
    p.y-=fly*fly*(mode==1.?2.23:1.68);
    if(p.y<.03)p.y=.03+abs(p.y)*.19;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec2 velocity=(modelViewMatrix*vec4(force+vec3(0.,-fly*3.36,0.),0.)).xy;
    velocity/=max(.001,length(velocity));
    vec2 uv=axis.xy;
    float shape=1.2+key*2.8+mode*.51;
    if(style==3.)shape=.95;
    mv.xy+=mat2(velocity.y,-velocity.x,velocity.x,velocity.y)*(uv*vec2(1.,shape))*scale*width*(style<2.?1.51:2.);
    gl_Position=projectionMatrix*mv;
    v=vec4(uv,key,strength);
  `,`
    void main(){
      vec2 p=v.xy;
      p.x*=1.-.25*p.y;
      float d0=length(p);
      float aa=clamp(fwidth(d0)*.65,.022,.47);
      if(v.w<.006||d0>=1.)discard;
      float g=(1.-smoothstep(.42-aa,.62+aa,d0))*.61+.33*exp(-3.2*d0*d0);
      if(style>1.5)g=step(d0,.78);
      vec3 c=mix(tint,light,.22+v.z*.78)*(style==0.?3.45:1.38);
      gl_FragColor=vec4(c,v.w*g);
  `,9,cel?T.NormalBlending:T.AdditiveBlending)
  return (time,wx=0,wz=0)=>{
    uniforms.seconds.value=time
    uniforms.phase.value=r.loop?(time/r.duration)%1:T.MathUtils.clamp(time/r.duration,0,1)
    uniforms.drift.value.set(wx,wz)
  }
}

// Timing notation used by tempest.js and duel.js. A cue is a path name,
// a percentage onset, and optional /roll/scale. The release follows the
// next cue with an overlap that depends on whether the path is ballistic.
// The words below also form a bilingual choreography summary in the library.
export function biomeScores(start,cat,kind,inspiration,swatches,scores){
  const glossary=`creep ground veins
lotus energy bloom
stamen luminous filaments
swarm spark swarm
trunk twisted columns
arch ward arch
hanging hanging strands
fern feather fan
jaws snapping jaws
spit debris arc
fall falling seeds
grove rising spires
mushroom cloud bloom
web web
hood dome
lance straight thrust
spray spray
petals falling petals
braid double braid
tide surge
branch branching streams
lattice grid
tether coiled thread
cocoon cocoon
burst detonation
crown spiked crown
bow drawn bow
dart converging darts
shards shard volley
spine rising spikes
sickle crescent
twin twin slashes
coil coil
whip whip
snare closing snare
basket woven cage
inward compression
cut cleave
split rift
spiral spiral
needles needle volley
claw claw marks
crash vertical strike
fork fork
frond spreading fronds
surf breaking wave
wing wingspan
wakes ground wake
bell bell
trident trident
spring jet
shelf shelf
cataract waterfall
rib vault
helix double helix
veil veil
fountain fountain
fan fan
shoal shoal
pool pool
knot knot
auger auger
break breakup
rain rain
twister funnel
fissure fissure
geysers geysers
plates breach
islands levitation
field force field
crush recoil
glass hourglass
dunes dunes
tremor vibration
comet comet
stairs staggered ledges
leaves foliage
plume smoke column
bolt lightning
prism prism
dew dew condensation
funnel mist intake
cap storm front
hail hail
orbit satellite orbit
slug projectile strike
ash ash gust
pressure pressure wave
river river current
flare plasma flare
cross weapon clash
edge blade arc
ward spell shield
drill rush
parry parry
axe axe
wedge ice wedge
sabre running cut
counter riposte
steel steel storm`
  const lexicon=Object.fromEntries(glossary.split('\n').map(s=>[s.slice(0,s.indexOf(' ')),s.slice(s.indexOf(' ')+1)]))
  const fast=new Set('spit lance dart burst spray shards cut twin sickle whip split needles claw crash wakes fan shoal auger break tremor comet bolt slug pressure flare cross edge drill parry axe sabre counter steel'.split(' '))
  return scores.trim().split('\n').filter(Boolean).map((line,variant)=>{
    const [short,plan]=line.split('|')
    const [pigment,length,direction,...parts]=plan.split(' ')
    const [element,hex]=swatches[pigment]
    const path=parts.map(part=>{
      const [,shape,onset,angle='0',scale='1']=part.match(/^([a-z]+)(\d+)(?:\/(-?\d+))?(?:\/([.\d]+))?$/)
      return {shape,start:+onset,angle,scale}
    })
    const describe=path.map(p=>lexicon[p.shape]).join(' → ')
    const cues=path.map(({shape,start,angle,scale},i)=>{
      const next=path[i+1]?.start??100
      const end=Math.min(100,next+(fast.has(shape)?23:shape==='dew'||shape==='funnel'?32:43))
      return [shape,start,end,scale,angle].join(':')
    }).join(' ')
    const duration=Math.abs(length)
    return {id:start+variant,cat,kind,short,name:short+' — '+describe,
      colors:hex.split(' ').map(s=>'#'+s),mods:[],size:1,energy:1,duration,loop:+length<0,variant,element,
      scaleTag:duration>4.65?'epic':duration<3.12?'small':'medium',inspiration,cues,tilt:+direction}
  })
}
// Shared with the packs built on this one.
export {cueContacts,hasArrival} from './contacts.js'
