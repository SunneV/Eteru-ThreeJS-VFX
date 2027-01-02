import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {instancedFromOwned} from '../core/geometry/instanced.js'
import {lcg,randomFloats} from '../core/rng.js'
import {gateAxis,heading} from './passage.js'

// Short bright splinters and long threads share a curved stream line.
// Sample the trailing end slightly earlier so it turns with the air.
export function createDoorWind(group){
  const u={clock:{value:0},gust:{value:0},rim:{value:new T.Color()},sun:{value:new T.Color()}}
  const geometry=instancedFromOwned(new T.PlaneGeometry(2,1,1,6))
  const count=[112,228,396]
  geometry.setAttribute('drift',new T.InstancedBufferAttribute(randomFloats(4*count[2],lcg(4189)),4))
  const material=fxMaterial({
    uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    blending:T.AdditiveBlending,
    vertex:`
      attribute vec4 drift;
      uniform float clock,gust;
      varying vec3 vWind;
      vec3 stream(float s,float dir){
        float a=drift.x*6.283185+dir*s*1.52;
        float spread=.29+1.33*drift.y+.42*s;
        float sway=sin(3.2*s+drift.w*12.1);
        return vec3(spread*cos(a)+.38*sway,
          max(.025,1.52+spread*sin(a)+s*(drift.z-.59)+.22*sway),
          dir*(.12+7.61*s));
      }
      void main(){
        float line=step(.921,drift.w);
        float age=fract(drift.w+clock*(.83+.69*drift.z));
        float dir=sign(gust);
        float s=max(0.,age-(1.-uv.y)*mix(.006+.019*drift.y,.204,line));
        float fade=sin(age*3.14159)*smoothstep(.0,.41,abs(gust));
        vec3 p=stream(s,dir);
        vec4 v=modelViewMatrix*vec4(p,1.);
        vec3 forward=mat3(modelViewMatrix)*(stream(s+.002,dir)-p);
        vec2 left=normalize(vec2(-forward.y,forward.x)+vec2(.0001));
        float width=fade*(.003+.012*drift.z)*(1.-.63*line);
        v.xy+=left*position.x*width;
        vWind=vec3(uv,fade*smoothstep(.35,1.63,-v.z)*(.94-.68*line));
        gl_Position=projectionMatrix*v;
      }`,
    fragment:`
      varying vec3 vWind;
      uniform vec3 rim,sun;
      void main(){
        float d=abs(2.*vWind.x-1.);
        float a=sin(3.14159*vWind.y)*vWind.z;
        gl_FragColor=vec4(mix(rim,sun,vWind.y*vWind.y)*2.1,a*(1.-d*d));
      }`
  })
  const stream=new T.Mesh(geometry,material)
  stream.name='Gale from the rift'
  stream.position.set(gateAxis,0,gateAxis)
  stream.rotation.y=heading
  stream.frustumCulled=false
  stream.renderOrder=12
  group.add(stream)
  return (c,lod)=>{
    stream.visible=Math.abs(c.gust)>.021
    if(!stream.visible)return
    geometry.instanceCount=count[lod]
    u.clock.value=c.age
    u.gust.value=c.gust/8
    u.rim.value.set(c.stage.rift[1])
    u.sun.value.set(c.stage.rift[2])
  }
}
