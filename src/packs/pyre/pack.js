import {defineKind,definePack} from '../../core/registry.js'
import {pyre,pyreCatalog,spellContacts} from './index.js'

export default definePack({key:'pyre',label:'Pyrokinesis',catalog:pyreCatalog,
  kinds:[defineKind({kind:'pyre',render:pyre,look:{fiery:true},camera:{rig:'flame'},contacts:spellContacts({hold:true})})]})
