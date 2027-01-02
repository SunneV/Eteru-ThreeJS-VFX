import * as T from 'three'
import {cameraOf,lookOf} from '../core/registry.js'
import {createVFX,lodForDistance} from './engine.js'
import {hasView} from './formViews.js'
import {isFilm} from './look.js'
import {previewKey} from './previewKey.js'

// The standalone effect and its optional actor have different cache keys.
// Retain the source settings so changing the actor can rebuild the binding.
export function stagePreview(state,context,{environment,setQuality,reset,clearDoc}){
  const {scene,renderer,camera,controls,providers,backdrop,cache,modest}=context
  const {glow,applyBackdrop}=backdrop
  let source=state.settings,prev='',lastSeries=''
  let previewActorMode='off',previewSig='',actorDistance,actorWeapon=null,scenario='auto'

  function buildPreview(s,bladePaths?){
    const lod=s.lod==='auto'?lodForDistance(controls.getDistance()):Number(s.lod)
    return createVFX({...s,bladePaths,phaseTiming:null,lod})
  }
  function preparePreview(s){
    if(state.disposed||modest||state.docMode||previewActorMode!=='off'||s.style!==state.style)return
    const key=previewKey(s)
    if(key===prev||cache.has(key))return
    cache.put(key,buildPreview(s),s.id+'-'+state.style,compilePreview)
  }
  function compilePreview(candidate){
    // Let the driver start linking during hover, outside the user's click.
    // Use the same linear target and stage lights as the next real draw.
    if(renderer.extensions?.has('KHR_parallel_shader_compile'))state.film?.prepare?.(candidate.group,camera,scene)
  }

  function configure(input) {
    if(state.disposed)throw Error('Stage has closed')
    state.warming?.abort()
    source=input
    const selfContained=source.surfaceResponse==='dissolve'&&source.subject==='actor'
    const view=selfContained?source:providers.previewSettings?.(source,previewActorMode,scenario)??source
    // Frame oversized subjects in the fixed clearing. Keep the editor's
    // controls, authored scenes and actor bindings in their own units.
    const unit=previewActorMode==='off'?(cameraOf(view).previewScale?.(view)??1):1
    const s=unit===1?view:{...view,scale:(view.scale??1)*unit}
    const series=s.id+'-'+s.style
    const selected=series!==lastSeries||s.seed!==state.settings.seed||s.lod!==state.settings.lod
    const actor=state.previewActor
    if(state.docMode)clearDoc()
    const {mood:m,platform,quality:q,lod,height,scale,girth,stretch,rate}=s
    const needsClose=!!lookOf(s).close&&!hasView(s)
    const newPerspective=needsClose!==state.nearView||state.cinematic!==isFilm(s.style)
    state.nearView=needsClose
    if(state.style!==s.style){
      state.style=s.style
      state.cinematic=isFilm(state.style);controls.maxDistance=state.cinematic?19:30
      environment();state.quality=null
    }
    if(newPerspective)reset()
    state.settings=s
    syncPreviewActor(false)
    const bladePaths=state.previewActor?.bladePaths
    const key=previewKey(s,bladePaths?previewSig:null)
    if(!state.fx||key!==prev) {
      const cached=cache.take(key)
      const replacement=cached||buildPreview(s,bladePaths)
      // A new selection needs linking, and most of all the very first one: whoever
      // follows a link waits for it, on a phone too. Hover and revisits already
      // have programs.
      state.prepareSelection=!!(!cached&&lastSeries!==series&&(!modest||!state.fx)&&
        !state.previewActor&&state.film&&renderer.extensions?.has('KHR_parallel_shader_compile'))
      if(state.fx)cache.put(prev,state.fx,lastSeries)
      lastSeries=series
      state.fx=replacement;scene.add(state.fx.group)
      prev=key
      glow.color.set(s.colors[1])
      if(state.cinematic&&s.hotGlow)glow.color.lerp(new T.Color(s.colors[0]),.41)
    }
    state.fx.setTransform(scale,height,rate,girth??1,stretch??1)
    state.fx.setLOD(lod==='auto'?lodForDistance(controls.getDistance(),state.fx.lod):lod)
    // Only a discrete selection waits. Check the actual LOD after the
    // swap, since the pool can return an emitter last seen at another zoom.
    if(selected||actor!==state.previewActor){
      // A render-only backend has no linking phase to wait for.
      state.cold=!!renderer.compile&&(!state.prepared?.has(state.fx.group.children[0]??state.fx)||
        !!state.previewActor&&!state.prepared?.has(state.previewActor.group))
    }
    const fogScale=state.previewBinding?.distance?Math.max(1,controls.getDistance()/13):1
    applyBackdrop(m,platform,fogScale)
    if(q!==state.quality)setQuality(q)
    state.changed=true
  }

  function syncPreviewActor(force=false){
    const settings=state.settings
    const selfContained=settings.surfaceResponse==='dissolve'&&settings.subject==='actor'
    const binding=!selfContained&&previewActorMode!=='off'&&providers.createActionPreview
      ?providers.planActorBinding?.(settings,previewActorMode,actorDistance,actorWeapon,scenario):null
    const key=binding?JSON.stringify([binding,settings.id,settings.duration,settings.colors,settings.seed,
      settings.size,settings.girth,settings.stretch,settings.height,settings.main,settings.lightingPower]):''
    if(!binding&&!state.previewActor)return null
    if(!force&&state.previewActor&&key===previewSig){
      state.previewActor.group.visible=!state.sceneDoc
      return state.previewActor
    }
    const wasBlade=state.previewBinding?.bindMode==='blade_sweep'
    const priorDistance=state.previewBinding?.distance
    const priorScale=state.previewBinding?.scale
    const priorMotion=state.previewBinding?.combo
    const priorMode=state.previewBinding?.bindMode
    state.previewActor?.dispose()
    state.previewActor=null
    previewSig=key
    state.previewBinding=binding
    if(binding){
      state.previewActor=providers.createActionPreview(binding,state.settings)
      state.previewActor.group.visible=!state.sceneDoc
      scene.add(state.previewActor.group)
    }
    const blade=binding?.bindMode==='blade_sweep'
    if(!state.sceneDoc&&(wasBlade!==blade||priorDistance!==binding?.distance||priorScale!==binding?.scale||priorMotion!==binding?.combo||priorMode!==binding?.bindMode||force))reset()
    state.changed=true
    return state.previewActor
  }
  function setPreviewActor(mode='off',distance?,weapon=null,encounter='auto'){
    scenario=encounter
    previewActorMode=mode
    actorDistance=distance
    actorWeapon=weapon
    if(state.sceneDoc)return null
    configure(source)
    return state.previewActor
  }
  function setPractice(input){
    state.practice=input
    controls.enabled=!input
    if(!input)reset()
    state.changed=true
  }
  return {configure,preparePreview,setPreviewActor,setPractice}
}
