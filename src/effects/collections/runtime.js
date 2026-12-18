// Heavy runtime descriptors of the eight collections.
import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {volley} from './volley.js'
import {plumes} from './plumes.js'
import {cataclysm} from './cataclysm.js'
import {elemental} from './elemental.js'
import {blade} from './blade.js'
import {tracks} from './tracks.js'
import {rift} from './rift.js'
import {empower} from './empower.js'
import {volleyCamera} from '../ballistics/camera.js'
import {drawBlade,drawVolley} from '../ballistics/combat.js'
import {volleyPick} from '../ballistics/pick.js'
import {drawNature} from '../../engine/flat/nature.js'
import {riftFlat} from '../../engine/flat/portal.js'

export const collectionRuntimes=[
  definePackRuntime({key:'volley',kinds:[defineRuntime({kind:'volley',render:volley,flat:drawVolley,pick:volleyPick,camera:volleyCamera})]}),
  definePackRuntime({key:'plumes',kinds:[defineRuntime({kind:'plumes',render:plumes,look:{light:2},flat:drawNature,camera:{rig:'smoke',calm:true,slope:1}})]}),
  definePackRuntime({key:'cataclysm',kinds:[defineRuntime({kind:'cataclysm',render:cataclysm,look:{light:19},camera:{rig:'blast',shot:'rise'}})]}),
  definePackRuntime({key:'elemental',kinds:[defineRuntime({kind:'elemental',render:elemental,camera:{rig:'elemental'},loopRestart:true})]}),
  definePackRuntime({key:'blade',kinds:[defineRuntime({kind:'blade',render:blade,flat:drawBlade,camera:{rig:'edge',shot:'track'}})]}),
  definePackRuntime({key:'tracks',kinds:[defineRuntime({kind:'tracks',render:tracks,look:{close:true,light:2.5},flat:drawNature,camera:{rig:'trail',calm:true},loopRestart:true})]}),
  definePackRuntime({key:'rift',kinds:[defineRuntime({kind:'rift',render:rift,look:{light:13},flat:riftFlat,camera:{rig:'portal'}})]}),
  definePackRuntime({key:'empower',kinds:[defineRuntime({kind:'empower',render:empower,camera:{rig:'aura'}})]})
]
