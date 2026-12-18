import {defineKind,definePack} from '../../core/registry.js'
import {pyre,pyreCatalog,spellContacts} from './index.js'

export default definePack({key:'pyre',label:'Pyrokinesis',search:{collection:true,reference:['Pyrokinesis','Flame · Ignition','pyrokinesis fire flame'],theme:['elements',1]},catalog:pyreCatalog,
  kinds:[defineKind({kind:'pyre',render:pyre,controls:{measure:'fire'},cueStarts:s=>s.variant>=50&&s.variant<60?[0,.126,.29,.7]:[0,.126,.29,.531],look:{fiery:true},camera:{rig:'flame'},contacts:spellContacts({hold:true})})]})
