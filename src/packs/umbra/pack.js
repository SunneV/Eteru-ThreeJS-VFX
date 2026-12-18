import {defineKind,definePack} from '../../core/registry.js'
import {umbra,umbraCatalog,scoreContacts} from './index.js'

export default definePack({key:'umbra',label:'Shadow Monarch',search:{collection:true,reference:['Shadow Monarch','Shadows · Risen Blades','shadow blades spectral'],theme:['shadows',2]},catalog:umbraCatalog,
  kinds:[defineKind({kind:'umbra',render:umbra,cueStarts:()=>[0,.088,.29,.505],camera:{rig:'seal'},contacts:scoreContacts})]})
