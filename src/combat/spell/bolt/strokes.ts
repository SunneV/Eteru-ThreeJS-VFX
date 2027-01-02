import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {dealt,layer,premultiplied} from '../table.js'
import {channel,way} from './volts.js'

// All that is drawn of a discharge is one batch. A stroke knows from its
// number what it is: the channel and its companions, a fork, a twig of a
// fork, an arc at the hand, an arc round the victim, a runner on the floor.
const crowns={
  arc:{count:9,code:`
    o=normalize(S*cos(g)+N*sin(g)+F*(r.y-.75));
    vec3 p0=b.xyz,p1=b.xyz+o*size*(.8+.9*r.z);
    return mix(p0,p1,v)+(S*w.x+N*w.y)*size*.34*v;`},
  // A sea urchin: straight spines in every direction, long and short.
  urchin:{count:26,code:`
    float y=1.-2.*fract(idx*.618),q=sqrt(max(0.,1.-y*y));
    o=vec3(cos(idx*2.39996)*q,y,sin(idx*2.39996)*q);
    float shot=.35+.65*burst(uTime-m.z-.05*r.w,16.);
    return b.xyz+o*size*(.12+(1.7+1.9*r.z*r.z)*shot*v)+(S*w.x+N*w.y)*size*.09*v*(1.-v);`},
  // A kiln: the arcs climb round the victim and close over it.
  tempest:{count:14,code:`
    float turn=idx*2.39996+v*2.6+uTime*(5.+r.x),high=-1.05+3.1*v*(.75+.35*r.y);
    float far=size*(.95+.25*sin(high*2.+r.z*6.))*(1.-.75*smoothstep(.72,1.,v));
    vec3 at=b.xyz+vec3(cos(turn)*far,high*size,sin(turn)*far);
    at.y=max(.06,at.y);
    return at+(S*w.x+N*w.y)*size*.2;`}
}
export function createStrokes(group,uniforms,tones,skin,slots,{compact=false,variant='arc',order=7}={}){
  const crown=crowns[variant]??crowns.arc,thin=compact?.45:1,n=k=>Math.max(1,Math.round(k*thin))
  const parts=[compact?2:3,n({wind:5,light:5,ice:8}[skin]??11),n({wind:1,light:3,ice:5}[skin]??9),n(7),n(crown.count),n(7)]
  const sums=parts.map((_,i)=>parts.slice(0,i+1).reduce((a,b)=>a+b)),per=sums.at(-1)
  const material=fxMaterial({...premultiplied,...(skin==='eclipse'?{depthWrite:true}:{}),uniforms:{...uniforms,...tones},fragmentChunks:['hash21_a','noise2d'],
    vertex:`
      attribute vec4 aSeed;
      attribute float aSlot,aOrder;
      uniform float uTime;
      // From, to (with the seed), then: how far it has come, the strength of
      // the stroke, the moment of contact, how far it is gone.
      uniform vec4 uFrom[${slots}],uTo[${slots}],uBeam[${slots}];
      varying float x1,m1,E,gone,sd1;
      ${way(skin)}
      float burst(float t,float k){return 1.-exp(-max(0.,t)*k);}
      vec4 a,b,m,r;
      vec3 F,S,N;
      float spread,flick,kind,idx,sd;
      vec3 trunk(float u,float s0,float thick1){
        float hold=min(1.,u*7.)*min(1.,(1.-u)*7.);
        vec2 w=bend(u,s0,flick)*spread*hold*thick1;
        return mix(a.xyz,b.xyz,u)+S*w.x+N*w.y;
      }
      vec3 fork(float i,float v){
        vec4 h=vec4(h1(i*3.1+sd),h1(i*5.7+sd),h1(i*7.9+sd),h1(i*9.1+sd));
        float u=.05+.88*(i+.6*h.x)/${parts[1].toFixed(1)},g=${skin==='ice'?'1.0472*floor(h.y*6.)':'6.2832*h.y'};
        vec3 dir=normalize(F*(.45+.6*h.z)+S*cos(g)+N*sin(g));
        vec2 w=bend(v*.6+i*3.,sd+i,flick)*min(1.,v*5.);
        return trunk(u,sd,1.)+(dir*v*(.7+1.3*h.w)+(S*w.x+N*w.y)*.3)*spread;
      }
      vec3 stroke(float v){
        if(kind<.5)return trunk(v,sd,1.);
        if(kind<1.5){
          // The companions keep to the channel and cross it.
          vec3 at=trunk(v,sd,1.);
          float g=v*21.+idx*3.1+uTime*11.;
          return at+(S*cos(g)+N*sin(g))*spread*.13*sin(3.1416*v);
        }
        if(kind<2.5)return fork(idx,v);
        if(kind<3.5){
          vec3 root=fork(idx,.3+.35*r.x),dir=normalize(S*(r.y-.5)+N*(r.z-.5)+F*.45);
          vec2 w=bend(v*.4+idx*5.,sd+idx*3.,flick);
          return root+(dir*v*.75+(S*w.x+N*w.y)*.22*min(1.,v*5.))*spread*(.5+.5*r.w);
        }
        float size=b.w>=0.?a.w:1.,g=idx*2.39996+r.x*1.4;
        vec2 w=bend(v*.5+idx*7.,sd+idx,flick)*min(1.,v*4.);
        vec3 o;
        if(kind<4.5){
          o=normalize(S*cos(g)+N*sin(g)+F*(r.y-.6));
          return a.xyz+(o*(.25+.8*r.z)*v+(S*w.x+N*w.y)*.3)*size;
        }
        if(kind<5.5){${crown.code}}
        // Runners on the floor look for a way out.
        vec3 at=vec3(b.x+(cos(g)*v*(1.6+2.2*r.y)+w.x*.65)*size,.045,b.z+(sin(g)*v*(1.6+2.2*r.y)+w.y*.65)*size);
        return at;
      }
      void main(){
        int k=int(aSlot);
        a=uFrom[k];b=uTo[k];m=uBeam[k];
        gl_Position=vec4(2.,2.,2.,1.);
        if(m.x<0.||m.w>=1.)return;
        float id=floor(aOrder*${per}.);
        kind=id<.5?0.:id<${sums[0]-.5}?1.:id<${sums[1]-.5}?2.:id<${sums[2]-.5}?3.:id<${sums[3]-.5}?4.:id<${sums[4]-.5}?5.:6.;
        idx=kind<1.5?id:kind<2.5?id-${sums[0]}.:kind<3.5?id-${sums[1]}.:kind<4.5?id-${sums[2]}.:kind<5.5?id-${sums[3]}.:id-${sums[4]}.;
        // Every flicker finds a new way for the fine bends.
        float beat1=floor(uTime*19.+(kind>3.5?aSeed.x:0.));
        sd=b.w;flick=h1(beat1+sd);
        r=fract(aSeed*vec4(1.,1.7,2.3,3.1)+sd*.37+(kind>3.5?beat1*.618:0.));
        ${variant==='urchin'||variant==='tempest'?'if(kind==5.)r=fract(aSeed*vec4(1.,1.7,2.3,3.1)+sd*.37);':''}
        F=b.xyz-a.xyz;
        float far=length(F);F/=max(.001,far);
        S=normalize(cross(F,abs(F.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));N=cross(S,F);
        spread=min(1.7,far*.17)*(abs(F.y)>.6?1.25:1.);
        float reveal=1.,root=0.;
        if(kind<1.5)reveal=m.x;
        else if(kind<3.5){
          root=.05+.88*(idx+.6*h1(idx*3.1+sd))/${parts[1].toFixed(1)};
          reveal=clamp((m.x-root)*7.-(kind-2.)*.6,0.,1.);
        }else if(kind<4.5)reveal=1.-smoothstep(.0,.16,uTime-m.z)*.7;
        else reveal=burst(uTime-m.z-.03*r.w,22.);
        if(reveal<=.01||(kind>4.5&&uTime<m.z)||(kind>5.5&&b.y>3.))return;
        float v=position.y*reveal;
        vec3 at=stroke(v),next=stroke(min(1.02,v+.012)),prev=stroke(max(0.,v-.012));
        vec3 along=normalize(next-prev+F*.00001),face=normalize(cross(along,normalize(cameraPosition-at))+vec3(0.,.00001,0.));
        float wide=(kind<.5?1.:kind<1.5?.3:kind<2.5?.36:kind<3.5?.26:kind<4.5?.3:kind<5.5?${variant==='urchin'?'.5':variant==='tempest'?'.6':'.42'}:.34);
        // The foot of a fork is as wide as the channel lets it, its end is nothing.
        float taper=kind<1.5?1.:${variant==='tempest'?'kind==5.?sin(3.1416*min(1.,position.y+.02)):':''}pow(1.-position.y,.7);
        float power=m.y,first=exp(-max(0.,uTime-m.z)*17.)*step(m.z,uTime);
        wide*=taper*(.2+.8*smoothstep(0.,1.,power)+.9*first)*mix(.62,1.05,h1(beat1*1.3+idx));
        at+=face*position.x*wide*a.w*.5;
        at.y=max(.03,at.y);
        x1=position.x;m1=v*(kind<1.5?far:2.)*.9;E=power*(kind<.5?1.:.7);sd1=sd+idx*.7;
        gone=clamp(m.w*(1.+.5*(kind>1.5?1.:0.)),0.,1.);
        if(gone>=1.)return;
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragment:channel(skin)+`
      varying float x1,m1,E,gone,sd1;
      void main(){
        vec4 c=channel(x1,m1,E,gone,sd1);
        ${skin==='eclipse'?'if(c.a<.05&&max(c.r,c.g)<.03)discard;':'if(c.a<.004&&max(c.r,max(c.g,c.b))<.004)discard;'}
        gl_FragColor=vec4(c.rgb*(.6+.5*min(1.6,E)),c.a);
      }`})
  return layer(group,'Discharge',dealt(new T.PlaneGeometry(2,1,1,compact?28:56).translate(0,.5,0),per,slots,53),material,order)
}
