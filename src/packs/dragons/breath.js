import {AdditiveBlending,Vector3} from 'three'
import {copiesOf,motes,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {rigged} from './body.js'
import {boneOf} from './rig.js'
import {STORM,eased} from './timing.js'

// What goes in and out of its mouth: sparks that the charge draws out of the
// ground, the rings of the roar, and the lightning it breathes into the storm.
const {charges,roars,spits,spent}=STORM,HEAD=boneOf.head
const mouth=rigged+`
uniform float uT;
vec3 mouthAt(){return turned(normalize(poseAt(${HEAD*2})),vec3(0.,-.14,4.72))+poseAt(${HEAD*2+1}).xyz;}
vec3 mouthWay(){return turned(normalize(poseAt(${HEAD*2})),vec3(0.,-.05,1.));}
`
// Sparks. seat: where they lie, when they are there. trait: swirl, size.
const drawn=mouth+`
varying float vLit;
vec4 mote(float x){
  float t=uT+(x-life)*20.,u=1.-(seat.w-t)/(1.1+.5*trait.x);
  vLit=0.;
  if(u<0.||u>=1.)return vec4(0.);
  float k=u*u*(.35+.65*u),swirl=(1.-k)*(trait.y-.5)*3.;
  vec3 way=seat.xyz-mouthAt();
  way.xz=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*way.xz;
  way.y+=1.4*trait.z*u*(1.-u)*4.;
  vec3 p=mouthAt()+way*(1.-k);
  vLit=smoothstep(0.,.25,u)*(.35+1.3*k)*smoothstep(1.8,4.5,distance(p,(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz));
  return vec4(p,(.014+.024*trait.w*trait.w)*(1.-.4*k));
}
`
const spark=`
uniform vec3 deep,body,glow;
varying float vLit;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float core=smoothstep(.5,.0,r),halo=pow(1.-r,2.);
  return vec4((mix(body,glow,.8)*core*2.4+body*halo*.8)*vLit,min(1.,(core+halo)*vLit));
}
`
// Rings that leave the mouth one after another, each with the way the head had
// at that moment. seat: place and second, trait: way and number.
const ring=grit+`
uniform float uT;
varying float vAge,vNear;
vec3 surface(vec2 u){
  float t=uT-seat.w;
  vAge=t;
  if(t<0.||t>.95)return vec3(0.,-99.,0.);
  vec3 z=normalize(trait.xyz),x=normalize(cross(z,vec3(.13,1.,.07))),y=cross(x,z);
  float a=u.x*6.2832,far=24.*(1.-exp(-t*1.9)),rough=grit(vec3(cos(a)*1.4,sin(a)*1.4,trait.w*7.+t*1.5)).x-.5;
  float wide=(.45+8.6*pow(t,.85))*(1.+.34*rough),thick=.5+3.4*t,r=wide+(u.y-.5)*thick;
  vec3 p=seat.xyz+z*(far-(u.y-.5)*(u.y-.5)*thick*1.6+rough*.8)+(x*cos(a)+y*sin(a))*r;
  // A ring that meets the lens would hang before it like glass.
  vNear=smoothstep(4.,12.,distance(eyePoint(),p));
  return p;
}
`
const ringPaint=grit+`
uniform vec3 deep,body,glow;
varying float vAge,vNear;
vec4 paint(Hit h){
  float a=h.uv.x*6.2832,v=h.uv.y;
  vec4 n=grit(vec3(cos(a)*3.5,sin(a)*3.5,h.trait.w*3.+vAge*2.)),m=grit(vec3(cos(a)*13.,sin(a)*13.,v*3.+h.trait.w));
  float front=smoothstep(1.,.74,v)*smoothstep(0.,.75,v),fade=exp(-vAge*3.6)*smoothstep(.02,.16,vAge)*1.4;
  float p=fade*front*vNear*(.02+2.2*smoothstep(.38,.8,n.x)*n.x*m.x);
  return vec4(mix(body,glow,.4)*p*1.1,min(1.,p));
}
`
// The breath: first a thin needle that finds its way into the clouds, then the
// whole width. seat.x: 0 the core, 1 the torn sheath around it.
export const REACH=70
const beam=mouth+grit+`
varying float vFar,vOpen,vLost;
vec3 surface(vec2 u){
  float t=uT-${spits.toFixed(2)};
  vLost=smoothstep(${(spent-.32).toFixed(2)},${spent.toFixed(2)},uT);
  if(t<0.||vLost>=1.)return vec3(0.,-99.,0.);
  vec3 at=mouthAt(),z=normalize(mouthWay()),x=normalize(cross(z,vec3(.13,.2,1.))),y=cross(x,z);
  float d=pow(u.y,1.8)*${REACH.toFixed(1)}*smoothstep(0.,.13,t),a=u.x*6.2832;
  vOpen=smoothstep(.20,.34,t);vFar=d;
  // Lumps run along it, and it is thrown about a little further out.
  float lump=grit(vec3(d*.10-uT*3.3,seat.x*3.,1.)).x,rough=grit(vec3(cos(a)*.7,sin(a)*.7+seat.x*3.,d*.16-uT*4.6)).x-.5;
  float wide=mix(.035+.0022*d,(.30+.020*d)*(.62+.85*lump)*(1.+.30*exp(-max(0.,t-.34)*5.)),vOpen);
  wide*=mix(1.,2.5+1.9*rough,seat.x)*(1.-vLost*vLost)*mix(.35,1.,smoothstep(0.,1.1,d));
  vec3 off=(grit(vec3(d*.05-uT*2.2,4.,2.)).xyz-.5)*smoothstep(2.,26.,d)*1.3*vOpen;
  return at+z*d+off+(x*cos(a)+y*sin(a))*wide;
}
`
const beamPaint=grit+`
uniform float uT;
uniform vec3 deep,body,glow;
varying float vFar,vOpen,vLost;
vec4 paint(Hit h){
  float nv=abs(dot(h.normal,h.view)),a=h.uv.x*6.2832,twist=a+vFar*.22-uT*5.;
  vec4 n=grit(vec3(cos(twist)*1.1,sin(twist)*1.1,vFar*.11-uT*4.4)),m=grit(vec3(cos(twist)*2.7+n.x,sin(twist)*2.7,vFar*.35-uT*8.));
  // It goes under in the deck of clouds.
  float inside=smoothstep(47.,35.,h.pos.y)*(1.-vLost),hot,p;
  vec3 col;
  if(h.seat.x<.5){
    hot=smoothstep(.12,.85,nv+.35*(m.x-.5));
    p=smoothstep(0.,.5,nv);
    col=mix(mix(deep,body,.7)*1.7,vec3(.62,.90,1.35)*2.0,hot*hot);
  }else{
    float thread=smoothstep(.16,.02,abs(n.x-.5))*.8+smoothstep(.12,.0,abs(m.y-.5))*.5;
    p=pow(nv,1.2)*(thread*2.4*smoothstep(.3,.55,m.z)+.16)*vOpen;
    col=mix(deep*1.5+body*.6,vec3(.55,.85,1.3),thread*.6)*1.4;
  }
  p*=inside;
  return vec4(col*p,min(1.,p));
}
`
export function dragonBreath(group,{roll,uniforms,detail,flight}){
  const own={...uniforms,uGrit:{value:gritTile()}},n=detail.pick(13,9,5),at=new Vector3(),to=new Vector3()
  motes(group,{name:'Sparks it breathes in',uniforms:own,detail,mote:drawn,speck:spark,stretch:8,order:7,copies:copiesOf(detail.copies(460,40),()=>{
    const a=roll.range(-1.9,1.9),r=roll.range(4,10),low=roll.next()
    return [[Math.sin(a)*r,low<.6?.1:roll.range(.5,7),Math.cos(a)*r+1,roll.range(charges+.7,roars-.02)],[roll.next(),roll.next(),roll.next(),roll.next()]]
  })})
  surface(group,{name:'Rings of the roar',columns:detail.pick(72,44,24),rows:5,closed:true,flat:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:own,shape:ring,paint:ringPaint,
    copies:copiesOf(n,i=>{
      const t=roars+.04+i*1.1/n+roll.range(0,.03)
      flight.point('head',at.set(0,-.12,4.75),t,at);flight.point('head',to.set(0,-.30,6.2),t,to);to.sub(at)
      return [[...at.toArray(),t],[...to.toArray(),i+roll.next()]]
    })})
  surface(group,{name:'Breath of the storm',columns:detail.pick(20,14,8),rows:detail.pick(90,54,28),closed:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:own,shape:beam,paint:beamPaint,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])})
}
export const roarOf=T=>eased(roars-.02,roars+.12,T)*(1-eased(spent-.1,spent+.5,T))
// How strong the breath is, 0 to 1.6, and where it meets the clouds.
export const breathOf=T=>T<spits||T>spent?0:(.35*eased(spits,spits+.08,T)+.65*eased(spits+.2,spits+.34,T)+.6*Math.exp(-(((T-spits-.36)/.09)**2)))*(1-eased(spent-.3,spent,T))
const from=new Vector3(),way=new Vector3()
export function breathEnd(flight,T,out,high=37){
  flight.point('head',from.set(0,-.14,4.72),T,from);flight.point('head',way.set(0,-.19,5.72),T,way);way.sub(from).normalize()
  return out.copy(from).addScaledVector(way,Math.min(REACH,(high-from.y)/Math.max(.15,way.y)))
}
