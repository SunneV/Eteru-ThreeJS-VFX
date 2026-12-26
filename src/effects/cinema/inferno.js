import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned,instancedPlane} from '../../core/geometry/index.js'
import * as T from 'three'
import {turbulenceTexture} from './infernoNoise.js'
import {funnelVolume} from './infernoVolume.js'

const flowField=eye=>`
uniform float clock, chaos, weight, funnel, burn, phase;
uniform vec2 breeze;
uniform vec3 shadowHue, brightHue, coreHue;
const float TAU=6.28318530718;
vec2 axis(float h){
  return .108*breeze*h*h+chaos*h*vec2(.237*sin(h*7.1-clock*1.86)+.085*cos(h*12.6+clock*2.7),.26*cos(h*8.6-clock*1.65));
}
float radius(float h){
  ${eye?'return 1.93+.47*h+.36*h*h+.22*exp(-h*17.)+.072*chaos*sin(clock*3.4-h*15.);':''}
  return .335+.69*h+.49*h*h+.67*exp(-h*17.)+.029*chaos*sin(clock*3.4-h*15.);
}
mat2 swing(float x){float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
`
export function inferno(group,s,eye=null){
  const field=flowField(eye)
  const water=!!s.waterVortex,down=!!s.basinVortex
  const fire=!!s.fireVortex, magic=!fire&&!s.plainVortex
  const lod=s.lod??0,eco=lod>=2||s.quality==='eco',hero=lod===0&&!eco
  const dust=!!s.dustVortex,petals=!!s.petalVortex
  const rnd=lcg(s.seed)
  const v=value=>({value})
  const u={clock:v(0),phase:v(rnd()*53),chaos:v(s.turbulence??1),breeze:v(new T.Vector2()),weight:v(s.density??1),
    shadowHue:v(new T.Color(s.colors[0])),brightHue:v(new T.Color(s.colors[1])),coreHue:v(new T.Color(s.colors[2])),
    flowTex:v(turbulenceTexture()),burn:v(fire?1:magic?.63:water?.06:.0),
    funnel:v(down?1.54:5.94),quality:v(s.lod===3?19:s.lod===2?27:s.lod===1?40:s.quality==='eco'?36:s.quality==='ultra'?82:58)}
  if(eye)Object.assign(u,{wallAge:eye.age,wallHit:eye.site,wallBreach:eye.shatter,rupture:eye.rupture})
  function part(geometry,vert,frag,order,options={}){
    const material=fxMaterial({
      uniforms:u,transparent:true,depthWrite:false,forceSinglePass:true,
      vertex:field+vert,fragment:field+frag.replace(/END_COLOR/g,''),
      ...options})
    const m=new T.Mesh(geometry,material)
    m.frustumCulled=false;m.renderOrder=order;group.add(m);return m
  }
  const settings={s,water,fire,eco,hero,dust,petals,rnd,eye}
  funnelVolume(part,settings)
  contact(part)
  embers(part,settings)
  sheets(part,settings)
  return (time,wx=0,wz=0)=>{
    u.clock.value=(down?-1:1)*time*(fire?.91:.73)+u.phase.value
    u.breeze.value.set(wx,wz)
  }
}

function contact(part){
  // Thermal contact and embers in the fissures at the foot of the funnel.
  const floor=part(new T.PlaneGeometry(5.62,5.62),`
    varying vec2 uv0;
    void main(){uv0=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,`
    precision highp sampler3D;
    uniform sampler3D flowTex; varying vec2 uv0;
    void main(){
      float r=length(uv0);
      vec2 uv=swing(clock*.29+r*1.3)*uv0;
      vec2 f=texture(flowTex,vec3(uv*1.63,clock*.13)).rg;
      float grains=texture(flowTex,vec3(uv0*7.4,phase)).r;
      float ring=exp(-6.*abs(r-.55+.24*(f.x-.5)));
      float factor=clamp((.88+f.x*.42-r)*.77,0.,1.);
      float coals=smoothstep(.54,.91,grains*.5+f.y*.51)*ring;
      float a0=atan(uv.y,uv.x+.0001);
      float grooves=abs(sin(a0*6.+8.9*r+2.7*f.x+.47*grains));
      float wake=exp(-grooves*9.2)*ring*(.51+.45*f.y);
      coals+=wake*.47;
      vec3 col=shadowHue*factor*.29+brightHue*(factor*factor+coals*2.)+coreHue*coals*coals*1.46;
      float a=clamp(.56*factor+.55*ring+coals+.31*wake,0.,1.)*(1.-smoothstep(.71,1.,r));
      gl_FragColor=vec4(col,a*(.35+.64*burn));
      END_COLOR
    }`,2,{side:T.DoubleSide,blending:T.AdditiveBlending})
  floor.rotation.x=-Math.PI*.5;floor.position.y=.024
}

function embers(part,{s,water,fire,eco,dust,petals,rnd}){
  // Short, wind-stretched trails. Their velocity vectors are analytically
  // projected into camera space instead of aligning every spark vertically.
  const n=Math.max(16,Math.floor((fire?1360:650)*(s.density??1)*(eco?.45:1)))
  const attrs=new Float32Array(n*4)
  for(let i=0;i<attrs.length;i++)attrs[i]=rnd()
  const geo=instancedPlane({count:n,attributes:{seed4:[attrs,4]}})
  part(geo,`
    attribute vec4 seed4;
    varying vec2 vUV;
    varying vec4 mote;
    vec3 stream(float age,vec4 s,float kind){
      float a=s.x*TAU+age*(9.6+s.w*4.)-clock*.97;
      float b=.22+.78*s.w+.48*sin(6.7*age+s.y*TAU)*chaos;
      float h=age*(.32+.74*s.z);
      float r=radius(h)*(.93+s.z*.63)+b*.92+age*s.w*.39;
      if(kind>.5){
        // Rolling fragments thrown from the base curve back under gravity.
        h=max(0.,h-.57*age*age);
        r=.51+age*(1.74+1.24*s.x)+b*.39;
        a-=age*6.4;
      }
      if(funnel<2.)r=2.*sqrt(max(age,0.))*s.z+.12;
      vec2 xz=axis(h)+r*vec2(cos(a),sin(a))+.15*breeze*age*age;
      return vec3(xz.x,h*funnel+.12*sin(2.*a)*age,xz.y);
    }
    void main(){
      float speed=.20+seed4.x*.38;
      float age=fract(seed4.y+clock*speed);
      float ash=step(${petals?'.57':dust?'.73':'.91'},seed4.w);
      vec3 p=stream(age,seed4,ash);
      vec3 prev=stream(age-.004*speed,seed4,ash);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 path=(modelViewMatrix*vec4(p-prev,0.)).xy;
      vec2 normal=normalize(path+vec2(.0001));
      float flake=cos(clock*5.2+seed4.x*27.);
      if(ash>.5)normal=swing(clock*3.7+seed4.y*9.)*normal;
      float w=(.0058+.008*seed4.x*seed4.x)*(1.+ash*${petals?'4.':'1.42'})*length(modelViewMatrix[0].xyz);
      float trail=length(path)*(.62+seed4.y*1.56)*(1.-ash);
      mv.xy+=vec2(normal.y,-normal.x)*position.x*w*(1.-ash*.49*abs(flake))+normal*position.y*(w+trail);
      gl_Position=projectionMatrix*mv;
      vUV=position.xy;
      float energy=seed4.z*.53+.47*(1.-age);
      float behind=smoothstep(-1.3,1.1,(modelViewMatrix*vec4(p.x,0.,p.z,0.)).z);
      float fade=smoothstep(.0,.061,age)*(1.-smoothstep(.58,.99,age))*(.71+.28*sin(clock*10.+seed4.x*161.));
      mote=vec4(energy,fade*(.41+.59*behind)*smoothstep(.0,.12,p.y),ash,flake);
    }`,`
    varying vec2 vUV;
    varying vec4 mote;
    void main(){
      vec2 p=vUV;
      float tip=length(vec2(p.x,p.y-.32));
      float d=length(vec2(p.x*(1.-p.y*.35),p.y));
      float alpha=(1.-smoothstep(.08,1.,d))*(.62+.51*exp(-tip*4.));
      vec3 color=mix(shadowHue,brightHue,mote.x)*2.65+coreHue*pow(mote.x,3.)*1.8;
      if(mote.z>.5){
        float edge=abs(p.x+.21*p.y)+abs(p.y-.13*p.x)*.71;
        alpha=1.-smoothstep(.48,.92,edge);
        color=${petals?'mix(shadowHue,coreHue,.58+.36*mote.w)':dust?'mix(shadowHue*.14,brightHue*.51,mote.x)':water?'coreHue*.82':'shadowHue*.061+brightHue*.35*smoothstep(.35,.91,edge)'};
      }
      gl_FragColor=vec4(color,alpha*mote.y*1.17);
      END_COLOR
    }`,13,{side:T.DoubleSide})
}

function sheets(part,{s,water,eco,hero,dust,rnd,eye}){
  // Suspended sheets of incandescent gas, spray or lifted dust follow the
  // outer shear layer. All streamers share one strip and the volume texture.
  // They fade on the far side of the column instead of drawing through it.
  if(!eco){
    const count=Math.max(4,Math.min(46,Math.round((hero?27:16)*(s.density??1))))
    const trail=instancedFromOwned(new T.PlaneGeometry(1,1,hero?42:25,1))
    const random4=new Float32Array(count*4)
    for(let i=0;i<random4.length;i++)random4[i]=rnd()
    trail.setAttribute('eddy',new T.InstancedBufferAttribute(random4,4))
    trail.instanceCount=count
    part(trail,`
      attribute vec4 eddy;
      varying vec4 st; varying vec2 trailState;
      vec3 drift(float u,float life){
        float h=life*(.64+.47*eddy.y)+(u-.5)*(.11+.26*eddy.z);
        float a=eddy.x*TAU+h*${s.dragonVortex?'-13.5':water?'-8.2':dust?'-9.5':'-10.6'}+clock*2.35;
        float hook=sin(5.*u+eddy.z*TAU+clock*.87);
        a+=.29*hook-.36*u*u-.17*chaos*sin(3.*u+clock+eddy.w*TAU);
        float r=radius(max(h,0.))*${eye?'(1.+.081*eddy.w)+.29*eddy.y':'(1.12+.32*eddy.w)+.13+.56*eddy.y'}+.14*hook;
        if(funnel<2.)r=2.15*sqrt(max(0.,h))+.47*eddy.w;
        vec2 lateral=axis(h)+r*vec2(cos(a),sin(a));
        return vec3(lateral.x,h*funnel+.12*hook,lateral.y);
      }
      void main(){
        float u=uv.x;
        float life=fract(eddy.w+clock*(.13+.13*eddy.x));
        vec3 p=drift(u,life),delta=drift(u+.003,life)-p;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 tangent=(modelViewMatrix*vec4(delta,0.)).xy;
        vec2 side=normalize(vec2(-tangent.y,tangent.x)+vec2(.0001));
        float nearSide=(modelViewMatrix*vec4(p.x,0.,p.z,0.)).z;
        float width=.036+.146*eddy.z;
        mv.xy+=side*position.y*2.*width*sin(u*3.141592)*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*mv;
        float front=smoothstep(-1.3,.18,nearSide);
        float vis=smoothstep(.02,.21,life)*(1.-smoothstep(.68,.98,life));
        vis*=smoothstep(.04,.31,p.y)*(1.-smoothstep(.78*funnel,funnel,p.y));
        st=vec4(u,position.y*2.,vis*(.11+.89*front),eddy.x);
        trailState=vec2(eddy.y,eddy.z);
      }`,`
      precision highp sampler3D;
      uniform sampler3D flowTex;
      varying vec4 st; varying vec2 trailState;
      void main(){
        if(st.z<.006)discard;
        float u=st.x;
        vec2 f=texture(flowTex,vec3(u*.79-clock*.28,st.y*.094+st.w,trailState.x+clock*.16)).rg;
        float d=abs(st.y+.51*(f.x-.5)+.063*sin(u*33.+clock*3.));
        float haze=pow(max(0.,1.-d),2.);
        float vein=exp(-19.*d);
        float split=exp(-abs(d-.41+.29*f.x)*31.)*f.y;
        float taper=sin(u*3.141592);
        float a=(.45*haze+.76*vein+.59*split)*taper*st.z*(.31+.93*f.x);
        vec3 color=mix(shadowHue,brightHue,.44+.5*f.y)+coreHue*(.47+vein+.33*split);
        gl_FragColor=vec4(color*(.8+.41*burn),a*${s.style==='natural'?'.45':'1.'});
        END_COLOR
      }`,9,{side:T.DoubleSide,blending:T.AdditiveBlending})
  }
}
