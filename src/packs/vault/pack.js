import {defineKind,definePack} from '../../core/registry.js'
import {drawVault} from './flat.js'
import {vaultCamera} from './camera.js'
import {vaultContacts} from './contacts.js'
import {vault,vaultCatalog} from './index.js'

export default definePack({key:'vault',label:'Relic Vault',search:{collection:true,reference:['Relic Vault','Relics · Seals & Blades','vault seal blade'],theme:['sieges',0]},catalog:vaultCatalog,
  kinds:[defineKind({kind:'vault',render:vault,score:{layered:true},look:{cycle:true},flat:drawVault,camera:vaultCamera,contacts:vaultContacts,loopRestart:true,
    // Loops sway the gusts back and forth with the cycle.
    windClock:(s,t)=>s.loop?Math.sin(2*Math.PI*t*(s.energy??1)*(s.rate??1)/s.duration):t})]})
