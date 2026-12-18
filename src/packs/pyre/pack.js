import {defineKind,definePack} from '../../core/registry.js'
import {spellContacts} from '../mythos/contacts.js'
import {pyre,pyreCatalog} from './index.js'

export default definePack({key:'pyre',label:'Pyrokinesis',catalog:pyreCatalog,
  kinds:[defineKind({kind:'pyre',render:pyre,contacts:spellContacts({hold:true})})]})
