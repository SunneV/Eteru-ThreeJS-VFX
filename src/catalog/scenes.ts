import {foldSearch as fold} from './searchText.js'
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
    id:'act-1',act:'Act I',title:'Across the nave',
    timeRange:[0,1.96],
    summary:'The camera crosses the moonlit cathedral and closes in on the emerald eyes of Nocturne Witch.',
    blocks:['blk-dust-shaft']
  }),
  Object.freeze({
    id:'act-2',act:'Act II',title:'The deflected lance',
    timeRange:[1.96,4],
    summary:'Ivory fires from the tip of her crescent staff. A tilted pane of glass throws the golden beam into a column, and the column comes down.',
    blocks:['blk-sun-orb','blk-force-beam','blk-ward-glass','bastion:sovereign-mirror','blk-volume-plume']
  }),
  Object.freeze({
    id:'act-3',act:'Act III',title:'A volley against the shield',
    timeRange:[4,8.94],
    summary:'Ice bolts streak from the rune circle. Ivory raises a golden wall and runs through the barrage.',
    blocks:['aureole:golden-firmament','blk-spell-circle','blk-comet-volley','blk-wind-crescent','bastion:dawn-crest','blk-ward-glass']
  }),
  Object.freeze({
    id:'act-4',act:'Act IV',title:'A narrow escape',
    timeRange:[8.94,11.308],
    summary:'A flash of black and white cuts to Nocturne ducking under a beam. Sparks scatter as she slides.',
    blocks:['blk-force-beam','blk-spark-burst','blk-volume-plume']
  }),
  Object.freeze({
    id:'act-5',act:'Act V',title:'Lightning at the staff tip',
    timeRange:[11.308,15.092],
    summary:'Nocturne evades the seekers and strikes the floor with her staff. Lightning races across the stone.',
    blocks:['blk-comet-volley','blk-aether-loom','electric:vertical-lightning','electric:summit-thunderstorm','blk-ground-wave','blk-ground-crack']
  }),
  Object.freeze({
    id:'act-6',act:'Act VI',title:'Fire meets water',
    timeRange:[15.092,22.792],
    summary:'Ivory leaps to the vaults and aims a stream of fire down the nave. A spiral of water turns the flames to steam.',
    blocks:['kiln:cinder-sphere','blk-inferno-plume','current:heart-of-the-tide','blk-water-serpent','blk-spell-circle']
  }),
  Object.freeze({
    id:'act-7',act:'Act VII',title:'Inside the golden rings',
    timeRange:[22.792,24.288],
    summary:'The camera circles Nocturne as golden rings turn behind her.',
    blocks:['blk-spell-circle','blk-flight-wake']
  }),
  Object.freeze({
    id:'act-8',act:'Act VIII',title:'Chase above the chandelier',
    timeRange:[24.288,28.996],
    summary:'The pair weave past the chandelier. Its chain breaks as violet lightning cuts across the hall.',
    blocks:['blk-flight-wake','electric:sky-strike','blk-force-beam','blk-crescent-wave']
  }),
  Object.freeze({
    id:'act-9',act:'Act IX',title:'The falling vault',
    timeRange:[28.996,31.196],
    summary:'A rotating seal fires two volleys of ice from its core. The vault breaks above the mages.',
    blocks:['judgment:meridian-halo','blk-spell-circle','blk-sun-orb','blk-comet-volley','fracture:firmament-cleaver']
  }),
  Object.freeze({
    id:'act-10',act:'Act X',title:'The black hole',
    timeRange:[31.196,33.616],
    summary:'Ivory opens a rift in her palm. The falling rubble spirals inward.',
    blocks:['blk-charge-orb','blk-event-horizon']
  }),
  Object.freeze({
    id:'act-11',act:'Act XI',title:'Countercurrents',
    timeRange:[33.616,35.288],
    summary:'Nocturne braces against two opposing vortices in the nave.',
    blocks:['blk-twin-gale']
  }),
  Object.freeze({
    id:'act-12',act:'Act XII',title:'A second sun',
    timeRange:[35.288,40.392],
    summary:'A fiery sphere grows at the tip of the crescent staff. Five runic rings converge around the opposing crystal.',
    blocks:['blk-sun-orb','blk-spell-circle','blk-impact-flash']
  }),
  Object.freeze({
    id:'act-13',act:'Act XIII',title:'The beam clash',
    timeRange:[40.392,45.15],
    summary:'The two mages rise to the same height. Gold and blue beams collide, the core swells and a nova throws them both down.',
    blocks:['blk-force-clash','blk-arc-lightning','blk-spark-burst','blk-nova-burst']
  }),
  Object.freeze({
    id:'act-14',act:'Act XIV',title:'The rose window falls',
    timeRange:[45.15,52],
    summary:'The blast breaks the rose window. The last column falls, and two mages stand in the moonlight.',
    blocks:['blk-nova-burst']
  })
])

export const MEADOW_AQUEDUCT_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'aw-act-1',act:'Act I',title:'At sunset',
    timeRange:[0,4.03],
    summary:'Across the wildflowers, Dusk gathers energy at the crystal tip of her staff.',
    blocks:['blk-dust-shaft','blk-sun-orb','blk-spell-circle']
  }),
  Object.freeze({
    id:'aw-act-2',act:'Act II',title:'Glass against the volley',
    timeRange:[4.03,7.05],
    summary:'Eleven blue bolts tear through the grass. Each hit lights a separate section of the glass wall.',
    blocks:['blk-comet-volley','blk-ward-glass']
  }),
  Object.freeze({
    id:'aw-act-3',act:'Act III',title:'Cut through the arches',
    timeRange:[7.05,10.24],
    summary:'Ivory aims a ruby beam across the stonework. Dusk vaults over the collapsing arch.',
    blocks:['blk-sun-orb','blk-spell-circle','blk-force-beam','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-4',act:'Act IV',title:'Midair parry',
    timeRange:[10.24,13.94],
    summary:'Dusk dodges the red tracers and fires back. Ivory tilts a shield to deflect the beam overhead.',
    blocks:['blk-comet-volley','blk-ward-glass','blk-force-beam','blk-flight-wake']
  }),
  Object.freeze({
    id:'aw-act-5',act:'Act V',title:'The burning pier',
    timeRange:[13.94,17.02],
    summary:'Fire pours from the crescent staff into a support. Dusk races past the smoke.',
    blocks:['blk-force-beam','blk-nova-burst','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-6',act:'Act VI',title:'Pillar of fire',
    timeRange:[17.02,20.37],
    summary:'An eruption sends a shockwave across the meadow beneath Ivory.',
    blocks:['blk-nova-burst','blk-ember-stream','blk-fire-stream']
  }),
  Object.freeze({
    id:'aw-act-7',act:'Act VII',title:'An ambush in the smoke',
    timeRange:[20.37,24.91],
    summary:'Dusk emerges behind Ivory as she lands among the embers.',
    blocks:['blk-ember-stream','blk-fire-stream','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-8',act:'Act VIII',title:'At close range',
    timeRange:[24.91,32.87],
    summary:'The crystal glows behind Ivory. She closes her eyes and waits for the shot.',
    blocks:['blk-ember-stream','blk-sun-orb','blk-spell-circle']
  }),
  Object.freeze({
    id:'aw-act-9',act:'Act IX',title:'The counter',
    timeRange:[32.87,35.76],
    summary:'Ivory ducks beneath the beam and spins. The staves meet before one last bolt shatters the amber shield.',
    blocks:['blk-force-beam','blk-force-clash','blk-ward-glass','blk-comet-volley']
  }),
  Object.freeze({
    id:'aw-act-10',act:'Act X',title:'Above the clouds',
    timeRange:[35.76,40.65],
    summary:'The blast flattens the remaining arches, then breaks through the cloud layer.',
    blocks:['blk-nova-burst','blk-cloud-parting-blast']
  }),
  Object.freeze({
    id:'aw-act-11',act:'Act XI',title:'The sky opens',
    timeRange:[40.65,47.62],
    summary:'A ring passes through the clouds. Sunlight returns to the charred valley.',
    blocks:['blk-cloud-parting-blast','blk-volume-plume']
  }),
  Object.freeze({
    id:'aw-act-12',act:'Act XII',title:'A single violet',
    timeRange:[47.62,62.4],
    summary:'The camera draws back from Ivory. A luminous butterfly lands on the last flower.',
    blocks:['blk-volume-plume','blk-butterfly-flower']
  })
])

export const CHRISTMAS_EVE_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'ce-act-1',act:'Act I',title:'A spark in the snow',
    timeRange:[0,5],
    summary:'Fire writes the greeting once. Then a spark sinks into the snow, and a tree grows out of it.',
    blocks:[]
  }),
  Object.freeze({
    id:'ce-act-2',act:'Act II',title:'Glass and lamps',
    timeRange:[5,13],
    summary:'Ornaments run down the boughs, gifts land under them, and light climbs the garland.',
    blocks:[]
  }),
  Object.freeze({
    id:'ce-act-3',act:'Act III',title:'The great star',
    timeRange:[13,18.3],
    summary:'The star opens at the top of the tree. Its fire writes Merry Christmas.',
    blocks:[]
  }),
  Object.freeze({
    id:'ce-act-4',act:'Act IV',title:'Ten gifts',
    timeRange:[18.3,42.37],
    summary:'Gift after gift bursts open on the beat, and a living wonder grows out of the light.',
    blocks:[]
  }),
  Object.freeze({
    id:'ce-act-5',act:'Act V',title:'Merry Christmas',
    timeRange:[42.37,48.97],
    summary:'The star opens once more, and the wishes burn over the snow.',
    blocks:[]
  })
])

export const NEW_YEAR_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'ny-act-1',act:'Act I',title:'Twelve ticks',
    timeRange:[0,9.6],
    summary:'A clock of light counts the last seconds. Every tick sends golden sparks into the glass.',
    blocks:[]
  }),
  Object.freeze({
    id:'ny-act-2',act:'Act II',title:'The breath',
    timeRange:[9.6,12.8],
    summary:'The hands meet and everything falls silent. Then the glass cracks.',
    blocks:[]
  }),
  Object.freeze({
    id:'ny-act-3',act:'Act III',title:'Greetings to the world',
    timeRange:[12.8,56],
    summary:'The clock breaks. Fireworks write Happy New Year in sixteen languages, and thousands of sparks form a waving flag above every greeting.',
    blocks:[]
  }),
  Object.freeze({
    id:'ny-act-4',act:'Act IV',title:'The new year',
    timeRange:[56,67.2],
    summary:'The year catches fire over the clearing, pours sparks and opens once more.',
    blocks:[]
  })
])

export const SUMMONS_DUEL_CHAPTERS=Object.freeze([
  Object.freeze({
    id:'sd-act-1',act:'Act I',title:'Hand against hand',
    timeRange:[0,12.8],
    summary:'Both mages fight over the lake: bolts and comets on their wards, fire against lightning.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-2',act:'Act II',title:'The incantation',
    timeRange:[12.8,20],
    summary:'Every beat burns a sign into the lake. The signs rise and lock into a ring.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-3',act:'Act III',title:'The machine',
    timeRange:[20,29.2],
    summary:'Three greater rings are built. The greatest two touch and drive each other.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-4',act:'Act IV',title:'Fire and storm',
    timeRange:[29.2,38.8],
    summary:'A phoenix tears out of the wheel of fire, a dragon out of the wheel of storm.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-5',act:'Act V',title:'The lake cut open',
    timeRange:[38.8,47.6],
    summary:'Two beams race at each other through the lake. Balls of fire hunt the dragon, and it answers.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-6',act:'Act VI',title:'Full force',
    timeRange:[47.6,55.6],
    summary:'A hundred metres apart they turn into two shots and strike each other at full speed.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-7',act:'Act VII',title:'Feathers and flame',
    timeRange:[55.6,71.2],
    summary:'Burning feathers rain down, a thin ray hunts the phoenix, and her flame answers.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-8',act:'Act VIII',title:'Claw in claw',
    timeRange:[71.2,84],
    summary:'They race past each other over the water, lock their claws and fall.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-9',act:'Act IX',title:'Beam after beam',
    timeRange:[84,103.2],
    summary:'Eight beams cross the valley, and each time one of them slips past the light.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-10',act:'Act X',title:'River against river',
    timeRange:[103.2,125.6],
    summary:'Two thin rays meet and open into rivers. The ball between them goes off.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-11',act:'Act XI',title:'Reborn',
    timeRange:[125.6,138.4],
    summary:'She comes back in a pillar of fire. The dragon drinks the storm.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-12',act:'Act XII',title:'Round the tornado',
    timeRange:[138.4,151.2],
    summary:'Blow after blow they climb round the storm and break through the clouds.',
    blocks:[]
  }),
  Object.freeze({
    id:'sd-act-13',act:'Act XIII',title:'One light',
    timeRange:[151.2,166.4],
    summary:'Both fall into each other out of the clouds. A feather and a spark become one light.',
    blocks:[]
  })
])

export const SCENES=Object.freeze([
  Object.freeze({
    id:'archmage-gothic-duel',
    ref:'scene:archmage-gothic-duel',
    file:'scenes/archmage-gothic-duel.scene.json',
    name:'Archmage Gothic Duel',
    subtitle:'A duel beneath the cathedral vaults',
    themes:Object.freeze(['Spell duels','Gothic night','Beam clash']),
    description:'Trace the first shot from the staff to the shield and into a stone pillar. Follow the mages up to the chandelier, through the beam clash and into the nova that breaks the rose window.',
    category:'Anime Duels',
    categoryKey:'anime-duels',
    scale:'epic',
    stage:'Moonlit Gothic Cathedral (2.5x)',
    duration:52,
    shotCount:38,
    actorCount:63,
    reference:'6ij3gCop92D5RIL0.mp4 · 44s',
    addedAt:'2026-12-18',
    palette:['#0c1424','#ffae38','#44d8ff'],
    actors:Object.freeze([
      Object.freeze({as:'ivory_mage',label:'Ivory Archmage',style:'archmage_ivory',weapon:'crescent_staff',side:'Left'}),
      Object.freeze({as:'nocturne_witch',label:'Nocturne Witch',style:'archmage_witch',weapon:'crystal_staff',side:'Right'})
    ]),
    flagshipPacks:Object.freeze(['bastion','aureole','electric','current','kiln','fracture','judgment']),
    tags:Object.freeze(['52s','anime-duel','socket-driven','sakuga','smooth-camera','cathedral','flagship']),
    chapters:ARCHMAGE_DUEL_CHAPTERS
  }),
  Object.freeze({
    id:'meadow-aqueduct-duel',
    ref:'scene:meadow-aqueduct-duel',
    file:'scenes/meadow-aqueduct-duel.scene.json',
    name:'Meadow Aqueduct Duel',
    subtitle:'Two mages at sunset',
    themes:Object.freeze(['Spell duels','Sunset meadow','Ambush']),
    description:'Follow a volley across the meadow, a midair parry, and a close-range counter that tears open the sky.',
    category:'Anime Duels',
    categoryKey:'anime-duels',
    scale:'epic',
    stage:'Sunset Meadow & Ruined Aqueduct',
    duration:62.4,
    shotCount:34,
    actorCount:37,
    reference:'Aw_oCuXGMLYwnisp.mp4 · 62.4s',
    addedAt:'2026-12-18',
    palette:['#18142c','#ff5424','#ffe8a6'],
    actors:Object.freeze([
      Object.freeze({as:'ivory_mage',label:'Ivory Archmage',style:'archmage_ivory',weapon:'crescent_staff',side:'Left'}),
      Object.freeze({as:'dusk_mage',label:'Dusk Archmage',style:'archmage_dusk',weapon:'crystal_staff',side:'Right'})
    ]),
    flagshipPacks:Object.freeze([]),
    tags:Object.freeze(['62s','cel-dummy','staff','ricochet','anime-duel','meadow','aqueduct','cloud-parting','butterfly','ambush']),
    chapters:MEADOW_AQUEDUCT_CHAPTERS
  }),
  Object.freeze({
    id:'christmas-eve',
    ref:'scene:christmas-eve',
    file:'scenes/christmas-eve.scene.json',
    name:'Christmas Eve',
    subtitle:'A tree, a star and ten gifts',
    themes:Object.freeze(['Christmas','Winter night','Living wonders']),
    description:'A tree grows out of the snow, a great star opens at its top, and ten gifts burst open to the music. A living wonder comes out of each.',
    category:'Spell Showcases',
    categoryKey:'spell-showcases',
    scale:'epic',
    stage:'Snowy Highlands at Night',
    duration:48.9667,
    shotCount:12,
    actorCount:15,
    addedAt:'2026-12-24',
    palette:['#d0521a','#ffb03e','#fff2cf'],
    actors:Object.freeze([]),
    flagshipPacks:Object.freeze(['wonders']),
    tags:Object.freeze(['49s','christmas','tree','star','gifts','snow','music','living-wonders']),
    chapters:CHRISTMAS_EVE_CHAPTERS
  }),
  Object.freeze({
    id:'new-year',
    ref:'scene:new-year',
    file:'scenes/new-year.scene.json',
    name:'Happy New Year',
    subtitle:'Twelve ticks, sixteen languages, one burning year',
    themes:Object.freeze(['New Year','Fireworks','Sixteen languages']),
    description:'A clock of light counts the last twelve seconds and breaks. The camera flies through fireworks that write Happy New Year in sixteen languages. Their sparks form the waving flag of every country. Then the new year burns in the night.',
    category:'Spell Showcases',
    categoryKey:'spell-showcases',
    scale:'epic',
    stage:'Highlands at Midnight',
    duration:67.2,
    shotCount:3,
    actorCount:64,
    addedAt:'2026-12-31',
    palette:['#7a1fd0','#ffb03e','#fff2cf'],
    actors:Object.freeze([]),
    flagshipPacks:Object.freeze(['wonders']),
    tags:Object.freeze(['67s','new-year','clock','midnight','fireworks','flags','languages','music']),
    chapters:NEW_YEAR_CHAPTERS
  }),
  Object.freeze({
    id:'duel-of-the-summons',
    ref:'scene:duel-of-the-summons',
    file:'scenes/duel-of-the-summons.scene.json',
    name:'Duel of the Summons',
    subtitle:'A phoenix against a storm dragon',
    themes:Object.freeze(['Spell duels','Night lake','Beam clash']),
    description:'Two spirits of flame write burning signs into a night lake. The signs lock into great rings that drive each other like one machine. A phoenix and a storm dragon are born, race, claw and burn at each other. One last blow leaves a single light over the water.',
    category:'Boss Encounters',
    categoryKey:'boss-encounters',
    scale:'epic',
    stage:'Still Lake at Night',
    duration:166.4,
    shotCount:1,
    actorCount:1,
    addedAt:'2026-12-29',
    palette:['#ee3412','#ff9317','#2f9dff'],
    actors:Object.freeze([]),
    flagshipPacks:Object.freeze(['dragons']),
    tags:Object.freeze(['170s','duel','summon','phoenix','dragon','incantation','rings','lake','flagship']),
    chapters:SUMMONS_DUEL_CHAPTERS
  })
])

export const SCENE_BY_ID=Object.freeze(Object.fromEntries(SCENES.map(s=>[s.id,s])))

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

// Only the published catalog is immutable. Callers may edit their own lists.
const searchText=new WeakMap()
function searchable(scene){
  if(searchText.has(scene))return searchText.get(scene)
  const text=fold([
    scene.id,scene.name,scene.subtitle,scene.description,scene.category,scene.stage,scene.reference,
    ...(scene.tags??[]),...(scene.themes??[]),...(scene.flagshipPacks??[]),
    ...(scene.actors??[]).map(a=>a.label+' '+a.weapon),
    ...(scene.chapters??[]).flatMap(c=>[c.act,c.title,c.summary,...(c.blocks??[])])
  ].join(' '))
  if(SCENE_BY_ID[scene.id]===scene)searchText.set(scene,text)
  return text
}

export function queryScenes({category='all',query='',stage='all',sort='featured',favorites=new Set(),aliasesFor}:{
  category?:string,query?:string,stage?:string,sort?:string,favorites?:Set<string>,
  aliasesFor?:(scene:typeof SCENES[number])=>string
}={},list=SCENES){
  const words=fold(query).split(/\s+/).filter(Boolean)
  const out=list.filter(sc=>{
    if(category==='favorites'&&!favorites.has(sc.id))return false
    if(category!=='all'&&category!=='favorites'&&sc.categoryKey!==category)return false
    if(stage!=='all'&&sc.stage!==stage)return false
    if(!words.length)return true
    const text=searchable(sc)
    let extra
    return words.every(word=>text.includes(word)||(aliasesFor&&(extra??=fold(aliasesFor(sc))).includes(word)))
  })
  if(sort==='name')out.sort((a,b)=>a.name.localeCompare(b.name,'en'))
  else if(sort==='longest')out.sort((a,b)=>b.duration-a.duration||a.name.localeCompare(b.name,'en'))
  else if(sort==='shortest')out.sort((a,b)=>a.duration-b.duration||a.name.localeCompare(b.name,'en'))
  else if(sort==='acts')out.sort((a,b)=>(b.chapters?.length??0)-(a.chapters?.length??0)||a.name.localeCompare(b.name,'en'))
  return out
}
