export {ACTOR_SOCKETS,ACTOR_STYLES,BONE_NAMES,MOTION_CLIPS,clipPeak,solvePose} from './clips.js'
export {ACTOR_WEAPONS,buildWeaponMesh,getWeaponSocketOffsets} from './weapons.js'
export {createActor,sampleSocket} from './rig.js'
export {planActorBinding} from './bind.js'

import {clipPeak,solvePose} from './clips.js'
import {sampleSocket} from './rig.js'

export const actorSolver=Object.freeze({clipPeak,solvePose,sampleSocket})
