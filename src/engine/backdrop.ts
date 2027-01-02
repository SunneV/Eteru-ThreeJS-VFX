import * as T from 'three'
import {cameraOf,lookOf} from '../core/registry.js'
import {lightAt} from './storyboard.js'
import {disposeTree} from '../core/dispose.js'
import {backdropFor,flooded,makeFloor,WATER_DEPTH} from './soundstage.js'
import {makeHighlands} from './highlands.js'
import {makeWorld} from './world.js'
import {makeDais} from './dais.js'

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

export function createBackdrop(scene,renderer){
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
  const dais=makeDais(),studio=makeFloor(glow)
  scene.add(dais,studio)
  const skyColor=new T.Color(),fog=new T.Fog(0)
  let world,classic,alpine,cinematic,mood
  function selectWorld(film){
    if(world)world.group.visible=false
    cinematic=film
    world=cinematic?(alpine??=makeHighlands(scene)):(classic??=makeWorld(scene))
    glow.distance=cinematic?9:6
    glow.decay=cinematic?1.6:1.5
    mood=''
    return world
  }
  function applyBackdrop(m,platform,farScale=1,stagePreset?,combat=false,{depth=WATER_DEPTH,wide=1,tall=wide,middle}:{depth?:number,wide?:number,tall?:number,middle?:number[]}={}){
    if(!Object.hasOwn(poses,m))m='night'
    const visible=backdropFor(m,platform,stagePreset,combat)
    const changedLight=mood!==m
    if(changedLight){
      const [sky,haze,light,intensity,up,down,amb]=(cinematic?cinematicLight:poses)[m]
      scene.background=m==='none'?null:skyColor.set(sky)
      scene.fog=m==='none'?null:fog
      fog.color.set(haze)
      sun.color.set(light);sun.intensity=intensity
      hemi.color.set(up);hemi.groundColor.set(down);hemi.intensity=amb
      mood=m
    }
    if(changedLight||farScale!==scene.userData.previewFog){
      fog.near=(cinematic?12:14)*farScale
      fog.far=(cinematic?62:43)*farScale
      scene.userData.previewFog=farScale
    }
    if(visible.landscape&&(changedLight||!world.group.visible))world.setMood?.(m)
    if(changedLight||world.group.visible!==visible.landscape||dais.visible!==visible.dais)
      renderer.shadowMap.needsUpdate=true
    world.group.visible=visible.landscape
    world.group.position.y=flooded(stagePreset)?-depth:0
    world.setWide?.(wide,tall,middle)
    studio.visible=visible.floor
    studio.material.uniforms.arena.value=combat?farScale*6:0
    world.setPlatform(visible.dais)
    dais.visible=visible.dais
  }
  // Three includes the visible light count in every lit shader's key.
  // Reserve exactly six slots throughout a document, including its warm-up.
  function setDocument(active){
    for(const light of poolLights){light.intensity=0;light.visible=active}
  }
  function updateLights(emitted){
    for(let i=0;i<poolLights.length;i++){
      const pl=poolLights[i],src=emitted[i]
      if(src){
        pl.color.set(src.color??0xffaa44)
        pl.position.set(src.position?.[0]??0,src.position?.[1]??1.5,src.position?.[2]??0)
        pl.intensity=src.intensity??4
        pl.distance=src.distance??12
      }else pl.intensity=0
    }
  }
  function updatePreviewLight(settings,t,group,style){
    const look=lookOf(settings)
    glow.intensity=(settings.lightingPower??1)*(settings.main?1:.46)*(look.glow??3.3)*(.89+.083*Math.sin(t*5)+.07*Math.sin(t*8.74))
    const power=settings.size*settings.scale
    glow.position.y=1.13*power+settings.height
    if(cinematic){
      // Hot kinds (look.hot) flicker like fire; others take their own key
      // light strength (look.light).
      const {main}=settings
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
    const subject=anchor&&settings.main?group.getObjectByName(anchor):null
    if(subject){
      subject.getWorldPosition(glow.position)
      glow.intensity*=.29+.48*subject.scale.x
    }
    const source=lightAt(settings,t)
    glow.distance=cinematic?9:6
    // A spell that knows its own light names the brightest place of the moment,
    // and may say that it has another colour than the spell itself.
    const own=group.getObjectByName(settings.kind)?.userData.light
    if(own!==undefined&&settings.main){
      glow.intensity=(settings.lightingPower??1)*(own?.intensity??0)*1.6*(style==='natural'?.67:1)
      if(own){glow.position.fromArray(own.position);glow.distance=own.distance;if(own.color!==undefined)glow.color.setHex(own.color)}
    }
    if(source){
      glow.position.fromArray(source.point).multiplyScalar(power)
      glow.position.y+=settings.height
      glow.intensity=(settings.lightingPower??1)*source.power*power**1.45*(style==='natural'?.67:1)
      glow.distance=source.reach*power
    }
    return subject
  }
  function dispose(){
    classic?.dispose()
    if(alpine)disposeTree(alpine.group)
    disposeTree(dais)
    disposeTree(studio)
    for(const light of [sun,hemi,glow,...poolLights]){
      light.dispose?.()
      light.removeFromParent()
    }
    scene.background=scene.fog=null
    world=classic=alpine=null
  }
  return {dais,studio,glow,selectWorld,applyBackdrop,setDocument,updateLights,updatePreviewLight,dispose}
}
