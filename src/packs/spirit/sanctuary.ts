import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {jumpGenerator} from '../../core/rng.js'
import {plumage,featherInk} from './sanctuaryWings.js'
import {canopy,rainfall,domeInk,groundInk} from './sanctuaryLight.js'
import {blossom,petalInk} from './sanctuaryBloom.js'
import {threads,threadInk,sparks,sparkInk} from './sanctuaryAir.js'

const common=canopy+`
uniform vec3 lo,mid,hi;
uniform float phase,clock,salt,strength;
uniform vec2 wind;
const float PI=3.14159265359,TAU=6.28318530718;
float sq(float v){return v*v;}
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`

export function sanctuary(group,r){
  const [lo,mid,hi]=r.colors.map(c=>new T.Color(c))
  const random=jumpGenerator(r.seed??r.id,5)
  const detail=[1,.77,.53,.36][r.quality==='eco'?3:r.lod|0]
  const strength={natural:.78,stylized:1.04,toon:1.12}[r.style]??1
  const uniforms:Record<string,import('three').IUniform>={lo:{value:lo},mid:{value:mid},hi:{value:hi},salt:{value:random()},
    phase:{value:0},clock:{value:0},wind:{value:new T.Vector2()},strength:{value:strength}}
  function layer(name,geometry,{vertex,fragment},order,add=false){
    const material=fxMaterial({vertex:common+vertex,fragment:common+fragment,uniforms,
      transparent:true,depthWrite:!add,side:T.DoubleSide,forceSinglePass:true,
      blending:add?T.AdditiveBlending:T.NormalBlending})
    const part=new T.Mesh(geometry,material)
    part.name='Sanctuary · '+name
    part.renderOrder=order
    part.frustumCulled=false
    group.add(part)
    return part
  }
  const wings=layer('Mantle',plumage(detail,random),featherInk,3)
  const flower=layer('Lotus',blossom(detail,random),petalInk,4)
  uniforms.rain={value:rainfall(random)}
  const dome=layer('Vault',new T.PlaneGeometry(1,1,Math.ceil(detail*144),Math.ceil(detail*52)),domeInk,5,true)
  layer('Ground seal',new T.PlaneGeometry(10,10),groundInk,2,true)
  layer('Gilded vines',threads(detail),threadInk,6,true)
  layer('Pollen and rain',sparks(detail,Math.min(1.7,r.density??1),random),sparkInk,7,true)
  return (time,wx=0,wz=0)=>{
    const phase=time/r.duration
    uniforms.phase.value=phase
    uniforms.clock.value=time
    uniforms.wind.value.set(wx,wz)
    dome.visible=phase>.135&&phase<.9
    wings.visible=phase>.046&&phase<1
    flower.visible=phase>.025&&phase<1
  }
}
