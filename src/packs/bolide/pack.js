import {defineKind,definePack} from '../../core/registry.js'
import {drawBolide} from './flat.js'
import {headAt} from './motion.js'
import {bolide,bolideCatalog} from './index.js'

export default definePack({key:'bolide',label:'Meteors',search:{fresh:true},catalog:bolideCatalog,
  kinds:[defineKind({kind:'bolide',render:bolide,controls:{rigid:true},score:{direct:(s,i,key)=>key==='Separation'?'The core breaks into fragments in mid-flight.':null},search:{tags:'meteor meteorite asteroid cosmic orbital descent space comet'},flat:(ctx,s,t,wx,wz,kit)=>drawBolide(ctx,s,t,wx,wz,kit.alpha),camera:{head:headAt}})]})
