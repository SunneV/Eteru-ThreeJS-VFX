import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {fxMaterial} from '../core/material.js'
import {smooth} from './plan.js'

export const haloHeights=[3,4,5,10]
const radii=[1.06,1.53,2.1,3.35]

// Four thin annuli share one draw. The inner and outer tracks rotate in
// opposite directions. A single shock front rises from the impact point.
export function createAngelHalos(group,colors,compact){
  const material=fxMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    uniforms:{gold:{value:colors[1]},pearl:{value:colors[3]},clock:{value:0}},
    vertex:`varying vec2 xy;
      varying vec3 info;
      void main(){
        xy=position.xy;info=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragment:`uniform float clock;
      uniform vec3 gold,pearl;
      varying vec2 xy;
      varying vec3 info;
      void main(){
        float r=length(xy),theta=atan(xy.y,xy.x);
        float rate=clock*info.y;
        float a=theta+rate,b=theta-rate*.75;
        float aa=clamp(fwidth(r),.0015,.067);
        float outer=exp(-abs(r-.962)/(aa+.005));
        float inner=exp(-abs(r-.747)/(aa+.003));
        float line=exp(-abs(r-.894)/(aa+.002));
        float teeth=pow(max(0.,cos(b*64.)),8.)*smoothstep(.796,.83,r)*(1.-smoothstep(.866,.91,r));
        float glyph=abs(sin(a*6.))*.28+abs(r-.851);
        float diamond=exp(-abs(glyph-.093)/(aa+.007));
        float knot=pow(max(0.,cos(a*12.)),15.)*exp(-abs(r-.852)/.078);
        float light=outer+.47*inner+.39*line+.54*teeth+.92*diamond+.51*knot;
        float sheen=.12+pow(max(0.,cos(3.*b)),8.)*.9+info.z;
        vec3 tint=mix(gold,pearl,min(1.,.22+.51*outer+.46*diamond+.33*sheen));
        gl_FragColor=vec4(tint*(1.+sheen),clamp(info.x*light,0.,1.));
      }`
  })
  const mesh=new T.InstancedMesh(new T.RingGeometry(.69,1,compact?72:128),material,haloHeights.length)
  mesh.name='Angelic target halos'
  mesh.frustumCulled=false
  mesh.renderOrder=5
  const info=new T.Color(0,0,0)
  for(let i=0;i<haloHeights.length;i++)mesh.setColorAt(i,info)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const frame=new T.Object3D()
  frame.rotation.x=-Math.PI*.5
  group.add(mesh)
  return (time,angel,point,power,enabled)=>{
    mesh.count=0
    const age=(time-angel.contact)/angel.flight
    const front=Math.max(0,age*9.8)
    material.uniforms.clock.value=time
    for(let i=0;enabled&&i<haloHeights.length;i++){
      const height=haloHeights[i],arrival=height/9.8
      const open=smooth((age-arrival+.24)/.28)
      const close=smooth((age-1.10-i*.1)/.58)
      if(open<=.001||close>=.999)continue
      const pulse=Math.exp(-Math.abs(age-arrival)*11)
      const radius=radii[i]*(.73+.24*power)*(.22+.78*open)*(1+.17*pulse+.23*close)
      frame.position.set(point.x,Math.min(height,front),point.z)
      frame.scale.setScalar(radius)
      frame.updateMatrix()
      mesh.setMatrixAt(mesh.count,frame.matrix)
      mesh.setColorAt(mesh.count++,info.setRGB(open*(1-close)*.84,(i%2?1:-1)*(.46+i*.115),pulse+1-open))
    }
    mesh.visible=mesh.count>0
    if(!mesh.visible)return
    uploadPrefix(mesh.instanceMatrix,mesh.count)
    uploadPrefix(mesh.instanceColor,mesh.count)
  }
}
