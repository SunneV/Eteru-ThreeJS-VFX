import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {incoming,shot} from './projectile.js'
import {classicHash} from '../classic/period.js'

// Tails sample the same trajectory as their tips, including the deceleration
// into the field. No history buffer is needed when scrubbing backwards.
const vertex=`
  attribute vec4 stroke;
  uniform vec3 site;
  uniform float age,turn,drain,shatter,charge,shift,bounce,rain,blast,cyclone,rupture,shot,overload,dismiss;
  varying vec2 U;
  varying float radiance,bolt;
  const float tau=6.2831853;
  float u,v,k,s,a;
  vec3 radial(float angle){return vec3(cos(angle),sin(angle),0.);}
  ${incoming}
  vec3 path(float x){
    float t=max(0.,age);
    if(k<1.||k>=6.){
      float head=min(0.,age)*37.+max(0.,age)*(shatter+bounce)*23.;
      return rail(head-(k<1.?x*5.7:0.),x);
    }
    if(k<2.){
      float f=max(0.,age-v*.046-x*(.007+s*s*.076));
      float r=(1.-exp(-5.*f))*(.94+s*4.);
      vec3 p=vec3(cos(a),sin(a),v*1.72-.61)*r;
      p.y+=f*(1.9-10.*f);
      if(rupture==1.){
        float theta=a+f*10.;
        float radius=(.81+3.41*s)*(.045+1.-smoothstep(.04,.43,f));
        return site+vec3(cos(theta)*radius,sin(theta)*radius,(v-.5)*radius-.5*f);
      }
      if(rupture==2.){
        float along=(u-.5)*6.8*smoothstep(.0,.093,f);
        p.xy=vec2(.768375,-.64)*along+vec2(.64,.768375)*r*.83*sign(cos(a));
      }
      if(cyclone>.5&&shatter<.5){
        float arc=11.*f*(.57+s);
        vec2 w=mat2(cos(arc),-sin(arc),sin(arc),cos(arc))*site.xz;
        return vec3(w.x,site.y+7.6*f,w.y)+.58*p;
      }
      return site+p;
    }
    if(k<3.){
      float r=(1.-smoothstep(.0,.45,t-x*.11))*(1.45+s*1.94);
      float theta=a+12.*t-x*(.86+s);
      return site+vec3(r*cos(theta),r*sin(theta),.46*r*sin(theta+a));
    }
    if(k<4.){
      float angle=a+turn*(s>.5?1.:-1.);
      float f=fract(turn/tau+v);
      float r=2.+.83*u+.25*sin(2.*angle);
      vec3 p=vec3(r*sin(angle),.19+4.96*f,r*cos(angle));
      if(rain>.5)p=vec3(2.4*cos(a)*(.34+.68*f),5.24-5.*f,.36+1.6*sin(a));
      if(overload>.5){
        float r=.61+f*(2.5+x*.34);
        p=vec3(r*sin(angle),2.6+f*2.1*sin(6.*a)-f*f*.78,r*cos(angle));
      }
      if(dismiss>.5)p=mix(p,vec3(0.,2.55,0.),smoothstep(.39,.98,turn/tau));
      p.y+=x*(rain>.5?.14:-.09)*s;
      return p;
    }
    if(k<5.){
      float r=(.04+13.*t)*(1.-.39*u);
      if(rupture==1.)r=(.1+abs(t-.39)*9.)*(1.-.27*u);
      return site+radial(x*tau)*r+vec3(0.,0.,.04+.103*sin(x*12.566));
    }
    float d=.18+(.65+u*3.06)*(1.-exp(-18.*t));
    return site+radial(a)*d*x;
  }
  void main(){
    float x=position.x;
    k=stroke.x;u=stroke.y;v=stroke.z;s=stroke.w;a=u*tau+shift;
    float t=max(age,0.),width=.024;
    U=position.xy;bolt=0.;
    float arrive=smoothstep(-.35,-.21,age);
    if(k<1.){
      float pass=shatter+bounce;
      radiance=arrive*(1.-smoothstep(.001+pass*.18,.069+pass*.27,age))*(1.-x)*1.8;
      bolt=shot==1.?-1.:1.;
      width=(shot==2.?.064:u<.01?.146:.032)*(1.-x*.92);
      if(shot==3.)width*=1.38;
    }else if(k>=6.){
      float pass=shatter+bounce;
      float f=sin(x*3.141593);
      bolt=1.;width=shot==2.?.023+.13*f*f:shot==3.?.125*f:.082*f;
      radiance=arrive*(1.-smoothstep(.0+pass*.13,.068+pass*.21,age))*(1.12-.43*v);
    }else if(k<2.){
      width=.013+.044*v*v;
      radiance=step(v*.046,age)*(1.-smoothstep(.087,.28+.32*u,t))*(1.-.77*x)*1.42;
    }else if(k<3.){
      radiance=drain*smoothstep(.0,.1,age)*(1.-smoothstep(.3,.53,t))*(1.-x)*1.34;
      width=.052*(.5+s);
    }else if(k<4.){
      float f=fract(turn/tau+v);
      width=.009+.031*s*s;
      radiance=sin(f*3.14159)*charge*(1.-shatter*smoothstep(.14,.46,t))*(1.-.7*x);
    }else if(k<5.){
      width=.043+.095*u;
      radiance=step(.0,age)*(1.-smoothstep(.05,.35,t))*(.56+.34*sin(9.*tau*x+turn))*(1.-.6*u);
      if(rupture==1.)radiance=step(0.,age)*(.16+.96*exp(-abs(t-.39)*16.));
    }else{
      width=(.03+.086*v)*(1.-.9*x);
      radiance=step(.0,age)*exp(-17.*t)*(1.-x)*2.1;
    }
    if(rupture==2.&&k>=4.&&k<6.)radiance*=.32;
    if(k<3.||k>=4.)radiance*=blast;
    if(cyclone>.5&&k>0.)radiance*=k<2.?.34:.12;
    vec4 p=modelViewMatrix*vec4(path(x),1.);
    vec2 delta=(modelViewMatrix*vec4(path(x+.003),1.)).xy-p.xy;
    vec2 normal=normalize(vec2(-delta.y,delta.x)+vec2(.000001));
    p.xy+=normal*position.y*width*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*p;
  }`
const fragment=`
  uniform vec3 tint,flare;
  uniform float shot;
  varying vec2 U;
  varying float radiance,bolt;
  void main(){
    float r=abs(U.y),k=1.-r;
    vec3 shotColor=shot==4.?vec3(.31,.53,1.):shot==2.?vec3(.96,.24,.086):vec3(1.,.23,.045);
    vec3 dye=bolt<0.?vec3(.152,.46,1.):mix(tint,shotColor,bolt);
    gl_FragColor=vec4(dye+.94*flare*k*k,clamp(radiance*k*1.7,0.,1.));
  }`

export function streams(group,r,uniforms,{lance=true,ambient=true}={}){
  const pos=[],attrs=[],indices=[],low=r.lod>=2||r.quality==='eco'
  const style=uniforms.shot.value
  const rnd=i=>classicHash(r.seed??r.id,1729+i)
  const density=Math.min(1.6,r.density??1)*(.78+.36*rnd(38))
  function lines(type,count,steps){
    for(let i=0;i<count;i++){
      const n=pos.length/3,h=3*i+type*1001
      for(let j=0;j<=steps;j++){
        for(const q of [-1,1]){
          pos.push(j/steps,q,0)
          const key=type===0&&style===shot.crescent?i%2:type===0&&!i?0:type===4?i*.45:rnd(h)
          attrs.push(type,key,rnd(h+1),rnd(h+2))
        }
        const k=n+j*2
        if(j<steps)indices.push(k,k+1,k+2,k+1,k+3,k+2)
      }
    }
  }
  if(uniforms.blast.value){
    if(lance){
      lines(0,style===shot.crescent?2:low?3:7,style===shot.lightning?72:28)
      if(style>=shot.crescent)lines(6,style===shot.crescent?3:low?6:11,style===shot.crescent?26:14)
    }
    lines(1,156*density,uniforms.cyclone.value||uniforms.rupture.value?7:3)
    if(uniforms.drain.value)lines(2,low?7:16,24)
    lines(4,low?1:3,64)
    lines(5,low?7:21,3)
  }
  if(ambient)lines(3,154*density,2)
  if(!pos.length)return
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  mesh.setAttribute('stroke',new T.Float32BufferAttribute(attrs,4))
  mesh.setIndex(indices)
  const material=fxMaterial({uniforms,vertex,fragment,transparent:true,side:T.DoubleSide,
    depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending})
  const rays=new T.Mesh(mesh,material)
  rays.name='Charge, impact and wake'
  rays.renderOrder=8
  rays.frustumCulled=false
  group.add(rays)
}
