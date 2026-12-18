import {defineKind,definePack} from '../../core/registry.js'
import {studyClip} from '../../core/controls.js'
import {drawWater} from '../../engine/flat/studies.js'
import {currentCamera} from './camera.js'
import {current,currentCatalog} from './index.js'
import {breakerCatalog} from './breakers.js'

// Water clips list every current and breaker record.
const water=studyClip(()=>4767,e=>e.kind==='current'||e.kind==='breaker')

export default definePack({key:'current',label:'Water Choreography',search:{fresh:true},catalog:currentCatalog,
  kinds:[defineKind({kind:'current',render:current,controls:{measure:'water',clip:water},search:{families:['fluids'],tags:'water ribbons drop whirlpool splash vortex'},flat:drawWater,camera:currentCamera,loopRestart:true})]})
// Water impacts share the water choreography renderer.
export const breaker=definePack({key:'breaker',label:'Water Impacts',search:{fresh:true},catalog:breakerCatalog,
  kinds:[defineKind({kind:'breaker',render:current,controls:{measure:'water',clip:water},search:{families:['fluids']},flat:drawWater})]})
