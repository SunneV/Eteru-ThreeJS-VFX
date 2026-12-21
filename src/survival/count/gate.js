import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {fxMaterial} from '../../core/material.js'
import {brush} from '../../packs/atlas/brush.js'
import {door} from '../../packs/atlas/fieldsIce.js'
import {smooth} from '../../combat/math.js'
import {roarFrame} from './timing.js'
import {createEmberSky} from './sky.js'
import {createRealm} from './realm.js'
import {createCountWings} from './wings.js'

const tones=['#4b0218','#f73b21','#ffbd5a']
const radius=2.74
const pivot=1.65

// Sample the second camera pass in projective coordinates, never as
// a screen-aligned sprite. Depth at the threshold separates both worlds.
function makeAperture(texture){
  const u={world:{value:texture},clock:{value:0}}
  const shader=fxMaterial({
    uniforms:u,transparent:false,depthWrite:true,
    vertex:`varying vec4 lens;
      varying vec2 coord;
      void main(){
        coord=position.xy;
        lens=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=lens;
      }`,
    fragment:`
      varying vec4 lens;
      varying vec2 coord;
      uniform sampler2D world;
      uniform float clock;
      void main(){
        float r=length(coord),a=atan(coord.y,coord.x);
        float heat=.5+.3*sin(42.*a+9.*clock-46.*r)+.2*sin(17.*a-13.*clock+32.*r);
        float edge=smoothstep(.77,1.,r+.032*heat);
        vec2 uv=lens.xy/lens.w*.5+.5+edge*coord*.014*sin(84.*r-2.*clock+a*13.);
        vec3 fire=mix(vec3(1.,.026,.009),vec3(3.1,.69,.083),heat);
        vec3 inside=texture2D(world,uv).rgb;
        gl_FragColor=vec4(inside*(1.-edge*.76)+fire*edge*edge,1.);
      }`
  })
  const mesh=new T.Mesh(new T.CircleGeometry(1,96),shader)
  mesh.name='Gate to the Sunken City'
  return {mesh,u}
}

// The Count's version of the Meridian Door replaces the square keystones
// with gilded, interlocking spikes, while retaining the original choreography.
function crownFrame(f){
  return {...f,gem(x,y,z,rx,ry,rz,color,alpha,ax,ay,az,shape){
    if(shape!=='box')return f.gem(x,y,z,rx,ry,rz,color,alpha,ax,ay,az,shape)
    const length=color===2?.253:.155
    f.gem(x,y,z,length,.072,.089,'#4c0f27',alpha,ax,ay,az)
    f.gem(x,y,z+.055,length,.022,.038,color,alpha,ax,ay,az)
    if(color===2)f.gem(x*1.175,pivot+(y-pivot)*1.175,z,.063,.029,.035,color,alpha,ax,ay,az)
  }}
}

export function createCountStage(parent){
  const root=new T.Group(),gate=new T.Group(),rim=new T.Group()
  const realm=createRealm(),sky=createEmberSky(root)
  const {mesh,u}=makeAperture(realm.texture)
  gate.name='Meridian Door · Crimson Wing'
  rim.position.y=-pivot
  gate.add(mesh,rim)
  root.add(gate)
  parent.add(root)
  const wings=createCountWings(root)
  const f=brush(rim,{colors:tones,seed:4876,density:.9},'crystal ring')
  const frame=crownFrame(f)
  function sync(renderer,camera,run,actor,lod){
    const c=run.arrival
    const e=run.boss
    sky(c,camera)
    const live=actor?.visible&&actor.parent&&e
    wings.sync(live,c,run.airTime,lod)
    gate.visible=!!(c&&c.open>.003)
    if(!gate.visible){
      if(c&&c.depth<0&&actor)actor.visible=false
      return
    }
    const t=c.shot
    gate.position.set(c.x,2.51,c.z)
    gate.rotation.y=c.yaw
    gate.scale.setScalar(radius/1.41)
    mesh.scale.setScalar(.17+1.24*c.open)
    mesh.position.z=.036
    u.clock.value=t
    const phase=t<.95?.25*(t-.18)/.77:t<2.54?.25+.52*(t-.95)/1.59:.77+(t-2.54)/3.01
    f.begin(phase,0,0,Math.min(1,c.open*2.7),t)
    door(frame,phase)
    const r=.17+1.24*c.open
    f.ring(0,pivot,.041,r,.018,2,1,Math.PI/2)
    for(let i=0;i<5+lod*3;i++){
      const a=i*2.4+t*(i%2?.94:-.77)
      f.ring(0,pivot,.1,r*(1.09+.031*Math.sin(i*7)),.007,2,.81,Math.PI/2,0,0,a,.41)
    }
    const sparks=50+38*lod
    for(let i=0;i<sparks;i++){
      const p=(f.rand(i+33)+t*(.26+.5*f.rand(i+2)))%1
      const a=i*2.4+p*.72
      const d=r*(1.025+p*.43)
      const w=.003+.007*f.rand(i)
      f.gem(d*Math.cos(a),pivot+d*Math.sin(a)+.63*p*p,.2+.39*p,
        w,4*w,w,i%3?2:1,4*p*(1-p),0,0,a+p*2.1)
    }
    if(t>roarFrame){
      const k=smooth((t-roarFrame)/.69)
      f.ring(0,.39,1.26,.4+4.8*k,.069*(1-k),2,1-k)
      for(let i=0;i<42+27*lod;i++){
        const a=i*2.4
        const d=.39+(1.51+3.68*f.rand(3*i))*k
        const y=.44+(.46+1.38*f.rand(2*i+1))*Math.sin(k*2.92)
        const x=d*Math.cos(a),z=d*Math.sin(a)
        f.line(x,y,1.26+z,x*1.14,y+.118-.28*k,1.26+z*1.14,.005,2,1-k)
      }
    }
    f.end()
    realm.draw(renderer,camera,c,live?actor:null,wings.group,lod)
  }
  function dispose(){
    u.world.value=null
    realm.dispose()
    disposeTree(root)
  }
  return {sync,prepare:realm.prepare,dispose}
}
