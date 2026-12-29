// Every pack once, in release order: the order fixes the legacy category
// numbers of saved projects. Lazy loading comes later; for now each entry is
// a plain descriptor import.
import vault from './vault/pack.js'
import spirit from './spirit/pack.js'
import biome from './biome/pack.js'
import frontier from './frontier/pack.js'
import celestia from './celestia/pack.js'
import mythos from './mythos/pack.js'
import gesture from './gesture/pack.js'
import grimoire from './grimoire/pack.js'
import curse from './curse/pack.js'
import pyre from './pyre/pack.js'
import prism from './prism/pack.js'
import breath from './breath/pack.js'
import tempest from './tempest/pack.js'
import psyche from './psyche/pack.js'
import umbra from './umbra/pack.js'
import ritual from './ritual/pack.js'
import duel from './duel/pack.js'
import babylon from './babylon/pack.js'
import bastion from './bastion/pack.js'
import tide from './tide/pack.js'
import combinations from '../effects/ballistics/pack.js'
import judgment from './judgment/pack.js'
import bolide from './bolide/pack.js'
import siege from './siege/pack.js'
import conflux from './conflux/pack.js'
import fracture from './fracture/pack.js'
import aureole from './aureole/pack.js'
import current,{breaker} from './current/pack.js'
import kiln from './kiln/pack.js'
import electric from './electric/pack.js'
import atelier from './atelier/pack.js'
import atlas from './atlas/pack.js'
import legends from './legends/pack.js'
import ultimates from './ultimates/pack.js'
import grove from './grove/pack.js'
import archmage from './archmage/pack.js'
import wonders from './wonders/pack.js'
import space from './space/pack.js'
import flags from './flags/pack.js'
import dragons from './dragons/pack.js'

export const packs=[
  vault,spirit,biome,frontier,celestia,mythos,gesture,grimoire,curse,pyre,prism,breath,tempest,psyche,umbra,
  ritual,duel,babylon,bastion,tide,combinations,judgment,bolide,siege,conflux,fracture,aureole,current,kiln,
  electric,breaker,atelier,legends,atlas,ultimates,grove,archmage,wonders,flags,space,dragons
]
