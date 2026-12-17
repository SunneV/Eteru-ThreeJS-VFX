import {breakerCatalog} from './current/breakers.js'
import {electric,electricCatalog} from './electric/index.js'
import {kiln,kilnCatalog} from './kiln/index.js'
import {current,currentCatalog} from './current/index.js'
import {aureole,aureoleCatalog} from './aureole/index.js'
import {fracture,fractureCatalog} from './fracture/index.js'
import {conflux,confluxCatalog} from './conflux/index.js'
import {siege,siegeCatalog} from './siege/index.js'
import {bolide,bolideCatalog} from './bolide/index.js'
import {judgment,judgmentCatalog} from './judgment/index.js'
import {combinedCatalog} from '../effects/ballistics/catalog.js'
import {volley} from '../effects/collections/volley.js'
import {tide,tideCatalog} from './tide/index.js'
// Register each extension once. The order of previously released packs must be preserved.
import {vault,vaultCatalog} from './vault/index.js'
import {spirit,spiritCatalog} from './spirit/index.js'
import {biome,biomeCatalog} from './biome/index.js'
import {frontier,frontierCatalog} from './frontier/index.js'
import {celestia,celestiaCatalog} from './celestia/index.js'
import {mythos,mythosCatalog} from './mythos/index.js'
import {gesture} from './gesture/renderer.js'
import {gestureCatalog} from './gesture/catalog.js'
import {grimoire,grimoireCatalog} from './grimoire/index.js'
import {curse,curseCatalog} from './curse/index.js'
import {pyre,pyreCatalog} from './pyre/index.js'
import {prism,prismCatalog} from './prism/index.js'
import {breath,breathCatalog} from './breath/index.js'
import {tempest,tempestCatalog} from './tempest/index.js'
import {psyche,psycheCatalog} from './psyche/index.js'
import {umbra,umbraCatalog} from './umbra/index.js'
import {ritual,ritualCatalog} from './ritual/index.js'
import {duel,duelCatalog} from './duel/index.js'
import {babylon,babylonCatalog} from './babylon/index.js'
import {bastion} from './bastion/renderer.js'
import {bastionCatalog} from './bastion/catalog.js'

export const packs=[
  {kind:'vault',label:'Relic Vault',catalog:vaultCatalog,render:vault},
  {kind:'spirit',label:'Spirit Arts',catalog:spiritCatalog,render:spirit},
  {kind:'biome',label:'Living Biomes',catalog:biomeCatalog,render:biome},
  {kind:'frontier',label:'Vanguard Combat',catalog:frontierCatalog,render:frontier},
  {kind:'celestia',label:'Celestial Wings',catalog:celestiaCatalog,render:celestia},
  {kind:'mythos',label:'Arcane Summons',catalog:mythosCatalog,render:mythos},
  {kind:'gesture',label:'Kinetic Gestures',catalog:gestureCatalog,render:gesture},
  {kind:'grimoire',label:'Ancient Grimoire',catalog:grimoireCatalog,render:grimoire},
  {kind:'curse',label:'Cursed Seals',catalog:curseCatalog,render:curse},
  {kind:'pyre',label:'Pyrokinesis',catalog:pyreCatalog,render:pyre},
  {kind:'prism',label:'Neon Geometry',catalog:prismCatalog,render:prism},
  {kind:'breath',label:'Elemental Swordplay',catalog:breathCatalog,render:breath},
  {kind:'tempest',label:'High Sorcery',catalog:tempestCatalog,render:tempest},
  {kind:'psyche',label:'Psychic Force',catalog:psycheCatalog,render:psyche},
  {kind:'umbra',label:'Shadow Monarch',catalog:umbraCatalog,render:umbra},
  {kind:'ritual',label:'Grand Rituals',catalog:ritualCatalog,render:ritual},
  {kind:'duel',label:'Spellblade Duels',catalog:duelCatalog,render:duel},
  {kind:'babylon',label:'Astral Arsenal',catalog:babylonCatalog,render:babylon},
  {kind:'bastion',label:'Barriers',catalog:bastionCatalog,render:bastion},
  {kind:'tide',label:'Ocean',catalog:tideCatalog,render:tide},
  {kind:'volley',label:'Combinations',catalog:combinedCatalog,render:volley},
  {kind:'judgment',label:'Sky Judgments',catalog:judgmentCatalog,render:judgment},
  {kind:'bolide',label:'Meteors',catalog:bolideCatalog,render:bolide},
  {kind:'siege',label:'Sieges',catalog:siegeCatalog,render:siege},
  {kind:'conflux',label:'Elemental Clashes',catalog:confluxCatalog,render:conflux},
  {kind:'fracture',label:'Dimensional Fractures',catalog:fractureCatalog,render:fracture},
  {kind:'aureole',label:'Light Vaults',catalog:aureoleCatalog,render:aureole},
  {kind:'current',label:'Water Choreography',catalog:currentCatalog,render:current},
  {kind:'kiln',label:'Living Fire',catalog:kilnCatalog,render:kiln},
  {kind:'electric',label:'Electricity',catalog:electricCatalog,render:electric},
  {kind:'breaker',label:'Water Impacts',catalog:breakerCatalog,render:current}
]
export const packRenderers=Object.fromEntries(packs.map(p=>[p.kind,p.render]))
