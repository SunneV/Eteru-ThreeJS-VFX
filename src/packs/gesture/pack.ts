import {defineKind,definePack} from '../../core/registry.js'
import {gestureContacts} from './contacts.js'
import {gestureCatalog} from './catalog.js'

export default definePack({key:'gesture',label:'Kinetic Gestures',search:{collection:true,reference:['Kinetic Gestures','Motion · Counters','motion counter'],theme:['heroes',0]},catalog:gestureCatalog,
  kinds:[defineKind({kind:'gesture',controls:{measure:'sweep'},cueStarts:()=>[0,.14,.31,.57],search:{taxonomy:{type:'slash',role:'attack',archetype:'slash-blade'}},contacts:gestureContacts})]})
