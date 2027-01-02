import {warmBatches} from './warmBatches.js'
import * as T from 'three'
import {createPassageRift} from './passageRift.js'
import {createCountStage} from './count/gate.js'
import {createFilm} from '../engine/film.js'
import {createFrameCost} from './frameCost.js'
import {createSurvivalRenderers} from './actors.js'
import {createSurvivalCamera} from './camera.js'
import {MIST_DETAIL,createSurvivalFluidMist} from './fluidMist.js'
import {skipHiddenMatrices} from './matrices.js'
import {HANDHELD,createQualityController} from './quality.js'
import {handheld} from './touch.js'
import {createSurvivalVfx} from './vfx.js'
import {createGraveyardWorld} from './world.js'

// Physical pixels on Low, Medium and High, independent of the density of the
// display. A phone draws them with a tenth of the graphics power, and its
// controller may still drop to the two smaller steps below Low.
const PIXELS=[1.15e6,1.74e6,2.7e6],PHONE_PIXELS=[.62e6,.92e6,1.4e6],RELIEF=[1,.68,.46]
const lobbyMarkers={player:false,danger:false,heal:false}
const demoMarkers={player:true,danger:true,heal:true}

export function createSurvivalRenderer(canvas,audio){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,depth:false,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  const scene=new T.Scene()
  skipHiddenMatrices(scene)
  scene.background=new T.Color(0x243546)
  const fog=scene.fog=new T.Fog(0x243546,21,52)
  const key=new T.DirectionalLight(0xfff1de,1.49)
  key.position.set(6,12,8)
  const rim=new T.DirectionalLight(0x85d7ff,.72)
  rim.position.set(-6,4,-3)
  const hemi=new T.HemisphereLight(0xecf5ff,0x9392ba,1.06)
  const glow=new T.PointLight(0xffb454,.85,7.5,1.8)
  scene.add(key,rim,hemi,glow)

  const phone=handheld()
  const rig=createSurvivalCamera(),quality=createQualityController(phone?HANDHELD:{})
  const film=createFilm(renderer),timing=createFrameCost(renderer.getContext())
  const mist=createSurvivalFluidMist(renderer,phone?MIST_DETAIL.phone:MIST_DETAIL.desk)
  const world=createGraveyardWorld(scene,mist,phone)
  const bodies=createSurvivalRenderers(scene)
  const count=createCountStage(scene)
  const passage=createPassageRift(scene,world,bodies)
  const basePreset={
    style:'cinematic',exposure:1,bloom:.71,saturation:1.04,contrast:1.02,
    vignette:.83,air:.04,lensBlur:0,quality:'auto',resolve:.96
  }
  const preset:typeof basePreset & {soft?:boolean}=basePreset
  // Three traverses hidden pools here. Compile them for the film target
  // before the first telegraph, without ever showing them on the canvas.
  let prepared=false
  function warm(){
    if(prepared)return
    prepared=true
    warmBatches(scene,sample=>film.prepare(scene,rig.camera,scene,sample))
    film.prepare(bodies.cloakedRig,rig.camera,scene)
    count.prepare(renderer,rig.camera,bodies.cloakedRig)
  }
  function invalidate(){prepared=false}
  canvas.addEventListener('webglcontextrestored',invalidate)
  let mode='portrait',shake=true,width=0,height=0
  function cue(id,pan,pitch,source){
    if(mode==='play')audio.cue(id,pan,pitch,source)
  }
  const effects=new T.Group()
  scene.add(effects)
  const fx=createSurvivalVfx(effects,{cue,glow,kick:rig.kick,crater:world.crater})
  function resize(force=false){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1
    if(!force&&w===width&&h===height)return
    width=w;height=h
    const cap=(phone?PHONE_PIXELS:PIXELS)[quality.lod]*RELIEF[quality.relief]
    const ratio=Math.min(window.devicePixelRatio||1,Math.sqrt(cap/(w*h)),1.6)
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    rig.resize(w,h)
  }
  function applyDetail(){
    mist.setLod(quality.lod)
    preset.quality=quality.lod?'auto':'eco'
    preset.soft=!phone||quality.relief<1
    resize(true)
  }
  function configure(save){
    shake=save.shake
    quality.set(save.quality)
    timing.watch(save.fps==='advanced')
    applyDetail()
  }
  function reset(next,state){
    const returning=fx.setDemo(next==='preview')&&next==='play'
    mode=next
    fx.reset(returning||!!state.entry)
    fx.progress(state)
    rig.reset(state,mode)
    world.reset(mode)
    mist.reset(mode,state)
  }
  function begin(dt){
    timing.begin()
    renderer.info.reset()
    if(quality.sample(dt))applyDetail()
  }
  const riftColor=glow.color.clone()
  function render(run,dt,markers,focus,preview){
    const {camera,post}=rig
    const {lod}=quality
    const portrait=mode==='portrait'||!!run.specimen
    const demo=mode==='preview'
    rig.update(run,dt,mode,shake,preview,fx.angelCamera)
    const c=run.entry
    const cut=run.arrival?.blend??0
    const side=mode==='portrait'?-1:c?2*c.travel-1:1
    key.position.set(6*side,12,8*side)
    rim.position.set(-6*side,4,-3*side)
    passage.hide()
    bodies.props.visible=!run.arrival
    preset.vignette=.83+.27*cut
    fog.near=portrait?4:demo?11:21-9*cut
    fog.far=portrait?21:demo?36:55
    fog.near+=post.portraitPull
    fog.far+=post.portraitPull
    glow.distance=7.5
    glow.color.set(run.specimen?.eyeColor||run.cast?.accent||run.hero.accent)
    glow.position.set(run.x,.48,run.z)
    glow.intensity=(portrait?.57:.42)+post.impact*4.1+Math.sin(run.elapsed*4.2)*.08
    if(run.trip){
      const {from,blend,x,z}=run.trip
      glow.color.lerp(riftColor.set(from.hero.accent),1-blend)
      glow.position.x+=(x-run.x)*(1-blend)
      glow.position.z+=(z-run.z)*(1-blend)
    }else if(c){
      glow.position.set(c.x+.7*c.open,.48+.94*c.open,c.z-.54*c.open)
      glow.color.lerp(riftColor.set(c.stage.rift[1]),c.open)
      glow.intensity=.57-.15*c.travel+1.28*c.open
    }else if(run.arrival){
      glow.position.set(run.arrival.x,2.18,run.arrival.z)
      glow.color.set(0xff431b)
      glow.intensity=8*run.arrival.open+27*run.arrival.roar
    }
    const offset=bodies.syncEnemies(run.arrival?.crowd??run.enemies,run.elapsed,camera,lod,run.falling,!run.cast&&!c,run.arrival)
    count.sync(renderer,camera,run,bodies.countActor(),lod)
    world.update(run,dt,lod,portrait,bodies.view)
    const guides=portrait||run.arrival?lobbyMarkers:demo?demoMarkers:markers
    fx.sync(run,dt,lod,guides,demo?preview.id:focus)
    if(bodies.props.visible){
      bodies.syncPickups(run.pickups,run.elapsed,offset,lod)
      bodies.chests.sync(run.chests,run.elapsed)
      bodies.syncOrbitBlades(run.orbit)
    }
    if(c)passage.draw(renderer,camera,c,lod)
    film.draw(scene,camera,run.airTime,preset,false,post.impact,post.rush,post,mist.atmosphere)
    timing.end()
    warm()
  }
  function metrics(){
    const {render,memory,programs}=renderer.info
    return {fps:quality.fps,lod:quality.lod,calls:render.calls,triangles:render.triangles,
      ...memory,programs:programs.length,width:canvas.width,height:canvas.height,mist:mist.supported}
  }
  function dispose(){
    canvas.removeEventListener('webglcontextrestored',invalidate)
    fx.dispose()
    passage.dispose()
    count.dispose()
    bodies.dispose()
    world.dispose()
    mist.dispose()
    film.dispose()
    timing.dispose()
    renderer.dispose()
  }
  return {fx,mist,rig,cost:timing.cost,reset,configure,resize,begin,render,metrics,dispose}
}
