import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {classes} from '../classes.js'

const {sin,cos,PI}=Math
const teal='#54dacc',gold='#e59542',sun='#ffe8aa'

// Every cut is a separate solid. The rotating elements and their pressure
// stroke share the drive draw, with the original nozzles fixed to the hull.
function splinter(cut){
  // Two interleaved screws feed a very narrow, white-hot accelerator.
  cut(sun,-1.34,.08,[-2.8,0,0],[3.3,0,0],[0,.32,0],[0,.32,2.1],[.36,.32,4.2])
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const a=2*PI*i/3+(s>0?PI/3:0)
    cut(s>0?teal:gold,s*2.08,.24,[-2.12*s,.18,a],[1.84*s,.38,a+1],
      [-.63*s,.86,a+.41],[-.81*s,.83,a+.75],[.66*s,.74,a+.9])
  }
}

function prisma(cut){
  // Three flying sails track a counter-rotating spear of light.
  cut(sun,-.87,.1,[-2,0,0],[2.43,0,0],[0,.42,0],[0,.42,2.1],[0,.42,4.2])
  for(let i=0;i<3;i++){
    const a=2*PI*i/3
    cut(teal,.66,.29,[-.6,.52,a],[-.32,1.12,a-.55],[.29,1.38,a+.43],
      [.7,.62,a+.26],[.14,.91,a+.13])
    cut(gold,-1.21,.17,[-.82,.38,a],[.72,.46,a],[-.22,.96,a-.23],[.28,.88,a+.21])
  }
}

function cathedra(cut,small){
  // The glass nave is vertical. Two opposing choirs part on discharge,
  // revealing an independent, amber crystal suspended between them.
  cut(sun,.71,.13,[-.61,0,0],[.61,0,0],[0,.48,0],[0,.48,1.57],[0,.48,3.14],[0,.48,4.71])
  const n=small?4:8
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const a=2*PI*(i+(s>0?.5:0))/n
    cut(i%2?gold:'#598cb2',s*.43,.24,[s*.22,.54,a],[s*1.35,.18,a+.34],
      [s*.76,.91,a-.19],[s*.73,.92,a+.26])
    if(!small)cut(teal,-s*.86,.31,[s*.03,.76,a],[s*.31,1.03,a],
      [s*.88,.87,a+.11],[s*.79,.94,a-.07])
  }
}

const furnaces={
  splinter:{x:-.593,r:.389,light:teal,build:splinter},
  prisma:{x:-.35,r:.78,light:'#7fbffa',build:prisma},
  cathedra:{x:0,r:1.26,light:'#ecaa65',build:cathedra,vertical:true}
}

const vertex=`
attribute vec3 color;
attribute vec4 nozzle;
varying vec3 tint,face,spot;
varying float jet;
uniform vec3 focus;
uniform float time,open;
void main(){
  tint=color;
  jet=nozzle.w;
  vec3 p=position,n=normal;
  if(jet>.5){
    // The main drive is a draw from the reactor, not a floating disc.
    // Keep its aft cap fixed at the actual start of the plasma trail.
    spot=vec3(jet-1.,(position.yz-nozzle.xy)/nozzle.z);
    p.x=mix(p.x,focus.x,.86*spot.x);
    p.yz*=1.-.7*spot.x;
  }else{
    // Work in reactor radii so the same stroke reaches both end caps.
    vec3 hub=vec3(focus.x,0.,0.);
    p=(p-hub)/focus.y;
    if(focus.z>.5){p=p.yxz;n=n.yxz;}
    spot=p;
    float angle=time*nozzle.x+sign(nozzle.x)*open*.49;
    mat2 rotor=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    p.yz=rotor*p.yz*(1.+nozzle.y*open+.042*sin(time*2.68+nozzle.z));
    p.x*=1.+open*.18;
    n.yz=rotor*n.yz;
    if(focus.z>.5){p=p.yxz;n=n.yxz;}
    p=hub+p*focus.y;
  }
  face=normalMatrix*n;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=`
varying vec3 tint,face,spot;
varying float jet;
uniform float time,gain,open;
void main(){
  vec3 color;
  if(jet>.5){
    float r=length(spot.yz);
    float ring=exp(-116.*(r-.55)*(r-.55));
    color=vec3(.007,.013,.024)+tint*(gain*(ring*1.67+3.1*exp(-9.*r*r)));
    color+=tint*spot.x*(.47+gain*.68+.21*cos(spot.x*19.+time*4.2));
  }else{
    float front=abs(normalize(face).z);
    float caustic=.5+.5*cos(time*3.6-spot.x*7.+spot.z*5.);
    float flux=front*front*front*(.38+.81*caustic);
    float ember=1./(.7+5.*dot(spot.yz,spot.yz));
    float flare=max(0.,open);
    float r=length(spot.yz);
    float ripple=abs(fract(r*4.2+spot.x*.67-time*.72)-.5);
    float lip=(1.-smoothstep(.056,.097+fwidth(r)*2.,ripple))/(1.+fwidth(r)*14.);
    float glass=.067+.62*flux+.19*caustic+.27*ember+.88*lip;
    color=tint*(glass*(1.17+1.12*flare)+.19*ember);
    color+=vec3(1.,.85,.54)*(.23+.61*gain+flare)*(.63*flux*flux+lip*.22)*ember;
    color+=vec3(.11,.29,.39)*exp(-27.*abs(r-.82));
    color=color/(1.+.38*color);
  }
  gl_FragColor=vec4(color,1.);
}`

export function prismReactor(key,lights,small){
  const {x,r,vertical,light,build}=furnaces[key],{scale}=classes[key]
  const time={value:0},gain={value:0},open={value:0},lumen={value:new T.Color(light)}
  const focus={value:new T.Vector3(x*scale,r*scale,vertical?1:0)}
  const groups=[]
  const point=([u,w,a])=>vertical?[x+r*w*cos(a),r*u,r*w*sin(a)]:[x+r*u,r*w*cos(a),r*w*sin(a)]
  build((color,speed,stroke,...corners)=>{
    lights.shard(color,...corners.map(point))
    groups.push([lights.ends.at(-1),speed,stroke])
  },small)
  function lamps(batch,ranges,group,name){
    const uniforms={time,gain,open,focus}
    const mesh=batch.mount(group,name+' · running lights',fxMaterial({vertex,fragment,uniforms}))
    const nozzle=new T.BufferAttribute(new Float32Array(mesh.geometry.attributes.position.count*4),4)
    let i=0
    for(const [end,speed,stroke] of groups){
      const phase=i*.0618
      while(i<end)nozzle.setXYZW(i++,speed,stroke,phase,0)
    }
    const {position}=mesh.geometry.attributes
    for(const [start,end,y,z,r] of ranges){
      const base=position.getX(start)
      for(let k=start;k<end;k++){
        const throat=start===ranges.at(-1)[0]&&position.getX(k)>base
        nozzle.setXYZW(k,y,z,r,throat?2:1)
      }
    }
    mesh.geometry.setAttribute('nozzle',nozzle)
    return (t,power)=>{
      time.value=t
      gain.value=power
    }
  }
  return {lamps,open,lumen}
}
