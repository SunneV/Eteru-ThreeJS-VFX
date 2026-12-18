import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {drawWard} from '../../engine/flat/studies.js'
import {aureoleCamera} from './camera.js'
import {aureole,aureoleCatalog} from './index.js'

export default definePack({key:'aureole',label:'Light Vaults',search:{fresh:true},catalog:aureoleCatalog,
  kinds:[defineKind({kind:'aureole',render:aureole,controls:{rigid:true,clip:studyClip(()=>4761)},search:{families:['bastion'],tags:'golden dome barrier ward shield runes light sigils'},flat:drawWard,camera:aureoleCamera})]})
