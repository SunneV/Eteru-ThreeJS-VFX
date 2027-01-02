import {fxMaterial} from '../core/material.js'
import * as T from 'three'
import {createBiomeGeometry} from './biomeGeometry.js'
import {flowShader,pollenShader} from './biomeShaders.js'

export function biome(group,r,{fallback,mode=0}:{fallback?:()=>{cues:unknown}[],mode?:number}={}){
  // Geometry is immutable. A single time uniform drives the whole performance,
  // including detached sparks, which sample the same curves as the filaments.
  const film=r.style==='cinematic',nat=r.style==='natural',brush=r.style==='stylized',cel=r.style==='toon'
  const {lines,dust}=createBiomeGeometry(r,r.cues||fallback()[r.variant].cues)
  const uni=value=>({value})
  const uniforms={
    seconds:uni(0),phase:uni(0),sustain:uni(r.loop?1:0),style:uni(film?0:nat?1:brush?2:3),drift:uni(new T.Vector2()),
    base:uni(new T.Color(r.colors[0])),tint:uni(new T.Color(r.colors[1])),light:uni(new T.Color(r.colors[2])),
    chaos:uni(r.turbulence??1),mode:uni(mode)
  }

  function draw(label,g,shader,order,blend){
    const material=fxMaterial({name:'Biome '+label,uniforms,side:T.DoubleSide,
      transparent:true,blending:blend,forceSinglePass:true,depthWrite:false,
      chunks:['sat'],...shader
    })
    const mesh=new T.Mesh(g,material)
    mesh.name='Biome · '+label;mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
  }
  draw('flow',lines,flowShader,6,T.NormalBlending)
  draw('pollen',dust,pollenShader,9,cel?T.NormalBlending:T.AdditiveBlending)

  return (time,wx=0,wz=0)=>{
    uniforms.seconds.value=time
    uniforms.phase.value=r.loop?(time/r.duration)%1:T.MathUtils.clamp(time/r.duration,0,1)
    uniforms.drift.value.set(wx,wz)
  }
}
