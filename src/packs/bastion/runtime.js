import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawBarrier,bastionPick} from './flat.js'
import {bastionCamera} from './camera.js'
import {bastion} from './renderer.js'

export default definePackRuntime({key:'bastion',kinds:[defineRuntime({kind:'bastion',render:bastion,look:{steady:true},flat:drawBarrier,pick:bastionPick,camera:{...bastionCamera,calm:true}})]})
