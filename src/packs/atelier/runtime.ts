import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {atelierCamera} from './camera.js'
import {drawAtelier} from './flat.js'
import {atelier} from './index.js'

export default definePackRuntime({
  key:'atelier',
  kinds:[
    defineRuntime({
      kind:'atelier',
      render:atelier,
      flat:drawAtelier,
      camera:atelierCamera,
      look:{glow:2,light:6},
      loopRestart:true
    })
  ]
})
