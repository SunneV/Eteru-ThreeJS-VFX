import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from '../../shared/scoreContacts.js'
import {umbraCatalog} from './catalog.js'

export default definePack({key:'umbra',label:'Shadow Monarch',search:{collection:true,reference:['Shadow Monarch','Shadows · Risen Blades','shadow blades spectral'],theme:['shadows',2]},catalog:umbraCatalog,
  kinds:[defineKind({kind:'umbra',cueStarts:()=>[0,.088,.29,.505],search:{taxonomy:{type:'summon',role:'attack',archetype:'aura-trail'}},contacts:scoreContacts})]})
