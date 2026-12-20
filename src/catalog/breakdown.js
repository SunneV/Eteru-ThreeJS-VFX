// Hierarchical breakdown of complex effects & packs into inspectable sub-components and grouped family trees.
// Pure catalog-layer module: zero Three.js, packs, or UI imports.
import {searchOf} from '../core/registry.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'
import {layerKinds,numberFields} from '../core/document/state.js'
import {names} from '../i18n/lang.js'
import {variations} from './groups.js'
import {groupKey,taxonomyOf} from './taxonomy.js'

const BLOCK_DEFS=BLOCK_BY_ID

const MOD_BLOCK_HINT={
  sparks:{blockId:'blk-spark-burst',role:'Sparks',desc:'High-velocity radial & directional spark streaks.'},
  smoke:{blockId:'blk-volume-plume',role:'Debris',desc:'Rising lit smoke plume with soft rim illumination.'},
  motes:{blockId:'blk-dust-shaft',role:'Light',desc:'Floating volumetric motes catching ambient shafts.'},
  stars:{blockId:'blk-astral-bloom',role:'Light',desc:'Crisp starlight blossom and diffraction glints.'},
  shards:{blockId:'blk-fracture-debris',role:'Debris',desc:'Tumbling crystal or rocky fracture splinters.'},
  flame:{blockId:'blk-fire-stream',role:'Core',desc:'Volumetric multi-sheet combustion jet ribbons.'},
  bolt:{blockId:'blk-arc-lightning',role:'Arc',desc:'Branching electrical discharge arcs with corona flare.'},
  ripple:{blockId:'blk-ground-wave',role:'Wave',desc:'Expanding segmented concentric shock ring along the floor.'},
  crack:{blockId:'blk-ground-crack',role:'Impact',desc:'Luminous ground fracture fissure filigree.'},
  snow:{blockId:'blk-dust-shaft',role:'Fluid',desc:'Drifting crystalline frost particles in wind turbulence.'},
  rain:{blockId:'blk-ice-ribbons',role:'Fluid',desc:'Slanted fast-falling storm streaks and spray.'},
  leaves:{blockId:'blk-aurora-weave',role:'Trail',desc:'Organic swirling ribbon currents catching the wind.'},
  runes:{blockId:'blk-runic-ring',role:'Seal',desc:'Rotating carved glyph arrays and containment rings.'},
  beam:{blockId:'blk-beam-tube',role:'Beam',desc:'Focused vertical core beam wrapped in energy helices.'}
}

const PACK_STAGES={
  bolide:e=>{
    const count=Math.max(1,Math.min(12,Number(e.cine?.count)||1))
    const rad=Number(e.cine?.radius)||0.95
    const hit=Number(e.cine?.hit)||0.61
    const wave=Number(e.cine?.wave)||0.68
    const launch=Number(e.cine?.launch)||0.22
    const drift=Number(e.cine?.drift)||0
    const yaw=Math.max(-180,Math.min(180,Math.round(drift*8)))
    return [
      {partId:'stage:core',label:'Orbital Descent Core',role:'Core',blockId:'blk-inferno-plume',timing:[0,hit],
        description:'Superheated bolide body carving down along the orbital descent angle.',
        params:{plumeReach:5.2,radius:+(0.7+rad*0.75).toFixed(2),flameSheets:6,smokePuffs:20,yaw,pitch:-42,intensity:1.5}},
      {partId:'stage:trail',label:'Atmospheric Entry Trail',role:'Trail',blockId:'blk-motion-trail',timing:[launch,hit+0.05],
        description:'High-altitude plasma slipstream and wake ribbon tearing through the sky.',
        params:{ribbonCount:Math.min(5,Math.max(2,Math.ceil(count/2))),width:0.38,trailSpan:0.42,spread:0.45,intensity:1.45}},
      {partId:'stage:shards',label:'Fragmentation Shards',role:'Debris',blockId:'blk-fracture-debris',timing:[launch+0.1,0.92],
        description:count>1?'Mid-flight asteroid breakup casting '+count+' diverging stone fragments.':'Ablated rock & crystal splinters ejected along the meteor trajectory.',
        params:{count:Math.min(64,14+count*6),radius:+(1.6+Math.min(2.5,(e.cine?.spread||0)*0.45)).toFixed(2),blastSpeed:4.2,levitate:0.12,shardSize:0.28,spinRate:3.4}},
      {partId:'stage:crater',label:'Impact Crater Burst',role:'Impact',blockId:'blk-crater-burst',timing:[Math.max(0.1,hit-0.04),1.0],
        description:'Ground impact plume erupting dirt, molten magma, and stone blocks.',
        params:{radius:+(2.2+rad*0.9).toFixed(2),blastHeight:3.6,rockCount:Math.min(24,10+count*2),intensity:1.55}},
      {partId:'stage:wave',label:'Shock Front Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[wave-0.04,0.96],
        description:'Supersonic horizontal pressure ring expanding outward from the crater center.',
        params:{maxRadius:5.2,tubeRadius:0.24,tiltX:86,tiltZ:0,intensity:1.55}},
      {partId:'stage:embers',label:'Ember & Ash Spray',role:'Sparks',blockId:'blk-spark-burst',timing:[hit,1.0],
        description:'Ballistic incandescent sparks and molten ash carried by ambient wind.',
        params:{count:Math.min(220,72+count*14),speed:8.2,spread:2.4,gravity:7.8,sparkSize:0.22,intensity:1.65}}
    ]
  },
  judgment:()=>[
    {partId:'stage:seal',label:'Sky Sanctuary Halo',role:'Seal',blockId:'blk-runic-ring',timing:[0.0,0.45],
      description:'Rotating celestial glyph mandala hovering overhead before the strike.',
      params:{radius:2.4,stackCount:4,stackSpacing:0.28,spinSpeed:1.2,tiltX:12,intensity:1.45}},
    {partId:'stage:beam',label:'Orbital Judgment Pillar',role:'Beam',blockId:'blk-beam-tube',timing:[0.22,0.78],
      description:'Colossal vertical beam column descending from the rune seal.',
      params:{length:6.8,radius:0.55,helixCount:3,yaw:0,pitch:-84,coreGlow:1.6,intensity:1.85}},
    {partId:'stage:flash',label:'Zenith Ignition Flash',role:'Light',blockId:'blk-impact-flash',timing:[0.35,0.65],
      description:'Anisotropic star flare peaking at point of judgment impact.',
      params:{size:1.9,rays:10,flashPower:2.1,sparkCount:48,intensity:1.6}},
    {partId:'stage:crater',label:'Excavated Impact Crater',role:'Impact',blockId:'blk-crater-burst',timing:[0.42,1.0],
      description:'Radial ground fracture and debris column blown outward from target zero.',
      params:{radius:2.8,blastHeight:3.8,rockCount:16,intensity:1.5}},
    {partId:'stage:wave',label:'Expanding Shockwave Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.46,0.95],
      description:'Expanding ground blast ring across the arena floor.',
      params:{maxRadius:5.8,tubeRadius:0.22,tiltX:88,intensity:1.5}}
  ],
  siege:e=>[
    {partId:'stage:seals',label:'Launch Array Seals',role:'Seal',blockId:'blk-runic-ring',timing:[0.0,0.38],
      description:'Arsenal summoning circles aligning projectiles before release.',
      params:{radius:1.8,stackCount:3,stackSpacing:0.32,spinSpeed:1.5,tiltX:86,intensity:1.35}},
    {partId:'stage:volley',label:'Homing Salvo Ribbons',role:'Trail',blockId:'blk-homing-ribbons',timing:[0.14,0.72],
      description:'Curving supersonic salvo paths converged onto the defensive perimeter.',
      params:{strandCount:Math.min(12,Math.max(4,Number(e.count)||6)),span:7.2,loopAmp:2.0,width:0.12,sparkCount:140,intensity:1.6}},
    {partId:'stage:shield',label:'Reactive Hex Barrier',role:'Shield',blockId:'blk-hex-barrier',timing:[0.22,0.86],
      description:'Hexagonal defensive dome enduring repeated projectile stress.',
      params:{shape:'dome',radius:1.7,stress:0.75,hexScale:6.5,intensity:1.2}},
    {partId:'stage:shards',label:'Deflection Shards',role:'Debris',blockId:'blk-fracture-debris',timing:[0.45,0.95],
      description:'Splintered energy & shell shards scattered by barrier impact.',
      params:{count:32,radius:2.4,blastSpeed:4.5,shardSize:0.24,spinRate:3.8}},
    {partId:'stage:wave',label:'Counter-Shock Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.58,1.0],
      description:'Counter-impulse pulse radiating across the battlefield.',
      params:{maxRadius:5.0,tubeRadius:0.2,tiltX:88,intensity:1.4}}
  ],
  conflux:()=>[
    {partId:'stage:clash',label:'Dual Beam Struggle Core',role:'Beam',blockId:'blk-beam-clash',timing:[0.08,0.88],
      description:'Opposing elemental beams locked against a turbulent central sphere.',
      params:{span:7.0,beamRadius:0.42,sphereRadius:1.15,clashRatio:0.5,intensity:1.55}},
    {partId:'stage:vortex',label:'Twin Counter Vortex',role:'Vortex',blockId:'blk-twin-vortex',timing:[0.18,0.85],
      description:'Counter-rotating twin cyclones amplifying the elemental collision.',
      params:{separation:3.4,vortexRadius:1.45,vortexDepth:3.2,intensity:1.35}},
    {partId:'stage:arc',label:'Clash Discharge Arcs',role:'Arc',blockId:'blk-arc-lightning',timing:[0.25,0.9],
      description:'Crackling plasma bolts snapping out of the clash perimeter.',
      params:{length:5.2,branches:8,jaggedness:0.75,width:0.24,intensity:1.6}},
    {partId:'stage:wave',label:'Collision Shockwave',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.52,1.0],
      description:'Symmetric radial pressure front separating the casters.',
      params:{maxRadius:5.6,tubeRadius:0.22,tiltX:88,intensity:1.5}}
  ],
  fracture:()=>[
    {partId:'stage:singularity',label:'Dimensional Rift Core',role:'Vortex',blockId:'blk-vortex-singularity',timing:[0.05,0.75],
      description:'Gravity tear folding space inward at the point of fracture.',
      params:{coreRadius:0.72,haloRadius:2.5,wispCount:68,swirlSpeed:2.4,intensity:1.55}},
    {partId:'stage:lens',label:'Gravitational Einstein Rim',role:'Light',blockId:'blk-solar-lensing',timing:[0.12,0.82],
      description:'Doppler-shifted light distortion bending around the rift horizon.',
      params:{coreRadius:0.76,ringRadius:2.6,dopplerBoost:1.5,intensity:1.5}},
    {partId:'stage:shards',label:'Suspended Space Shards',role:'Debris',blockId:'blk-fracture-debris',timing:[0.28,0.96],
      description:'Crystalline reality splinters tumbling along fracture vectors.',
      params:{count:38,radius:2.8,blastSpeed:3.4,levitate:0.65,shardSize:0.26,spinRate:3.2}},
    {partId:'stage:crystals',label:'Space Crystal Veins',role:'Impact',blockId:'blk-crystal-vein',timing:[0.38,0.94],
      description:'Prismatic crystal spires emerging along the spatial tear.',
      params:{radius:2.4,spireCount:12,intensity:1.45}}
  ],
  electric:()=>[
    {partId:'stage:arc',label:'Primary Jagged Bolt',role:'Arc',blockId:'blk-arc-lightning',timing:[0.05,0.8],
      description:'Deterministic high-voltage arc snapping across targets.',
      params:{length:5.6,branches:9,jaggedness:0.8,width:0.24,flickerHz:16,intensity:1.85}},
    {partId:'stage:flare',label:'Plasma Discharge Flash',role:'Light',blockId:'blk-impact-flash',timing:[0.18,0.58],
      description:'Instantaneous ionization star burst & dynamic strobe light.',
      params:{size:1.5,rays:10,flashPower:2.2,sparkCount:42,lightIntensity:7.5}},
    {partId:'stage:sparks',label:'Ionization Sparks',role:'Sparks',blockId:'blk-spark-burst',timing:[0.22,0.9],
      description:'Scattered electrical charge needles rebounding off the ground.',
      params:{count:90,speed:7.5,spread:2.2,sparkSize:0.2,intensity:1.7}},
    {partId:'stage:crack',label:'Electrified Ground Crack',role:'Impact',blockId:'blk-ground-crack',timing:[0.3,1.0],
      description:'Glowing branching scorch fissures around the strike point.',
      params:{radius:2.8,branches:8,crackWidth:0.14,glowHeat:1.6}}
  ],
  aureole:()=>[
    {partId:'stage:vault',label:'Prism Light Vault Dome',role:'Shield',blockId:'blk-hex-barrier',timing:[0.0,0.85],
      description:'Faceted sanctuary barrier shell with crisp Fresnel edge glow.',
      params:{shape:'prism',radius:1.6,stress:0.35,hexScale:5.5,intensity:1.25}},
    {partId:'stage:halo',label:'Rotating Glyph Halo',role:'Seal',blockId:'blk-runic-ring',timing:[0.1,0.9],
      description:'Counter-rotating ceremonial rings enclosing the ward.',
      params:{radius:2.1,stackCount:3,stackSpacing:0.22,spinSpeed:1.0,tiltX:18,intensity:1.35}},
    {partId:'stage:bloom',label:'Astral Sanctuary Bloom',role:'Light',blockId:'blk-astral-bloom',timing:[0.2,0.95],
      description:'Luminous light rays and floating sanctuary particles.',
      params:{radius:1.9,petalCount:6,intensity:1.35}}
  ],
  current:()=>[
    {partId:'stage:serpent',label:'Coiled Water Serpent',role:'Fluid',blockId:'blk-water-serpent',timing:[0.05,0.85],
      description:'Helical rising tidal serpent sculpted from caustic ribbons and spray.',
      params:{radius:2.4,coilHeight:3.2,turns:2.2,dropletCount:96,intensity:1.6}},
    {partId:'stage:aurora',label:'Tidal Slipstream Weave',role:'Trail',blockId:'blk-aurora-weave',timing:[0.15,0.9],
      description:'Iridescent fluid ribbon sheets flowing around the vortex axis.',
      params:{radius:2.0,ribbonCount:5,waveSpeed:2.0,iridescence:0.65,intensity:1.35}},
    {partId:'stage:splash',label:'Crest Foam & Splash',role:'Wave',blockId:'blk-water-splash',timing:[0.35,1.0],
      description:'Crown droplets & surface ripples dispersing at crest peak.',
      params:{radius:2.4,dropletCount:72,intensity:1.45}}
  ],
  kiln:()=>[
    {partId:'stage:plume',label:'Volumetric Inferno Plume',role:'Core',blockId:'blk-inferno-plume',timing:[0.0,0.85],
      description:'Crossed flame sheets wrapped in curling smoke billows.',
      params:{plumeReach:4.6,radius:1.5,flameSheets:6,smokePuffs:24,pitch:45,intensity:1.6}},
    {partId:'stage:stream',label:'Ignition Flame Jet',role:'Beam',blockId:'blk-fire-stream',timing:[0.1,0.75],
      description:'Directed combustion cone feeding heat into the upper plume.',
      params:{length:4.4,coneAngle:24,turbulence:1.4,sheetCount:5,intensity:1.6}},
    {partId:'stage:embers',label:'Buoyant Ember Stream',role:'Sparks',blockId:'blk-ember-stream',timing:[0.2,1.0],
      description:'Swirling rising cinders drifting with ambient wind.',
      params:{count:88,riseSpeed:2.4,radius:1.5,height:3.8,swirl:1.6,intensity:1.6}}
  ],
  atelier:e=>{
    if(e.variant===0)return [
      {partId:'stage:loom',label:'Hyperboloid Seam Corset',role:'Core',blockId:'blk-aether-loom',timing:[0.0,1.0],
        description:'Six luminous needles stitch taut standing-wave threads before cinching shut.',
        params:{stitchCount:8,radius:1.55,harmonics:3,snapAt:0.74,intensity:1.95}},
      {partId:'stage:spindles',label:'Spindle Filigree Seals',role:'Seal',blockId:'blk-runic-ring',timing:[0.04,0.86],
        description:'Dual counter-rotating tailor hoops anchoring the thread tension.',
        params:{radius:1.72,stackCount:2,stackSpacing:2.12,spinSpeed:0.85,glyphDensity:18,intensity:0.82}},
      {partId:'stage:snap',label:'Seam Rupture Sparks',role:'Sparks',blockId:'blk-spark-burst',timing:[0.72,1.0],
        description:'Golden thread splinters bursting outward at the seam snap.',
        params:{count:48,speed:5.8,spread:1.45,sparkSize:0.16,intensity:1.75}}
    ]
    if(e.variant===1)return [
      {partId:'stage:astrolabe',label:'Gimbal Armillary & Time Shards',role:'Core',blockId:'blk-chrono-astrolabe',timing:[0.0,1.0],
        description:'Tri-axial rings freeze prismatic glass mid-burst, then rewind time into the core.',
        params:{radius:1.95,shardCount:64,freezeAt:0.26,rewindAt:0.70,dispersion:1.25,intensity:1.85}},
      {partId:'stage:orbit',label:'Celestial Orbit Helix',role:'Trail',blockId:'blk-orbital-helix',timing:[0.0,0.95],
        description:'Twin counter-rotating starlight helices enveloping the clockwork sphere.',
        params:{radius:1.55,height:2.4,turns:1.4,sparkCount:48,intensity:0.72}},
      {partId:'stage:implosion',label:'Temporal Rewind Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.88,1.0],
        description:'Supersonic refraction torus released when rewound shards collapse.',
        params:{maxRadius:3.1,tubeRadius:0.045,tiltX:78,tiltZ:-14,intensity:1.45}}
    ]
    if(e.variant===2)return [
      {partId:'stage:mycelium',label:'Bioluminescent Hyphae & Spores',role:'Core',blockId:'blk-mycelium-bloom',timing:[0.0,1.0],
        description:'Creeping dendritic root network, breathing chalices, and medusa spores.',
        params:{radius:2.15,capCount:11,sporeCount:44,pulseRate:1.25,intensity:1.75}},
      {partId:'stage:moonbeam',label:'Nocturne Moonbeam Shaft',role:'Light',blockId:'blk-dust-shaft',timing:[0.0,1.0],
        description:'Slanted forest canopy light cone illuminating drifting spores.',
        params:{radius:1.85,height:3.6,slant:16,moteCount:32,intensity:0.68}}
    ]
    return [
      {partId:'stage:crucible',label:'Magnetic Ferrofluid Core',role:'Core',blockId:'blk-ferro-crucible',timing:[0.0,1.0],
        description:'Levitating obsidian liquid-metal sphere bristling with spikes over molten fissures.',
        params:{coreRadius:0.84,spikeGain:0.74,spikeFreq:6.0,eruptAt:0.56,sparkCount:84,intensity:2.05}},
      {partId:'stage:fissures',label:'Molten Anvil Fissures',role:'Impact',blockId:'blk-ground-crack',timing:[0.54,1.0],
        description:'Incandescent slag fractures etched into the floor under bombardment.',
        params:{radius:2.55,branches:7,crackWidth:0.13,glowHeat:1.65}},
      {partId:'stage:blastwave',label:'Forge Pressure Crest',role:'Wave',blockId:'blk-ground-wave',timing:[0.55,0.96],
        description:'Radial heat shockwave sweeping outward across the anvil floor.',
        params:{maxRadius:3.2,bandWidth:0.42,height:0.32,lobes:6,intensity:1.35}}
    ]
  },
  volley:e=>[
    {partId:'stage:seals',label:'Launcher Rune Array',role:'Seal',blockId:'blk-runic-ring',timing:[0.0,0.35],
      description:'Spatial weapon seals conjuring projectile salves.',
      params:{radius:1.6,stackCount:2,stackSpacing:0.25,spinSpeed:1.6,tiltX:86,intensity:1.35}},
    {partId:'stage:ribbons',label:'Projectile Flight Ribbons',role:'Trail',blockId:'blk-homing-ribbons',timing:[0.1,0.78],
      description:Math.max(1,Number(e.count)||4)+' curved flight trajectories streaming sparks.',
      params:{strandCount:Math.min(12,Math.max(2,Number(e.count)||6)),span:7.0,loopAmp:1.5,width:0.11,sparkCount:120,intensity:1.65}},
    {partId:'stage:crater',label:'Salvo Impact Burst',role:'Impact',blockId:'blk-crater-burst',timing:[0.58,1.0],
      description:'Concentrated detonation upon target impact.',
      params:{radius:2.2,blastHeight:3.0,rockCount:12,intensity:1.45}}
  ],
  bastion:()=>[
    {partId:'stage:hex',label:'Hexagonal Barrier Shell',role:'Shield',blockId:'blk-hex-barrier',timing:[0.0,0.85],
      description:'Reactive geodesic barrier responding smoothly to strike ripples.',
      params:{shape:'dome',radius:1.65,stress:0.75,hexScale:6.5,intensity:1.25}},
    {partId:'stage:shards',label:'Fracture Breach Shards',role:'Debris',blockId:'blk-fracture-debris',timing:[0.42,0.95],
      description:'Shattered crystalline shield fragments scattering outward on breach.',
      params:{count:36,radius:2.2,blastSpeed:4.2,shardSize:0.24,spinRate:3.5}},
    {partId:'stage:wave',label:'Deflection Shock Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.45,1.0],
      description:'Repelling impulse wave expanding from the shield center.',
      params:{maxRadius:4.8,tubeRadius:0.2,tiltX:86,intensity:1.4}}
  ],
  blade:()=>[
    {partId:'stage:slash',label:'Swept Weapon Arc',role:'Core',blockId:'blk-ribbon-slash',timing:[0.0,0.65],
      description:'High-speed swept steel trail following weapon tip & hilt anchors.',
      params:{radius:2.2,arcAngle:175,tilt:20,width:0.65,intensity:1.7,sparkCount:48}},
    {partId:'stage:crescent',label:'Flying Crescent Edge',role:'Beam',blockId:'blk-crescent-wave',timing:[0.22,0.85],
      description:'Projected razor crescent flying forward from blade apex.',
      params:{radius:1.8,thickness:0.5,travel:5.8,tilt:18,speed:1.3,intensity:1.65}},
    {partId:'stage:sparks',label:'Steel Clash Sparks',role:'Sparks',blockId:'blk-spark-burst',timing:[0.35,1.0],
      description:'Hot directional spark spray on blade impact.',
      params:{count:84,speed:7.5,spread:2.2,sparkSize:0.2,intensity:1.7}}
  ],
  cataclysm:()=>[
    {partId:'stage:slash',label:'Titanic Cleave Arc',role:'Core',blockId:'blk-ribbon-slash',timing:[0.0,0.55],
      description:'Wide colossus sweep tearing shock ribbons through the air.',
      params:{radius:2.8,arcAngle:210,tilt:12,width:0.8,intensity:1.8,sparkCount:64}},
    {partId:'stage:crack',label:'Shattered Ground Trench',role:'Impact',blockId:'blk-ground-crack',timing:[0.35,0.95],
      description:'Deep glowing magma fissures ripped across the impact line.',
      params:{radius:3.5,branches:10,crackWidth:0.18,glowHeat:1.8}},
    {partId:'stage:wave',label:'Cataclysm Shockwave',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.42,1.0],
      description:'Full-arena shock ring echoing the collision.',
      params:{maxRadius:6.0,tubeRadius:0.24,tiltX:88,intensity:1.6}}
  ],
  rift:()=>[
    {partId:'stage:portal',label:'Carved Portal Aperture',role:'Seal',blockId:'blk-portal-gate',timing:[0.0,0.9],
      description:'Swirling dimensional gateway rimmed in rune sigils.',
      params:{radius:2.0,swirlSpeed:1.5,ringThickness:0.22,aperture:0.88,intensity:1.65}},
    {partId:'stage:singularity',label:'Void Gravity Core',role:'Vortex',blockId:'blk-vortex-singularity',timing:[0.12,0.92],
      description:'Dark gravitational core drawing matter & wisps inward.',
      params:{coreRadius:0.7,haloRadius:2.4,wispCount:64,swirlSpeed:2.2,intensity:1.5}}
  ]
}

const ARCHETYPE_FALLBACK={
  'slash-blade':[
    {partId:'arch:slash',label:'Weapon Slash Arc',role:'Core',blockId:'blk-ribbon-slash',timing:[0,0.7],description:'Primary swept slash ribbon.'},
    {partId:'arch:sparks',label:'Strike Sparks',role:'Sparks',blockId:'blk-spark-burst',timing:[0.3,1],description:'Follow-through impact sparks.'}
  ],
  'beam-ray':[
    {partId:'arch:beam',label:'Focused Energy Beam',role:'Beam',blockId:'blk-beam-tube',timing:[0.1,0.9],description:'Helix-wrapped laser column.'},
    {partId:'arch:flare',label:'Impact & Muzzle Flash',role:'Light',blockId:'blk-impact-flash',timing:[0.15,0.75],description:'Starlight flash at beam endpoints.'}
  ],
  'projectile-volley':[
    {partId:'arch:ribbons',label:'Flight Paths & Volleys',role:'Trail',blockId:'blk-homing-ribbons',timing:[0.05,0.75],description:'Projectile trajectories & glowing wakes.'},
    {partId:'arch:impact',label:'Target Impact Burst',role:'Impact',blockId:'blk-crater-burst',timing:[0.55,1],description:'Detonation crater & shock blast.'}
  ],
  'shield-barrier':[
    {partId:'arch:shield',label:'Protective Field Shell',role:'Shield',blockId:'blk-hex-barrier',timing:[0,0.85],description:'Reactive barrier geometry & Fresnel rim.'},
    {partId:'arch:wave',label:'Deflection Pulse',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.3,1],description:'Repelling perimeter shock ring.'}
  ],
  'rune-seal':[
    {partId:'arch:rings',label:'Runic Ring Stack',role:'Seal',blockId:'blk-runic-ring',timing:[0,0.95],description:'Rotating arcane geometry & script circles.'},
    {partId:'arch:shell',label:'Inscribed Glyph Dome',role:'Light',blockId:'blk-rune-shell',timing:[0.15,0.95],description:'Volumetric containment shell.'}
  ],
  'burst-explosion':[
    {partId:'arch:crater',label:'Detonation Core & Plume',role:'Impact',blockId:'blk-crater-burst',timing:[0,0.85],description:'Primary blast plume & debris column.'},
    {partId:'arch:wave',label:'Shockwave Ring',role:'Wave',blockId:'blk-shockwave-ring',timing:[0.2,0.9],description:'Expanding pressure wave.'},
    {partId:'arch:sparks',label:'Radial Sparks',role:'Sparks',blockId:'blk-spark-burst',timing:[0.1,1],description:'Ejected incandescent particles.'}
  ],
  'shockwave-ground':[
    {partId:'arch:wave',label:'Ground Wave Crest',role:'Wave',blockId:'blk-ground-wave',timing:[0,0.85],description:'Expanding radial terrain wave.'},
    {partId:'arch:crack',label:'Floor Fracture Filigree',role:'Impact',blockId:'blk-ground-crack',timing:[0.15,1],description:'Glowing scorch and rock fissures.'}
  ],
  'vortex-gravity':[
    {partId:'arch:vortex',label:'Singularity Vortex Core',role:'Vortex',blockId:'blk-vortex-singularity',timing:[0,0.95],description:'Rotating gravity horizon & inflow wisps.'},
    {partId:'arch:helix',label:'Orbital Helix Streams',role:'Trail',blockId:'blk-orbital-helix',timing:[0.1,0.95],description:'Spiraling captured orbital particles.'}
  ],
  'lightning-arc':[
    {partId:'arch:bolts',label:'Jagged Arc Discharge',role:'Arc',blockId:'blk-arc-lightning',timing:[0,0.85],description:'Branching high-voltage lightning bolts.'},
    {partId:'arch:flash',label:'Strobe Corona Flash',role:'Light',blockId:'blk-impact-flash',timing:[0.1,0.7],description:'Point flash illumination & sparks.'}
  ],
  'fire-plume':[
    {partId:'arch:fire',label:'Volumetric Flame Plume',role:'Core',blockId:'blk-inferno-plume',timing:[0,0.88],description:'Combustion sheets & billowing smoke.'},
    {partId:'arch:embers',label:'Rising Ember Drift',role:'Sparks',blockId:'blk-ember-stream',timing:[0.1,1],description:'Buoyant swirling cinders.'}
  ],
  'water-fluid':[
    {partId:'arch:serpent',label:'Fluid Surge & Caustics',role:'Fluid',blockId:'blk-water-serpent',timing:[0,0.88],description:'Flowing water ribbons & foam highlight.'},
    {partId:'arch:splash',label:'Droplet Spray',role:'Wave',blockId:'blk-water-splash',timing:[0.25,1],description:'Orbiting droplets & concentric surface ripples.'}
  ],
  'debris-fracture':[
    {partId:'arch:debris',label:'Fracture Shards',role:'Debris',blockId:'blk-fracture-debris',timing:[0,0.95],description:'Tumbling geometric rock & crystal fragments.'},
    {partId:'arch:spires',label:'Crystal Spires',role:'Impact',blockId:'blk-crystal-vein',timing:[0.1,0.9],description:'Faceted refractive crystal growth.'}
  ],
  'aura-trail':[
    {partId:'arch:halo',label:'Aura Halo & Wisps',role:'Light',blockId:'blk-aura-halo',timing:[0,0.95],description:'Suspended energy veil & rising wisps.'},
    {partId:'arch:trail',label:'Slipstream Motion Ribbon',role:'Trail',blockId:'blk-motion-trail',timing:[0.1,0.95],description:'Continuous multi-ribbon wake.'}
  ],
  'weather-sky':[
    {partId:'arch:shaft',label:'Atmospheric Dust & Shafts',role:'Light',blockId:'blk-dust-shaft',timing:[0,1],description:'Lit volumetric beams & drifting motes.'},
    {partId:'arch:aurora',label:'Sky Current Ribbons',role:'Trail',blockId:'blk-aurora-weave',timing:[0.1,1],description:'Iridescent atmospheric currents.'}
  ]
}

const breakdownCache=new WeakMap()

export function breakdownOf(e){
  if(breakdownCache.has(e))return breakdownCache.get(e)
  const [title,desc]=names(e)
  const t=taxonomyOf(e)
  const vars=variations(e)
  const components=[]

  // 1. If the preset carries stacked modifier layers (composition), surface Base + every Mod soloable!
  if(e.mods?.length){
    components.push({
      partId:'base',
      label:'Base · '+title.split(' · ')[0],
      role:'Base',
      blockId:null,
      timing:[0,1],
      description:'Core renderer ('+e.kind+') isolated without secondary modifier layers.',
      params:{kind:e.kind,duration:e.duration,element:t.element},
      previewMode:'base'
    })
    for(const mod of e.mods){
      const label=(layerKinds[mod]?.[0])||mod
      const hint=MOD_BLOCK_HINT[mod]||{blockId:null,role:'Layer',desc:'Secondary particle/shader layer composited over Base.'}
      components.push({
        partId:'mod:'+mod,
        label:'Layer · '+label,
        role:hint.role,
        blockId:hint.blockId,
        timing:[0,1],
        description:hint.desc,
        params:{layer:mod,weight:1.0,duration:e.duration},
        previewMode:'mod',
        modKey:mod
      })
    }
  }

  // 2. Append Pack-specific stage anatomy OR Archetype sub-components so ANY complex effect can be inspected piece-by-piece
  const packBuilder=searchOf(e).stages??PACK_STAGES[e.kind]
  const stageList=packBuilder?packBuilder(e):(ARCHETYPE_FALLBACK[t.archetype]||ARCHETYPE_FALLBACK['burst-explosion'])
  for(const stage of stageList){
    // Avoid duplicate mod entries if a single block already represents it directly unless distinct
    components.push({
      partId:stage.partId,
      label:stage.label,
      role:stage.role,
      blockId:stage.blockId,
      timing:stage.timing||[0,1],
      description:stage.description,
      params:stage.params||{},
      previewMode:'block'
    })
  }

  const out={
    id:e.id,
    title,
    desc,
    kind:e.kind,
    collection:t.collection,
    archetype:t.archetype,
    duration:e.duration,
    colors:e.colors,
    isComplex:Boolean(e.mods?.length||packBuilder||vars.length>1),
    components,
    variants:vars
  }
  breakdownCache.set(e,out)
  return out
}

function sanitizeBlockParams(blockId,override={}){
  const def=BLOCK_DEFS[blockId]
  if(!def)return {}
  const out={}
  for(const [k,spec] of Object.entries(def.params)){
    let val=Object.hasOwn(override,k)?override[k]:spec.default
    if(spec.type==='number'||spec.type==='integer'){
      val=Number(val)
      if(!Number.isFinite(val))val=spec.default
      if(spec.minimum!=null)val=Math.max(spec.minimum,val)
      if(spec.maximum!=null)val=Math.min(spec.maximum,val)
      const nf=numberFields[k]
      if(nf){
        val=Math.max(nf[1],Math.min(nf[2],val))
      }
      if(spec.type==='integer')val=Math.round(val)
    }else if(spec.type==='boolean'){
      val=Boolean(val)
    }else if(spec.type==='string'){
      val=String(val??spec.default??'')
      if(spec.enum&&!spec.enum.includes(val))val=spec.default
    }
    out[k]=val
  }
  return out
}

export function buildSoloPartDocument(e,partId){
  const bd=breakdownOf(e)
  const part=bd.components.find(c=>c.partId===partId)??bd.components[0]
  if(!part)return null
  if(part.previewMode==='base'){
    return {mode:'preset-layer',id:e.id,main:true,mods:[],label:part.label,part}
  }
  if(part.previewMode==='mod'){
    return {mode:'preset-layer',id:e.id,main:false,mods:[part.modKey],label:part.label,part}
  }
  const blockDef=BLOCK_DEFS[part.blockId]
  if(!blockDef)return {mode:'preset-layer',id:e.id,main:true,mods:[],label:part.label,part}
  const span=Math.max(1.2,Math.min(8.0,+((e.duration||3.0)*Math.max(0.25,(part.timing[1]-part.timing[0]))).toFixed(2)))
  const doc={
    format:'eteru-vfx/1',
    level:'effect',
    name:part.label+' · '+bd.title.split(' · ')[0],
    description:part.description+' (Extracted solo component from #'+e.id+')',
    palette:[...(e.colors||['#1c2438','#ff9d3b','#fff2c6'])],
    duration:span,
    loop:blockDef.playback==='loop',
    seed:e.id,
    render:{
      kind:part.blockId,
      params:sanitizeBlockParams(part.blockId,part.params)
    }
  }
  return {mode:'block',id:e.id,label:part.label,doc,part}
}

const BOLIDE_SCHOOLS=['Asteroid Fire','Polar Comet','Orbital Braid','Void Singularity','Shrapnel Rain','Satellite Swarm','Ion Plasma','Solar Spire']

function familyGroupingKey(e,singleKind){
  // When browsing within a multi-variant release pack (e.g. Meteors = 40 bolide presets across 8 schools),
  // collapse identical-anatomy school variants under their archetype cluster so 40 duplicates become 8 clean nodes!
  if(singleKind==='bolide'&&Number.isInteger(e.variant)){
    return 'bolide-school:'+Math.floor(e.variant/5)
  }
  if(singleKind){
    const title=names(e)[0]
    const head=title.split(/[·—–]/)[0].replace(/\s×\d+$/,'').trim()
    const g=groupKey(e)
    return g!==e.id?('grp:'+e.kind+':'+g):('sub:'+e.kind+':'+(e.influence||e.element||head))
  }
  // When browsing across multiple packs (All / New / Combined / Collections), collapse huge multi-school packs cleanly!
  const packBuilder=searchOf(e).stages??PACK_STAGES[e.kind]
  if(packBuilder)return 'pack:'+e.kind
  return 'grp:'+e.kind+':'+groupKey(e)
}

function familyTitle(e,repList,singleKind,key){
  if(key.startsWith('bolide-school:')){
    const idx=Number(key.split(':')[1])
    return 'Meteors · '+(BOLIDE_SCHOOLS[idx]||e.element||'School')
  }
  if(key.startsWith('pack:')){
    const bd=breakdownOf(e)
    return bd.collection==='Originals'?names(e)[0].split(' · ')[0]:bd.collection
  }
  const [title]=names(e)
  return repList.length>1?title.split(' · ')[0].replace(/ ×\d+$/,''):title
}

export function buildLibraryGraph(matching){
  if(!matching.length)return {families:[],singleKind:null,systemRoot:null}
  const firstKind=matching[0].kind
  const singleKind=matching.every(e=>e.kind===firstKind)?firstKind:null

  const buckets=new Map()
  for(const e of matching){
    const key=familyGroupingKey(e,singleKind)
    if(!buckets.has(key))buckets.set(key,{key,items:[]})
    buckets.get(key).items.push(e)
  }

  const families=[]
  for(const {key,items} of buckets.values()){
    // Expand full sibling variants stored inside items' variation clusters (deduped by id)
    const allVars=[]
    const seenIds=new Set()
    for(const item of items){
      const cluster=key.startsWith('bolide-school:')||key.startsWith('sub:')||key.startsWith('pack:')?[item]:variations(item)
      for(const v of cluster){
        if(!seenIds.has(v.id)){seenIds.add(v.id);allVars.push(v)}
      }
      if(!seenIds.has(item.id)){seenIds.add(item.id);allVars.push(item)}
    }
    const rep=allVars[0]
    const bd=breakdownOf(rep)
    families.push({
      key,
      title:familyTitle(rep,allVars,singleKind,key),
      subtitle:key.startsWith('pack:')?('Unified '+bd.kind+' architecture · '+allVars.length+' presets'):(bd.desc),
      rep,
      breakdown:bd,
      variants:allVars,
      componentCount:bd.components.length
    })
  }

  let systemRoot=null
  if(singleKind&&(searchOf(matching[0]).stages||PACK_STAGES[singleKind])){
    const lead=matching[0]
    const bd=breakdownOf(lead)
    systemRoot={
      kind:singleKind,
      title:bd.collection==='Originals'?(names(lead)[0]):bd.collection,
      summary:matching.length+' presets · '+families.length+' archetypes sharing '+bd.components.length+' modular sub-effects',
      rep:lead,
      components:bd.components
    }
  }
  return {families,singleKind,systemRoot}
}
