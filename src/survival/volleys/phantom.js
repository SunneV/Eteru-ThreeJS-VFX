import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {nightEdge} from '../heroes/nightEdge.js'
import {MAX_SHADES,shadePhase} from './shades.js'
import {createBatch,createModel} from '../enemies/batch.js'

// A low-poly shade has the same faceless hood and floating hands as the
// living archers. Even a full set of echoes costs one transparent draw.
export function createPhantoms(parent){
  const m=createModel()
  const rim=0x9fe5ff,shade=0x575ec5,ice=new T.Color(.74,1.56,2.1)
  m.part(new T.CylinderGeometry(.13,.41,.81,12),shade,0,.7,-.14,1,1,.77,.24)
  m.part(new T.CylinderGeometry(.366,.388,.058,12),rim,0,.33,-.23,1,1,.8,.24)
  m.part(new T.SphereGeometry(.35,14,9),rim,0,1.35,0,1,1,1.03)
  m.part(new T.ConeGeometry(.29,.64,10),0x6ba2ed,0,1.51,-.22,1,1,1,-1.06)
  m.part(new T.SphereGeometry(.298,12,8),0x19184e,0,1.34,.102)
  for(const s of [-1,1]){
    m.box(ice,.105*s,1.34,.38,.115,.039,.037,.27*s,.21*s)
    m.part(new T.SphereGeometry(.099,8,6),ice,.12*s,1.03,s>0?.47:.09)
  }
  m.part(new T.TorusGeometry(.24,.076,5,16),0x878cff,0,1.061,0,1,1,1,1.34)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const a=i/5*1.52
      m.part(new T.OctahedronGeometry(1),i===4?ice:rim,
        .21*s*Math.sin(a),1.04+s*.66*Math.sin(a),.44*Math.cos(a)+.21,.034,.152,.036,-a*s,0,-.31)
    }
  }
  const mat=fxMaterial({vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true,
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      varying vec3 vSurface,vShade,vInk;
      void main(){
        vShade=instanceColor;
        vInk=color;
        vec3 p=position;
        float hem=1.-smoothstep(.2,.94,p.y);
        float a=atan(p.x,p.z);
        p.xz*=1.+hem*(.12*sin(7.*a+vShade.y*5.)+.08);
        p.y+=hem*.166*sin(a*8.+vShade.y*6.);
        vSurface=p;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragment:`
      varying vec3 vSurface,vShade,vInk;
      ${nightEdge}
      void main(){
        float t=clamp(vSurface.y*.577,0.,1.);
        float phase=vShade.x;
        vec2 grain=vec2(1.7*vSurface.x+vSurface.z,vSurface.y);
        float fire=nightEdge(grain,phase,t,.125+.87*t);
        float wisp=sin(vSurface.y*16.+vShade.y*4.+vSurface.x*9.);
        vec3 cold=mix(vec3(.021,.013,.104),vInk*vec3(.69,.46,1.3),.28+.61*t);
        vec3 veil=vec3(.21,.02,.72)*smoothstep(.57,1.,wisp)*(1.-t);
        vec3 lit=mix(cold+veil,vec3(.96,1.62,3.8),fire)+vec3(.73,.09,1.2)*sqrt(fire);
        gl_FragColor=vec4(lit,(.69+.19*fire)*vShade.z);
      }`})
  const batch=createBatch(parent,'Moonstep archers',m.build(),MAX_SHADES,mat)
  const pose=new T.Object3D(),color=new T.Color()
  function place(s){
    const {x,z,age,yaw}=s
    const phase=shadePhase(s)
    pose.position.set(x,.055+.047*Math.sin(age*3.1),z)
    pose.rotation.y=yaw
    pose.scale.setScalar(.85)
    batch.put(pose,color.setRGB(phase,age,age<s.launch?1:.76))
  }
  return {place,flush:batch.flush}
}
