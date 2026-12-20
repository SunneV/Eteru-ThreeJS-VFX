import '../kinds.js'
import {cameraOf,lookOf} from '../core/registry.js'
import {createComposition} from '../core/compose.js'
import {compileScene,instantiateScene} from '../core/scene.js'
import {sourceSeconds} from './retime.js'
import {previewCache} from './cache.js'
import {sampleTime} from './clock.js'
import {isFilm,isToon} from './look.js'
import {backdropFor,makeFloor} from './soundstage.js'
import {lightAt} from './storyboard.js'
import {hitSurface} from './picking.js'
import {createDirector} from './director.js'
import * as T from 'three'
import {OrbitControls} from '../../vendor/OrbitControls.js'
import {groundNavigation} from './groundNavigation.js'
import {compositionShot,heldTime,impactMotion} from './impactMotion.js'
import {cameraPose} from '../core/cameraKeys.js'
import {makeHighlands} from './highlands.js'
import {createFilm} from './film.js'
import {sceneMist} from './sceneMist.js'
import {warmScene} from './sceneWarmup.js'
import {makeWorld} from './world.js'
import {makeDais} from './dais.js'
import {createVFX,windAt,lodForDistance} from './engine.js'

const providers={createActor:null,createStage:null,actorSolver:null,planActorBinding:null,whenAssetsReady:null}
export function registerSceneProviders(next={}){Object.assign(providers,next)}

export function createStage(canvas,initial) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.035,260)
  const direct=createDirector(camera)
  const controls=new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI*.482
  controls.minDistance=5.1;controls.maxDistance=30
  controls.enableDamping=true;controls.dampingFactor=.15
  controls.zoomSpeed=.84
  const sun=new T.DirectionalLight(0xffedcf,2.1)
  sun.position.set(-5,10,5);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.1,far:34})
  sun.shadow.mapSize.set(1536,1536)
  sun.shadow.normalBias=.026;sun.shadow.bias=-.00038
  const hemi=new T.HemisphereLight(0xfffaff,0xe6c6b0,1.8)
  const glow=new T.PointLight(0xff7c14,6,6,1.5)
  glow.position.set(0,1.13,.14)
  const poolLights=Array.from({length:6},()=>{
    const l=new T.PointLight(0xffaa44,0,10,1.5)
    l.visible=false
    return l
  })
  scene.add(sun,hemi,glow,...poolLights)
  let world,classic,alpine,film,cinematic,style,nearView=false
  const environment=()=>{
    if(world)world.group.visible=false
    world=cinematic?(alpine??=makeHighlands(scene)):(classic??=makeWorld(scene))
    if(cinematic||isToon(style)||style==='stylized'){film??=createFilm(renderer)}
    else if(film){film.dispose();film=null}
    if(cinematic)glow.distance=9;else glow.distance=6
    glow.decay=cinematic?1.6:1.5
    mood=''
  }
  const dais=makeDais()
  scene.add(dais)
  let settings=initial,fx,prev='',mood='',quality,px,elapsed=0,frames=0,changed=true
  let docMode=null,sceneDoc=null,previewActor=null,previewActorMode='off',previewBinding=null,previewSig='',debugOverlay=null,cookingOverlay=null,userOrbit=false
  let sceneRef=null
  let tw=0,th=0,subject=null,actorDistance,actorWeapon=null,scenario='auto',practice=null,source=initial
  const modest=(globalThis.navigator?.deviceMemory??8)<=4
  const cache=previewCache(modest?{count:3,limit:19*1024*1024}:{count:10})
  let lastSeries=''
  const studio=makeFloor(glow)
  scene.add(studio)
  const poses={
    day:[0xb6e5ec,0xb8e6e1,0xffedcf,2.1,0xfffaff,0xe6c6b0,1.8],
    dusk:[0xf8a583,0xed9b73,0xffad5e,1.67,0xfdaca6,0x9884a1,1.28],
    night:[0x112345,0x233663,0x86a8ff,.55,0x90adff,0x616d9c,.58],
    slate:[0x10151c,0x10151c,0xa7c3d8,1.03,0x86aabb,0x7d8ba0,.71],
    studio:[0x1b292e,0x1b292e,0xffffff,1.6,0xffffff,0x9898ae,1.36],
    none:[null,0,0xffffff,1.8,0xffffff,0x9898ae,1.46]
  }
  const cinematicLight={
    ...poses,
    day:[0x829baa,0x829baa,0xffecd4,1.65,0xb7d2ef,0x777569,1.05],
    dusk:[0xe18d60,0xa79486,0xff9a47,1.75,0xb0a6bc,0x82736f,.81],
    night:[0x162538,0x2d455e,0xaccaff,.48,0x97beee,0x343b5b,.58]
  }
  function lighting(m,farScale=1){
    const [sky,haze,light,intensity,up,down,amb]=(cinematic?cinematicLight:poses)[m]
    scene.background=m==='none'?null:new T.Color(sky)
    const fogNear=(cinematic?12:14)*farScale,fogFar=(cinematic?62:43)*farScale
    scene.fog=m==='none'?null:new T.Fog(haze,fogNear,fogFar)
    sun.color.set(light);sun.intensity=intensity
    hemi.color.set(up);hemi.groundColor.set(down);hemi.intensity=amb
    mood=m;renderer.shadowMap.needsUpdate=true
  }
  function applyBackdrop(m,platform,farScale=1,stagePreset,combat=false){
    const visible=backdropFor(m,platform,stagePreset,combat)
    const changedLight=mood!==m||farScale!==scene.userData.previewFog
    if(changedLight){
      lighting(m,farScale)
      scene.userData.previewFog=farScale
    }
    if(visible.landscape&&(changedLight||!world.group.visible))world.setMood?.(m)
    world.group.visible=visible.landscape
    studio.visible=visible.floor
    studio.material.uniforms.arena.value=combat?farScale*6:0
    world.setPlatform(visible.dais)
    if(dais.visible!==visible.dais){dais.visible=visible.dais;renderer.shadowMap.needsUpdate=true}
  }
  function previewKey(s,paths){
    const {phaseTiming,wind,direction,gusts,mood,platform,lod,hz,height,scale,girth,stretch,rate,bloom,exposure,heat,
      lightingPower,saturation,contrast,vignette,outline,levels,fringe,softness,facets,resolve,lensBlur,air,looks,
      viewMode,shot,travel,shake,smoothing,cameraCadence,holdMs,impactBlur,clipSeconds,...recipe}=s
    return JSON.stringify(paths?[recipe,previewSig]:recipe)
  }
  function buildPreview(s,bladePaths){
    const lod=s.lod==='auto'?lodForDistance(controls.getDistance()):Number(s.lod)
    return createVFX({...s,bladePaths,phaseTiming:null,lod})
  }
  function preparePreview(s){
    if(modest||docMode||previewActorMode!=='off'||s.style!==style)return
    const key=previewKey(s)
    if(key===prev||cache.has(key))return
    const candidate=buildPreview(s)
    // Let the driver start linking during hover, outside the user's click.
    // Use the same linear target and stage lights as the next real draw.
    if(renderer.extensions?.has('KHR_parallel_shader_compile'))film?.prepare?.(candidate.group,camera,scene)
    cache.put(key,candidate,s.id+'-'+style)
  }
  function configure(input) {
    source=input
    const selfContained=source.surfaceResponse==='dissolve'&&source.subject==='actor'
    const s=selfContained?source:providers.previewSettings?.(source,previewActorMode,scenario)??source
    if(docMode)clearDoc()
    const {mood:m,platform,quality:q,lod,height,scale,girth,stretch,rate}=s
    const needsClose=!!lookOf(s).close
    const newPerspective=needsClose!==nearView||cinematic!==isFilm(s.style)
    nearView=needsClose
    if(style!==s.style){
      style=s.style
      cinematic=isFilm(style);controls.maxDistance=cinematic?19:30
      environment();quality=null
    }
    if(newPerspective)reset()
    settings=s
    syncPreviewActor(false)
    const bladePaths=previewActor?.bladePaths
    const key=previewKey(s,bladePaths)
    if(!fx||key!==prev) {
      const replacement=cache.take(key)||buildPreview(s,bladePaths)
      if(fx)cache.put(prev,fx,lastSeries)
      lastSeries=s.id+'-'+style
      fx=replacement;scene.add(fx.group)
      prev=key
      glow.color.set(s.colors[1])
      if(cinematic&&s.hotGlow)glow.color.lerp(new T.Color(s.colors[0]),.41)
    }
    fx.setTransform(scale,height,rate,girth??1,stretch??1)
    fx.setLOD(lod==='auto'?lodForDistance(controls.getDistance(),fx.lod):lod)
    const fogScale=previewBinding?.distance?Math.max(1,controls.getDistance()/13):1
    applyBackdrop(m,platform,fogScale)
    if(q!==quality) {
      frames=elapsed=0
      quality=q;px=q==='eco'?.78:q==='ultra'?Math.min(2,Math.max(1.35,window.devicePixelRatio)):Math.min(isToon(style)?1.05:1.5,window.devicePixelRatio)
      renderer.shadowMap.enabled=q!=='eco'&&!cinematic
      renderer.shadowMap.needsUpdate=true
      resize()
    }
    changed=true
  }
  // Three releases a shader program with its last material. Keep the
  // outgoing cast detached until the incoming cast has drawn once.
  const combatPreviews=previewCache({count:modest?3:8,limit:(modest?8:20)*1024*1024})
  let outgoing=null
  function releaseOutgoing(){
    if(!outgoing)return
    const key=outgoing.previewKey
    if(key&&!outgoing.atmosphere)combatPreviews.put(key,outgoing,outgoing.plan.config.type)
    else outgoing.dispose()
    outgoing=null
  }
  let clipShot=null,manualFrame=false,editFrame=null,blockCamera=null
  function configureDoc(doc,s=settings,take=null,preserveView=false){
    blockCamera=null
    if(!preserveView||clipShot&&JSON.stringify(doc.cameraTrack)!==JSON.stringify(sceneRef?.cameraTrack))manualFrame=false
    clipShot=doc.level==='composition'?compositionShot(doc):null
    const keepOrbit=preserveView&&docMode===(take?'combat':doc.level)
    const prevStyle=style
    sceneRef=doc
    releaseOutgoing()
    if(!take)combatPreviews.clear()
    if(take&&docMode==='combat'){
      outgoing=sceneDoc
      outgoing.group.removeFromParent()
    }else sceneDoc?.dispose()
    sceneDoc=null
    docMode=null
    if(fx?.group){fx.group.visible=true;fx.group.position.set(0,0,0)}
    if(previewActor?.group)previewActor.group.visible=false
    settings={...settings,...s}
    style=settings.style??'cinematic'
    cinematic=isFilm(style)
    if(!world||prevStyle!==style)environment()
    if((doc.level==='scene'||take)&&!film)film=createFilm(renderer)
    if(doc.palette?.[1])glow.color.set(doc.palette[1])
    const hallScale=Math.max(1,Number(doc.stage?.params?.hallScale??1))
    const stageFog=doc.stage?.preset==='meadow-aqueduct'?2.4:(hallScale>1.2?Math.min(2.6,hallScale):1)
    const fogScale=Math.max(1,(take?.plan?.config?.distance??0)/12,Number(doc.stage?.params?.fogScale??stageFog))
    applyBackdrop(settings.mood||'night',settings.platform,fogScale,doc.stage?.preset,!!take)
    if(settings.quality!==quality){
      quality=settings.quality||'auto'
      px=quality==='eco'?.78:quality==='ultra'?Math.min(2,Math.max(1.35,window.devicePixelRatio)):Math.min(isToon(style)?1.05:1.5,window.devicePixelRatio)
      renderer.shadowMap.enabled=quality!=='eco'&&!cinematic
      renderer.shadowMap.needsUpdate=true
      resize()
    }
    for(const l of poolLights){l.intensity=0;l.visible=false}
    if(fx?.group)fx.group.visible=false
    if(!keepOrbit)userOrbit=false
    if(take){
      sceneDoc=take
      take.attachRenderer?.(renderer,quality,outgoing)
      docMode='combat'
      scene.add(take.group)
    }else if(doc.level==='scene'){
      const sched=compileScene(doc,{actorSolver:providers.actorSolver})
      sceneDoc=instantiateScene(sched,{
        mist:sceneMist(renderer,quality,sched),
        createActor:providers.createActor,
        createStage:providers.createStage,
        settings,
        style,
        lod:settings.lod==='auto'?0:Number(settings.lod||0),
        palette:doc.palette??settings.colors
      })
      docMode='scene'
      scene.add(sceneDoc.group)
    }else{
      sceneDoc=createComposition(doc,{
        settings,
        style,
        lod:settings.lod==='auto'?0:Number(settings.lod||0)
      })
      docMode='composition'
      scene.add(sceneDoc.group)
      sceneDoc.group.traverse(o=>{if(o.userData.blockCamera&&!blockCamera)blockCamera=o})
      sceneDoc.atmosphere=blockCamera?.userData.attachMist?.(renderer,quality)
      if(sceneDoc.atmosphere)film??=createFilm(renderer)
    }
    if(!keepOrbit)reset()
    changed=true
    return sceneDoc
  }
  function clearDoc(){
    releaseOutgoing()
    combatPreviews.clear()
    if(sceneDoc){sceneDoc.dispose();sceneDoc=null}
    docMode=null
    if(fx?.group){fx.group.visible=true;fx.group.position.set(0,0,0)}
    if(previewActor?.group)previewActor.group.visible=true
    for(const l of poolLights){l.intensity=0;l.visible=false}
    applyBackdrop(settings.mood||'night',settings.platform)
    reset()
    changed=true
  }
  function syncPreviewActor(force=false){
    const selfContained=settings.surfaceResponse==='dissolve'&&settings.subject==='actor'
    const binding=!selfContained&&previewActorMode!=='off'&&providers.createActionPreview
      ?providers.planActorBinding?.(settings,previewActorMode,actorDistance,actorWeapon,scenario):null
    const key=binding?JSON.stringify([binding,settings.id,settings.duration,settings.colors,settings.seed,
      settings.size,settings.girth,settings.stretch,settings.height,settings.main,settings.lightingPower]):''
    if(!binding&&!previewActor)return null
    if(!force&&previewActor&&key===previewSig){
      previewActor.group.visible=!sceneDoc
      return previewActor
    }
    const wasBlade=previewBinding?.bindMode==='blade_sweep'
    const priorDistance=previewBinding?.distance
    const priorScale=previewBinding?.scale
    const priorMotion=previewBinding?.combo
    const priorMode=previewBinding?.bindMode
    previewActor?.dispose()
    previewActor=null
    previewSig=key
    previewBinding=binding
    if(binding){
      previewActor=providers.createActionPreview(binding,settings)
      previewActor.group.visible=!sceneDoc
      scene.add(previewActor.group)
    }
    const blade=binding?.bindMode==='blade_sweep'
    if(!sceneDoc&&(wasBlade!==blade||priorDistance!==binding?.distance||priorScale!==binding?.scale||priorMotion!==binding?.combo||priorMode!==binding?.bindMode||force))reset()
    changed=true
    return previewActor
  }
  function setPreviewActor(mode='off',distance,weapon=null,encounter='auto'){
    scenario=encounter
    previewActorMode=mode
    actorDistance=distance
    actorWeapon=weapon
    if(sceneDoc)return null
    configure(source)
    return previewActor
  }
  function setPractice(input){
    practice=input
    controls.enabled=!input
    if(!input)reset()
    changed=true
  }
  function resize(){
    if(baking)return
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    const reframe=tw&&Math.abs(camera.aspect-w/h)>.001&&!userOrbit&&!sceneDoc&&previewBinding
    tw=w; th=h
    camera.aspect=w/h
    if(!userOrbit||!sceneDoc)camera.fov=(cinematic?37:36)+Math.max(0,1-camera.aspect)*23
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(px,Math.sqrt((quality==='ultra'?5000000:isToon(style)?1780000:2500000)/(w*h))))
    renderer.setSize(w,h,false)
    if(reframe)reset()
    changed=true
  }
  function reset(){
    manualFrame=!!clipShot
    userOrbit=false
    lastPose=null
    camera.fov=(cinematic?37:36)+Math.max(0,1-camera.aspect)*23
    camera.updateProjectionMatrix()
    controls.update()
    controls.maxDistance=cinematic?19:30
    const k=previewBinding?.scale||1
    const aspect=Math.max(.35,camera.aspect||1)
    if(docMode==='combat'){
      const framing=sceneDoc.getCamera(0,aspect)
      controls.target.fromArray(framing.aim)
      camera.position.fromArray(framing.eye)
      controls.maxDistance=Math.max(42,camera.position.length()*1.5)
    }else if(docMode==='scene'){
      // Full combat lane, including the paths outside the edited shot.
      const exterior=sceneRef?.stage?.preset==='meadow-aqueduct'
      const width=exterior?34:27
      const depth=Math.max(exterior?35:34,width/(2*aspect*Math.tan(camera.fov*Math.PI/360)))
      controls.maxDistance=Math.max(65,depth*1.6)
      controls.target.set(0,exterior?7.5:8.45,0)
      camera.position.set(0,exterior?12:10.8,depth)
    }else if(docMode==='composition'){
      const wide=sceneRef.layers?.some(l=>l.part&&l.effect?.taxonomy?.scale==='epic')
      const y=wide?2.12:1.42,d=wide?Math.max(11.9,12.8/aspect):Math.max(9.8,8.5/aspect)
      camera.position.set(1.25,y+.265*d,d)
      controls.target.set(0,y,0)
      controls.maxDistance=Math.max(30,d*1.6)
    }else if(!sceneDoc&&previewBinding?.distance){
      const d=previewBinding.distance,mid=(5.6-d)*.5
      const distance=Math.max(15.8,(d+9)*1.76/aspect)
      controls.maxDistance=Math.max(controls.maxDistance,distance*k*1.6)
      camera.position.set(mid*k,(2.25+distance*.245)*k,distance*k)
      controls.target.set(mid*k,2.25*k,0)
    }else if(!sceneDoc&&previewBinding?.bindMode==='blade_sweep'){
      const mid=previewBinding.combo==='rush'||previewBinding.combo==='launch'?-1:0
      const distance=Math.max(8.9,14/aspect)
      controls.maxDistance=Math.max(controls.maxDistance,distance*k*1.6)
      camera.position.set((mid+1.3)*k,(1.25+.32*distance)*k,distance*k)
      controls.target.set(mid*k,1.25*k,0)
      controls.minDistance=2.4*k
    }else if(!sceneDoc&&previewBinding?.bindMode==='physical_guard'){
      camera.position.set(1.7*k,2.4*k,6.8*k)
      controls.target.set(0,1.19*k,.42*k)
      controls.minDistance=2*k
    }else if(!sceneDoc&&previewBinding?.bindMode==='center_shield'){
      camera.position.set(5.6*k,4.52*k,12*k)
      controls.target.set(0,1.9*k,0)
    }else if(nearView){camera.position.set(0,7.3,5.4);controls.target.set(0,.5,0)}
    else if(cinematic){camera.position.set(0,4.52,13.16);controls.target.set(0,2.68,0)}
    else{camera.position.set(0,6.9,13);controls.target.set(0,2.38,0)}
    if(sceneDoc||!['blade_sweep','physical_guard'].includes(previewBinding?.bindMode))controls.minDistance=5.1
    controls.update();changed=true
  }
  function takeOrbit(){
    if(docMode==='composition'){
      if(!manualFrame&&lastPose){
        camera.position.fromArray(lastPose.eye)
        controls.target.fromArray(lastPose.aim)
        camera.lookAt(controls.target)
      }
      manualFrame=true
      editFrame?.()
    }
    if(userOrbit)return
    if(lastPose&&sceneDoc){
      camera.position.fromArray(lastPose.eye)
      controls.target.fromArray(lastPose.aim)
      controls.maxDistance=Math.max(controls.maxDistance,camera.position.distanceTo(controls.target)*1.5)
      camera.fov=lastPose.fov||camera.fov
      camera.updateProjectionMatrix()
      camera.lookAt(controls.target)
    }
    userOrbit=true
  }
  function magnify(ratio){
    takeOrbit()
    let delta=camera.position.clone().sub(controls.target)
    delta.setLength(T.MathUtils.clamp(delta.length()*ratio,controls.minDistance,controls.maxDistance))
    camera.position.copy(controls.target).add(delta);controls.update();changed=true
  }
  function step(t){
    const clock=Math.max(1e-5,(settings.energy??1)*(settings.rate??1))
    const w=windAt(settings,sampleTime(settings,t*clock)/clock)
    if(!Number.isFinite(w[0]))w[0]=0
    if(!Number.isFinite(w[1]))w[1]=0
    if(sceneDoc){
      const effectTime=clipShot&&settings.viewMode==='cinema'?heldTime(clipShot,t,sceneDoc.duration):t
      sceneDoc.update(effectTime,w)
      const emitted=sceneDoc.getLights?.()??[]
      for(let i=0;i<poolLights.length;i++){
        const pl=poolLights[i],src=emitted[i]
        if(src){
          pl.visible=true
          pl.color.set(src.color??0xffaa44)
          pl.position.set(src.position?.[0]??0,src.position?.[1]??1.5,src.position?.[2]??0)
          pl.intensity=src.intensity??4
          pl.distance=src.distance??12
        }else{pl.intensity=0;pl.visible=true}
      }
      // Authored stages supply their own lighting. The preview light still
      // points at the last standalone effect, which may be anywhere on set.
      const staged=docMode==='scene'&&sceneRef.stage?.preset&&sceneRef.stage.preset!=='none'
      glow.intensity=emitted.length||staged?0:(settings.lightingPower??1)*(lookOf(settings).glow??2.4)
      if(studio.visible)studio.userData.update(settings.mood,t,sceneDoc.group.userData.craterCuts)
      if(world.group.visible)world.update(t,...w)
      debugOverlay?.update?.(sceneDoc,t)
      cookingOverlay?.update?.(performance.now()*0.001)
      return
    }
    if(settings.lod==='auto')fx.setDistance(controls.getDistance())
    const d=settings.duration||4
    const elapsed=t*clock
    const phase=sampleTime(settings,settings.repeat?elapsed%d:Math.min(d,elapsed))/d
    const release=previewActor?.releaseAt||0
    const activeTime=release?Math.max(0,(phase-release)/(1-release))*d/clock:t
    const main=fx.group.children[0]?.children[0]
    if(main?.userData.beforeSweep!==undefined){
      main.visible=main.userData.beforeSweep
      delete main.userData.beforeSweep
    }
    fx.update(activeTime,w,settings)
    fx.group.position.set(0,0,0)
    fx.group.visible=!release||phase>=release
    const primary=fx.group.children[0]?.children[0]
    if(primary&&settings.main!==false){
      if(!previewActor?.origins)primary.userData.setVolleyTargets?.(null)
      if(!previewActor?.origins)primary.userData.setVolleyOrigins?.(null)
      if(!previewActor?.releaseAt)primary.userData.setArrowRelease?.(false)
    }
    debugOverlay?.update?.(fx,t)
    cookingOverlay?.update?.(performance.now()*0.001)
    glow.intensity=(settings.lightingPower??1)*(settings.main?1:.46)*(lookOf(settings).glow??3.3)*(.89+.083*Math.sin(t*5)+.07*Math.sin(t*8.74))
    const power=settings.size*settings.scale
    glow.position.y=1.13*power+settings.height
    if(cinematic){
      // Hot kinds (look.hot) flicker like fire; others take their own key
      // light strength (look.light).
      const {main}=settings,look=lookOf(settings)
      const isHot=look.hot||Boolean(settings.hotGlow)
      const strength=isHot?24:look.light??6.7
      const u=t*settings.rate*settings.energy
      const flicker=look.steady||settings.shieldMode==='still'?1:isHot?.91+.091*Math.sin(7.72*u)+.048*Math.sin(15.8*u)+.067*Math.sin(3.84*u):.91+.084*Math.sin(4.5*u)
      glow.intensity=(settings.lightingPower??1)*strength*flicker*(main?1:.26)*power**1.25
      if(style==='natural')glow.intensity*=.5
      if(!settings.loop){
        const p=t*settings.energy*settings.rate/settings.duration
        const norm=settings.repeat?p%1:Math.min(1,p)
        glow.intensity*=T.MathUtils.smoothstep(norm,0,.15)*(1-T.MathUtils.smoothstep(norm,.69,1))
      }
      glow.position.set(isHot&&settings.shieldMode!=='still'?.16*Math.sin(u*2.7):0,1.28*power+settings.height,.12)
    }else{glow.position.x=0;glow.position.z=.14}
    const anchor=cameraOf(settings).anchor
    subject=anchor&&settings.main?fx.group.getObjectByName(anchor):null
    if(subject){
      subject.getWorldPosition(glow.position)
      glow.intensity*=.29+.48*subject.scale.x
    }
    const source=lightAt(settings,t)
    glow.distance=cinematic?9:6
    if(source){
      glow.position.fromArray(source.point).multiplyScalar(power)
      glow.position.y+=settings.height
      glow.intensity=(settings.lightingPower??1)*source.power*power**1.45*(style==='natural'?.67:1)
      glow.distance=source.reach*power
    }
    if(previewActor){
      previewActor.update(phase,fx,glow)
      renderer.shadowMap.needsUpdate=true
    }
    if(studio.visible)studio.userData.update(settings.mood,t)
    if(world.group.visible)world.update(t,...w)
  }
  function drawScene(t,alpha=false){
    if(sceneDoc){
      const tracked=blockCamera&&(!userOrbit||baking)&&!clipShot?.keys?.length&&!clipShot?.eye?
        blockCamera.userData.blockCamera?.(camera.aspect):null
      const shot=!tracked&&docMode==='composition'&&clipShot&&settings.viewMode==='cinema'?clipShot:null
      const frame=shot?cameraPose(shot,t/sceneDoc.duration):null
      const camPose=tracked??(shot?(!manualFrame||baking?frame:null):!userOrbit&&settings.viewMode!=='normal'?sceneDoc.getCamera?.(t,camera.aspect):null)
      if(!baking)lastPose=camPose
      const oldPos=camera.position.clone(),oldTarget=controls.target.clone(),oldQuat=camera.quaternion.clone(),oldFov=camera.fov
      if(camPose){
        camera.position.fromArray(camPose.eye)
        controls.target.fromArray(camPose.aim)
        camera.lookAt(controls.target)
        if(camPose.roll)camera.rotateZ(camPose.roll*Math.PI/180)
        if(camPose.fov&&camPose.fov!==camera.fov){camera.fov=camPose.fov;camera.updateProjectionMatrix()}
      }
      const post=settings.viewMode==='normal'&&docMode!=='composition'?{}:sceneDoc.getPostFx?.()??{}
      if(shot){
        if(!camPose&&frame?.roll)camera.rotateZ(frame.roll*Math.PI/180)
        const motion=impactMotion(shot,t/sceneDoc.duration)
        camera.fov=Math.max(12,(frame?.fov??shot.fov)+motion.fovDeg)
        camera.updateProjectionMatrix()
        camera.translateX(motion.sway)
        camera.translateY(motion.heave)
        camera.translateZ(motion.dolly)
        camera.rotateZ(motion.roll)
        camera.rotateX(motion.pitch)
        camera.updateMatrixWorld()
        post.blur=motion.blur
        post.contact=controls.target.toArray()
      }
      try{
        if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',post.impact??0,post.rush??0,post,sceneDoc.atmosphere)
        else renderer.render(scene,camera)
      }finally{
        releaseOutgoing()
        if(camPose||shot){
          camera.position.copy(oldPos);controls.target.copy(oldTarget);camera.quaternion.copy(oldQuat)
          if(oldFov!==camera.fov){camera.fov=oldFov;camera.updateProjectionMatrix()}
        }
      }
      return
    }
    if(practice&&previewActor&&!baking){
      const {x,z,charge,active,moving}=practice,k=previewBinding.scale
      const root=previewActor.group,actor=previewActor.actor.group
      const offset=new T.Vector3(x*k,0,z*k)
      const normal=fx.group.visible
      const pos=camera.position.clone(),rot=camera.quaternion.clone()
      previewActor.liveWake(offset,practice.dt)
      root.position.copy(offset)
      fx.group.position.add(offset)
      glow.position.add(offset)
      fx.group.visible=active&&normal
      const at=actor.position.clone().add(offset)
      const forward=previewBinding.rotation[1]===0?0:1
      if(active)glow.intensity*=practice.power
      if(!active){
        actor.position.y+=k*.051*Math.sin(moving)*practice.speed
        actor.rotation.x+=.18*practice.speed
        glow.position.copy(at).add(new T.Vector3(.65,1.2,0).multiplyScalar(k))
        glow.intensity=charge*5
      }
      camera.position.set(at.x-(forward?7.1:1.28)*k,at.y+3.46*k,at.z+(forward?1.28:-7.1)*k)
      camera.lookAt(at.x+(forward?3.1:-.32)*k,at.y+1.16*k,at.z+(forward?.32:3.1)*k)
      try{
        if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',0,0)
        else renderer.render(scene,camera)
      }finally{
        camera.position.copy(pos);camera.quaternion.copy(rot)
        root.position.set(0,0,0)
        fx.group.position.sub(offset);fx.group.visible=normal
        glow.position.sub(offset)
      }
      return
    }
    if(previewBinding?.bindMode==='blade_sweep'||previewBinding?.distance){
      if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',0,0)
      else renderer.render(scene,camera)
      return
    }
    direct(settings,t,controls.target,motion=>{
      const power=glow.intensity
      glow.intensity*=1+motion.hit*.88
      try{
        if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',motion.hit,motion.rush,motion)
        else renderer.render(scene,camera)
      }finally{glow.intensity=power}
    },subject)
  }
  function draw(t,dt,running) {
    if(!baking)navigation.step(dt)
    const moved=controls.update()
    if(!running&&!changed&&!moved)return
    if(running&&(!settings.hz||settings.hz>=60)&&quality==='auto'&&dt>0&&!canvas.dataset.recording){
      elapsed+=dt;frames++
      if(elapsed>1.65){
        const fps=frames/elapsed, old=px
        if(fps<42)px=Math.max(.62,px-(fps<25?.22:.11))
        else if(fps>56)px=Math.min(px+.08,Math.min(isToon(style)?1.05:1.5,devicePixelRatio))
        if(px!==old)resize()
        elapsed=0;frames=0
      }
    }
    const at=sourceSeconds(settings,t)
    step(at);drawScene(at);changed=false
  }
  // Frame sequences allocate the render targets once, not once per tile.
  // Read frame() before the next animation frame. close() restores the editor.
  let baking=false
  function beginCapture(width,height,transparent=false){
    if(baking)throw Error('A capture is already in progress')
    const bg=scene.background,fog=scene.fog
    const layers=[dais,world.group,studio],visible=layers.map(a=>a.visible)
    const oldRatio=renderer.getPixelRatio(),aspect=camera.aspect,fov=camera.fov
    const oldEye=camera.position.clone(),oldTarget=controls.target.clone(),oldMax=controls.maxDistance
    baking=true
    function close(){
      if(!baking)return
      baking=false
      layers.forEach((a,i)=>a.visible=visible[i]);scene.background=bg;scene.fog=fog
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
      controls.maxDistance=oldMax
      camera.position.copy(oldEye);controls.target.copy(oldTarget);controls.update()
      renderer.setPixelRatio(oldRatio);resize();changed=true
    }
    try{
      if(transparent){scene.background=null;scene.fog=null;layers.forEach(a=>a.visible=false)}
      camera.aspect=width/height
      camera.fov=(cinematic?37:36)+Math.max(0,1-camera.aspect)*23
      camera.updateProjectionMatrix()
      if(!userOrbit&&!sceneDoc&&previewBinding)reset()
      renderer.setPixelRatio(1);renderer.setSize(width,height,false)
      return {profileContext(){
        if(!baking)throw Error('Capture has closed')
        // The profiler measures full-stage timing but counts fragments only
        // from effect nodes, excluding the environment, actor rigs and grade.
        const group=sceneDoc?.group??fx.group
        let roots=[group]
        if(docMode==='scene'){
          const names=new Set(sceneDoc.schedule.actors.filter(a=>a.doc&&!a.rig).map(a=>a.as))
          roots=group.children.filter(node=>names.has(node.name)||node.name.startsWith('link_')||
            /_\d+$/.test(node.name)&&names.has(node.name.replace(/_\d+$/,'')))
        }
        return {renderer,roots}
      },frame(t){
        if(!baking)throw Error('Capture has closed')
        const at=sourceSeconds(settings,t)
        step(at);drawScene(at,transparent)
        return canvas
      },close}
    }catch(error){close();throw error}
  }
  function capture(t,width,height,transparent=false){
    const batch=beginCapture(width,height,transparent)
    try{
      const image=document.createElement('canvas')
      image.width=width;image.height=height
      image.getContext('2d').drawImage(batch.frame(t),0,0)
      return image
    }finally{batch.close()}
  }
  let lastPose=null,orbitPending=false
  const navigation=groundNavigation(canvas,camera,controls,takeOrbit,()=>{changed=true})
  reset();configure(initial)
  controls.addEventListener('change',()=>{changed=true})
  // OrbitControls emits start on a plain click. Take control only on motion,
  // starting from the displayed shot instead of the director's resting pose.
  controls.addEventListener('start',()=>{orbitPending=true})
  controls.addEventListener('end',()=>{orbitPending=false})
  const cursor=new T.Vector2()
  function steer(e){
    if(sceneDoc||!fx||canvas.dataset.recording)return
    const aim=fx.group.children[0]?.children[0]?.userData.aimRay
    if(!aim)return
    if(!e||e.buttons)aim(camera,null)
    else{
      const rect=canvas.getBoundingClientRect()
      cursor.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
      aim(camera,cursor)
    }
    changed=true
  }
  canvas.addEventListener('pointerleave',()=>steer(null))
  canvas.addEventListener('pointermove',e=>{
    steer(e)
    if(controls.enabled&&orbitPending&&e.buttons&&(e.movementX||e.movementY))takeOrbit()
  },true)
  canvas.addEventListener('wheel',()=>{if(controls.enabled&&controls.enableZoom)takeOrbit()},true)
  window.addEventListener('resize',resize)
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{
    if(canvas.clientWidth!==tw||canvas.clientHeight!==th)resize()
  }).observe(canvas)
  function stats(){
    const targetGroup=sceneDoc?.group??fx.group
    let instances=0,meshes=0
    targetGroup.traverse(o=>{
      if(!o.geometry)return
      if(o.geometry.isInstancedBufferGeometry&&Number.isFinite(o.geometry.instanceCount))instances+=o.geometry.instanceCount
      else if(o.isInstancedMesh)instances+=o.count
      else instances++
      meshes++
    })
    return {lod:fx?.lod??0,instances,meshes,distance:controls.getDistance(),cache:cache.stats(),info:renderer.info?.render}
  }
  function pickShield(x,y,t){
    return direct(settings,sourceSeconds(settings,t),controls.target,()=>hitSurface(fx.group,camera,settings,x,y))
  }
  async function prewarm(progress=()=>{},startSec=0){
    if(!sceneDoc||!renderer.compile)return
    await providers.whenAssetsReady?.()
    // Keep the six slots active even when the opening shot emits no light.
    step(0)
    await warmScene(renderer,scene,camera,sceneDoc.group,progress)
    progress('frame')
    const at=sourceSeconds(settings,startSec)
    step(at)
    renderer.shadowMap.needsUpdate=true
    drawScene(at)
    changed=true
  }
  return {beginCapture,setPractice,clearCache(){cache.clear();combatPreviews.clear()},pickShield,configure,configureDoc,clearDoc,prewarm,setPreviewActor,getPreviewBinding:()=>sceneDoc?null:previewBinding,
    resize,preparePreview,navigation,
    takeCombat:combatPreviews.take,
    configureCombat(take,s,manual){return configureDoc({palette:s.colors},s,take,userOrbit&&!manual)},
    setSceneView(viewMode){settings={...settings,viewMode};if(docMode!=='composition')reset();else{manualFrame=false;changed=true}},
    cameraTool(tool,onEdit){
      editFrame=onEdit
      controls.mouseButtons.LEFT=tool==='pan'?T.MOUSE.PAN:tool==='zoom'?T.MOUSE.DOLLY:T.MOUSE.ROTATE
      controls.enablePan=!!tool
      controls.enableDamping=!tool
      controls.minPolarAngle=tool ? .001 : .15
      controls.maxPolarAngle=tool?Math.PI-.001:Math.PI*.482
      controls.minDistance=tool ? .1 : 5.1
      if(tool)controls.maxDistance=150
      else if(docMode==='composition')controls.maxDistance=Math.max(30,controls.getDistance())
    },
    resumeShot(){manualFrame=false;changed=true},
    cameraFrame(p){
      const pose=cameraPose(clipShot,p)
      const live=manualFrame||!pose
      return {eye:live?camera.position.toArray():pose.eye.slice(),aim:live?controls.target.toArray():pose.aim.slice(),
        fov:pose?.fov??clipShot?.fov??37,roll:pose?.roll??clipShot?.roll??0}
    },
    setShot(shot,restore=false){
      clipShot=shot
      manualFrame=false
      if(restore&&shot.eye&&shot.aim){
        controls.target.fromArray(shot.aim)
        camera.position.fromArray(shot.eye)
        controls.update()
        userOrbit=true
      }
      changed=true
    },
    setDebugOverlay(ctrl){if(debugOverlay?.group)debugOverlay.group.removeFromParent();debugOverlay=ctrl;if(ctrl?.group)scene.add(ctrl.group);changed=true},
    setCookingOverlay(ctrl){if(cookingOverlay?.group)cookingOverlay.group.removeFromParent();cookingOverlay=ctrl;if(ctrl?.group)scene.add(ctrl.group);changed=true},
    getSceneInstance:()=>sceneDoc,getRendererInfo:()=>({render:renderer.info?.render,memory:renderer.info?.memory,programs:renderer.info?.programs?.length??0}),
    scene,camera,controls,draw,reset,stats,magnify,capture,azimuth:()=>controls.getAzimuthalAngle(),invalidate:()=>changed=true}
}
