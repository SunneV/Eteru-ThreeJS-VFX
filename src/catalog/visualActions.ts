import {idOfKey} from './collection.js'

// Curated visual motifs can cross equipment and renderer families. Match a
// published recipe before family deduplication, including an exact variation.
type VisualAction=[key:string,label:string,searchTerms:string,presets:string[]]
export const visualActions:VisualAction[]=[
  ['dissolve','Dissolve & vanish','zanik rozpad dezintegracja',[
    'classic:disintegration','classic:pixel-dissolve','classic:dissolving-weapon',
    'classic:broken-illusion','classic:dismiss-summon','classic:return-to-earth'
  ]],
  ['warp','Blink & teleport','teleportacja przeskok',[
    'classic:arcane-blink','classic:shadowstep','classic:lightning-step','classic:flame-step',
    'classic:flock-step','classic:pool-step','classic:stone-step','classic:portal-crossing',
    'classic:broken-teleport','classic:recall','ritual:teleport-mishap'
  ]],
  ['conduct','Conduct electricity','przewodzenie przewodnictwo prąd',[
    'classic:water-conduction','classic:charged-puddle','vault:conductors-arch',
    'biome:conductor-tree','frontier:wet-armor-arc','tempest:water-conductor',
    'siege:five-conductors','conflux:giants-conductor','electric:conductor-chain','electric:lichtenberg-figure'
  ]],
  ['freeze','Freeze & crystallize','zamarzanie zamrażanie krystalizacja',[
    'classic:freezing-lake','classic:creeping-freeze','classic:frost-beam','classic:frozen-wave',
    'classic:frozen-weapon','classic:frozen-shackles','classic:cryogenic-burst','classic:ice-age',
    'biome:frozen-root','celestia:frozen-quiver','tempest:bay-freeze','judgment:heart-of-permafrost'
  ]],
  ['absorb','Drain & absorb','drenaż pochłanianie pochlanianie wysysanie',[
    'classic:mana-drain','classic:soul-drain','classic:blood-drain','classic:heat-drain',
    'classic:spell-absorption','classic:water-barrier','classic:shadow-barrier',
    'frontier:the-absorber','bastion:atlantean-ring'
  ]],
  ['deflect','Parry & reflect','parowanie odbicie odbijanie',[
    'classic:perfect-parry','classic:projectile-deflection','classic:lightning-deflection',
    'classic:spell-reflection','classic:wind-barrier','spirit:lightning-parry',
    'frontier:bolt-deflection','tempest:jet-deflection','duel:trial-of-three-blades','aureole:solstice-eye'
  ]],
  ['quench','Quench & steam','gaszenie hartowanie para',[
    'classic:steam-after-rain','classic:hot-springs','classic:steam-vent','classic:quenching-a-blade',
    'classic:doused-flame','classic:scalding-steam','frontier:quench','conflux:clash-of-tides'
  ]],
  ['regrow','Regrow & bloom','odrost rozkwit odrodzenie',[
    'classic:regrowth','classic:tree-awakening','classic:lotus-of-light','vault:rebirth-seed',
    'ritual:garden-rebirth','babylon:seed-in-motion'
  ]]
]

const byPreset=new Map()
for(const [action,title,aliases,keys] of visualActions){
  for(const key of keys){
    const id=idOfKey(key)
    if(!id)throw Error('Unknown visual action reference '+key)
    if(!byPreset.has(id))byPreset.set(id,[])
    byPreset.get(id).push({action,words:title+' '+aliases})
  }
}
const none=Object.freeze([])
export const visualActionsOf=e=>byPreset.get(e.id)??none
