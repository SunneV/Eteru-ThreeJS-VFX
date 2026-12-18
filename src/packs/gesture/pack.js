import {defineKind,definePack} from '../../core/registry.js'
import {gestureContacts} from './contacts.js'
import {gesture} from './renderer.js'
import {gestureCatalog} from './catalog.js'

export default definePack({key:'gesture',label:'Kinetic Gestures',catalog:gestureCatalog,
  kinds:[defineKind({kind:'gesture',render:gesture,camera:{rig:'edge'},contacts:gestureContacts})]})
