import {defineKind,definePack} from '../../core/registry.js'
import {gestureContacts} from './contacts.js'
import {gesture} from './renderer.js'
import {gestureCatalog} from './catalog.js'

export default definePack({key:'gesture',label:'Kinetic Gestures',search:{collection:true,reference:['Kinetic Gestures','Motion · Counters','motion counter'],theme:['heroes',0]},catalog:gestureCatalog,
  kinds:[defineKind({kind:'gesture',render:gesture,controls:{measure:'sweep'},cueStarts:()=>[0,.14,.31,.57],camera:{rig:'edge'},contacts:gestureContacts})]})
