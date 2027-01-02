import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from '../../shared/scoreContacts.js'
import {celestiaCatalog} from './catalog.js'

export default definePack({key:'celestia',label:'Celestial Wings',search:{collection:true,reference:['Celestial Wings','Wings · Radiant Light','wings light'],theme:['heroes',1]},catalog:celestiaCatalog,
  kinds:[defineKind({kind:'celestia',cueStarts:()=>[0,.088,.29,.505],search:{taxonomy:{type:'summon',role:'support',archetype:'aura-trail'}},contacts:scoreContacts})]})
