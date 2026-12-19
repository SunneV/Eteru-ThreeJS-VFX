import {mistControls} from '../combat/mistSettings.js'
import {angelRecipe,angelTimeline} from './angelPlan.js'
const strike=angelTimeline(angelRecipe())
// Lightweight metadata catalog for native VFX blocks.
// Pure JS data only: zero Three.js, shader, or geometry imports so catalog,
// schema, validation, and UI can inspect blocks without loading runtimes.

const stdBudgets=(draws0=3,verts0=4000,inst0=64)=>Object.freeze({
  lod0:{draws:draws0,verts:verts0,instances:inst0},
  lod1:{draws:draws0,verts:Math.round(verts0*0.65),instances:Math.round(inst0*0.7)},
  lod2:{draws:Math.max(1,draws0-1),verts:Math.round(verts0*0.35),instances:Math.round(inst0*0.4)},
  lod3:{draws:1,verts:Math.round(verts0*0.18),instances:Math.round(inst0*0.2)}
})

const num=(def,min,max,label,description)=>({type:'number',default:def,minimum:min,maximum:max,label,description})
const int=(def,min,max,label,description)=>({type:'integer',default:def,minimum:min,maximum:max,label,description})
const bool=(def,label,description)=>({type:'boolean',default:def,label,description})
const str=(def,label,description)=>({type:'string',default:def,label,description})
const en=(def,values,label,description)=>({type:'string',default:def,enum:values,label,description})

const contactPlane={
  yaw:num(0,-180,180,'Yaw','Horizontal angle of the shield normal in degrees.'),
  pitch:num(0,-90,90,'Pitch','Elevation of the shield normal in degrees.'),
  count:int(1,1,16,'Hits','Number of contacts in the volley.'),
  spread:num(0.55,0,3,'Spread','Maximum distance from the centre of the target plane in metres.'),
  impactAt:num(0.35,0.01,0.98,'First Contact','First contact on the local 0–1 timeline.'),
  lastImpactAt:num(0.58,0.01,0.99,'Last Contact','Final contact on the local 0–1 timeline.')
}

const RAW_BLOCKS=[
  // --- COMBAT (4) ---
  {
    id:'blk-ribbon-slash',
    name:'Ribbon Slash',
    description:'Swept 3D weapon blade ribbon hugging live weapon anchors with fiery gradient and trailing sparks.',
    type:'slash',role:'attack',archetype:'slash-blade',element:'Fire',scale:'medium',playback:'once',duration:1.1,
    params:{
      from:str('','From Anchor','Base anchor ref (e.g. hero.weapon_base) sampled over trailSpan.'),
      to:str('','To Anchor','Tip anchor ref (e.g. hero.weapon_tip) sampled over trailSpan.'),
      trailSpan:num(0.24,0.04,0.6,'Trail Span','Seconds of motion history swept into the ribbon.'),
      radius:num(2.1,0.5,6.0,'Radius','Fallback swing arc radius when anchors are absent.'),
      arcAngle:num(165,30,330,'Arc Angle','Sweep angle in degrees for standalone swing.'),
      tilt:num(18,-90,90,'Tilt','Blade plane tilt angle in degrees.'),
      width:num(0.62,0.1,2.0,'Blade Width','Ribbon blade width in metres.'),
      intensity:num(1.6,0.2,4.0,'Intensity','Emissive glow multiplier.'),
      sparkCount:int(32,0,120,'Spark Count','Trailing spark embers along the cut.')
    },
    anchors:{origin:[0,1.2,0],muzzle:[0,1.2,0],impact:[1.5,1.2,0.5]},
    events:[{at:0.45,type:'cut',power:0.85,span:0.22}],
    actions:['start','stop','fade','cut'],
    budgets:stdBudgets(2,3200,48)
  },
  {
    id:'blk-crescent-wave',
    name:'Crescent Wave',
    description:'Supersonic flying crescent energy blade with razor rim and ember wake.',
    type:'slash',role:'attack',archetype:'slash-blade',element:'Arcane',scale:'medium',playback:'once',duration:1.4,
    params:{
      from:str('','From Anchor','World socket sampled at release.'),
      to:str('','To Anchor','Intercept the target socket at the impact beat.'),
      radius:num(1.6,0.4,5.0,'Radius','Crescent span radius in metres.'),
      thickness:num(0.48,0.1,1.5,'Thickness','Chord depth of the crescent blade.'),
      travel:num(5.5,0,16.0,'Travel Distance','Forward flight distance in metres.'),
      tilt:num(22,-90,90,'Tilt','Roll angle of the crescent blade in degrees.'),
      speed:num(1.2,0.2,4.0,'Speed','Flight speed multiplier.'),
      intensity:num(1.7,0.2,4.0,'Intensity','Emissive brightness multiplier.')
    },
    anchors:{origin:[0,1.2,-2.0],target:[0,1.2,3.5],impact:[0,1.2,3.5]},
    events:[{at:0.35,type:'cut',power:0.8,span:0.2},{at:0.82,type:'impact',power:0.7,span:0.25}],
    actions:['start','stop','fade','launch'],
    budgets:stdBudgets(3,2800,40)
  },
  {
    id:'blk-motion-trail',
    name:'Motion Trail',
    description:'Multi-ribbon dash and body trail sampling live anchor paths or procedural slipstream.',
    type:'trail',role:'movement',archetype:'aura-trail',element:'Air',scale:'medium',playback:'loop',duration:2.0,
    params:{
      from:str('','From Anchor','Primary anchor ref sampled via ctx.anchors.sample.'),
      to:str('','To Anchor','Secondary anchor ref for ribbon width.'),
      aura:bool(false,'Flight aura','Sweep a tapered plasma shell along the primary socket instead of spanning two points.'),
      trailSpan:num(0.35,0.08,0.8,'Trail Span','History duration in seconds.'),
      ribbonCount:int(3,1,5,'Ribbon Count','Number of layered slipstream ribbons.'),
      width:num(0.38,0.05,1.5,'Ribbon Width','Cross-section width in metres.'),
      spread:num(0.35,0,1.5,'Spread','Radial offset between secondary ribbons.'),
      intensity:num(1.3,0.2,3.0,'Intensity','Trail luminance multiplier.')
    },
    anchors:{origin:[0,1.2,0],muzzle:[0,1.2,0]},
    events:[],
    actions:['start','stop','fade'],
    budgets:stdBudgets(5,3600,1)
  },
  {
    id:'blk-impact-flash',
    name:'Impact Flash',
    description:'Anisotropic star flare with expanding pressure shell, spark burst, and dynamic point light.',
    type:'impact',role:'attack',archetype:'burst-explosion',element:'Light',scale:'medium',playback:'once',duration:0.85,
    params:{
      size:num(1.4,0.3,5.0,'Size','Overall burst radius scale.'),
      rays:int(8,4,16,'Star Rays','Number of anisotropic diffraction rays.'),
      flashPower:num(2.2,0.2,5.0,'Flash Power','Peak core flare brightness.'),
      sparkCount:int(36,8,96,'Spark Count','Radial needle sparks.'),
      lightIntensity:num(6.0,0,12.0,'Light Intensity','Peak dynamic light emitted via ctx.emitLight.')
    },
    anchors:{origin:[0,1.2,0],impact:[0,1.2,0]},
    events:[{at:0.08,type:'impact',power:1.0,span:0.3}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(3,1800,48)
  },

  // --- BEAMS (4) ---
  {
    id:'blk-beam-tube',
    name:'Beam Tube',
    description:'Hyper-core energy lance wrapped in spiraling helices, muzzle seal, and target flare.',
    type:'beam',role:'attack',archetype:'beam-ray',element:'Light',scale:'epic',playback:'once',duration:2.6,
    params:{
      from:str('','From Anchor','Optional muzzle anchor ref.'),
      to:str('','To Anchor','Optional target anchor ref.'),
      length:num(7.5,1.0,24.0,'Length','Beam length when anchors are absent.'),
      radius:num(0.42,0.01,2.0,'Core Radius','Beam core radius in metres.'),
      sootSheath:num(0,0,1,'Soot','Dark cinders and compression rings at the beam front.'),
      dashed:num(0,0,1,'Dashes','Break the beam into short, travelling segments.'),
      reflectLength:num(0,0,40,'Reflection Length','Distance travelled after reflection in metres.'),
      normalYaw:contactPlane.yaw,
      normalPitch:contactPlane.pitch,
      helixCount:int(2,0,4,'Helix Count','Spiraling outer energy helices.'),
      yaw:num(68,-180,180,'Yaw','Horizontal aim angle in degrees.'),
      pitch:num(0,-85,85,'Pitch','Vertical elevation angle in degrees.'),
      coreGlow:num(1.4,0.2,3.0,'Core Glow','White-hot inner laser filament intensity.'),
      intensity:num(2.0,0.2,5.0,'Intensity','Beam energy radiance.')
    },
    anchors:{origin:[0,1.2,-3.2],muzzle:[0,1.2,-3.2],target:[0,1.2,3.8],impact:[0,1.2,3.8]},
    events:[{at:0.15,type:'phase:Fire',power:0.9,span:0.2},{at:0.22,type:'impact',power:1.0,span:0.65}],
    actions:['start','stop','fade','fire'],
    budgets:stdBudgets(6,6400,32)
  },
  {
    id:'blk-beam-clash',
    name:'Beam Clash',
    description:'Opposing dual beams locked in a struggle sphere with shockwave disc and climax whiteout.',
    type:'beam',role:'attack',archetype:'beam-ray',element:'Arcane',scale:'epic',playback:'once',duration:3.0,
    params:{
      from:str('','From Anchor','Optional left caster muzzle anchor ref (e.g. ivory_mage.staff_orb).'),
      to:str('','To Anchor','Optional right caster muzzle anchor ref (e.g. nocturne_witch.staff_orb).'),
      leftColor:str('#ff9828','Left Beam Color','Hex color for the left opposing beam.'),
      rightColor:str('#2cc6ff','Right Beam Color','Hex color for the right opposing beam.'),
      clashRatio:num(0.5,0.0,1.0,'Clash Ratio','Normalized position of clash sphere between beams.'),
      span:num(7.0,2.0,16.0,'Total Span','Distance between opposing beam muzzles.'),
      beamRadius:num(0.36,0.1,1.5,'Beam Radius','Radius of each opposing beam.'),
      sphereRadius:num(1.05,0.3,3.0,'Clash Radius','Turbulent struggle sphere radius.'),
      whiteoutPeak:num(0.35,0,1.0,'Whiteout Peak','Peak post-processing whiteout at climax.'),
      bloomPeak:num(2.2,0,4.0,'Bloom Spike','Peak bloom spike emitted at climax.'),
      intensity:num(2.0,0.3,4.0,'Intensity','Overall plasma brightness.')
    },
    anchors:{origin:[0,1.2,0],muzzle:[-3.5,1.2,0],target:[3.5,1.2,0],impact:[0,1.2,0]},
    events:[{at:0.1,type:'contact',power:0.9,span:0.7},{at:0.78,type:'blast',power:1.2,span:0.35}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(6,5200,48)
  },
  {
    id:'blk-arc-lightning',
    name:'Arc Lightning',
    description:'Deterministic branching jagged lightning bolts with ionization aura and strobe light.',
    type:'lightning',role:'attack',archetype:'lightning-arc',element:'Lightning',scale:'medium',playback:'once',duration:1.4,
    params:{
      from:str('','From Anchor','Optional start anchor ref.'),
      to:str('','To Anchor','Optional strike anchor ref.'),
      length:num(5.5,1.0,16.0,'Length','Bolt span when anchors are absent.'),
      yaw:num(0,-180,180,'Yaw','Horizontal aim angle in degrees when target anchor is absent.'),
      pitch:num(-25,-85,85,'Pitch','Vertical elevation angle in degrees when target anchor is absent.'),
      branches:int(6,0,12,'Branches','Secondary forked lightning branches.'),
      jaggedness:num(0.42,0.05,1.5,'Jaggedness','Lateral kink displacement amplitude.'),
      width:num(0.22,0.05,1.0,'Stroke Width','Bolt ribbon half-width.'),
      flickerHz:num(14,2,30,'Flicker Hz','Discrete deterministic re-arc rate.'),
      intensity:num(2.2,0.3,5.0,'Intensity','Electric arc emission.')
    },
    anchors:{origin:[0,2.6,0],muzzle:[0,2.6,0],impact:[0,0.1,0]},
    events:[{at:0.15,type:'contact',power:0.9,span:0.45}],
    actions:['start','stop','fade','strike'],
    budgets:stdBudgets(3,4800,32)
  },
  {
    id:'blk-charge-orb',
    name:'Charge Orb',
    description:'Condensing magic core drawing spiraling intake filaments through concentric casting rings.',
    type:'aura',role:'support',archetype:'rune-seal',element:'Arcane',scale:'medium',playback:'once',duration:2.2,
    params:{
      radius:num(0.68,0.2,2.5,'Core Radius','Condensed orb radius at full charge.'),
      filamentCount:int(22,6,48,'Filaments','Spiraling intake energy ribbons.'),
      ringCount:int(3,1,4,'Rune Rings','Concentric rotating condensation rings.'),
      condensePower:num(1.5,0.3,3.0,'Condense Power','Inward compression and glow curve.'),
      lightIntensity:num(4.5,0,12.0,'Light Intensity','Peak illumination of nearby actors and scenery.'),
      intensity:num(1.8,0.3,4.0,'Intensity','Core radiance multiplier.')
    },
    anchors:{origin:[0,1.3,0],muzzle:[0,1.3,0]},
    events:[{at:0.85,type:'phase:Charged',power:1.0,span:0.2}],
    actions:['start','stop','fade','charge'],
    budgets:stdBudgets(5,4200,36)
  },

  // --- BARRIERS (4) ---
  {
    id:'blk-hex-barrier',
    name:'Hex Barrier',
    description:'Faceted hexagonal energy dome or wall that ripples under impact stress and fractures on breach.',
    type:'barrier',role:'defense',archetype:'shield-barrier',element:'Arcane',scale:'medium',playback:'once',duration:2.8,
    params:{
      ...contactPlane,
      shape:en('dome',['dome','wall','prism','single'],'Shape','Dome, planar hex array, faceted prism, or single emergency hex panel.'),
      radius:num(1.85,0.6,5.0,'Radius','Barrier radius in metres.'),
      stress:num(0.35,0,1.0,'Impact Stress','Impact ripple and crack intensity 0..1.'),
      breach:bool(false,'Breach','Shatter and open the barrier at breachAt.'),
      breachAt:num(0.65,0.1,0.95,'Breach Time','Normalized time when breach fracture occurs.'),
      hexScale:num(7.5,2.0,16.0,'Hex Density','Honeycomb lattice tiling frequency.'),
      intensity:num(1.5,0.3,4.0,'Intensity','Fresnel and lattice brightness.')
    },
    anchors:{origin:[0,0,0],impact:[0,1.25,1.4],ground:[0,0,0]},
    events:[{at:0.35,type:'contact',power:0.7,span:0.3},{at:0.65,type:'break',power:1.0,span:0.35}],
    actions:['start','stop','fade','raise','impact','break','still','powered'],
    budgets:stdBudgets(3,3600,80)
  },
  {
    id:'blk-runic-ring',
    name:'Runic Ring',
    description:'Stacked counter-rotating magic circles etched with procedural glyphs and radial sigils.',
    type:'seal',role:'support',archetype:'rune-seal',element:'Light',scale:'medium',playback:'loop',duration:3.5,
    params:{
      radius:num(1.8,0.4,6.0,'Radius','Outer magic circle radius.'),
      stackCount:int(3,1,6,'Stack Count','Number of stacked casting rings.'),
      stackSpacing:num(0.42,0.1,1.5,'Stack Spacing','Vertical spacing between stacked rings.'),
      spinSpeed:num(0.85,-3.0,3.0,'Spin Speed','Angular speed multiplier.'),
      glyphDensity:int(12,4,24,'Glyph Density','Radial sigil subdivisions around each ring.'),
      tiltX:num(0,-90,90,'Tilt X','Pitch tilt in degrees (0 = horizontal floor).'),
      tiltY:num(0,-180,180,'Tilt Y','Yaw rotation in degrees.'),
      tiltZ:num(0,-180,180,'Tilt Z','Roll tilt in degrees.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Sigil luminance multiplier.')
    },
    anchors:{origin:[0,0.05,0],muzzle:[0,0.8,0]},
    events:[{at:0.1,type:'phase:Cast',power:0.6,span:0.8}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(6,384,1)
  },
  {
    id:'blk-water-barrier',
    name:'Water Barrier',
    description:'Swirling translucent dome of liquid runes with animated caustics and orbiting droplets.',
    type:'barrier',role:'defense',archetype:'water-fluid',element:'Water',scale:'medium',playback:'loop',duration:3.2,
    params:{
      radius:num(1.7,0.6,4.5,'Radius','Liquid barrier radius in metres.'),
      flowSpeed:num(1.2,0.2,3.0,'Flow Speed','Caustic swirl speed.'),
      causticScale:num(4.5,1.0,10.0,'Caustic Scale','Surface caustic frequency.'),
      dropletCount:int(36,8,80,'Droplets','Orbiting water droplet sheen particles.'),
      intensity:num(1.4,0.3,3.0,'Intensity','Caustic and rim brightness.')
    },
    anchors:{origin:[0,0,0],impact:[0,1.2,1.3]},
    events:[{at:0.3,type:'splash',power:0.6,span:0.4}],
    actions:['start','stop','fade','raise','impact','still'],
    budgets:stdBudgets(3,3400,48)
  },
  {
    id:'blk-portal-gate',
    name:'Portal Gate',
    description:'Swirling dimensional vortex aperture framed by an outer carved rune torus and edge sparks.',
    type:'portal',role:'movement',archetype:'vortex-gravity',element:'Void',scale:'epic',playback:'loop',duration:4.0,
    params:{
      radius:num(1.85,0.6,5.0,'Radius','Portal gate radius in metres.'),
      swirlSpeed:num(1.35,0.2,4.0,'Swirl Speed','Vortex angular velocity.'),
      ringThickness:num(0.22,0.05,0.6,'Rim Thickness','Outer carved torus thickness.'),
      aperture:num(0.85,0.1,1.0,'Aperture','Openness fraction of the portal disc.'),
      intensity:num(1.7,0.3,4.0,'Intensity','Event-horizon radiance.')
    },
    anchors:{origin:[0,1.6,0],muzzle:[0,1.6,0]},
    events:[{at:0.15,type:'phase:Open',power:0.8,span:0.7}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(3,3200,40)
  },

  // --- ELEMENTS (6) ---
  {
    id:'blk-spark-burst',
    name:'Spark Burst',
    description:'High-velocity radial or directional hot sparks with ballistic arcs and floor bounce.',
    type:'impact',role:'attack',archetype:'burst-explosion',element:'Fire',scale:'medium',playback:'once',duration:1.3,
    params:{
      count:int(84,16,240,'Count','Number of spark streaks.'),
      speed:num(6.5,1.0,16.0,'Speed','Initial ejection speed (m/s).'),
      spread:num(2.4,0.1,3.14,'Cone Spread','Half-angle spread in radians.'),
      gravity:num(7.5,0,20.0,'Gravity','Downward acceleration (m/s^2).'),
      drag:num(0.8,0,3.0,'Air Drag','Exponential velocity damping.'),
      sparkSize:num(0.22,0.05,0.8,'Spark Size','Length scale of each streak.'),
      intensity:num(1.9,0.3,4.0,'Intensity','Emissive heat multiplier.')
    },
    anchors:{origin:[0,1.2,0],impact:[0,1.2,0]},
    events:[{at:0.05,type:'blast',power:0.8,span:0.25}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,1000,128)
  },
  {
    id:'blk-ember-stream',
    name:'Ember Stream',
    description:'Buoyant rising swirling embers bending smoothly under local wind fields.',
    type:'fire',role:'ambient',archetype:'fire-plume',element:'Fire',scale:'medium',playback:'loop',duration:3.5,
    params:{
      count:int(72,12,200,'Count','Number of drifting embers.'),
      riseSpeed:num(2.1,0.4,6.0,'Rise Speed','Upward buoyancy speed (m/s).'),
      radius:num(1.3,0.2,4.0,'Radius','Base emission radius.'),
      height:num(3.6,1.0,8.0,'Column Height','Vertical travel span.'),
      swirl:num(1.3,0,4.0,'Swirl','Helical turbulence amplitude.'),
      emberSize:num(0.14,0.03,0.4,'Ember Size','Quad size in metres.'),
      intensity:num(1.6,0.3,3.0,'Intensity','Emissive glow multiplier.')
    },
    anchors:{origin:[0,0,0]},
    events:[],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,800,100)
  },
  {
    id:'blk-fire-stream',
    name:'Fire Stream',
    description:'Volumetric conical flame jet built from crossed multi-sheet combustion ribbons.',
    type:'fire',role:'attack',archetype:'fire-plume',element:'Fire',scale:'medium',playback:'once',duration:2.0,
    params:{
      length:num(4.8,1.0,12.0,'Length','Flame stream reach in metres.'),
      coneAngle:num(22,5,60,'Cone Angle','Expansion half-angle in degrees.'),
      turbulence:num(1.2,0.1,3.0,'Turbulence','FBM flame curl amplitude.'),
      sheetCount:int(4,2,8,'Sheet Count','Crossed volumetric ribbon sheets.'),
      intensity:num(1.9,0.3,4.0,'Intensity','Combustion brightness.')
    },
    anchors:{origin:[0,1.2,-1.8],muzzle:[0,1.2,-1.8],target:[0,1.2,3.0]},
    events:[{at:0.25,type:'contact',power:0.85,span:0.55}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,2400,32)
  },
  {
    id:'blk-volume-plume',
    name:'Volume Plume',
    description:'A rising 3D cloud with turbulent billows, illuminated rims and depth-aware extinction.',
    type:'smoke',role:'ambient',archetype:'fire-plume',element:'Fire',scale:'medium',playback:'once',duration:2.8,
    params:{
      puffCount:int(22,6,48,'Billow Detail','Finer scales add more rolling folds to the volume.'),
      radius:num(1.5,0.4,4.0,'Spread Radius','Lateral plume expansion.'),
      rise:num(2.6,0.5,6.0,'Legacy Rise','Plume height in metres when Height is zero.'),
      height:num(0,0,8,'Height','Maximum cloud height in metres. Zero follows Legacy Rise.'),
      speed:num(1,0.25,3,'Growth Speed','Speed of expansion, ascent and internal flow.'),
      turbulence:num(1,0,2,'Turbulence','Strength of rolling eddies.'),
      rimGlow:num(0.85,0,2.0,'Rim Glow','Internal fire/sun rim scattering.'),
      density:num(1.0,0.2,2.0,'Density','Optical thickness through the cloud.')
    },
    anchors:{origin:[0,0.2,0]},
    events:[{at:0.1,type:'blast',power:0.6,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,24,1)
  },
  {
    id:'blk-water-splash',
    name:'Water Splash',
    description:'Erupting sculpted fluid crown with surface foam ripple and ballistic spray mist.',
    type:'splash',role:'feedback',archetype:'water-fluid',element:'Water',scale:'medium',playback:'once',duration:1.5,
    params:{
      radius:num(1.5,0.4,4.0,'Radius','Splash crown radius.'),
      height:num(2.1,0.5,5.0,'Crown Height','Peak splash eruption height.'),
      dropletCount:int(64,16,160,'Spray Count','Ballistic water droplets.'),
      crownLobes:int(9,5,16,'Crown Lobes','Fluid crown wave peaks.'),
      intensity:num(1.5,0.3,3.0,'Intensity','Foam and specular sheen.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0]},
    events:[{at:0.18,type:'splash',power:0.85,span:0.35}],
    actions:['start','stop','fade','splash'],
    budgets:stdBudgets(3,2800,80)
  },
  {
    id:'blk-ice-ribbons',
    name:'Ice Ribbons',
    description:'Faceted crystalline glacier ribbons and frozen prism spears thrusting along a path.',
    type:'ice',role:'attack',archetype:'debris-fracture',element:'Ice',scale:'medium',playback:'once',duration:1.8,
    params:{
      ribbonCount:int(4,2,10,'Ribbon Count','Helical faceted ice ribbons.'),
      spearCount:int(10,4,24,'Spear Count','Crystalline frozen prism spears.'),
      length:num(4.5,1.0,10.0,'Length','Forward crystal thrust reach.'),
      radius:num(1.1,0.3,3.0,'Radius','Helical spread radius.'),
      yaw:num(63,-180,180,'Yaw','Horizontal aim angle in degrees (63 = default diagonal).'),
      pitch:num(0,-85,85,'Pitch','Vertical elevation angle in degrees.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Specular frost radiance.')
    },
    anchors:{origin:[0,1.0,-1.8],target:[0,1.0,2.7],impact:[0,1.0,2.7]},
    events:[{at:0.4,type:'impact',power:0.9,span:0.3}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,3200,24)
  },

  // --- GROUND (4) ---
  {
    id:'blk-ground-wave',
    name:'Ground Wave',
    description:'Radial creeping fire or frost shockwave carpet hugging the floor plane.',
    type:'shockwave',role:'attack',archetype:'shockwave-ground',element:'Fire',scale:'epic',playback:'once',duration:1.8,
    params:{
      maxRadius:num(4.6,1.0,12.0,'Max Radius','Maximum floor wave expansion.'),
      bandWidth:num(0.75,0.1,2.0,'Band Width','Thickness of the advancing front.'),
      height:num(0.32,0,1.2,'Crest Height','Vertical lift of the leading wave crest.'),
      lobes:int(6,0,12,'Radial Lobes','Organic perimeter wave lobes.'),
      intensity:num(1.8,0.3,4.0,'Intensity','Floor wave glow.')
    },
    anchors:{origin:[0,0.04,0],ground:[0,0,0]},
    events:[{at:0.35,type:'wave',power:0.9,span:0.45}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,2400,1)
  },
  {
    id:'blk-ground-crack',
    name:'Ground Crack',
    description:'Branching glowing magma or mana fissures etching outward across the ground surface.',
    type:'ground-mark',role:'feedback',archetype:'shockwave-ground',element:'Earth',scale:'medium',playback:'once',duration:2.6,
    params:{
      radius:num(3.2,0.8,8.0,'Radius','Fissure reach across the ground.'),
      branches:int(6,3,12,'Branches','Primary radiating fracture fissures.'),
      crackWidth:num(0.18,0.05,0.6,'Crack Width','Fissure width in metres.'),
      glowHeat:num(1.9,0.2,4.0,'Glow Heat','Inner molten fissure luminance.'),
      fadeTail:bool(true,'Fade Out','Fade fissures out at end of duration.')
    },
    anchors:{origin:[0,0.04,0],ground:[0,0,0],impact:[0,0.04,0]},
    events:[{at:0.12,type:'quake',power:0.85,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,2200,1)
  },
  {
    id:'blk-crater-burst',
    name:'Crater Burst',
    description:'Upward erupting plasma-rock blast with scorched crater rim decal and flying debris.',
    type:'explosion',role:'attack',archetype:'burst-explosion',element:'Earth',scale:'epic',playback:'once',duration:2.0,
    params:{
      radius:num(2.4,0.6,6.0,'Crater Radius','Floor crater and blast radius.'),
      blastHeight:num(3.8,1.0,10.0,'Blast Height','Vertical plume eruption height.'),
      rockCount:int(18,6,48,'Rock Count','Ejected tumbling crater slabs.'),
      intensity:num(1.8,0.3,4.0,'Intensity','Core blast emission.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0],impact:[0,0.5,0]},
    events:[{at:0.1,type:'quake',power:1.0,span:0.3},{at:0.14,type:'blast',power:1.0,span:0.35}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(4,3400,48)
  },
  {
    id:'blk-fracture-debris',
    name:'Fracture Debris',
    description:'Tumbling 3D stone and crystal shards driven by analytic gravity and optional vortex fields.',
    type:'debris',role:'ambient',archetype:'debris-fracture',element:'Earth',scale:'medium',playback:'once',duration:2.6,
    params:{
      count:int(32,8,96,'Shard Count','Number of 3D rock/crystal shards.'),
      radius:num(2.0,0.5,6.0,'Spawn Radius','Initial dispersion radius.'),
      blastSpeed:num(4.8,0,12.0,'Blast Speed','Initial outward/upward impulse.'),
      levitate:num(0.35,0,1.0,'Levitate Blend','Fraction of shards caught in vortex orbit.'),
      shardSize:num(0.22,0.06,0.6,'Shard Size','Scale of faceted shards.'),
      spinRate:num(4.5,0,12.0,'Spin Rate','Angular tumble rate (rad/s).')
    },
    anchors:{origin:[0,0.6,0],ground:[0,0,0]},
    events:[{at:0.08,type:'quake',power:0.7,span:0.3}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,1600,64)
  },

  // --- ATMOSPHERE (6) ---
  {
    id:'blk-vortex-singularity',
    name:'Vortex Singularity',
    description:'Dark gravitational black-hole sphere with lensing accretion halo and inward spiraling wisps.',
    type:'rift',role:'attack',archetype:'vortex-gravity',element:'Void',scale:'epic',playback:'once',duration:3.2,
    params:{
      coreRadius:num(0.62,0.2,2.0,'Core Radius','Event horizon dark sphere radius.'),
      haloRadius:num(2.35,0.6,6.0,'Halo Radius','Lensing accretion disc radius.'),
      wispCount:int(48,12,120,'Wisp Count','Inward spiraling debris wisps.'),
      swirlSpeed:num(2.1,0.5,5.0,'Swirl Speed','Accretion rotation speed.'),
      postStrength:num(0.45,0,1.0,'Post Strength','Bloom/exposure spike emitted via emitPost.'),
      intensity:num(1.8,0.3,4.0,'Intensity','Accretion ring brightness.')
    },
    anchors:{origin:[0,1.4,0],impact:[0,1.4,0]},
    events:[{at:0.25,type:'phase:Pull',power:0.85,span:0.5},{at:0.82,type:'blast',power:1.0,span:0.25}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(3,3200,64)
  },
  {
    id:'blk-shockwave-ring',
    name:'Shockwave Ring',
    description:'Crisp supersonic blast torus and refraction ring expanding rapidly from impact.',
    type:'shockwave',role:'attack',archetype:'shockwave-ground',element:'Air',scale:'medium',playback:'once',duration:1.1,
    params:{
      maxRadius:num(3.6,0.8,10.0,'Max Radius','Maximum ring expansion radius.'),
      tubeRadius:num(0.14,0.03,0.6,'Tube Thickness','Cross-section thickness of the ring.'),
      tiltX:num(90,-90,90,'Tilt X','Ring pitch in degrees (90 = horizontal).'),
      tiltZ:num(0,-90,90,'Tilt Z','Ring roll in degrees.'),
      intensity:num(1.7,0.3,4.0,'Intensity','Supersonic crest luminance.')
    },
    anchors:{origin:[0,1.2,0]},
    events:[{at:0.15,type:'wave',power:0.85,span:0.3}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,2200,1)
  },
  {
    id:'blk-aura-halo',
    name:'Aura Halo',
    description:'Vertical cylindrical power-up flame/ki aura sheath with rising energy wisps.',
    type:'aura',role:'support',archetype:'aura-trail',element:'Light',scale:'medium',playback:'loop',duration:3.0,
    params:{
      radius:num(0.95,0.4,3.0,'Radius','Aura cylinder radius.'),
      height:num(2.4,1.0,5.0,'Height','Vertical aura column height.'),
      wispCount:int(24,8,64,'Wisp Count','Rising vertical energy wisps.'),
      riseSpeed:num(1.5,0.3,4.0,'Rise Speed','Upward ki scroll speed.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Aura radiance multiplier.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0]},
    events:[{at:0.1,type:'phase:Aura',power:0.6,span:0.8}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(3,2200,32)
  },
  {
    id:'blk-dust-shaft',
    name:'Dust Shaft',
    description:'Volumetric god-ray light beam with gently drifting suspended dust motes.',
    type:'environment',role:'ambient',archetype:'weather-sky',element:'Light',scale:'medium',playback:'loop',duration:4.5,
    params:{
      radius:num(1.2,0.3,4.0,'Radius','Shaft cone base radius.'),
      height:num(5.2,2.0,12.0,'Height','Vertical light beam span.'),
      tilt:num(14,-45,45,'Tilt','Sunbeam slant angle in degrees.'),
      moteCount:int(36,8,96,'Dust Motes','Suspended floating motes in the beam.'),
      intensity:num(1.1,0.2,3.0,'Intensity','God-ray opacity multiplier.')
    },
    anchors:{origin:[0,0,0],ground:[0,0,0]},
    events:[],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,1200,48)
  },
  {
    id:'blk-light-pulse',
    name:'Light Pulse',
    previewSurface:true,
    description:'Dynamic scene point-light envelope emitting synchronized illumination pulses via emitLight.',
    type:'feedback',role:'feedback',archetype:'aura-trail',element:'Light',scale:'small',playback:'once',duration:1.2,
    params:{
      intensity:num(8.0,0.5,20.0,'Peak Intensity','Peak point-light intensity.'),
      distance:num(11.0,2.0,30.0,'Light Range','Point-light falloff distance in metres.'),
      peakAt:num(0.22,0.05,0.9,'Peak At','Normalized time of peak light pulse.'),
      height:num(1.2,0,4.0,'Height','Vertical emitter offset in metres.'),
      flareSize:num(0.32,0,1.5,'Core Flare Size','Optional tiny flare sprite radius (0 = zero mesh).'),
      pulseHz:num(0,0,20.0,'Flicker Hz','Optional sinusoidal pulse flicker rate.')
    },
    anchors:{origin:[0,1.2,0]},
    events:[{at:0.22,type:'blast',power:0.7,span:0.25}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,16,1)
  },
  {
    id:'blk-post-cue',
    name:'Post Cue',
    description:'Lightweight post-processing envelope driving whiteout, bloomSpike, and exposureBoost via emitPost.',
    type:'feedback',role:'feedback',archetype:'aura-trail',element:'Arcane',scale:'small',playback:'once',duration:1.0,
    params:{
      whiteout:num(0.55,0,1.0,'Whiteout','Peak screen flash whiteout 0..1.'),
      bloomSpike:num(2.0,0,5.0,'Bloom Spike','Peak additive bloom spike.'),
      exposureBoost:num(1.45,0.5,3.0,'Exposure Boost','Peak exposure multiplier.'),
      peakAt:num(0.35,0.05,0.9,'Peak At','Normalized time of peak post cue.'),
      markerGlow:num(0.35,0,1.0,'Marker Glow','Subtle halo marker visibility for standalone preview.')
    },
    anchors:{origin:[0,1.2,0]},
    events:[{at:0.35,type:'phase:PostCue',power:0.9,span:0.3}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,16,1)
  },
  // --- PRISMATIC & FIELD-REACTIVE (6, TsubuNova MIT RE) ---
  {
    id:'blk-aurora-weave',
    name:'Aurora Weave',
    description:'Harmonic iridescent ribbon weave with Fresnel cosine-spectrum shading and flowing sine ripples.',
    type:'aura',role:'ambient',archetype:'aura-trail',element:'Air',scale:'epic',playback:'loop',duration:4.5,
    params:{
      radius:num(2.2,0.6,6.0,'Span Radius','Weave span radius in metres.'),
      height:num(2.4,0.5,6.0,'Curtain Height','Vertical aurora height.'),
      ribbonCount:int(4,1,8,'Weave Ribbons','Harmonic ribbon count.'),
      waveSpeed:num(1.2,0.1,4.0,'Wave Speed','Oscillation speed multiplier.'),
      iridescence:num(0.85,0,2.0,'Iridescence','Prismatic color shift strength.'),
      intensity:num(1.5,0.2,4.0,'Intensity','Emissive glow multiplier.')
    },
    anchors:{origin:[0,1.2,0],peak:[0,2.8,0]},
    events:[{at:0.5,type:'phase:PeakWeave',power:0.6,span:0.4}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(4,6200,8)
  },
  {
    id:'blk-orbital-helix',
    name:'Orbital Helix',
    description:'Twin counter-rotating luminous energy helices with trailing stardust particles.',
    type:'rift',role:'support',archetype:'vortex-gravity',element:'Arcane',scale:'medium',playback:'loop',duration:4.0,
    params:{
      radius:num(1.4,0.3,4.0,'Orbit Radius','Helix orbit radius.'),
      height:num(2.8,0.6,7.0,'Helix Height','Helix vertical span.'),
      turns:num(1.8,0.5,5.0,'Helix Turns','Number of full spiral turns.'),
      sparkCount:int(64,8,160,'Stardust Count','Orbital glint count.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Emissive brightness multiplier.')
    },
    anchors:{origin:[0,0,0],core:[0,1.4,0]},
    events:[{at:0.5,type:'phase:Conjunction',power:0.75,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(3,3400,64)
  },
  {
    id:'blk-astral-bloom',
    name:'Astral Bloom',
    description:'Parametric multi-tier lotus petal surface with luminous vein filigree and pulsing star core.',
    type:'seal',role:'support',archetype:'rune-seal',element:'Light',scale:'epic',playback:'loop',duration:5.0,
    params:{
      radius:num(2.1,0.6,5.5,'Bloom Radius','Outer petal radius.'),
      petals:int(8,4,16,'Petal Lobes','Symmetrical petal lobe count.'),
      cupDepth:num(0.85,0.1,2.0,'Cup Depth','Vertical lotus bowl curvature.'),
      spin:num(0.45,-3.0,3.0,'Spin Speed','Rotation speed rad/s.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Emissive glow multiplier.')
    },
    anchors:{origin:[0,1.2,0],core:[0,1.2,0]},
    events:[{at:0.5,type:'phase:FullBloom',power:0.9,span:0.4}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(2,4200,4)
  },
  {
    id:'blk-crystal-vein',
    name:'Crystal Vein',
    description:'Erupting faceted crystal spires with internal mineral veins and Fresnel edge highlights.',
    type:'crystal',role:'attack',archetype:'debris-fracture',element:'Ice',scale:'medium',playback:'once',duration:2.6,
    params:{
      radius:num(1.8,0.5,5.0,'Cluster Radius','Spread radius of crystal spires.'),
      spireCount:int(12,4,24,'Crystal Spires','Number of extruded crystal shards.'),
      height:num(2.4,0.6,6.0,'Spire Height','Peak crystal height.'),
      intensity:num(1.6,0.3,4.0,'Intensity','Edge highlight brightness.')
    },
    anchors:{origin:[0,0,0],tip:[0,2.2,0]},
    events:[{at:0.25,type:'impact',power:0.85,span:0.25}],
    actions:['start','stop','fade','shatter'],
    budgets:stdBudgets(12,1800,24)
  },
  {
    id:'blk-solar-lensing',
    name:'Solar Lensing',
    description:'Gravitational black-hole Einstein-ring distortion with warped accretion bands and corona glow.',
    type:'rift',role:'attack',archetype:'vortex-gravity',element:'Shadow',scale:'epic',playback:'loop',duration:4.5,
    params:{
      coreRadius:num(0.85,0.3,2.5,'Event Horizon','Black hole horizon radius.'),
      ringRadius:num(2.8,1.0,6.5,'Accretion Radius','Accretion disc outer radius.'),
      dopplerBoost:num(1.35,0.2,3.0,'Doppler Boost','Relativistic brightness asymmetry.'),
      intensity:num(1.8,0.3,4.0,'Intensity','Corona glow multiplier.')
    },
    anchors:{origin:[0,1.6,0],core:[0,1.6,0]},
    events:[{at:0.5,type:'phase:HorizonPeak',power:0.95,span:0.4}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(3,3200,8)
  },
  {
    id:'blk-rune-shell',
    name:'Rune Shell',
    description:'Parametric 3D wrapped geometry shell (dome, cone, torus, lotus) with animated glyph energy veins.',
    type:'seal',role:'defense',archetype:'rune-seal',element:'Light',scale:'medium',playback:'loop',duration:4.0,
    params:{
      shape:en('dome',['dome','cone','torus','lotus'],'Shell Profile','Wrapped 3D shell primitive.'),
      radius:num(1.8,0.5,5.0,'Shell Radius','Shell radius in metres.'),
      glyphScale:num(8.0,2.0,20.0,'Glyph Frequency','Procedural glyph subdivision frequency.'),
      intensity:num(1.5,0.3,4.0,'Intensity','Glyph emissive multiplier.')
    },
    anchors:{origin:[0,0,0],crown:[0,2.2,0]},
    events:[{at:0.4,type:'phase:GlyphPulse',power:0.7,span:0.35}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,2800,1)
  },

  // --- ANIME DUEL SIGNATURE BLOCKS (4) ---
  {
    id:'blk-homing-ribbons',
    name:'Homing Ribbons',
    description:'Weaving 3D homing energy ribbons with blazing heads, golden wakes, and cascading bouncing spark showers.',
    type:'projectile',role:'attack',archetype:'aura-trail',element:'Light',scale:'epic',playback:'once',duration:2.4,
    params:{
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

  // --- CINEMATIC CLIMAX & FINALE BLOCKS (2) ---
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
    budgets:stdBudgets(5,5200,1)
  },
  {
    id:'blk-butterfly-flower',
    name:'Butterfly & Flower',
    description:'A translucent white butterfly alights on the swaying crown of a violet wildflower.',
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
    budgets:stdBudgets(6,1600,18)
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

    // --- ATELIER ARCANA (4) ---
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
  ]

function freezeBlock(b){

  const params={}
  const media={
    'blk-ice-ribbons':['ice'],
    'blk-homing-ribbons':['intercept'],
    'blk-beam-tube':['lance','recoil'],
    'blk-motion-trail':['wake'],
    'blk-fracture-debris':['splinters'],
    'blk-volume-plume':['steam','dust','haze'],
    'blk-water-serpent':['breaker'],
    'blk-charge-orb':['sun','storm','crystal'],
    'blk-vortex-singularity':['horizon'],
    'blk-twin-vortex':['gates'],
    'blk-beam-clash':['collision'],
    'blk-aura-halo':['mantle'],
    'blk-arc-lightning':['ion'],
    'blk-ground-wave':['fault'],
    'blk-hex-barrier':['glass'],
    'blk-crescent-wave':['edge'],
    'blk-runic-ring':['script']
  }[b.id]
  if(media)params.medium=Object.freeze(en('none',['none',...media],'Volume','Volumetric material for this effect.'))
  if(b.id==='blk-beam-tube')params.palm=Object.freeze(str('','Palm','Socket for the deflection wave.'))
  for(const [k,v] of Object.entries(b.params))params[k]=Object.freeze({...v})
  return Object.freeze({
    ...b,
    params:Object.freeze(params),
    anchors:Object.freeze({...b.anchors}),
    events:Object.freeze(b.events.map(e=>Object.freeze({...e}))),
    actions:Object.freeze([...b.actions])
  })
}

export const BLOCK_CATALOG=Object.freeze(RAW_BLOCKS.map(freezeBlock))
export const BLOCK_IDS=Object.freeze(BLOCK_CATALOG.map(b=>b.id))
export const BLOCK_BY_ID=Object.freeze(Object.fromEntries(BLOCK_CATALOG.map(b=>[b.id,b])))
