import {instancedFromOwned} from '../../core/geometry/instanced.js'
import {seededVolume} from '../volumeNoise.js'
import {fxMaterial} from '../../core/material.js'
import {threshold} from './threshold.js'
import * as T from 'three'
import {aperture,curtains,spill} from './riftSurfaces.js'

export function rift(group,r,view=null){
  const v=Math.floor(r.variant/10),b=r.variant%10
  const loop=v===4||v===6
  const toon=r.style==='toon',paint=r.style==='stylized',natural=r.style==='natural'
  const lod=Math.max(0,Math.min(3,r.lod|0)),fine=lod<2&&r.quality!=='eco'
  const root=new T.Group()
  group.add(root)
  root.position.y=2.74
  root.rotation.z=[-.15,-.83,1.57,.14,.0,.51,-.08,-.26][v]
  const u=x=>({value:x})
  const m:Record<string,import('three').IUniform>={realmCode:u(r.realm??1),realmDepth:u(r.depth??1),t:u(0),phase:u(0),wake:u(0),burst:u(0),seed:u(((r.seed??r.id??0)%71)*1.13),wind:u(new T.Vector2()),
    base:u(new T.Color(r.colors[0])),accent:u(new T.Color(r.colors[1])),shine:u(new T.Color(r.colors[2])),
    styl:u(toon?3:paint?2:natural?1:0),amp:u(r.turbulence??1),wide:u((r.aperture??1)*[1.64,.86,1.41,1.24,1.85,1.12,.66,1.55][v]),
    tilt:u(root.rotation.z),form:u(v),detail:u(b)}
  const {noise,random:rnd}=seededVolume(r.seed??r.id)
  m.atlas=u(noise)
  if(!view)m.upright=u(new T.Matrix3())
  let palette=r.colors
  if(view){m.beyond=u(view.texture);m.pixels=u(view.pixels)}
  const shared=`
    #define RIFT_DETAIL ${fine?1:0}
    uniform float t,phase,wake,burst,seed,styl,amp,wide,form,detail,tilt;
    uniform vec3 base,accent,shine;
    uniform vec2 wind;
    const float pi=3.14159265;
    float axis(float h){
      return (.12*sin(4.5*h+t*.72)+.23*(noise(vec2(h*3.1,t*.26+seed))-.5)+.095*(noise(vec2(h*14.,seed))-.5))*amp
        +.013*wind.x*h*h;
    }
    float border(float h){
      float slope=1.-abs(h);
      float profile=max(0.,slope)*(1.+.26*sin(h*5.+t*.73)*amp);
      if(form==2.)profile=1.-h*h;
      if(form==4.)profile=1.-pow(abs(h),3.);
      if(form==5.)profile*=.43+.64*abs(sin(h*6.+t));
      return pow(max(0.,profile),.68)*wide*wake;
    }
  `
  function mesh(geo,vs,fs,order,blend:T.Blending=T.NormalBlending){
    const material=fxMaterial({uniforms:m,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      chunks:['hash21_b','noise2d','rot'],
      vertex:shared+vs,fragment:shared+fs.replace(/END_COLOR/g,''),blending:blend})
    const part=new T.Mesh(geo,material)
    part.renderOrder=order;part.frustumCulled=false;root.add(part)
    return part
  }
  aperture(mesh,r,lod,!!view)
  threshold(mesh,lod,v)
  curtains(mesh,lod,fine,rnd)
  spill(mesh,group)
  function shards(bulk){
    const n=Math.max(1,Math.floor((bulk?74:1250)*(r.density??1)*(r.quality==='eco'?.49:1)))
    const geo=instancedFromOwned(bulk?new T.OctahedronGeometry(1):new T.PlaneGeometry(2,2))
    const props=new Float32Array(4*n)
    for(let i=0;i<props.length;i++)props[i]=rnd()
    geo.setAttribute('props',new T.InstancedBufferAttribute(props,4))
    geo.instanceCount=n
    mesh(geo,`
      attribute vec4 props;
      varying vec3 uvw; varying float opacity,intensity;
      void main(){
        float age=fract(props.x+t*(.15+.12*props.z));
        float y=(props.y-.5)*1.93+(age-.5)*.49;
        float side=sign(props.w-.5);
        float expansion=max(0.,sin(age*pi));
        float x=border(y)*side+axis(y);
        float lift=expansion*(.11+1.6*props.z+.21*wind.x*side);
        float z=(sin(props.y*129.+t*2.)+.057*wind.y)*expansion;
        float orbit=age*3.42+props.y*7.11;
        lift+=.52*props.w*expansion;
        z+=1.46*cos(orbit)*expansion*props.z;
        vec3 p=vec3(x+side*lift*wake,2.67*y,z);
        float size=${bulk?'.043+.19*props.z*props.w':'.006+.015*props.z'};
        vec3 vert=position*vec3(.44+.39*props.y,${bulk?'1.02+.65*props.z':'3.8'},.34)*size*expansion*wake;
        vert.x+=(props.y-.5)*.49*vert.y;
        vert.xy=rot(t*(1.+props.x)+props.z*96.)*vert.xy;
        vert.yz=rot(t*3.4+props.w*20.)*vert.yz;
        opacity=expansion*smoothstep(.0,.34,wake);
        intensity=props.x+normal.y*.26+.12*sin(t*4.+props.w*80.);
        uvw=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+vert,1.);
      }`,`
      varying vec3 uvw;varying float opacity,intensity;
      void main(){
        float split=abs(max(max(abs(uvw.z),abs(uvw.x)),abs(uvw.y)));
        float glimmer=pow(max(.0,sin(intensity*19.+t)),21.);
        vec3 c=${bulk?'mix(base*.14,accent*.26,clamp(intensity,0.,1.))+shine*(glimmer*.88+.32*smoothstep(.67,.87,split))':'mix(accent,shine,clamp(intensity,0.,1.))*2.2'};
        ${bulk&&fine?`
          vec3 q=abs(uvw);
          float seam=min(q.x,min(q.y,q.z));
          float aa=clamp(fwidth(seam),.007,.16);
          float facet=(1.-smoothstep(.0,.05+aa,seam))*(.04/(.04+aa));
          float glint=exp(-19.*abs(uvw.y+uvw.z*.34+sin(t*2.6+intensity*4.)));
          c+=mix(accent,shine,.4)*(facet+.48*glint);
        `:''}
        gl_FragColor=vec4(c,opacity*${bulk?'1.':'(1.-smoothstep(.1,1.,length(uvw.xy)))'});END_COLOR
      }`,bulk?8:9,bulk?T.NormalBlending:T.AdditiveBlending)
  }
  shards(true);shards(false)
  const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  return (time,wx=0,wz=0,opening)=>{
    const phase=time/r.duration,t=time
    const reveal=loop?1:smooth(phase,.022,.28)*(1-smooth(phase,.75,.995))
    m.t.value=t;m.wind.value.set(wx,wz);m.phase.value=phase
    m.wake.value=reveal*(.935+.065*Math.sin(t*2.6)+(v===3?.27*Math.sin(phase*27.):0))
    m.burst.value=loop?.3:Math.exp(-Math.abs(phase-.255)*30.)+Math.exp(-Math.abs(phase-.83)*28.)
    if(view){
      if(view.colors&&view.colors!==palette){
        palette=view.colors
        m.base.value.set(palette[0])
        m.accent.value.set(palette[1])
        m.shine.value.set(palette[2])
      }
      m.wake.value=opening
      m.burst.value=opening*(1-opening)*2.65
      // A doorway between physical rooms has a fixed plane of travel.
      root.rotation.y=0
    }else{
      root.rotation.y=.27*Math.sin(t*.66)+.07*wx
      root.updateMatrix()
      m.upright.value.setFromMatrix4(root.matrix)
    }
  }
}
