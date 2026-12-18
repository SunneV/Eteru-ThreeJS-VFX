import '../kinds.js'
import {cameraOf,lookOf} from '../core/registry.js'
import {createComposition} from '../core/compose.js'
import {compileScene,instantiateScene} from '../core/scene.js'
import {sourceSeconds} from './retime.js'
import {previewCache} from './cache.js'
import {sampleTime} from './clock.js'
import {contacts} from './events/index.js'
import {isFilm,isToon} from './look.js'
import {makeFloor} from './soundstage.js'
import {lightAt} from './storyboard.js'
import {hitSurface} from './picking.js'
import {createDirector} from './director.js'
import * as T from 'three'
import {OrbitControls} from '../../vendor/OrbitControls.js'
import {makeHighlands} from './highlands.js'
import {createFilm} from './film.js'
import {makeWorld} from './world.js'
import {makeDais} from './dais.js'
import {createVFX,windAt,lodForDistance} from './engine.js'

const providers={createActor:null,createStage:null,actorSolver:null,planActorBinding:null}
export function registerSceneProviders(next={}){Object.assign(providers,next)}

export function createStage(canvas,initial) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,260)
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
  let tw=0,th=0,subject=null
  const modest=(globalThis.navigator?.deviceMemory??8)<=4
  const cache=previewCache(modest?{count:3,limit:19*1024*1024}:{})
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
    studio.visible=m==='studio'||m==='slate'
    world.group.visible=m!=='none'&&!studio.visible
    if(world.group.visible)world.setMood?.(m)
    mood=m;renderer.shadowMap.needsUpdate=true
  }
  function configure(s) {
    if(docMode)clearDoc()
    const {phaseTiming,wind,direction,gusts,mood:m,platform,quality:q,lod,hz,height,scale,girth,stretch,rate,bloom,exposure,heat,lightingPower,saturation,contrast,vignette,outline,levels,fringe,softness,facets,resolve,lensBlur,air,looks,viewMode,shot,travel,shake,smoothing,cameraCadence,...recipe}=s
    const needsClose=!!lookOf(s).close
    const newPerspective=needsClose!==nearView||cinematic!==isFilm(s.style)
    nearView=needsClose
    if(style!==s.style){
      style=s.style
      cinematic=isFilm(style);controls.maxDistance=cinematic?19:30
      environment();quality=null
    }
    if(newPerspective)reset()
    recipe.quality=q
    const key=JSON.stringify(recipe)
    if(!fx||key!==prev) {
      const replacement=cache.take(key)||createVFX({...s,phaseTiming:null,lod:lod==='auto'?lodForDistance(controls.getDistance()):Number(lod)})
      if(fx)cache.put(prev,fx,lastSeries)
      lastSeries=s.id+'-'+style
      fx=replacement;scene.add(fx.group)
      prev=key
      glow.color.set(s.colors[1])
      if(cinematic&&s.hotGlow)glow.color.lerp(new T.Color(s.colors[0]),.41)
    }
    settings=s
    fx.setTransform(scale,height,rate,girth??1,stretch??1)
    fx.setLOD(lod==='auto'?lodForDistance(controls.getDistance(),fx.lod):lod)
    if(previewActorMode!=='off')syncPreviewActor(false)
    if(mood!==m)lighting(m)
    const show=platform&&m!=='none'
    world.setPlatform(show)
    if(dais.visible!==show){dais.visible=show;renderer.shadowMap.needsUpdate=true}
    if(q!==quality) {
      frames=elapsed=0
      quality=q;px=q==='eco'?.78:q==='ultra'?Math.min(2,Math.max(1.35,window.devicePixelRatio)):Math.min(isToon(style)?1.05:1.5,window.devicePixelRatio)
      renderer.shadowMap.enabled=q!=='eco'&&!cinematic
      renderer.shadowMap.needsUpdate=true
      resize()
    }
    changed=true
  }
  function configureDoc(doc,s=settings){
    const prevStyle=style
    docMode=null
    if(sceneDoc){sceneDoc.dispose();sceneDoc=null}
    if(fx?.group){fx.group.visible=true;fx.group.position.set(0,0,0)}
    if(previewActor?.group)previewActor.group.visible=false
    settings={...settings,...s}
    style=settings.style??'cinematic'
    cinematic=isFilm(style)
    if(!world||prevStyle!==style)environment()
    if(doc.palette?.[1])glow.color.set(doc.palette[1])
    const hallScale=Math.max(1,Number(doc.stage?.params?.hallScale??1))
    const stageFog=doc.stage?.preset==='meadow-aqueduct'?2.4:(hallScale>1.2?Math.min(2.6,hallScale):1)
    const fogScale=Math.max(1,Number(doc.stage?.params?.fogScale??stageFog))
    if(mood!==settings.mood||fogScale>1)lighting(settings.mood||'night',fogScale)
    const show=Boolean(settings.platform)&&settings.mood!=='none'&&!doc?.stage
    world.setPlatform(show)
    if(dais.visible!==show){dais.visible=show;renderer.shadowMap.needsUpdate=true}
    if(settings.quality!==quality){
      quality=settings.quality||'auto'
      px=quality==='eco'?.78:quality==='ultra'?Math.min(2,Math.max(1.35,window.devicePixelRatio)):Math.min(isToon(style)?1.05:1.5,window.devicePixelRatio)
      renderer.shadowMap.enabled=quality!=='eco'&&!cinematic
      renderer.shadowMap.needsUpdate=true
      resize()
    }
    for(const l of poolLights){l.intensity=0;l.visible=false}
    if(fx?.group)fx.group.visible=false
    userOrbit=false
    if(doc.level==='scene'){
      const sched=compileScene(doc,{actorSolver:providers.actorSolver})
      sceneDoc=instantiateScene(sched,{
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
    }
    const hasStage=Boolean(doc.stage?.preset&&doc.stage.preset!=='none')
    if(hasStage){dais.visible=false;world.group.visible=false;studio.visible=false}
    else{world.group.visible=settings.mood!=='none';studio.visible=!cinematic&&settings.mood!=='none'}
    reset()
    changed=true
    return sceneDoc
  }
  function clearDoc(){
    if(sceneDoc){sceneDoc.dispose();sceneDoc=null}
    docMode=null
    if(fx?.group){fx.group.visible=true;fx.group.position.set(0,0,0)}
    if(previewActor?.group)previewActor.group.visible=true
    for(const l of poolLights){l.intensity=0;l.visible=false}
    world.group.visible=settings.mood!=='none';studio.visible=!cinematic&&settings.mood!=='none'
    reset()
    changed=true
  }
  function syncPreviewActor(force=false){
    if(previewActorMode==='off'||!providers.createActor){
      if(previewActor){previewActor.dispose?.();previewActor.group?.removeFromParent?.();previewActor=null}
      previewBinding=null;previewSig=''
      fx?.group?.position?.set(0,0,0)
      return null
    }
    const clips={swordsman:{type:'silhouette',weapon:'sword',cloak:true,motions:[{clip:'sword_horizontal_slash',at:[0,1]}]},
      mage:{type:'silhouette',weapon:'staff',cloak:true,motions:[{clip:'staff_cast_beam',at:[0,1]}]},
      duel:{type:'mannequin',weapon:'katana',cloak:false,motions:[{clip:'sword_combo_3hit',at:[0,1]}]}}
    const binding=providers.planActorBinding
      ?providers.planActorBinding(settings,previewActorMode,contacts(settings))
      :{rig:clips[previewActorMode]||clips.swordsman,position:[0,0,-1.4],rotation:[0,0,0],scale:1,bindMode:'world',socket:null,alignOffset:null}
    const rig=binding?.rig||(clips[previewActorMode]||clips.swordsman)
    const position=binding?.position??[0,0,-1.4]
    const rotation=binding?.rotation??[0,0,0]
    const scale=binding?.scale??1
    const nextSig=JSON.stringify({mode:previewActorMode,type:rig.type,style:rig.style,weapon:rig.weapon,cloak:rig.cloak,colors:rig.colors,motions:rig.motions,position,rotation,scale})
    previewBinding=binding
    if(!force&&previewActor&&nextSig===previewSig){
      if(previewActor.group)previewActor.group.visible=!sceneDoc
      return previewActor
    }
    if(previewActor){previewActor.dispose?.();previewActor.group?.removeFromParent?.();previewActor=null}
    previewSig=nextSig
    previewActor=providers.createActor({as:'preview_'+previewActorMode,position,rotation,scale,rig},{duration:settings.duration||4,palette:settings.colors})
    if(previewActor?.group){previewActor.group.visible=!sceneDoc;scene.add(previewActor.group)}
    changed=true
    return previewActor
  }
  function setPreviewActor(mode='off'){
    previewActorMode=mode
    const res=syncPreviewActor(true)
    changed=true
    return res
  }
  function resize(){
    if(baking)return
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    tw=w; th=h
    camera.aspect=w/h
    camera.fov=(cinematic?37:36)+Math.max(0,1-camera.aspect)*23
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(px,Math.sqrt((quality==='ultra'?5000000:isToon(style)?1780000:2500000)/(w*h))))
    renderer.setSize(w,h,false)
    changed=true
  }
  function reset(){
    controls.update()
    if(nearView){camera.position.set(0,7.3,5.4);controls.target.set(0,.5,0)}
    else if(cinematic){camera.position.set(0,4.52,13.16);controls.target.set(0,2.68,0)}
    else{camera.position.set(0,6.9,13);controls.target.set(0,2.38,0)}
    controls.update();changed=true
  }
  function magnify(ratio){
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
      sceneDoc.update(t,w)
      const emitted=sceneDoc.getLights?.()??[]
      for(let i=0;i<poolLights.length;i++){
        const pl=poolLights[i],src=emitted[i]
        if(src){
          pl.visible=true
          pl.color.set(src.color??0xffaa44)
          pl.position.set(src.position?.[0]??0,src.position?.[1]??1.5,src.position?.[2]??0)
          pl.intensity=src.intensity??4
          pl.distance=src.distance??12
        }else{pl.intensity=0;pl.visible=false}
      }
      glow.intensity=emitted.length?0:(settings.lightingPower??1)*(lookOf(settings).glow??2.4)
      if(studio.visible)studio.userData.update(settings.mood,t)
      if(world.group.visible)world.update(t,...w)
      debugOverlay?.update?.(sceneDoc,t)
      cookingOverlay?.update?.(performance.now()*0.001)
      return
    }
    if(settings.lod==='auto')fx.setDistance(controls.getDistance())
    fx.update(t,w)
    fx.group.position.set(0,0,0)
    if(previewActor){
      previewActor.update?.(t,settings.duration||4)
      const bm=previewBinding?.bindMode
      const off=previewBinding?.alignOffset
      const ox=off?.[0]??0,oy=off?.[1]??0,oz=off?.[2]??0
      if((bm==='muzzle_socket'||bm==='ground_slam')&&previewBinding?.socket){
        const pt=previewActor.getSocket?.(previewBinding.socket)
        if(pt){
          const baseOff=bm==='muzzle_socket'?1.13*(settings.scale??1)*(settings.size??1)+(settings.height??0):1.1
          fx.group.position.set(pt[0]+ox,Math.max(-0.5,pt[1]+oy-baseOff),pt[2]+oz)
        }
      }else if(bm==='center_shield'||bm==='center_aura'){
        previewActor.group?.position?.set(ox,oy,oz)
      }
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
    if(studio.visible)studio.userData.update(settings.mood,t)
    if(world.group.visible)world.update(t,...w)
  }
  function drawScene(t,alpha=false){
    if(sceneDoc){
      const camPose=!userOrbit&&settings.viewMode!=='normal'?sceneDoc.getCamera?.(t):null
      const oldPos=camera.position.clone(),oldTarget=controls.target.clone(),oldQuat=camera.quaternion.clone(),oldFov=camera.fov
      if(camPose){
        camera.position.fromArray(camPose.eye)
        controls.target.fromArray(camPose.aim)
        camera.lookAt(controls.target)
        if(camPose.roll)camera.rotateZ(camPose.roll*Math.PI/180)
        if(camPose.fov&&camPose.fov!==camera.fov){camera.fov=camPose.fov;camera.updateProjectionMatrix()}
      }
      const post=sceneDoc.getPostFx?.()??{}
      try{
        if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',post.impact??0,post.rush??0,post)
        else renderer.render(scene,camera)
      }finally{
        if(camPose){
          camera.position.copy(oldPos);controls.target.copy(oldTarget);camera.quaternion.copy(oldQuat)
          if(oldFov!==camera.fov){camera.fov=oldFov;camera.updateProjectionMatrix()}
        }
      }
      return
    }
    direct(settings,t,controls.target,motion=>{
      const power=glow.intensity
      glow.intensity*=1+motion.hit*.88
      try{
        if(film)film.draw(scene,camera,t,settings,alpha||settings.mood==='none',motion.hit,motion.rush)
        else renderer.render(scene,camera)
      }finally{glow.intensity=power}
    },subject)
  }
  function draw(t,dt,running) {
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
    baking=true
    function close(){
      if(!baking)return
      baking=false
      layers.forEach((a,i)=>a.visible=visible[i]);scene.background=bg;scene.fog=fog
      camera.aspect=aspect;camera.fov=fov;camera.updateProjectionMatrix()
      renderer.setPixelRatio(oldRatio);resize();changed=true
    }
    try{
      if(transparent){scene.background=null;scene.fog=null;layers.forEach(a=>a.visible=false)}
      camera.aspect=width/height
      camera.fov=(cinematic?37:36)+Math.max(0,1-camera.aspect)*23
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(1);renderer.setSize(width,height,false)
      return {frame(t){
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
  reset();configure(initial)
  controls.addEventListener('change',()=>{changed=true;if(sceneDoc)userOrbit=true})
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
  const yieldFrame=()=>typeof requestAnimationFrame==='function'?new Promise(r=>requestAnimationFrame(()=>r())):Promise.resolve()
  async function prewarm(onProgress){
    if(!sceneDoc||typeof renderer.compile!=='function'){onProgress?.(1);return {compiled:0,ms:0}}
    const t0=typeof performance!=='undefined'?performance.now():Date.now()
    const saved=[]
    sceneDoc.group.traverse(o=>{saved.push({o,v:o.visible,fc:o.frustumCulled})})
    const savedLights=poolLights.map(l=>({l,v:l.visible,i:l.intensity}))
    try{
      onProgress?.(0.08)
      const dur=Math.max(1,sceneDoc.duration||10)
      const sampleCount=8
      for(let sIdx=0;sIdx<sampleCount;sIdx++){
        const ts=dur*(0.02+(sIdx/(sampleCount-1))*0.94)
        sceneDoc.update(ts,[0,0])
      }
      onProgress?.(0.32)
      await yieldFrame()

      for(const rec of saved){rec.o.visible=true;rec.o.frustumCulled=false}
      for(const pl of poolLights){pl.visible=true;pl.intensity=Math.max(0.5,pl.intensity)}
      sceneDoc.group.updateMatrixWorld(true)
      renderer.shadowMap.needsUpdate=true
      renderer.compile(scene,camera)
      onProgress?.(0.68)
      await yieldFrame()

      for(let i=0;i<2;i++){
        if(film){
          film.draw(scene,camera,0,settings,false,i===0?1:0,i===0?1:0,i===0?{impactInk:1}:{fadeBlack:0})
        }else{
          renderer.render(scene,camera)
        }
        onProgress?.(i===0?0.84:0.96)
        await yieldFrame()
      }
    }finally{
      for(const rec of saved){rec.o.visible=rec.v;rec.o.frustumCulled=rec.fc}
      for(const sl of savedLights){sl.l.visible=sl.v;sl.l.intensity=sl.i}
      sceneDoc.update(0,[0,0])
      changed=true
      onProgress?.(1)
    }
    const t1=typeof performance!=='undefined'?performance.now():Date.now()
    return {compiled:renderer.info?.programs?.length??0,ms:Math.round(t1-t0)}
  }
  return {beginCapture,clearCache:cache.clear,pickShield,configure,configureDoc,clearDoc,prewarm,setPreviewActor,getPreviewBinding:()=>previewBinding,
    setDebugOverlay(ctrl){if(debugOverlay?.group)debugOverlay.group.removeFromParent();debugOverlay=ctrl;if(ctrl?.group)scene.add(ctrl.group);changed=true},
    setCookingOverlay(ctrl){if(cookingOverlay?.group)cookingOverlay.group.removeFromParent();cookingOverlay=ctrl;if(ctrl?.group)scene.add(ctrl.group);changed=true},
    getSceneInstance:()=>sceneDoc,getRendererInfo:()=>({render:renderer.info?.render,memory:renderer.info?.memory,programs:renderer.info?.programs?.length??0}),
    scene,camera,draw,reset,stats,magnify,capture,azimuth:()=>controls.getAzimuthalAngle(),invalidate:()=>changed=true}
}
