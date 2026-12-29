import {AdditiveBlending,Vector3} from 'three'
import {copiesOf,motes,surface} from '../../core/formKit/index.js'
import {grit,gritTile} from '../../core/matter/grit.js'
import {rigged} from './body.js'
import {boneOf} from './rig.js'
import {STORM,TARGET,eased} from './timing.js'

// What goes in and out of its mouth: sparks that the charge draws out of the
// air and the ground, the lightning it breathes into the valley, and the rings
// of its roar.
const {charges,roars,spits,widens,spent,quiet}=STORM,HEAD=boneOf.head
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
  float core=smoothstep(.5,.0,r),halo=pow(max(0.,1.-r),2.);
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
  float front=smoothstep(1.,.74,v)*smoothstep(0.,.75,v),fade=exp(-vAge*3.2)*smoothstep(.02,.12,vAge)*1.0;
  float p=fade*front*vNear*(.02+2.2*smoothstep(.38,.8,n.x)*n.x*m.x);
  return vec4(mix(body,glow,.4)*p*1.1,min(1.,p));
}
`
// The breath: first a thin needle that finds the place, then in one blow the
// whole width of a river. It stands on the ground until it is spent; then its
// end leaves the mouth and follows. seat.x: 0 the core, 1 the torn sheath, 2 a
// wider and thinner one that is flung off.
const beam=mouth+grit+`
varying float vFar,vOpen,vLost,vLeft;
vec3 surface(vec2 u){
  float t=uT-${spits.toFixed(2)};
  // The river that follows it is a body of its own, see onslaught.js: this is
  // the hard white heart in it, and the current that is torn off its sides.
  vLost=smoothstep(${(spent-.02).toFixed(2)},${(spent+.13).toFixed(2)},uT);
  float settled=smoothstep(${(widens+.05).toFixed(2)},${(widens+.20).toFixed(2)},uT);
  if(t<0.||vLost>=1.)return vec3(0.,-99.,0.);
  // It is born deep in the throat, and teeth and jaws stand dark before it.
  vec3 at=mouthAt()-mouthWay()*.95,to=vec3(${TARGET[0].toFixed(2)},-.15,${TARGET[2].toFixed(2)});
  // The needle writes on the ground before it stands still.
  vOpen=smoothstep(${(widens-.02).toFixed(2)},${(widens+.05).toFixed(2)},uT);
  to.xz+=vec2(sin(t*31.),cos(t*23.))*.45*(1.-smoothstep(0.,.20,t));
  vec3 z=to-at;float whole=length(z);z/=whole;
  vec3 x=normalize(cross(z,vec3(.13,.2,1.))),y=cross(x,z);
  float d=mix(vLost*whole,whole,u.y)*pow(min(1.,t/.064),1.7),a=u.x*6.2832,k=d/whole;
  vFar=d;vLeft=whole-d;
  // Lumps of power run down it, and it breathes.
  float lump=grit(vec3(d*.13-uT*6.5,seat.x*3.,1.)).x,rough=grit(vec3(cos(a)*.8,sin(a)*.8+seat.x*3.,d*.18-uT*7.6)).x-.5,age=max(0.,uT-${widens.toFixed(2)});
  float full=mix(.15,1.60,smoothstep(.02,.32,k))*(1.+.12*k)*(.80+.42*lump)*(1.+.55*exp(-age*7.)+.05*sin(uT*47.));
  // The rags of the needle are its own: grown with the river they would stand round the head as a ball.
  float rag=step(.5,seat.x),outer=step(1.5,seat.x),needle=(.040+.02*k)*mix(1.,(mix(1.5,2.1,outer)+1.2*rough)*(3.4+3.*rough+2.*outer),rag);
  float wide=mix(needle,full*mix(mix(1.,.36+.10*rough,settled),(mix(1.12,1.42,outer)+.8*rough)*mix(1.,.80,settled),rag),vOpen)*(1.-.5*vLost);
  // Where it strikes it runs apart.
  float splash=smoothstep(whole-2.2,whole,d);
  wide*=1.+(seat.x<.5?.75:.25)*vOpen*splash*splash*(1.+1.3*rough);
  vec3 off=(grit(vec3(d*.07-uT*3.2,4.,2.)).xyz-.5)*sin(3.1416*k)*.9*vOpen;
  // The needle is a bolt that is held: it jumps, and current winds round it.
  float thin=1.-vOpen,jump1=floor(uT*24.)*.37;
  off+=((grit(vec3(d*.085,jump1,6.)).xyz-.5)*1.1+(grit(vec3(d*.33,jump1+3.,2.)).xyz-.5)*.55)*thin*min(1.,min(d,vLeft)*.22);
  return at+z*d+off+(x*cos(a)+y*sin(a))*wide;
}
`
const beamPaint=grit+`
uniform float uT;
uniform vec3 deep,body,glow;
varying float vFar,vOpen,vLost,vLeft;
vec4 paint(Hit h){
  float nv=abs(dot(h.normal,h.view)),a=h.uv.x*6.2832,twist=a+vFar*.34-uT*9.;
  vec4 n=grit(vec3(cos(twist)*1.1,sin(twist)*1.1,vFar*.16-uT*8.5)),m=grit(vec3(cos(twist)*2.7+n.x,sin(twist)*2.7,vFar*.48-uT*15.));
  float hot,p,seen=smoothstep(1.5,6.,distance(cameraPosition,h.pos));
  vec3 col;
  if(h.seat.x<.5){
    // A white heart, hot blue around it, dark threads that are torn along it.
    hot=smoothstep(.28,1.02,nv+.55*(m.x-.5)-.34*smoothstep(.50,.80,n.y));
    p=smoothstep(0.,.45,nv);
    // It is torn to pieces where it meets the rock and has no rim there.
    p*=mix(1.,smoothstep(.0,1.,vLeft/2.6+.9*(m.z-.55)+.5*(n.z-.5)),vOpen);
    col=mix(mix(deep,body,.75)*1.25,vec3(.62,.90,1.30)*1.55,hot*hot);
  }else{
    float thread=smoothstep(.15,.02,abs(n.x-.5))*.9+smoothstep(.11,.0,abs(m.y-.5))*.6,outer=step(1.5,h.seat.x);
    p=pow(nv,1.3)*(thread*2.4*smoothstep(.3,.55,m.z)*mix(1.,.55,outer)+mix(.16,.04,outer))*mix(1.2,.50,vOpen);
    col=mix(deep*1.6+body*.6,vec3(.55,.88,1.35),thread*.6);
    // Its rags end before the ground: there the ball takes them in.
    p*=smoothstep(.5,4.5,vLeft);
  }
  p*=(1.-vLost)*seen;
  return vec4(col*p,min(1.,p));
}
`
export function dragonBreath(group,{roll,uniforms,detail,flight}){
  const own={...uniforms,uGrit:{value:gritTile()}},n=detail.pick(13,9,5),at=new Vector3(),to=new Vector3()
  motes(group,{name:'Sparks it breathes in',uniforms:own,detail,mote:drawn,speck:spark,stretch:8,order:7,copies:copiesOf(detail.copies(460,40),()=>{
    // Most of them for the breath, up in the air, a few for the roar.
    const a=roll.range(-3.1,3.1),r=roll.range(4,12),low=roll.next(),roar=roll.next()<.22
    return [roar?[Math.sin(a)*r,low<.6?.1:roll.range(.5,7),Math.cos(a)*r+1,roll.range(roars-.7,roars-.02)]:[Math.sin(a)*r,15+roll.range(-9,7),-14+Math.cos(a)*r,roll.range(charges+.6,spits-.02)],[roll.next(),roll.next(),roll.next(),roll.next()]]
  })})
  surface(group,{name:'Rings of the roar',columns:detail.pick(72,44,24),rows:5,closed:true,flat:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:own,shape:ring,paint:ringPaint,
    copies:copiesOf(n,i=>{
      const t=roars+.04+i*1.1/n+roll.range(0,.03)
      flight.point('head',at.set(0,-.12,4.75),t,at);flight.point('head',to.set(0,-.30,6.2),t,to);to.sub(at)
      return [[...at.toArray(),t],[...to.toArray(),i+roll.next()]]
    })})
  surface(group,{name:'Breath of the storm',columns:detail.pick(24,16,9),rows:detail.pick(80,50,28),closed:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:own,shape:beam,paint:beamPaint,copies:copiesOf(3,i=>[[i,0,0,0],[0,0,0,0]])})
}
export const roarOf=T=>eased(roars-.02,roars+.12,T)*(1-eased(quiet-.25,quiet+.3,T))
// How strong the breath is, 0 to 1.9.
export const breathOf=T=>T<spits||T>spent+.2?0:(.22*eased(spits,spits+.05,T)+.98*eased(widens-.02,widens+.05,T)+.7*Math.exp(-(((T-widens-.10)/.10)**2)))*(1-eased(spent,spent+.2,T))
