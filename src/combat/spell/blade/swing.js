import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {painter,painterChunks} from '../matter.js'
import {dealt,layer,premultiplied} from '../table.js'
import {cut,cutChunks,floorOf,solid} from './cuts.js'

const last={fire:.34,ice:.5,wind:.3,light:.36,lunar:.6,eclipse:.4}
const hairs={fire:{count:30,width:[.07,.1],drift:.5},ice:{count:16,width:[.03,.045],drift:.1},wind:{count:18,width:[.05,.06],drift:1.5},
  light:{count:15,width:[.016,.006],drift:.12,as:'thread'},lunar:{count:9,width:[.12,.14],drift:.35},eclipse:{count:24,width:[.06,.1],drift:.4,solid:.3}}

// The way of the blade was taken down when the fight was made. uSwing: which
// beat, when the cut starts, how long it takes, the power of the blow.
export function createSwing(group,plan,tones,skin,{compact=false}={}){
  // A thrust leaves a short spear of light. A broad sheet behind the
  // wrist would obscure the head on the return side of a combo.
  const thrust=plan.config.variant==='drive'
  const steps=plan.beats[0].path.length,data=new Float32Array(steps*2*plan.beats.length*4)
  const p=new T.Vector3()
  plan.beats.forEach((b,i)=>{
    let length=0
    b.path.forEach(({base,tip},j)=>{
      if(j)length+=tip.distanceTo(p)
      p.copy(tip)
      data.set([base.x,base.y,base.z,0,tip.x,tip.y,tip.z,length],(i*steps+j)*8)
    })
  })
  const map=new T.DataTexture(data,steps*2,plan.beats.length,T.RGBAFormat,T.FloatType)
  map.needsUpdate=true
  const uniforms={uPath:{value:map},uTime:{value:0},uSwing:{value:new T.Vector4(-1,0,1,1)},
    // The blade as it is drawn now, and how far the notes are off.
    uTipNow:{value:new T.Vector3()},uBaseNow:{value:new T.Vector3()}}
  const chunk=`
    attribute vec4 aSeed;
    attribute float aOrder;
    uniform highp sampler2D uPath;
    uniform vec4 uSwing;
    uniform vec3 uTipNow,uBaseNow;
    uniform float uTime;
    void nowhere(){gl_Position=vec4(2.,2.,2.,1.);}
    void bladeAt(float when,out vec3 base,out vec4 tip){
      float x=clamp((when-uSwing.y)/uSwing.z,0.,1.)*${steps-1}.,i=min(floor(x),${steps-2}.);
      ivec2 at=ivec2(int(i)*2,int(uSwing.x));
      base=mix(texelFetch(uPath,at,0).xyz,texelFetch(uPath,at+ivec2(2,0),0).xyz,x-i);
      tip=mix(texelFetch(uPath,at+ivec2(1,0),0),texelFetch(uPath,at+ivec2(3,0),0),x-i);
    }
    // The front of a trail lies on the real blade, not on the notes.
    void truly(float now,float age,inout vec3 base,inout vec4 tip){
      vec3 b;vec4 a;bladeAt(now,b,a);
      float near1=exp(-age*70.)*step(uTime,uSwing.y+uSwing.z);
      base+=(uBaseNow-b)*near1;tip.xyz+=(uTipNow-a.xyz)*near1;
    }
  `
  const face=fxMaterial({...premultiplied,...solid(skin),uniforms:{...uniforms,...tones},fragmentChunks:cutChunks,
    vertex:chunk+`
      varying vec2 q;
      varying float down,rim,sd,gone,horn;
      void main(){
        if(uSwing.x<0.){nowhere();return;}
        // The first copy is the cut, the second a thin shell further out.
        float n=floor(aOrder*2.),end=uSwing.y+uSwing.z,now=min(uTime-.012*n,end),f=1.-position.y;
        float span=(${thrust?'.046':skin==='lunar'?'.26':'.2'}+${thrust?'.012':'.06'}*n)*(.7+.3*uSwing.w),when=max(uSwing.y,now-f*span),age=now-when;
        gone=clamp((uTime-end)/(${last[skin].toFixed(2)}*uSwing.w),0.,1.);
        if(uTime<=uSwing.y||gone>=1.){nowhere();return;}
        vec3 base;vec4 tip;bladeAt(when,base,tip);truly(now,age,base,tip);
        down=f*min(1.,(now-uSwing.y)/span);
        float inner=mix(${thrust?'.46':'.12'},.97,pow(max(0.,down),.75)),v=mix(1.,inner,position.x);
        vec3 out1=tip.xyz-base;
        float open=n*.1*(1.+2.*down)+(1.-exp(-(uTime-when)*9.))*.2;
        vec3 at=base+out1*(mix(v,1.-.16*position.x,n)+open);
        at.y=max(.02,at.y);
        rim=position.x;q=vec2(position.x*(1.-inner)*length(out1),tip.w);
        sd=uSwing.x*3.7+n*5.1;horn=1.-n*.35;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:cut(skin)+`
      uniform float uTime;
      varying vec2 q;
      varying float down,rim,sd,gone,horn;
      void main(){
        vec4 c=cut(q,down,rim,sd,uTime,gone);
        if(c.a<${floorOf(skin).toFixed(3)})discard;
        gl_FragColor=vec4(c.rgb*horn*(1.+.35*(1.-down)),c.a);
      }`})
  layer(group,'Swing face',dealt(new T.PlaneGeometry(1,1,3,compact?26:52).translate(.5,.5,0),2,1,43),face,6)
  const g=hairs[skin],count=Math.max(5,Math.round(g.count*(compact?.5:1)))
  const comb=fxMaterial({...premultiplied,...solid(skin),uniforms:{...uniforms,...tones},fragmentChunks:painterChunks,
    vertex:chunk+`
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        if(uSwing.x<0.){nowhere();return;}
        vec4 r=fract(aSeed*vec4(1.,1.7,2.3,3.1)+uSwing.x*.37+aSeed.wxyz*.6);
        float end=uSwing.y+uSwing.z,now=min(uTime-.02*r.y*r.y,end),f=1.-position.y,lane=${skin==='light'?'mix(.4,1.06,aOrder)':'1.09-.75*r.x*r.x'};
        float span=(${thrust?'.027+.036':'.07+.17'}*r.z)*(.35+.65*lane)*(.75+.25*uSwing.w),when=max(uSwing.y,now-f*span),age=uTime-when;
        life=clamp((uTime-end)/(${last[skin].toFixed(2)}*uSwing.w*(.5+.5*r.w)),0.,1.);
        if(now<=uSwing.y+.004||life>=1.){nowhere();return;}
        vec3 base,b2;vec4 tip,t2;bladeAt(when,base,tip);truly(now,now-when,base,tip);
        bladeAt(min(end,when+.004),b2,t2);
        vec3 b0;vec4 t0;bladeAt(max(uSwing.y,when-.004),b0,t0);
        vec3 out1=tip.xyz-base,at=base+out1*(lane+${g.drift.toFixed(2)}*age*(.4+r.y));
        vec3 way=mix(b2,t2.xyz,lane)-mix(b0,t0.xyz,lane);
        float quick=length(way)/.008;
        way=quick>.01?way/length(way):normalize(cross(out1,vec3(0.,1.,.01)));
        vec3 thick=normalize(cross(way,out1)+vec3(0.,.00001,0.));
        at+=thick*(r.w-.5)*(.06+.9*age);
        ${skin==='fire'?'at.y+=1.1*age+5.*age*age;':skin==='ice'?'':'at.y+=.15*age;'}
        vec3 face=normalize(cross(way,normalize(cameraPosition-at))+vec3(0.,.00001,0.));
        at+=face*position.x*(${g.width[0].toFixed(3)}+${g.width[1].toFixed(3)}*r.y)*(.6+.4*uSwing.w)*smoothstep(1.,7.,quick)${skin==='lunar'?'*(.2+.8*pow(1.-f,.6))':''};
        at.y=max(.02,at.y);
        p=vec2(position.x,f);roll=aSeed.zwxy;run=tip.w*1.1-uTime*2.;heat=1.15*(1.-.8*f)*(1.-.5*life);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:painter(g.as??skin)+`
      varying vec2 p;
      varying vec4 roll;
      varying float run,life,heat;
      void main(){
        vec4 c=matter(p,run,roll,life,heat);
        if(c.a<${(g.solid??.004).toFixed(3)})discard;
        gl_FragColor=c;
      }`})
  layer(group,'Swing comb',dealt(new T.PlaneGeometry(2,1,1,compact?8:16).translate(0,.5,0),count,1,47),comb,5)
  return {uniforms,update(t,b,base,tip){
    const {uTime,uSwing,uTipNow,uBaseNow}=uniforms
    uTime.value=t
    uSwing.value.set(t<b.cutStart?-1:b.i,b.cutStart,b.cutEnd-b.cutStart,b.power)
    uTipNow.value.copy(tip)
    uBaseNow.value.copy(base)
  }}
}
