import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {aureoleCatalog} from './catalog.js'

export default definePack({key:'aureole',label:'Light Vaults',search:{fresh:true},catalog:aureoleCatalog,
  kinds:[defineKind({kind:'aureole',controls:{rigid:true,clip:studyClip(()=>4761)},search:{study:true,families:['bastion'],tags:'golden dome barrier ward shield runes light sigils',taxonomy:{type:'barrier',role:'defense',archetype:'shield-barrier'}}})]})
