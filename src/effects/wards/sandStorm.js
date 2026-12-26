import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/index.js'
import {struck} from '../../core/wardModes.js'

const vertex=`
  uniform float turn,age,charge,drain,shatter,rupture,shift,blast;
  uniform vec3 site;
  uniform vec2 breeze;
  attribute vec4 source,grain;
  varying vec2 cell;
  varying vec4 style;
  const float TAU=6.28318530718;
  void main(){
    float u=grain.x,v=grain.y,s=grain.z,k=grain.w;
    float cycle=turn+shift,t=max(0.,age),phase=turn/TAU;
    float type=source.w;
    float f=fract(u+phase*(3.+floor(k*3.)));
    float a=TAU*v;
    vec2 polar=vec2(cos(a),sin(a));
    vec3 p=source.xyz;
    float width=.006+.015*s*s;
    float power=.146+.61*pow(v,3.);
    float fall=1.;
    if(type==0.){
      // Gravity stretches each thread out over the leading edge and
      // knocks a few very bright grains clear of the main curtain.
      float down=f*(.23+.77*f);
      vec2 outward=normalize(vec2(p.x*.31,1.));
      p.xz+=outward*(.42*down+.18*sin(3.141593*down)+.38*k*f);
      p.y=mix(p.y,.16,down);
      p.x+=.39*down*(v-.5)+.2*f*sin(cycle*2.+5.*down+.41*p.x);
      p.z+=.13*down*sin(7.*cycle+v*15.);
      power*=smoothstep(.0,.08,f)*(1.-smoothstep(.87,1.,f));
      fall=1.1+2.7*f*s;
    }else if(type==1.){
      float wind=sin(cycle+4.*s)*.46;
      float radius=(.47+3.46*f)*(1.+.094*sin(2.*cycle+3.*a));
      p=vec3(radius*polar.x,.23+(.58+1.24*k*k)*sin(3.141593*f),radius*polar.y*.68+.51);
      p.z+=.29*sin(2.*p.x+cycle*3.+wind);
      p.x+=.17*cos(a+cycle*3.);
      power*=sin(f*3.141593);
    }else if(type==2.){
      float h=1.-2.*f,spin=a+2.73*f;
      float radius=.063+pow(abs(h),1.48)*(.44+.61*k);
      p=vec3(cos(spin)*radius,2.61+1.96*h,.96+sin(spin)*radius*.56);
      width*=.73;
      fall=1.8;
      power*=1.24*smoothstep(.0,.046,f)*(1.-smoothstep(.957,1.,f));
    }else if(type==3.){
      float elapsed=max(0.,t-.042*k),progress=elapsed/(.31+.28*s);
      vec3 dir=vec3(polar*(1.+s),v-.41);
      float reach=1.-exp(-5.4*elapsed);
      p=site+dir*reach*(1.+1.72*k);
      p.y+=elapsed*(2.88-17.5*elapsed);
      width*=1.62;
      power*=blast*step(.0001,elapsed)*(1.-smoothstep(.16,1.,progress));
      if(rupture==2.)p.xy+=vec2(.768375,-.64)*(u-.5)*8.*reach;
    }else{
      // Billows drift along the toe of the dune and break against the
      // two outer shoulders. Their density is independent of sprite size.
      f=fract(u+phase*2.);
      float hand=sign(v-.5),front=1.-abs(2.*v-1.);
      p=vec3(hand*(.57+3.28*f),.41+1.21*s*f,.5+front*1.7);
      p.x+=.34*sin(u*8.+cycle*2.);
      p.y+=.31*sin(cycle+v*9.);
      p.z+=.39*cos(2.*cycle+u*19.);
      width=.58+.92*k;
      float billow=blast*smoothstep(.041,.15,t)*(1.-smoothstep(.17,.43,t))*(1.-drain);
      p+=vec3(.69*hand,.87+.88*s,1.04*k)*billow;
      power=(.081+.092*billow)*sin(f*3.141593);
    }
    float energy=charge*smoothstep(.04,.44,charge);
    vec3 rel=p-site;
    float distanceToHit=length(rel);
    float wave=step(0.,age)*exp(-4.3*abs(distanceToHit-14.*t))*(1.-smoothstep(.23,.48,t));
    if(type!=3.)p+=wave*normalize(rel+vec3(.0,.11,.08))*.49*blast;
    float pull=drain*smoothstep(.01,.17,t)*(1.-smoothstep(.21,.56,t));
    if(rupture==1.)pull=smoothstep(.01,.44+.06*s,t);
    if(pull>0.){
      float twist=pull*(3.74+.87*distanceToHit);
      float c=cos(twist),d=sin(twist);
      rel.xy=mat2(c,d,-d,c)*rel.xy;
      p=site+rel*(1.-.96*pull);
      energy*=1.-smoothstep(.74,1.,pull)*.88;
    }
    if(shatter>.5&&type!=3.){
      float e=max(0.,t-.015-.05*k);
      p+=vec3(cos(a),sin(a),v-.6)*e*(1.+s*7.);
      p.y-=13.*e*e;
      if(rupture==2.){
        vec2 axis=vec2(.64,.768375);
        p.xy+=axis*sign(dot(rel.xy,axis))*smoothstep(.037,.57,t)*2.92;
      }
    }
    energy*=1.-shatter*smoothstep(.29,.635,t+.071*k);
    p.xz+=breeze*.033*f*f;
    width*=.84+.32*k;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    cell=uv*2.-1.;
    mv.xy+=cell*vec2(width,width*fall);
    style=vec4(energy*power,s,step(3.5,type),cycle+v*12.);
    gl_Position=projectionMatrix*mv;
  }`

const fragment=`
  uniform vec3 ink,tint,flare;
  varying vec2 cell;
  varying vec4 style;
  void main(){
    float distance2=dot(cell,cell);
    if(distance2>1.||style.x<.001)discard;
    float alpha=1.-distance2;
    vec3 col=mix(ink,tint,.33+style.y*.67)+flare*pow(style.y,5.)*1.35;
    if(style.z>.5){
      vec2 uv=cell*2.7+vec2(cos(style.w),sin(style.w));
      float vapor=n2(uv+n2(uv*1.61));
      float cloud=.74*vapor+.39*n2(uv*3.1+vapor*2.);
      alpha*=alpha*smoothstep(.15,.83,cloud);
      col=mix(ink,tint,.15+.46*cloud);
    }
    gl_FragColor=vec4(col,alpha*style.x);
  }`

export function sandstorm(r,uniforms,random,columns,cascade){
  const source=[],grain=[]
  const detail=r.lod>=2||r.quality==='eco'?.41:1
  const factor=detail*Math.min(1.34,r.density??1)
  let index=973
  const next=()=>random(index++)
  function emit(type,amount){
    const count=Math.floor(amount*factor)
    for(let i=0;i<count;i++){
      const anchor=type===0?cascade(columns[i%columns.length],next(),0):[0,0,0]
      source.push(...anchor,type)
      grain.push(next(),next(),next(),next())
    }
  }
  emit(0,5330)
  emit(1,2910)
  emit(2,1360)
  if(struck(r.shieldMode))emit(3,1050)
  emit(4,119)
  const geometry=instancedPlane({count:grain.length/4,attributes:{source:[source,4],grain:[grain,4]}})
  const material=fxMaterial({uniforms,vertex,fragment,fragmentChunks:['hash21_a','n2'],transparent:true,
    depthWrite:false,blending:T.AdditiveBlending})
  return {geometry,material}
}
