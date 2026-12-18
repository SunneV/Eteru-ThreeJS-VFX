import {defineKind,definePack} from '../../core/registry.js'
import {barrierContacts} from './contacts.js'
import {bastion} from './renderer.js'
import {bastionCatalog} from './catalog.js'

export default definePack({key:'bastion',label:'Barriers',catalog:bastionCatalog,
  kinds:[defineKind({kind:'bastion',render:bastion,contacts:barrierContacts})]})
