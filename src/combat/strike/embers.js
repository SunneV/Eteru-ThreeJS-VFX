import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instanced,slotChunk} from './slots.js'

// Sparks are lines while they are fast and points when they are slow. White
// at first, then the colour of the element, then the colour of its tips.
export function createEmbers(group,slots,colors,compact){
  const streak=new T.PlaneGeometry(2,1).translate(0,-.5,0)
  const material=fxMaterial({
    uniforms:{...slots.uniforms,uBody:{value:colors.body},uEdge:{value:colors.edge},uCore:{value:colors.core},uTip:{value:colors.accent}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertex:slotChunk+`
      varying vec2 p;
      varying vec3 tone;
      uniform vec3 uBody,uEdge,uCore,uTip;
      vec3 path(vec3 from,vec3 v,float t,float drag){
        vec3 at=from+v*(1.-exp(-drag*t))/drag;
        at.y-=(2.2+drag*.35)*t*t;
        return at;
      }
      void main(){
        int k=int(aSlot);
        vec4 r=dice(aSeed,uCast[k].y+13.1),q=dice(aSeed.wzyx,uCast[k].y+29.3);
        float kind=uCast[k].x,age=uPoint[k].w-.02*q.x-uCast[k].w*q.y*.85;
        float span=.22+1.15*pow(r.w,2.4);
        float life=age/span;
        if(age<0.||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec3 f=normalize(uAxis[k].xyz);
        vec3 s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),u=cross(s,f);
        float a=6.2832*r.x,reach=uAxis[k].w;
        float along=kind<.5?mix(-.35,1.1,r.y):kind<1.5?-.15-.9*r.y*r.y:mix(-.7,1.3,r.y);
        vec3 dir=normalize((s*cos(a)+u*(sin(a)+.3))*(.5+.6*q.z)+f*along);
        float drag=3.+5.*q.w;
        vec3 v=dir*reach*(1.6+5.2*r.z*r.z)*(.6+.12*drag);
        vec3 from=uPoint[k].xyz+uSweep[k]*(q.z*2.-1.);
        vec3 head=path(from,v,age,drag),tail=path(from,v,max(0.,age-.028),drag);
        if(head.y<.02){float bounce=.02-head.y;head.y=.02+bounce*.12;tail.y=max(.02,tail.y);}
        vec3 way=head-tail;
        float run=max(length(way),.012*reach*.3);
        way=run>.0001?normalize(way+vec3(0.,.00001,0.)):vec3(0.,1.,0.);
        vec3 across=normalize(cross(way,normalize(cameraPosition-head)));
        float size=reach*(.0024+.0042*q.x)*(1.-.55*life);
        vec3 world=head+way*(position.y*run*1.35+size)+across*position.x*size;
        p=vec2(position.x,position.y);
        float cool=smoothstep(0.,.75,life);
        tone=mix(uCore*3.4,uEdge*2.7,smoothstep(0.,.25,cool));
        tone=mix(tone,mix(uBody,uTip,step(.6,q.w))*2.1,smoothstep(.25,1.,cool));
        tone*=(1.-smoothstep(.7,1.,life))*(.72+.28*sin(age*60.*(1.+q.y)+q.x*30.));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragment:`
      varying vec2 p;
      varying vec3 tone;
      void main(){
        float body=(1.-p.x*p.x)*smoothstep(-1.,-.1,p.y);
        gl_FragColor=vec4(tone*body,body);
      }`
  })
  const mesh=new T.Mesh(instanced(streak,compact?54:210,undefined,4),material)
  mesh.name='Embers'
  mesh.frustumCulled=false
  mesh.renderOrder=8
  group.add(mesh)
  return mesh
}
