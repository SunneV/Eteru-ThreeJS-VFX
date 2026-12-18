import {defineKind,definePack} from '../../core/registry.js'
import {bastionCamera} from './camera.js'
import {barrierContacts} from './contacts.js'
import {bastion} from './renderer.js'
import {bastionCatalog} from './catalog.js'

export default definePack({key:'bastion',label:'Barriers',catalog:bastionCatalog,
  kinds:[defineKind({kind:'bastion',render:bastion,camera:{...bastionCamera,calm:true},contacts:barrierContacts})]})
