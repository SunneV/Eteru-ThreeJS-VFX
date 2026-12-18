import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from './contacts.js'
import {mythos,mythosCatalog} from './index.js'

export default definePack({key:'mythos',label:'Arcane Summons',search:{collection:true,reference:['Arcane Summons','Summons · High Magic','summons magic'],theme:['heroes',2]},catalog:mythosCatalog,
  kinds:[defineKind({kind:'mythos',render:mythos,cueStarts:()=>[0,.155,.338,.579],camera:{rig:'force'},contacts:spellContacts()})]})
