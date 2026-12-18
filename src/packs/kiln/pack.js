import {defineKind,definePack} from '../../core/registry.js'
import {drawKiln} from '../../engine/flat/studies.js'
import {kilnCamera} from './camera.js'
import {kiln,kilnCatalog} from './index.js'

export default definePack({key:'kiln',label:'Living Fire',catalog:kilnCatalog,
  kinds:[defineKind({kind:'kiln',render:kiln,flat:drawKiln,camera:kilnCamera,loopRestart:true})]})
