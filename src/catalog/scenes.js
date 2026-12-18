// Dedicated Scalable Choreography & Scene Catalog (metadata + query API; zero Three.js/UI imports).
// Strictly separates full multi-actor choreographies (scenes/*.scene.json) from individual preset cards.

export const SCENE_CATEGORIES=Object.freeze([
  ['all','All Choreographies'],
  ['anime-duels','Anime Duels'],
  ['boss-encounters','Boss Encounters'],
  ['spell-showcases','Spell Showcases'],
  ['combat-combos','Combat Combos'],
  ['environmental','Environmental']
])

export const ARCHMAGE_DUEL_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'act-1',act:'Act I',title:'Moonlit Cathedral Standoff & Witch Gaze',
    timeRange:[0.0,2.0],
    summary:'Wide push across the monumental 72m cathedral nave into Nocturne Witch\'s emerald eye.',
    blocks:['blk-dust-shaft']
  }),
  Object.freeze({
    id:'act-2',act:'Act II',title:'Ruby Ignition, Plasma Beam & Sovereign Shield',
    timeRange:[2.0,4.0],
    summary:'Ivory Archmage ignites her crescent staff and fires a solar plasma beam off Witch\'s sovereign barrier into a collapsing pillar.',
    blocks:['blk-charge-orb','blk-beam-tube','bastion:sovereign-mirror','bolide:heart-of-the-asteroid']
  }),
  Object.freeze({
    id:'act-3',act:'Act III',title:'Firmament Rune Volley & Dawn-Crest Sprint',
    timeRange:[4.0,8.6],
    summary:'Golden firmament mandala fires ice spear volleys and emerald scythes against Ivory\'s sprinting prism dome.',
    blocks:['aureole:golden-firmament','volley:ember-arrow-x9','blk-ice-ribbons','bastion:dawn-crest']
  }),
  Object.freeze({
    id:'act-4',act:'Act IV',title:'B&W Sakuga Ink Cut & Hat-Graze Slide',
    timeRange:[8.6,11.3],
    summary:'Stark black-and-white impact frame followed by a razor beam grazing Witch\'s hat brim into a sparking boot slide.',
    blocks:['blk-post-cue','blk-beam-tube','blk-spark-burst','blk-volume-plume']
  }),
  Object.freeze({
    id:'act-5',act:'Act V',title:'Homing Seeker Ribbons & Thunderstorm Slam',
    timeRange:[11.3,15.1],
    summary:'Golden homing seekers weave between cathedral pillars; Witch slams her staff to trigger Summit Thunderstorm & ground cracks.',
    blocks:['blk-homing-ribbons','electric:vertical-lightning','electric:summit-thunderstorm','blk-ground-wave','blk-ground-crack']
  }),
  Object.freeze({
    id:'act-6',act:'Act VI',title:'Cinder-Sphere Plunge vs Heart of the Tide',
    timeRange:[15.1,22.8],
    summary:'Ivory vaults 14.5m to the arches in a volcanic Cinder Sphere dive; Witch counters with coiled Heart of the Tide water dragons & Noon Eclipse steam blast.',
    blocks:['kiln:cinder-sphere','blk-inferno-plume','current:heart-of-the-tide','blk-water-serpent','kiln:noon-eclipse']
  }),
  Object.freeze({
    id:'act-7',act:'Act VII',title:'Orbiting Aureole & Chant Poise',
    timeRange:[22.8,24.3],
    summary:'Slow orbit closeup of Nocturne Witch framed inside layered golden firmament rings and orbital helices.',
    blocks:['aureole:golden-firmament','blk-runic-ring','blk-orbital-helix']
  }),
  Object.freeze({
    id:'act-8',act:'Act VIII',title:'Chandelier Dogfight & Violet Sky-Strike',
    timeRange:[24.3,29.0],
    summary:'Aerial chase around the 15.5m iron chandelier, chain snap crash, blinding Sky-Strike lightning & emerald parry.',
    blocks:['blk-motion-trail','current:lagoon-knot','electric:sky-strike','electric:counterwound-helix']
  }),
  Object.freeze({
    id:'act-9',act:'Act IX',title:'Meridian Sky Seal & Firmament Collapse',
    timeRange:[29.0,31.2],
    summary:'Meridian Halo compresses a crystalline core until cathedral vaults shatter via Firmament Cleaver and rain boulders.',
    blocks:['judgment:meridian-halo','fracture:firmament-cleaver','blk-crystal-vein']
  }),
  Object.freeze({
    id:'act-10',act:'Act X',title:'Andromeda Rift & Abyssal Black Hole',
    timeRange:[31.2,33.6],
    summary:'Floating amid falling rubble, Ivory unleashes Abyssal Black Hole + Spatial Rift Andromeda dragging forty boulders into orbit.',
    blocks:['rift:spatial-rift-andromeda','classic:abyssal-black-hole','blk-vortex-singularity','blk-solar-lensing']
  }),
  Object.freeze({
    id:'act-11',act:'Act XI',title:'Rime-Channel Twin Counter-Vortex',
    timeRange:[33.6,35.3],
    summary:'Witch braces across the center nave and detonates towering azure & emerald opposing cyclones.',
    blocks:['conflux:rime-channel','blk-twin-vortex','blk-shockwave-ring']
  }),
  Object.freeze({
    id:'act-12',act:'Act XII',title:'Second Sun vs Judgment Five-Ring Cannon',
    timeRange:[35.3,40.4],
    summary:'Ivory kindles Second Sun in her ruby crescent while Witch aligns Judgment from Heaven & five towering cannon seals.',
    blocks:['judgment:second-sun','judgment:judgment-from-heaven','blk-runic-ring','blk-arc-lightning']
  }),
  Object.freeze({
    id:'act-13',act:'Act XIII',title:'Sakuga Ink Cut, Clash of Tides & Whiteout',
    timeRange:[40.4,44.0],
    summary:'Final B&W impact cut into wide monumental Clash of Tides beam deadlock across the nave, exploding in whiteout to theatrical black.',
    blocks:['blk-post-cue','conflux:clash-of-tides','blk-beam-clash','blk-spark-burst']
  })
])

export const MEADOW_AQUEDUCT_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'aw-act-1',act:'Act I',title:'Sunset Meadow Standoff & Portraits',
    timeRange:[0.0,3.9],
    summary:'Golden-hour close-ups across the wildflower meadow pitting Ivory Archmage against Dusk Archmage in front of the 7-arch ruined aqueduct.',
    blocks:['blk-dust-shaft']
  }),
  Object.freeze({
    id:'aw-act-2',act:'Act II',title:'White-Cyan Ribbon Barrage & Hex Absorb',
    timeRange:[3.9,6.9],
    summary:'Dusk Mage unleashes supersonic white-cyan ribbons across 28m of flowers; Ivory Mage raises an ice-blue Hex Barrier to absorb and shatter the salvo.',
    blocks:['blk-homing-ribbons','volley:ember-arrow-x9','bastion:last-watch','blk-hex-barrier']
  }),
  Object.freeze({
    id:'aw-act-3',act:'Act III',title:'Crimson Beam Sweep vs Sky-Evade Leap',
    timeRange:[6.9,10.4],
    summary:'Ivory sweeps her ruby crescent staff firing a monumental crimson laser along the aqueduct while Dusk leaps skyward as central stone arches collapse.',
    blocks:['blk-charge-orb','blk-beam-tube','blk-ground-wave','blk-ground-crack','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-4',act:'Act IV',title:'Aerial Vortex Dodge & Mid-Air Hex Parry',
    timeRange:[10.4,14.2],
    summary:'High above the shattered stone spans, homing crimson fire orbs weave through wind rubble before Dusk counters into Ivory\'s mid-air Dawn Crest shield.',
    blocks:['blk-orbital-helix','blk-fracture-debris','bolide:heart-of-the-asteroid','bastion:dawn-crest']
  }),
  Object.freeze({
    id:'aw-act-5',act:'Act V',title:'Sweeping Crimson Flame Torrent',
    timeRange:[14.2,17.2],
    summary:'Hovering aloft, Ivory rains a colossal flamethrower inferno across the aqueduct ruins while Dusk sprints behind billowing blast dust.',
    blocks:['blk-inferno-plume','blk-fire-stream','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-6',act:'Act VI',title:'Colossal Fire Inferno Dome & Meadow Scorch',
    timeRange:[17.2,20.4],
    summary:'A volcanic crimson Cinder Sphere & Crater Burst engulfs the entire aqueduct basin, scorching the meadow black as Ivory descends from above.',
    blocks:['kiln:cinder-sphere','kiln:noon-eclipse','blk-crater-burst','blk-ground-wave']
  }),
  Object.freeze({
    id:'aw-act-7',act:'Act VII',title:'Charred Grass Landing & Smoke-Veil Ambush',
    timeRange:[20.4,24.2],
    summary:'Silhouetted against rising embers, Ivory touches down softly—only for Dusk to materialize from dark blast smoke centimeters behind her head.',
    blocks:['blk-ember-stream','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-8',act:'Act VIII',title:'Point-Blank Standoff & Lethal Staff Charge',
    timeRange:[24.2,32.4],
    summary:'Razor-tense close-ups bathed in floating embers as Dusk\'s crystal staff tip charges incandescent white-cyan behind Ivory\'s collar.',
    blocks:['blk-ember-stream','blk-charge-orb']
  }),
  Object.freeze({
    id:'aw-act-9',act:'Act IX',title:'Spinning Dodge Roll & Barrier Shatter Counter',
    timeRange:[32.4,35.8],
    summary:'Ivory spin-rolls underneath the point-blank Zoltraak beam and blasts Dusk at point-blank range, cracking and shattering Dusk\'s Sovereign Hex Shield.',
    blocks:['blk-beam-tube','blk-impact-flash','electric:sky-strike','bastion:sovereign-mirror','blk-hex-barrier']
  }),
  Object.freeze({
    id:'aw-act-10',act:'Act X',title:'Nuclear Sun-Dome Ignition & Cloud Spire',
    timeRange:[35.8,40.4],
    summary:'An incandescent nuclear dome detonates behind the shattered arches, sending a plasma spire punching straight up through the twilight cloud sea.',
    blocks:['judgment:second-sun','conflux:clash-of-tides','blk-cloud-parting-blast']
  }),
  Object.freeze({
    id:'aw-act-11',act:'Act XI',title:'Cloud-Parting Shockwave & Clear Sky Horizon',
    timeRange:[40.4,47.5],
    summary:'The supersonic Mach condensation ring tears the sunset cloud deck apart into a wide circular blue opening over the quiet charred valley.',
    blocks:['blk-cloud-parting-blast']
  }),
  Object.freeze({
    id:'aw-act-12',act:'Act XII',title:'Aftermath Silence & Butterfly on Violet Flower',
    timeRange:[47.5,62.4],
    summary:'Serene dusk pullback from Ivory to charred earth where a solitary violet wildflower sways as a translucent white butterfly glides down to alight.',
    blocks:['blk-butterfly-flower']
  })
])

export const SCENES=Object.freeze([
  Object.freeze({
    id:'archmage-gothic-duel',
    ref:'scene:archmage-gothic-duel',
    file:'scenes/archmage-gothic-duel.scene.json',
    name:'Archmage Gothic Duel',
    subtitle:'Full 44s 1:1 Choreography · Monumental Cathedral & Flagship Socket-Driven VFX',
    description:'Every flagship shield, thunderstorm, inferno cinder-sphere, water dragon, sky-strike lightning, black hole, twin vortex, and climax beam clash is physically emitted from Ivory Archmage and Nocturne Witch sockets inside a 72m moonlit Gothic cathedral.',
    category:'Anime Duels',
    categoryKey:'anime-duels',
    scale:'epic',
    stage:'Moonlit Gothic Cathedral (2.5x)',
    duration:44.0,
    shotCount:32,
    actorCount:66,
    reference:'6ij3gCop92D5RIL0.mp4 · 1:1 44s',
    addedAt:'2026-12-18',
    palette:['#0c1424','#ffae38','#44d8ff'],
    actors:Object.freeze([
      Object.freeze({as:'ivory_mage',label:'Ivory Archmage',style:'archmage_ivory',weapon:'crescent_staff',side:'Left'}),
      Object.freeze({as:'nocturne_witch',label:'Nocturne Witch',style:'archmage_witch',weapon:'crystal_staff',side:'Right'})
    ]),
    flagshipPacks:Object.freeze(['bastion','aureole','electric','current','kiln','conflux','fracture','judgment','rift','volley','bolide']),
    tags:Object.freeze(['1:1','44s','anime-duel','socket-driven','sakuga','smooth-camera','cathedral','flagship']),
    chapters:ARCHMAGE_DUEL_CHAPTERS
  }),
  Object.freeze({
    id:'meadow-aqueduct-duel',
    ref:'scene:meadow-aqueduct-duel',
    file:'scenes/meadow-aqueduct-duel.scene.json',
    name:'Meadow Aqueduct Duel',
    subtitle:'Full 62.4s 1:1 Choreography · Sunset Flower Meadow, Ruined Aqueduct & Cloud-Parting Climax',
    description:'Ivory Archmage vs Dusk Archmage across a sunset meadow and 7-arch Roman aqueduct: supersonic ribbon salvos, ground-sweeping crimson beam, volcanic inferno dome, smoke-veil point-blank ambush, spin-dodge barrier shatter, cloud-parting nuclear dome, and a white butterfly landing on a lone violet flower.',
    category:'Anime Duels',
    categoryKey:'anime-duels',
    scale:'epic',
    stage:'Sunset Meadow & Ruined Aqueduct',
    duration:62.4,
    shotCount:27,
    actorCount:37,
    reference:'Aw_oCuXGMLYwnisp.mp4 · 1:1 62.4s',
    addedAt:'2026-12-18',
    palette:['#18142c','#ff5424','#ffe8a6'],
    actors:Object.freeze([
      Object.freeze({as:'ivory_mage',label:'Ivory Archmage',style:'archmage_ivory',weapon:'crescent_staff',side:'Left'}),
      Object.freeze({as:'dusk_mage',label:'Dusk Archmage',style:'archmage_dusk',weapon:'crystal_staff',side:'Right'})
    ]),
    flagshipPacks:Object.freeze(['bastion','volley','bolide','kiln','electric','judgment','conflux']),
    tags:Object.freeze(['1:1','62s','anime-duel','meadow','aqueduct','cloud-parting','butterfly','ambush']),
    chapters:MEADOW_AQUEDUCT_CHAPTERS
  })
])

export const SCENE_BY_ID=Object.freeze(Object.fromEntries(SCENES.map(s=>[s.id,s])))

const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')

export function sceneStages(list=SCENES){
  return [...new Set(list.map(s=>s.stage).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en'))
}

export function sceneCategoryCounts(favorites=new Set(),list=SCENES){
  const counts={all:list.length,favorites:0}
  for(const [k] of SCENE_CATEGORIES)if(k!=='all')counts[k]=0
  for(const sc of list){
    if(favorites.has(sc.id))counts.favorites++
    if(sc.categoryKey&&Object.hasOwn(counts,sc.categoryKey))counts[sc.categoryKey]++
  }
  return counts
}

export function queryScenes({category='all',query='',stage='all',sort='featured',favorites=new Set()}={},list=SCENES){
  const q=fold(query).trim()
  const out=list.filter(sc=>{
    if(category==='favorites'&&!favorites.has(sc.id))return false
    if(category!=='all'&&category!=='favorites'&&sc.categoryKey!==category)return false
    if(stage!=='all'&&sc.stage!==stage)return false
    if(!q)return true
    const hay=fold([
      sc.id,sc.name,sc.subtitle,sc.description,sc.category,sc.stage,sc.reference,
      ...(sc.tags??[]),
      ...(sc.flagshipPacks??[]),
      ...(sc.actors??[]).map(a=>a.label+' '+a.weapon),
      ...(sc.chapters??[]).flatMap(c=>[c.act,c.title,c.summary,...(c.blocks??[])])
    ].join(' '))
    return q.split(/\s+/).every(tok=>hay.includes(tok))
  })
  if(sort==='name')out.sort((a,b)=>a.name.localeCompare(b.name,'en'))
  else if(sort==='longest')out.sort((a,b)=>b.duration-a.duration||a.name.localeCompare(b.name,'en'))
  else if(sort==='shortest')out.sort((a,b)=>a.duration-b.duration||a.name.localeCompare(b.name,'en'))
  else if(sort==='acts')out.sort((a,b)=>(b.chapters?.length??0)-(a.chapters?.length??0)||a.name.localeCompare(b.name,'en'))
  return out
}
