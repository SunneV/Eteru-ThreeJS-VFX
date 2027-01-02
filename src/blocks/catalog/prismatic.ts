import {stdBudgets,num,int,en,freezeBlock} from './parameters.js'

export const prismaticBlocks=[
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
  }
].map(freezeBlock)
