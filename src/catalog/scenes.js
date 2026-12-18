// Dedicated Scene Catalog manifest (metadata only; zero Three.js or UI imports).
// Keeps scenes strictly separate from individual preset effects in collections.

export const ARCHMAGE_DUEL_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'act-1',act:'Act I',title:'Moonlit Standoff & Witch Gaze',
    timeRange:[0.0,2.0],
    summary:'Wide cathedral standoff across moonlit flagstones pushing into Nocturne Witch\'s emerald eye.',
    blocks:['blk-dust-shaft']
  }),
  Object.freeze({
    id:'act-2',act:'Act II',title:'Ruby Ignition, Beam & Hex Deflect',
    timeRange:[2.0,4.0],
    summary:'Ivory Archmage ignites her crescent ruby, fires a golden plasma beam, and Nocturne Witch deflects it into a stone pillar.',
    blocks:['blk-charge-orb','blk-beam-tube','blk-hex-barrier','blk-spark-burst','blk-volume-plume']
  }),
  Object.freeze({
    id:'act-3',act:'Act III',title:'Vertical Rune Volley & Shield Sprint',
    timeRange:[4.0,8.6],
    summary:'Five-layer vertical golden rune array unleashes ice spears & emerald wind waves into Ivory\'s sprinting hex dome.',
    blocks:['blk-runic-ring','blk-ice-ribbons','blk-crescent-wave','blk-hex-barrier','blk-motion-trail']
  }),
  Object.freeze({
    id:'act-4',act:'Act IV',title:'B&W Sakuga Ink Cut & Hat-Graze Slide',
    timeRange:[8.6,11.3],
    summary:'Stark black-and-white impact frame followed by a razor beam grazing Witch\'s hat brim into a sparking boot slide.',
    blocks:['blk-post-cue','blk-beam-tube','blk-spark-burst','blk-volume-plume']
  }),
  Object.freeze({
    id:'act-5',act:'Act V',title:'Golden Homing Ribbons & Frost Floor Slam',
    timeRange:[11.3,15.1],
    summary:'Curving golden seeker ribbons weave between pillars; Witch slams her crystal staff to erupt lightning & cracks across the floor.',
    blocks:['blk-homing-ribbons','blk-ground-wave','blk-arc-lightning','blk-ground-crack']
  }),
  Object.freeze({
    id:'act-6',act:'Act VI',title:'Vault Plunge Inferno vs Water Serpent Dome',
    timeRange:[15.1,22.8],
    summary:'Ivory rockets up to the vault arches, dives in volcanic fire, and collides with Witch\'s coiled water serpent magic circle.',
    blocks:['blk-inferno-plume','blk-runic-ring','blk-water-serpent','blk-shockwave-ring','blk-volume-plume','blk-aura-halo']
  }),
  Object.freeze({
    id:'act-7',act:'Act VII',title:'Orbiting Golden Halo & Chant Poise',
    timeRange:[22.8,24.3],
    summary:'Slow dolly portrait of Nocturne Witch framed inside four counter-rotating golden runic rings and orbital helix wisps.',
    blocks:['blk-runic-ring','blk-orbital-helix']
  }),
  Object.freeze({
    id:'act-8',act:'Act VIII',title:'Chandelier Dogfight & Violet Lightning Storm',
    timeRange:[24.3,29.0],
    summary:'High-altitude flight orbiting the iron chandelier, chain snap crash, blinding diagonal violet lightning, and emerald parry.',
    blocks:['blk-motion-trail','blk-aurora-weave','blk-arc-lightning','blk-crescent-wave']
  }),
  Object.freeze({
    id:'act-9',act:'Act IX',title:'Gyroscopic Seal & Ceiling Vault Collapse',
    timeRange:[29.0,31.2],
    summary:'Nested 3D golden seal rings compress a crystalline core until ceiling vaults fracture in cyan and rain forty stone boulders.',
    blocks:['blk-charge-orb','blk-runic-ring','blk-crystal-vein','blk-shockwave-ring']
  }),
  Object.freeze({
    id:'act-10',act:'Act X',title:'Gravity Singularity Black Hole',
    timeRange:[31.2,33.6],
    summary:'Suspended amidst falling rubble, Ivory opens an ink-black event horizon with Einstein rim dragging boulders into orbit.',
    blocks:['blk-vortex-singularity','blk-solar-lensing']
  }),
  Object.freeze({
    id:'act-11',act:'Act XI',title:'Twin Counter-Vortex Release',
    timeRange:[33.6,35.3],
    summary:'Witch braces her crystal staff across her shoulders and detonates sapphire-blue & emerald-green opposing cyclones.',
    blocks:['blk-twin-vortex','blk-shockwave-ring']
  }),
  Object.freeze({
    id:'act-12',act:'Act XII',title:'Crescent Sun vs Five-Ring Astral Cannon',
    timeRange:[35.3,40.4],
    summary:'Ivory charges a miniature solar flare in her ruby crescent while Witch aligns five towering golden rings & azure lightning.',
    blocks:['blk-charge-orb','blk-impact-flash','blk-ember-stream','blk-aurora-weave','blk-runic-ring','blk-arc-lightning']
  }),
  Object.freeze({
    id:'act-13',act:'Act XIII',title:'Sakuga Ink Cut, Symmetrical Beam Clash & Whiteout',
    timeRange:[40.4,44.0],
    summary:'Final B&W impact cut into wide symmetrical gold vs azure beam clash across the nave, exploding in whiteout to theatrical black.',
    blocks:['blk-post-cue','blk-beam-clash','blk-shockwave-ring','blk-arc-lightning','blk-spark-burst']
  })
])

export const SCENES=Object.freeze([
  Object.freeze({
    id:'archmage-gothic-duel',
    ref:'scene:archmage-gothic-duel',
    file:'scenes/archmage-gothic-duel.scene.json',
    name:'Archmage Gothic Duel',
    subtitle:'Full 44s 1:1 Choreography · Casual Socket-Driven Fight & Smooth Camera Rig',
    description:'Every beam, shield, homing ribbon, inferno dive, water serpent dome, violet storm, black hole, twin vortex, and climax beam clash is physically emitted from Ivory Archmage and Nocturne Witch sockets inside the Moonlit Gothic Cathedral.',
    category:'Anime Duels',
    stage:'Moonlit Gothic Cathedral',
    duration:44.0,
    shotCount:32,
    palette:['#0c1424','#ffae38','#44d8ff'],
    actors:[
      {as:'ivory_mage',label:'Ivory Archmage',style:'archmage_ivory',weapon:'crescent_staff',side:'Left'},
      {as:'nocturne_witch',label:'Nocturne Witch',style:'archmage_witch',weapon:'crystal_staff',side:'Right'}
    ],
    tags:['1:1','44s','anime-duel','socket-driven','sakuga','smooth-camera'],
    chapters:ARCHMAGE_DUEL_CHAPTERS
  })
])

export const SCENE_BY_ID=Object.freeze(Object.fromEntries(SCENES.map(s=>[s.id,s])))
