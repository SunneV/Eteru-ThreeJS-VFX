import {searchOf} from '../core/registry.js'
import {idOfKey} from './collection.js'

// Reviewed hero examples. Each entry is addressable, including variants
// that normally live under a cluster card.
const restoredKeys=[
  'classic:demon-stride','classic:arrow-in-flight','classic:great-waterfall','classic:muddy-footsteps',
  'classic:divine-hammer','classic:wings-of-fire','classic:arcane-mandalas','classic:party-dome',
  'elemental:moonlit-pool-source','blade:rock-splitter-iron','rift:spatial-rift-andromeda','classic:campfire',
  'classic:sword-slash','classic:deep-snow','classic:snow-tracks','classic:flaming-hoofprints',
  'classic:wind-ribbons','classic:maelstrom','classic:crystal-bloom','classic:paladins-halo',
  'classic:arcane-bubble','classic:arena-supernova','classic:line-warning','elemental:pressure-pulse-source',
  'empower:weapon-infusion-amber','empower:ascension-amber','classic:envenomed-blade','classic:whirlpool',
  'classic:runic-buckler','classic:cathedral-ward','classic:ice-barrier','classic:cracking-ward',
  'classic:ward-renewal','classic:petal-shield','classic:dome-of-silence','classic:camp-ward',
  'classic:dusty-footsteps','classic:diving-splash','plumes:foundry-stack-thin-wisp','plumes:volcano-thin-wisp',
  'cataclysm:collision-of-ashes','tracks:hiking-boots-embers','tracks:horse-hooves-embers','tracks:demon-hooves-embers',
  'classic:phoenix-summoning','classic:electric-wings','classic:angelic-wings','classic:winged-boots'
]
const studyKeys=['current:heart-of-the-tide','aureole:golden-firmament','kiln:cinder-sphere','kiln:windblown-flame']
export const restoredIds=restoredKeys.map(idOfKey)
const restoredSet=new Set(restoredIds)
export const isRestored=e=>restoredSet.has(e.id)
export const studyIds=studyKeys.map(idOfKey)
export const isStudy=e=>!!searchOf(e).study
export const clipIndex=e=>({aureole:1,current:2,kiln:e.variant<6?3:4})[e.kind]
