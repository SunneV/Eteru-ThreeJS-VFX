import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {lcgBytes} from '../core/rng.js'
import {screen,galaxy,planet,composite} from './skyShaders.js'
import {asteroidBelt} from './belt.js'

// The two colours of the ion front, surface shadows, lit terrain, air,
// then wind regime, inclination, ring opening and solar direction.
export const skySystems:[string,string,string,string,string,number,number,number,number[]][]=[
  ['#3379b0','#f0b37b','#092f60','#91b9b6','#79caff',0, .28,.25,[ .83,.54,-.27]],
  ['#be5731','#9edff4','#772e32','#f3d09d','#ffc07d',1,-.38,.35,[ .77,.63, .22]],
  ['#6253ae','#7de4e6','#365878','#e0e7f2','#a3d8ff',2, .53,.17,[ .79,.41,-.38]],
  ['#584569','#e58b53','#201921','#965134','#ff8041',3,-.17,.23,[ .83,.44,-.68]],
  ['#1b8372','#f6ac8b','#064240','#bac577','#69edd8',0,-.52,.38,[ .84,.36, .34]],
  ['#354d9a','#fb8954','#191e60','#91d6db','#92bfff',1, .41,.21,[-.26,.84,-.047]],
  ['#954937','#ffe5ae','#60291e','#ecb275','#f8ca97',2, .17,.41,[ .56,.68,-.12]],
  ['#414178','#84edd4','#0c2442','#8eeee0','#9effd4',1,-.29,.29,[ .76,.49,-.71]]
]
// World-space orbit normals and apparent radii. The sunlit horizon stays
// in the same part of space when the pilot moves the camera or turns.
const orbits=[
  [1,-.106,.446,.192], [1,-.134,-.43,.148],
  [1,-.081,.411,.217], [1,-.109,.432,.147],
  [1,-.066,-.49,.258], [1,-.153,.372,.162],
  [1,-.052,.318,.138], [1,-.093,.486,.246]
]
const u=value=>({value})
const pass={vertex:screen,depthTest:false,depthWrite:false,blending:T.NoBlending}
function grains(){
  const data=new Uint8Array(256*256*4),next=lcgBytes(76133)
  for(let i=0;i<data.length;i++)data[i]=next()
  const map=new T.DataTexture(data,256,256)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// Bake the structured gas, distant stars, world and both ring shadows
// once per system. Panning, changing lens or docking never rebuilds them.
export function createSky(scene,quality){
  const triangle=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  // Bake just once at a device-appropriate resolution. Switching LOD in
  // a fight must not invalidate either framebuffer.
  const scale=quality?.skyScale??1
  const dust=new T.WebGLRenderTarget(2048*scale,1024*scale,{depthBuffer:false})
  const globe=new T.WebGLRenderTarget(1472*scale,704*scale,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const noise=grains(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  noise.userData.shared=true
  const belt=asteroidBelt(scene,quality,noise)
  const gas=u(new T.Color()),fire=u(new T.Color()),water=u(new T.Color()),land=u(new T.Color()),air=u(new T.Color())
  const seed=u(0),regime=u(0),opening=u(0),sun=u(new T.Vector3()),grain=u(noise)
  const clouds=fxMaterial({...pass,fragment:galaxy,uniforms:{grain,seed,gas,fire},colorspace:false})
  const world=fxMaterial({...pass,fragment:planet,uniforms:{grain,seed,regime,water,land,air,opening,sun},colorspace:false})
  const baking=new T.Mesh(triangle,clouds)
  baking.frustumCulled=false
  const aspect=u(1),clock=u(0),mode=u(0),roll=u(new T.Vector2()),offset=u(new T.Vector2())
  const horizon=u(new T.Matrix4()),orbit=u(new T.Vector4())
  const backdrop=fxMaterial({...pass,fragment:composite,uniforms:{aspect,clock,mode,roll,offset,horizon,orbit,
    galaxyMap:u(dust.texture),worldMap:u(globe.texture)}})
  const sky=new T.Mesh(triangle,backdrop)
  sky.name='Starfield horizon'
  sky.frustumCulled=false
  sky.renderOrder=-1000
  let system=-1,ready=false,canvas
  function restore(){ready=false}
  sky.onBeforeRender=renderer=>{
    if(canvas!==renderer.domElement){
      canvas?.removeEventListener('webglcontextrestored',restore)
      canvas=renderer.domElement
      canvas.addEventListener('webglcontextrestored',restore)
      restore()
    }
    if(ready)return
    const target=renderer.getRenderTarget()
    const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
    try{
      baking.material=clouds
      renderer.setRenderTarget(dust)
      renderer.render(baking,camera)
      baking.material=world
      renderer.setRenderTarget(globe)
      renderer.render(baking,camera)
      ready=true
    }finally{
      renderer.setRenderTarget(target,face,level)
    }
  }
  scene.add(sky)
  function update(time,ratio,index,view,x=0,y=0,lens=null){
    if(lens)horizon.value.extractRotation(lens.matrixWorld).multiply(lens.projectionMatrixInverse)
    clock.value=time
    aspect.value=ratio
    offset.value.set(x,y)
    mode.value=view==='map'?2:view==='battle'?1:0
    const key=(index|0)&7
    if(key===system)return
    system=key
    const [a,b,c,d,e,type,angle,incline,light]=skySystems[key]
    gas.value.set(a)
    fire.value.set(b)
    water.value.set(c)
    land.value.set(d)
    air.value.set(e)
    orbit.value.fromArray(orbits[key])
    seed.value=key+1
    regime.value=type
    opening.value=incline
    sun.value.fromArray(light).normalize()
    roll.value.set(Math.cos(angle),Math.sin(angle))
    ready=false
  }
  function dispose(){
    canvas?.removeEventListener('webglcontextrestored',restore)
    sky.removeFromParent()
    for(const item of [dust,globe,triangle,clouds,world,backdrop,noise])item.dispose()
  }
  update(0,1,0,'hangar')
  return {update,dispose,rocks:battle=>belt(battle,air.value)}
}
