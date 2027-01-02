import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from '../../shared/spellContacts.js'
import {pyreCatalog} from './catalog.js'

export default definePack({key:'pyre',label:'Pyrokinesis',search:{collection:true,reference:['Pyrokinesis','Flame · Ignition','pyrokinesis fire flame'],theme:['elements',1]},catalog:pyreCatalog,
  kinds:[defineKind({kind:'pyre',controls:{measure:'fire'},cueStarts:s=>s.variant>=50&&s.variant<60?[0,.126,.29,.7]:[0,.126,.29,.531],search:{taxonomy:{type:'fire',role:'attack',archetype:'fire-plume'}},contacts:spellContacts({hold:true})})]})
