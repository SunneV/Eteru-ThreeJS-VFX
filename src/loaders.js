// Lazy pack runtime loaders for on-demand code-splitting (browser & API).
// Node test runners and golden checks can still import src/runtime.js directly.
import './kinds.js'
import {BLOCK_IDS} from './blocks/index.js'
import {formNames} from './core/forms.js'
import {definePackRuntime,defineRuntime,registerFormLoader,registerLoader,ensureKind,ensureKinds,areKindsLoaded,isKindLoaded,loadAllRuntimes} from './core/registry.js'

registerLoader('space',['spacefield','spaceweapon'],()=>import('./packs/space/runtime.js'))
registerLoader('blocks',BLOCK_IDS,()=>import('./blocks/runtime.js'))

const packList=[
  'vault','spirit','biome','frontier','celestia','mythos','gesture','grimoire','curse','pyre','prism','breath',
  'tempest','psyche','umbra','ritual','duel','babylon','bastion','tide','judgment','bolide','siege','conflux',
  'fracture','aureole','kiln','electric','atelier','legends','atlas','ultimates','grove','archmage','wonders','flags','dragons','refraction','butterflies','insects','meadow'
]
for(const key of packList)registerLoader(key,[key],()=>import('./packs/'+key+'/runtime.js'))

for(const name of formNames)registerFormLoader(name,()=>import('./effects/forms/'+name+'.js'))

const currentLoader=()=>import('./packs/current/runtime.js')
registerLoader('current',['current'],currentLoader)
registerLoader('breaker',['breaker'],currentLoader)

registerLoader('classic',[
  'dust','splash','ripple','steps','shards','leaves','sparks','motes','quake','trail','wind','wave','waterfall',
  'mist','burst','rain','snow','smoke','vortex','bolt','beam','rainbow','aurora','meteor','projectile','eclipse',
  'stars','crack','fireflies','web','fountain','flame','flag','crystals','slash','aura','runes','orb','vines',
  'implosion','nova','shield','laser','wall','heal','portal'
],()=>import('./effects/classic/runtime.js'))

registerLoader('volley',['volley'],async()=>{
  const [{volley},{volleyCamera},{drawVolley},{volleyPick}]=await Promise.all([
    import('./effects/collections/volley.js'),
    import('./effects/ballistics/camera.js'),
    import('./effects/ballistics/combat.js'),
    import('./effects/ballistics/pick.js')
  ])
  return definePackRuntime({key:'volley',kinds:[defineRuntime({kind:'volley',render:volley,flat:drawVolley,pick:volleyPick,camera:volleyCamera})]})
})
registerLoader('plumes',['plumes'],async()=>{
  const [{plumes},{drawNature}]=await Promise.all([import('./effects/collections/plumes.js'),import('./engine/flat/nature.js')])
  return definePackRuntime({key:'plumes',kinds:[defineRuntime({kind:'plumes',render:plumes,look:{light:2},flat:drawNature,camera:{rig:'smoke',calm:true,slope:1}})]})
})
registerLoader('cataclysm',['cataclysm'],async()=>{
  const {cataclysm}=await import('./effects/collections/cataclysm.js')
  return definePackRuntime({key:'cataclysm',kinds:[defineRuntime({kind:'cataclysm',render:cataclysm,look:{light:19},camera:{rig:'blast',shot:'rise'}})]})
})
registerLoader('elemental',['elemental'],async()=>{
  const {elemental}=await import('./effects/collections/elemental.js')
  return definePackRuntime({key:'elemental',kinds:[defineRuntime({kind:'elemental',render:elemental,camera:{rig:'elemental'},loopRestart:true})]})
})
registerLoader('blade',['blade'],async()=>{
  const [{blade},{drawBlade}]=await Promise.all([import('./effects/collections/blade.js'),import('./effects/ballistics/combat.js')])
  return definePackRuntime({key:'blade',kinds:[defineRuntime({kind:'blade',render:blade,flat:drawBlade,camera:{rig:'edge',shot:'track'}})]})
})
registerLoader('tracks',['tracks'],async()=>{
  const [{tracks},{drawNature}]=await Promise.all([import('./effects/collections/tracks.js'),import('./engine/flat/nature.js')])
  return definePackRuntime({key:'tracks',kinds:[defineRuntime({kind:'tracks',render:tracks,look:{close:true,light:2.5},flat:drawNature,camera:{rig:'trail',calm:true},loopRestart:true})]})
})
registerLoader('rift',['rift'],async()=>{
  const [{rift},{riftFlat}]=await Promise.all([import('./effects/collections/rift.js'),import('./engine/flat/portal.js')])
  return definePackRuntime({key:'rift',kinds:[defineRuntime({kind:'rift',render:rift,look:{light:13},flat:riftFlat,camera:{rig:'portal'}})]})
})
registerLoader('empower',['empower'],async()=>{
  const {empower}=await import('./effects/collections/empower.js')
  return definePackRuntime({key:'empower',kinds:[defineRuntime({kind:'empower',render:empower,camera:{rig:'aura'}})]})
})

export {ensureKind,ensureKinds,areKindsLoaded,isKindLoaded,loadAllRuntimes}
