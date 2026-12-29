import {AdditiveBlending} from 'three'
import {copiesOf,kinks,surface} from '../../core/formKit/index.js'
import {boneOf} from './rig.js'
import {light} from './light.js'
import {winged} from './wings.js'

// The storm that goes round it: arcs that leap along its body, wind once round
// it and strike back into it, and long ones that spring from the bones of its
// wings over the open air into its back and its tail. They never stand still
// and never run through it: what is behind it is hidden by it.
// Where an arc starts and ends, how far from the body, which way round.
const ROUND=[['tail0','chest',1.25],['chest','neck2',.80],['tail4','hips',.95],['neck1','head',.95],['hips','neck0',1.15],['tail7','tail2',.75],['loin','chest',1.4],['tail2','loin',1.35],['neck3','chest',.9]]
// From a joint of a wing (4 the middle of a finger, 6 the wrist, 7 to 10 the tips) into a bone.
const OVER=[[6,'tail3'],[9,'tail6'],[7,'neck3'],[4,'hips'],[10,'tail1'],[8,'chest']]
const shape=kinks+winged+`
uniform float uSpark,uT,uBare;
varying float vPower;
// A bolt near the lens is no polygon: it is broken over and over again.
vec3 fine1(float x,float id){return vec3(kink(x,id+21.),kink(x,id+23.2),kink(x,id+25.4));}
vec3 place1(float v,float beat){
  float id=beat*1.7+trait.x*31.,bow=sin(3.1416*v);
  if(seat.w<.5){
    // It comes out of the skin, winds on round the body and strikes back into it.
    float way=trait.y<.5?-1.:1.,a=trait.x*6.2832+way*(uT*3.1+(1.5+1.5*trait.z)*v)+beat*.9,r=seat.z*(.30+.92*bow);
    vec3 o=vec3(cos(a),sin(a),0.)*r;
    return mix(boneAt(int(seat.x),o),boneAt(int(seat.y),o),v)+kinked(v,id,.50)+bow*(.13*fine1(v*21.,id)+.07*fine1(v*53.,id+2.));
  }
  vec3 from=J[int(seat.x)],to=boneAt(int(seat.y),vec3(0.,.25,0.)),out1=normalize(from-to);
  return mix(from,to,v)+(vec3(0.,1.,0.)-out1*.25)*bow*min(.9+2.6*trait.z,.30*distance(from,to))*(trait.y<.4?-.7:1.)+kinked(v,id,min(1.25,.10*distance(from,to)+.2))+bow*(.62*fine1(v*19.,id)+.30*fine1(v*47.,id+2.)+.14*fine1(v*97.,id+4.));
}
vec3 surface(vec2 u){
  if(seat.w>.5)readWing(int(seat.z));
  // Every arc has a rhythm of its own: it leaps, stands for two or three
  // pictures, leaps on, and rests.
  float rate=9.+7.*trait.z,beat=floor(uT*rate+trait.x*9.),old=fract(uT*rate+trait.x*9.),on=cellular(vec3(floor((uT*rate+trait.x*9.)/3.),trait.x*37.,seat.x));
  vPower=step(1.-min(.86,(seat.w<.5?.16:.05)+uSpark*(seat.w<.5?.36:.55)),on)*(.55+.45*cellular(vec3(beat,5.,trait.x*11.)))*(1.-.45*old)*(.55+.75*uSpark)*uBare;
  if(vPower<=.01)return vec3(0.,-99.,0.);
  vec3 p=place1(u.y,beat),q=place1(min(1.,u.y+.02),beat),o=place1(max(0.,u.y-.02),beat),eye=eyePoint(),side=normalize(cross(q-o,eye-p)+1e-5);
  // A thread in a wide soft light, thick where it springs from and thin where it ends.
  // From far away they would only be a white scribble over it.
  vPower*=smoothstep(105.,42.,distance(eye,p));
  float wide=max((seat.w<.5?.44:.62)*(.5+.8*trait.w)*(.62+.76*cellular(vec3(floor(u.y*9.),beat,trait.x*7.)))*(1.-.92*smoothstep(.40,1.,u.y))*smoothstep(-.05,.07,u.y),.0088*distance(eye,p));
  // One right before the lens stays a thread and is no plank.
  wide=min(wide,.040*distance(eye,p));
  return p+normalize(eye-p)*.16+side*(u.x-.5)*wide;
}
`
const paint=light+`
varying float vPower;
vec4 paint(Hit h){
  float x=abs(h.uv.x*2.-1.),core=smoothstep(.15,.03,x),sheath=pow(max(0.,1.-x),5.),halo=pow(max(0.,1.-x),2.);
  float p=vPower*smoothstep(1.,.95,h.uv.y)*smoothstep(0.,.04,h.uv.y);
  vec3 col=mix(body,glow,.80)*core*3.4+body*sheath*1.0+mix(deep,body,.4)*halo*.42;
  return vec4(col*p,min(1.,(core+sheath+halo*.3)*p));
}
`
export function dragonAura(group,{roll,uniforms,detail}){
  const body=ROUND.slice(0,detail.pick(9,6,3)).map(([a,b,r])=>[boneOf[a],boneOf[b],r,0]),wide=[0,1].flatMap(w=>OVER.slice(0,detail.pick(6,3,1)).map(([j,b])=>[j,boneOf[b],w,1])),all=[...body,...wide]
  surface(group,{name:'Lightning round the dragon',columns:2,rows:detail.pick(110,56,20),transparent:true,blending:AdditiveBlending,order:7,flat:true,uniforms,detail,shape,paint,
    copies:copiesOf(all.length,i=>[all[i],[roll.next(),roll.next(),roll.next(),roll.next()]])})
}
