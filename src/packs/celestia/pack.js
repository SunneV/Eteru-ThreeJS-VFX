import {defineKind,definePack} from '../../core/registry.js'
import {scoreContacts} from './contacts.js'
import {celestia,celestiaCatalog} from './index.js'

export default definePack({key:'celestia',label:'Celestial Wings',search:{collection:true,reference:['Celestial Wings','Wings · Radiant Light','wings light'],theme:['heroes',1]},catalog:celestiaCatalog,
  kinds:[defineKind({kind:'celestia',render:celestia,cueStarts:()=>[0,.088,.29,.505],camera:{rig:'aura'},contacts:scoreContacts})]})
