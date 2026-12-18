import {defineKind,definePack} from '../../core/registry.js'
import {grimoire,grimoireCatalog,scoreContacts} from './index.js'

export default definePack({key:'grimoire',label:'Ancient Grimoire',search:{collection:true,reference:['Ancient Grimoire','Circles · Beam Arrays','grimoire beams magic'],theme:['arcane',0]},catalog:grimoireCatalog,
  kinds:[defineKind({kind:'grimoire',render:grimoire,cueStarts:()=>[0,.088,.29,.505],camera:{rig:'seal'},contacts:scoreContacts})]})
