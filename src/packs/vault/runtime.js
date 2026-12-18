import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawVault} from './flat.js'
import {vaultCamera} from './camera.js'
import {vault} from './index.js'

export default definePackRuntime({key:'vault',kinds:[defineRuntime({kind:'vault',render:vault,look:{cycle:true},flat:drawVault,camera:vaultCamera,loopRestart:true,
  windClock:(s,t)=>s.loop?Math.sin(2*Math.PI*t*(s.energy??1)*(s.rate??1)/s.duration):t})]})
