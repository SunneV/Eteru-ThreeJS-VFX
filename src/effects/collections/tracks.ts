import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import * as T from 'three'
import {maskSize,trackMask} from './trackMask.js'
import {trackShaders,imprintVertex,imprintFragment,debrisVertex,debrisFragment} from './trackShaders.js'

export {encodeTrackMask} from './trackMask.js'

const footCount=8

function stride(form,rand){
  const {sin,cos}=Math
  // Differential timing for fore/hind legs and paired rabbit landings.
  const quad=(form>=4&&form<=11)||form===16||form===18||form===19,hare=form===11
  const span=[.92,.91,.94,.93,.97,.99,.89,.92,.95,.93,1.02,.85,.82,1.,.84,1.,1.03,1.05,.95,.87][form]
  const lane=[.256,.239,.278,.219,.344,.332,.297,.317,.318,.293,.375,.182,.199,.31,.265,.334,.38,.35,.355,.318][form]
  const stamps=new Float32Array(footCount*4),phase=new Float32Array(footCount*4)
  for(let i=0;i<footCount;i++){
    const side=i%2===0?-1:1,fore=quad&&(i%4<2),tilt=(rand()-.5)*.084
    const z=hare?1.86-Math.floor(i/2)*1.25+.17*side:2.04-i*.58
    const s=span*(fore?(hare?.65:.86):1)*(.974+.055*rand())
    const x=-z*.31+side*(lane+(hare?.009:quad?.05:.028)*sin(i*1.6)+tilt)+.19*sin(i*.78)
    const a=side*(.08+tilt+(form===19?.74:form===14?.27:form===18?.18:0))+.34+.15*cos(i*.77)
    const offset=i*4
    stamps[offset]=x
    stamps[offset+1]=z
    stamps[offset+2]=a
    stamps[offset+3]=s
    phase[offset]=hare?Math.floor(i/2)*2+(i%2)*.186:i+tilt
    phase[offset+1]=rand()*97
    phase[offset+2]=side
    phase[offset+3]=i
  }
  return {stamps,phase}
}

// Each spark, pebble or splash starts on a sampled contact point. The
// same instanced batch contains the delayed plume and the final erosion.
function debrisGeometry(r,rand,{stamps,phase},{edge,core}){
  const scatter=Math.max(.07,r.density??1)
  const n=Math.max(16,Math.round((r.quality==='eco'?65:127)*scatter))
  const count=n*footCount
  const slots=new Float32Array(count*4),times=new Float32Array(count*4)
  const origins=new Float32Array(count*4),jitter=new Float32Array(count*4)
  for(let j=0;j<footCount;j++){
    const stamp=stamps.subarray(j*4,j*4+4),timing=phase.subarray(j*4,j*4+4)
    for(let i=0;i<n;i++){
      const offset=(j*n+i)*4
      const source=i%3===0?core:edge
      const xy=source[Math.floor(rand()*source.length)]
      slots.set(stamp,offset)
      times.set(timing,offset)
      origins[offset]=xy[0]
      origins[offset+1]=xy[1]
      origins[offset+2]=rand()
      origins[offset+3]=rand()
      jitter[offset]=rand()
      jitter[offset+1]=rand()
      jitter[offset+2]=rand()
      jitter[offset+3]=i/n
    }
  }
  return instancedPlane({width:1,height:1,count,attributes:{
    stamp:[slots,4],phase:[times,4],origin:[origins,4],jitter:[jitter,4]
  }})
}

// Each track has its own contact anatomy, stride, orientation, print scale
// and cadence. Material families determine the residue and decay behaviour.
export function tracks(group,r) {
  const variant=r.variant??(r.id-2301),form=Math.floor(variant/10),surface=variant%10
  const rand=lcg(r.seed)
  // The cache owns only CPU masks. Each emitter owns its texture.
  const bank=(tracks as typeof tracks & {masks?:Map<number,ReturnType<typeof trackMask>>}).masks??=new Map()
  if(!bank.has(form))bank.set(form,trackMask(form))
  const mask=bank.get(form)
  const relief=new T.DataTexture(mask.bytes,maskSize,maskSize,T.RGBAFormat)
  relief.minFilter=relief.magFilter=T.LinearFilter
  relief.needsUpdate=true
  const u=value=>({value})
  const uniforms={
    maskMap:u(relief),clock:u(0),running:u(r.loop?1:0),duration:u(r.duration||4),
    wind:u(new T.Vector2()),chaos:u(r.turbulence??1),
    c0:u(new T.Color(r.colors[0])),c1:u(new T.Color(r.colors[1])),c2:u(new T.Color(r.colors[2]))
  }
  const mode=['cinematic','natural','stylized','toon'].indexOf(r.style)
  const shaders=trackShaders(surface,mode,r.lod)
  function mesh(g,vs,fs,order){
    const material=fxMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
      chunks:['sat','rot','hash21_a','noise2d'],
      vertex:shaders.vertex+vs,fragment:shaders.fragment+fs,forceSinglePass:true})
    const model=new T.Mesh(g,material)
    model.name='Tracks · '+(order===4?'imprint':'debris')
    model.renderOrder=order;model.frustumCulled=false;group.add(model)
  }

  // A shallow displaced surface shadows the indentation at grazing angles.
  // Detail is limited to the lower LODs, the fragment SDF remains full-res.
  const steps=r.quality==='eco'?1:[56,40,22,1][r.lod]??32
  const gait=stride(form,rand)
  const geo=instancedPlane({width:1,height:1,segX:steps,segY:steps,count:footCount,
    attributes:{stamp:[gait.stamps,4],phase:[gait.phase,4]}})
  mesh(geo,imprintVertex(steps),imprintFragment,4)
  mesh(debrisGeometry(r,rand,gait,mask),debrisVertex,debrisFragment,8)
  return (time,wx=0,wz=0)=>{
    uniforms.clock.value=time
    uniforms.wind.value.set(wx,wz)
  }
}
