import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawBolide} from './flat.js'
import {headAt} from './motion.js'
import {bolide} from './index.js'

export default definePackRuntime({key:'bolide',kinds:[defineRuntime({kind:'bolide',render:bolide,flat:(ctx,s,t,wx,wz,kit)=>drawBolide(ctx,s,t,wx,wz,kit.alpha),camera:{head:headAt}})]})
