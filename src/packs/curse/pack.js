import {defineKind,definePack} from '../../core/registry.js'
import {spiritContacts} from '../spirit/contacts.js'
import {curse,curseCatalog} from './index.js'

export default definePack({key:'curse',label:'Cursed Seals',catalog:curseCatalog,
  kinds:[defineKind({kind:'curse',render:curse,contacts:spiritContacts})]})
