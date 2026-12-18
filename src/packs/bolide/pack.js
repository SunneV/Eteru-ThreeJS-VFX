import {defineKind,definePack} from '../../core/registry.js'
import {drawBolide} from './flat.js'
import {headAt} from './motion.js'
import {bolide,bolideCatalog} from './index.js'

export default definePack({key:'bolide',label:'Meteors',catalog:bolideCatalog,
  kinds:[defineKind({kind:'bolide',render:bolide,flat:(ctx,s,t,wx,wz,kit)=>drawBolide(ctx,s,t,wx,wz,kit.alpha),camera:{head:headAt}})]})
