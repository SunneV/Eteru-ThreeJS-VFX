import {stdBudgets,num,int,bool,str,en,medium,contactPlane,freezeBlock} from './parameters.js'
import {mistControls} from '../../combat/mistSettings.js'
import {angelRecipe,angelTimeline} from '../angelPlan.js'

const strike=angelTimeline(angelRecipe())

export const signatureBlocks=[
  // --- ANIME DUEL SIGNATURE BLOCKS (4) ---
  {
    id:'blk-homing-ribbons',
    name:'Homing Ribbons',
    description:'Weaving 3D homing energy ribbons with blazing heads, golden wakes, and cascading bouncing spark showers.',
    type:'projectile',role:'attack',archetype:'aura-trail',element:'Light',scale:'epic',playback:'once',duration:2.4,
    params:{
      medium:medium('intercept'),
      from:str('','Source','Caster socket that guides the stream.'),
      to:str('','Target','Socket where all projectiles converge.'),
      strandCount:int(6,2,14,'Strand Count','Number of sinuous 3D ribbon strands.'),
      span:num(8.5,2.0,18.0,'Span','Forward travel span in metres.'),
      loopAmp:num(2.2,0.4,5.0,'Loop Amplitude','Lateral and vertical weave loop amplitude.'),
      width:num(0.14,0.04,0.5,'Ribbon Width','Ribbon cross-section half-width in metres.'),
      sparkCount:int(96,16,220,'Spark Count','Cascading golden and icy-blue spark streaks.'),
      yaw:num(0,-180,180,'Yaw','Horizontal flight orientation in degrees.'),
      intensity:num(2.0,0.3,4.5,'Intensity','Head and trail emissive brightness.')
    },
    anchors:{origin:[0,1.35,-3.8],muzzle:[0,1.35,-3.8],target:[0,1.35,4.7],impact:[0,1.35,4.7]},
    events:[{at:0.25,type:'phase:Launch',power:0.75,span:0.25},{at:0.88,type:'impact',power:0.95,span:0.25}],
    actions:['start','stop','fade','launch'],
    budgets:stdBudgets(4,5200,112)
  },
  {
    id:'blk-inferno-plume',
    name:'Inferno Plume',
    description:'Multi-layered roaring crimson and amber combustion cone with white-gold furnace core and ember-lit soot plumes.',
    type:'fire',role:'attack',archetype:'fire-plume',element:'Fire',scale:'epic',playback:'once',duration:2.2,
    params:{
      from:str('','From Anchor','Optional emitter socket.'),
      to:str('','To Anchor','Optional destination at the end of the plume.'),
      breath:bool(false,'Furnace Breath','Use a turbulent volume and carry emitter motion into the flame.'),
      quenchSource:str('','Water source','Water coil origin. Use the moving crest instead of a fixed quench time.'),
      plumeReach:num(6.5,1.5,35.0,'Plume Reach','Forward fire cone reach in metres.'),
      quenchAt:num(1,0,1,'Quench at','Normalized arrival of the opposing element. Set to 1 for a free flame.'),
      quenchColor:str('#49eddd','Coolant color','Surface tint on the cold side of the reaction.'),
      radius:num(2.2,0.5,5.0,'Cone Radius','Outer fire plume expansion radius.'),
      flameSheets:int(7,3,12,'Flame Sheets','Twisted animated combustion ribbon shells.'),
      smokePuffs:int(28,8,64,'Smoke Puffs','Billowing dark soot smoke puffs.'),
      yaw:num(0,-180,180,'Yaw','Horizontal aim angle in degrees.'),
      pitch:num(-28,-85,85,'Pitch','Vertical plume elevation angle in degrees.'),
      intensity:num(2.1,0.3,4.5,'Intensity','Furnace core and flame brightness.')
    },
    anchors:{origin:[0,1.6,0],muzzle:[0,1.6,0],impact:[0,0.2,4.5]},
    events:[{at:0.22,type:'blast',power:0.9,span:0.45}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(5,4400,64)
  },
  {
    id:'blk-water-serpent',
    name:'Water Serpent',
    description:'Towering coiled turquoise-emerald tidal serpent wave erupting from a caustic floor ring with white crest foam.',
    type:'water-flow',role:'defense',archetype:'water-fluid',element:'Water',scale:'epic',playback:'once',duration:2.2,
    params:{
      medium:medium('breaker'),
      radius:num(2.4,0.8,5.5,'Radius','Base tidal coil radius in metres.'),
      coilHeight:num(3.2,0.8,6.0,'Coil Height','Vertical serpent surge height in metres.'),
      turns:num(2.2,0.8,4.5,'Coil Turns','Number of helical serpent coils.'),
      dropletCount:int(84,16,180,'Droplet Count','Swirling spray water droplets.'),
      yaw:num(0,-180,180,'Yaw','Horizontal orientation in degrees.'),
      intensity:num(1.75,0.3,4.0,'Intensity','Caustic and crest foam luminance.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0],crown:[0,3.2,0]},
    events:[{at:0.25,type:'splash',power:0.9,span:0.45}],
    actions:['start','stop','fade','splash'],
    budgets:stdBudgets(4,4800,120)
  },
  {
    id:'blk-twin-vortex',
    name:'Twin Vortex',
    description:'Counter-rotating twin elemental cyclone funnels sculpted from spiraling hurricane shells and flying debris wisps.',
    type:'wind',role:'attack',archetype:'vortex-gravity',element:'Arcane',scale:'epic',playback:'once',duration:2.0,
    params:{
      medium:medium('gates'),
      separation:num(3.6,1.0,8.0,'Separation','Lateral spacing between left and right cyclones.'),
      vortexRadius:num(1.85,0.5,4.0,'Vortex Radius','Upper cyclone funnel radius in metres.'),
      vortexDepth:num(3.4,1.0,8.0,'Vortex Depth','Vertical cyclone funnel height in metres.'),
      yaw:num(0,-180,180,'Yaw','Horizontal orientation in degrees.'),
      leftColor:str('#3888ff','Left Cyclone Color','Hex color for the left cyclone.'),
      rightColor:str('#36f0b0','Right Cyclone Color','Hex color for the right cyclone.'),
      intensity:num(1.9,0.3,4.0,'Intensity','Cyclone ribbon and wisp radiance.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0]},
    events:[{at:0.2,type:'wave',power:0.85,span:0.55}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(6,4600,96)
  },

  // Cinematic finales and targeted barrage
  {
    id:'blk-cloud-parting-blast',
    name:'Cloud-Parting Blast',
    description:'Colossal incandescent nuclear sun-dome and Mach shock ring that physically parts twilight sky clouds open into a giant clear window.',
    type:'explosion',role:'attack',archetype:'burst-explosion',element:'Light',scale:'epic',playback:'once',duration:6.5,
    params:{
      domeRadius:num(18.0,3.0,55.0,'Dome Radius','Peak nuclear hemisphere blast radius in metres.'),
      cloudRadius:num(56.0,10.0,110.0,'Cloud Radius','Overhead twilight cloud canopy radius in metres.'),
      cloudAltitude:num(16.0,2.0,50.0,'Cloud Altitude','Height of the swirling cloud sea layer in metres.'),
      partRadius:num(32.0,5.0,80.0,'Part Radius','Radius of the circular sky opening carved through clouds.'),
      peakAt:num(0.38,0.1,0.75,'Peak At','Normalized time of peak dome brightness and whiteout.'),
      whiteoutPeak:num(0.72,0,1.0,'Whiteout Peak','Peak post-processing whiteout emitted at ignition climax.'),
      intensity:num(2.2,0.3,5.0,'Intensity','Dome, corona, and shockwave luminance.')
    },
    anchors:{origin:[0,0,0],sky:[0,16,0],impact:[0,4,0]},
    events:[{at:0.22,type:'blast',power:1.0,span:0.45},{at:0.58,type:'wave',power:0.9,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(5,12100,1)
  },
  {
    id:'blk-butterfly-flower',
    name:'Butterfly & Flower',
    description:'A white butterfly with a shimmer on its wings lands on a wet violet flower in low sun and shakes the pollen out of it.',
    type:'growth',role:'ambient',archetype:'aura-trail',element:'Nature',scale:'small',playback:'once',duration:6.0,
    params:{
      flowerScale:num(1.0,0.2,4.0,'Flower Scale','Scale of the violet wildflower.'),
      butterflyScale:num(1.0,0.2,4.0,'Butterfly Scale','Scale of the translucent white butterfly.'),
      approachHeight:num(1.6,0.3,5.0,'Approach Height','Starting altitude of the butterfly glide path.'),
      approachSpread:num(2.2,0.3,6.0,'Approach Spread','Horizontal S-curve approach span.'),
      landAt:num(0.58,0.2,0.9,'Landing Phase','Normalized time when butterfly alights on the blossom.'),
      flapHz:num(9.5,2.0,24.0,'Flap Rate Hz','Wing flap frequency during flight.'),
      intensity:num(1.45,0.3,4.0,'Intensity','Petal sheen and translucent wing glow.')
    },
    anchors:{origin:[0,0,0],flower:[0,0.38,0]},
    events:[{at:0.58,type:'phase:Alight',power:0.4,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(34,18000,140)
  },
  {
    id:'blk-zoltraak-barrage',
    name:'Prism Barrage',
    description:'Staggered bolts travel from a casting socket to a flat target, throwing directional sparks on contact.',
    type:'volley',role:'attack',archetype:'projectile-volley',element:'Light',scale:'medium',playback:'once',duration:2.5,
    params:{
      ...contactPlane,
      from:str('','From Anchor','Emitter sampled separately at each launch.'),
      to:str('','To Anchor','Target plane centre sampled at each contact.'),
      count:{...contactPlane.count,default:7},
      radius:num(0.055,0.01,0.4,'Bolt Radius','Bright filament radius in metres.'),
      trailLength:num(4.5,0.1,18,'Trail Length','Maximum illuminated tail length in metres.'),
      groundFurrow:bool(false,'Ground Furrow','Tear up the ground beneath the lead projectile.'),
      shieldSplash:bool(true,'Shield Splash','Spray reflected sparks from each impact.'),
      intensity:num(1,0.1,4,'Intensity','Emission multiplier for bolts and sparks.')
    },
    anchors:{origin:[0,0,0],muzzle:[0,1.2,4],impact:[0,1.2,-4]},
    events:[{at:0.35,type:'impact',power:0.9,span:0.23}],
    actions:['start','stop','fade','fire'],
    budgets:stdBudgets(4,3200,690)
  },

  // Atelier Arcana
  {
    id:'blk-aether-loom',
    name:'Golden Loom',
    description:'Luminous needles stitch a hyperboloid corset of taut threads that vibrate in standing-wave harmonics before cinching shut.',
    type:'seal',role:'attack',archetype:'rune-seal',element:'Light',scale:'epic',playback:'once',duration:3.2,
    params:{
      from:str('','From Anchor','Optional caster socket anchoring the loom spindle.'),
      to:str('','To Anchor','Optional target socket bound inside the stitched corset.'),
      stitchCount:int(6,3,12,'Stitch Strands','Number of needle-drawn threads weaving the corset.'),
      radius:num(1.55,0.4,4.5,'Corset Radius','Radial cage span around the bound target in metres.'),
      harmonics:num(3.0,1.0,7.0,'String Harmonics','Standing-wave harmonic nodes vibrating along each taut thread.'),
      snapAt:num(0.74,0.45,0.92,'Seam Snap','Normalized timestamp when taut threads cinch inward and rupture.'),
      intensity:num(1.85,0.3,4.5,'Intensity','Luminous thread, needle and snap rosette radiance.')
    },
    anchors:{origin:[0,1.25,0],muzzle:[0,1.4,-2.6],target:[0,1.3,2.2],impact:[0,1.3,2.2]},
    events:[{at:0.36,type:'contact',power:0.65,span:0.34},{at:0.74,type:'cut',power:1.0,span:0.22}],
    actions:['start','stop','fade','cut'],
    budgets:stdBudgets(8,4600,72)
  },
  {
    id:'blk-chrono-astrolabe',
    name:'Chronoshatter Astrolabe',
    description:'Tri-axial gimbal armillary rings erupt prismatic time-shards, lock them motionless in mid-air stasis, and rewind them into the core.',
    type:'rift',role:'support',archetype:'vortex-gravity',element:'Arcane',scale:'epic',playback:'once',duration:4.4,
    params:{
      radius:num(1.95,0.6,5.0,'Astrolabe Radius','Outer armillary ring radius in metres.'),
      shardCount:int(56,16,140,'Time Shards','Suspended prismatic glass shards frozen mid-burst.'),
      freezeAt:num(0.26,0.12,0.45,'Freeze Onset','Normalized timestamp when escaping shards lock into temporal stasis.'),
      rewindAt:num(0.70,0.50,0.88,'Rewind Onset','Normalized timestamp when time reverses back into the singularity.'),
      dispersion:num(1.15,0.0,2.5,'Prism Dispersion','Spectral chromatic rim split across glass facets and stasis dome.'),
      intensity:num(1.8,0.3,4.5,'Intensity','Celestial brass, sapphire ticks and core luminance.')
    },
    anchors:{origin:[0,1.4,0],core:[0,1.4,0]},
    events:[{at:0.26,type:'wave',power:0.75,span:0.42},{at:0.92,type:'blast',power:0.95,span:0.18}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(7,5200,140)
  },
  {
    id:'blk-mycelium-bloom',
    name:'Mycelial Nocturne Bloom',
    description:'Branching bioluminescent hyphae creep across the earth, sprouting translucent chalices that exhale drifting medusa spores.',
    type:'growth',role:'ambient',archetype:'ground-decal',element:'Nature',scale:'medium',playback:'loop',duration:6.4,
    params:{
      radius:num(2.1,0.4,5.5,'Mycelium Span','Radial reach of glowing root hyphae across the ground in metres.'),
      capCount:int(9,3,20,'Biolum Chalices','Number of translucent chalice fruiting bodies sprouting along root nodes.'),
      sporeCount:int(36,8,96,'Medusa Spores','Floating jellyfish-like bioluminescent spores drifting upward.'),
      pulseRate:num(1.25,0.3,3.5,'Breath Tempo','Bioluminescent heartbeat wave frequency across hyphae and chalices.'),
      clearCenter:num(0.0,0.0,1.5,'Inner Clearing','Clear central radius so hero props or flowers stand unobstructed.'),
      intensity:num(1.65,0.3,4.0,'Intensity','Turquoise-emerald and warm nectar bioluminescence.')
    },
    anchors:{origin:[0,0,0],canopy:[0,1.35,0]},
    events:[{at:0.45,type:'wave',power:0.45,span:0.45}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(6,4800,116)
  },
  {
    id:'blk-ferro-crucible',
    name:'Ferrofluid Crucible',
    description:'A levitating obsidian liquid-metal sphere bristles with magnetic spikes over molten valleys before hurling slag and ricocheting forge sparks.',
    type:'explosion',role:'attack',archetype:'burst-explosion',element:'Fire',scale:'epic',playback:'once',duration:3.6,
    params:{
      coreRadius:num(0.82,0.25,2.5,'Crucible Radius','Base radius of the levitating liquid-metal core in metres.'),
      spikeGain:num(0.72,0.15,1.6,'Magnetic Spikes','Amplitude of Rosensweig ferrofluid spikes pulled along field lines.'),
      spikeFreq:num(6.0,3.0,12.0,'Harmonic Lobes','Spatial frequency of magnetic spike tessellation across the sphere.'),
      eruptAt:num(0.56,0.25,0.82,'Slag Eruption','Normalized timestamp when hardened iron spikes detach and bombard the ground.'),
      sparkCount:int(72,16,180,'Forge Sparks','Ballistic anvil sparks ricocheting across the floor.'),
      intensity:num(2.0,0.4,5.0,'Intensity','Incandescent valley magma and forge-spark brightness.')
    },
    anchors:{origin:[0,1.45,0],impact:[0,0.05,0]},
    events:[{at:0.56,type:'blast',power:1.1,span:0.32}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(6,6200,204)
  },
  {
    id:'blk-angelic-strike',
    name:'Angelic Strike',
    description:'A winged warrior rises over a target, dives and lands a radiant sword strike.',
    type:'slash',role:'attack',archetype:'slash-blade',element:'Light',scale:'epic',playback:'once',duration:strike.duration,
    params:{
      power:en('ultimate',['quick','normal','heavy','ultimate'],'Power','Choose the combat choreography and impact strength.'),
      wingMotion:en('falcon',['falcon','flutter','butterfly'],'Wing Motion','Choose a falcon dive, repeated wing beats or butterfly motion.'),
      wingSpan:num(1,.65,1.35,'Wingspan','Scale the feathered wings around the shoulder sockets.'),
      wingPitch:int(29,0,60,'Forward tilt °','Rotate the wing bases forward in flight.'),
      wings:bool(true,'Wings','Show the animated wings.'),
      halos:bool(true,'Target halos','Build four rotating rings above the impact point.'),
      mist:bool(true,'Reactive mist','Use the Combat ground mist simulation.'),
      ...Object.fromEntries(Object.entries(mistControls).map(([key,{min,max,label}])=>
        [key,int(100,min,max,'Mist · '+label,'Combat mist setting in percent.')])),
      impactFx:bool(true,'Impact FX','Show the landing flash, shock and debris.'),
      hostVisible:bool(true,'Show hero','Display the attacking warrior.'),
      bodyScale:num(1,.75,1.25,'Body Scale','Scale the combatants about their feet.'),
      sceneScale:num(1,.25,2.5,'Scene Scale','Scale the entire duel and its camera together.')
    },
    anchors:{origin:[0,0,0]},
    events:[{at:strike.beats.find(b=>b.id==='impact').at,type:'impact',power:1,span:.16}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(240,110000,3000)
  }
].map(freezeBlock)
