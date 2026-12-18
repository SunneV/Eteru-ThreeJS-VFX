import {defineKind,definePack} from '../../core/registry.js'
import {drawWater} from '../../engine/flat/studies.js'
import {currentCamera} from './camera.js'
import {current,currentCatalog} from './index.js'
import {breakerCatalog} from './breakers.js'

export default definePack({key:'current',label:'Water Choreography',catalog:currentCatalog,
  kinds:[defineKind({kind:'current',render:current,flat:drawWater,camera:currentCamera,loopRestart:true})]})
// Water impacts share the water choreography renderer.
export const breaker=definePack({key:'breaker',label:'Water Impacts',catalog:breakerCatalog,
  kinds:[defineKind({kind:'breaker',render:current,flat:drawWater})]})
