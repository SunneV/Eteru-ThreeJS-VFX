import {AdditiveBlending,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {hides} from './hidden.js'

// Beams of both powers. Each begins as a needle that is white all through, and
// then in one blow has its whole width: a hot core and two skins that are torn
// off along it. Up to BEAMS of them at once; what is told of each lies in slots.
export const BEAMS=6
const beam=grit+`
uniform float uT;
// Place and how wide open. Goal and how much of it is there. 0 fire or 1 storm,
// seconds since it opened, how wide it gets, its number.
uniform vec4 uFrom[${BEAMS}],uTo[${BEAMS}],uKindOf[${BEAMS}];
varying float vFar,vOpen,vLeft,vPower,vSide;
varying vec3 vWay;
vec3 surface(vec2 u){
  int s=int(seat.x);
  vec3 at=uFrom[s].xyz,to=uTo[s].xyz,z=to-at;
  vec4 kind=uKindOf[s];
  vOpen=uFrom[s].w;vPower=uTo[s].w;vSide=kind.x;
  float whole=length(z);
  if(vPower<=.01||whole<.05)return vec3(0.,-99.,0.);
  float d=u.y*whole,a=u.x*6.2832,k=u.y,l=seat.y,big=kind.z,run=.13/big;z/=whole;vWay=z;
  vec3 x=normalize(cross(z,vec3(.13,1.,.2))),y=cross(x,z);
  vFar=d/big;vLeft=whole-d;
  float lump=grit(vec3(d*run-uT*6.5,l*3.+kind.w*7.,1.)).x,rough=grit(vec3(cos(a)*.8,sin(a)*.8+l*3.,d*run*1.4-uT*7.6)).x-.5,near=min(1.,d/min(.45*whole,13.*big));
  // It comes out of a throat: there it is no wider than the jaws, and opens on its way.
  near=mix(near,smoothstep(0.,1.,near),.6);
  float full=mix(.10,1.45,near)*(1.+.12*k)*(.80+.42*lump)*(1.+.9*exp(-kind.y*9.)+.05*sin(uT*47.));
  float wide=mix(.085+.03*k,full,vOpen)*mix(1.,mix(1.5,2.2,step(1.5,l))+1.3*rough,step(.5,l));
  // Never thinner than a pixel and a half, or it falls apart into dashes.
  if(l<.5)wide=max(wide,.0017*distance(cameraPosition,at+z*d)/big);
  // Where it strikes it is dammed up and runs apart.
  wide*=1.+(l<.5?.8:.5)*vOpen*smoothstep(3.5*big,0.,vLeft);
  wide*=mix(1.,mix(.04,1.,near),step(.5,l));
  vec3 off=(grit(vec3(d*run*.55-uT*3.2,4.+kind.w,2.)).xyz-.5)*sin(3.1416*k)*1.2*vOpen;
  // A needle is never drawn with a ruler: the storm's jumps, the fire's wavers,
  // and current winds itself round both.
  float thin=1.-vOpen,storms=step(.5,kind.x),beat=mix(uT*2.6,floor(uT*22.)*.37,storms),hold1=min(1.,min(d,vLeft)*.16);
  vec3 bent=(grit(vec3(d*mix(.045,.075,storms)-mix(uT*2.2,0.,storms),beat,6.+kind.w)).xyz-.5)*1.5+(grit(vec3(d*.21,beat+3.,2.)).xyz-.5)*mix(.35,.8,storms);
  off+=bent*thin*hold1*(.55+.45*min(1.,whole*.02))/big;
  wide*=1.+thin*step(.5,l)*(2.2+3.*rough+2.*step(1.5,l));
  return at+z*d+(off+(x*cos(a)+y*sin(a))*wide)*big;
}
`
const beamPaint=grit+both+`
uniform float uT;
varying float vFar,vOpen,vLeft,vPower,vSide;
varying vec3 vWay;
vec4 paint(Hit h){
  bool storm=vSide>.5;
  float nv=abs(dot(h.normal,h.view)),a=h.uv.x*6.2832,twist=a+vFar*.34*(storm?1.:-.6)-uT*9.,l=h.seat.y;
  vec4 n=grit(vec3(cos(twist)*1.1,sin(twist)*1.1,vFar*.16-uT*8.5)),m=grit(vec3(cos(twist)*2.7+n.x,sin(twist)*2.7,vFar*.48-uT*15.)),e=grit(vec3(cos(twist)*6.+m.x,sin(twist)*6.,vFar*1.1-uT*24.));
  float seen=smoothstep(1.5,6.,distance(cameraPosition,h.pos)),p;
  vec3 col;
  if(l<.5){
    float hot=smoothstep(.22,1.02,nv+.60*(m.x-.5)-.40*smoothstep(.48,.80,n.y)+.25*(e.x-.5));
    p=smoothstep(0.,.45,nv);
    hot=mix(1.,hot,vOpen);
    if(storm)col=mix(mix(deep2,body2,.75)*1.25,vec3(.62,.90,1.30)*1.55,hot*hot);
    // A river of fire has red banks and dark folds in it.
    else{col=heated(.36+1.02*hot*hot);p*=mix(1.,.62+.38*smoothstep(.15,.6,hot),vOpen);}
  }else{
    float outer=step(1.5,l);
    if(storm){
      float thread=smoothstep(.15,.02,abs(n.x-.5))*.9+smoothstep(.11,.0,abs(m.y-.5))*.6;
      p=pow(nv,1.3)*(thread*2.4*smoothstep(.3,.55,m.z)*mix(1.,.55,outer)+mix(.20,.05,outer))*mix(1.25,1.,vOpen);
      col=mix(deep2*1.6+body2*.6,vec3(.55,.88,1.35),thread*.6);
    }else{
      // Rags of flame that are torn off along it.
      float rag=smoothstep(.40,.72,.6*n.x+.3*m.x+.2*e.x);
      p=pow(nv,1.2)*rag*mix(1.3,.75,outer)*mix(1.25,1.,vOpen);
      col=heated(.22+.75*rag*(.5+.6*m.y)*mix(1.,.8,outer));
    }
    // Who looks along it sees no skins, or they would close into a glass ball.
    p*=smoothstep(.2,3.5,vLeft)*(1.-smoothstep(.72,.93,abs(dot(h.view,normalize(vWay)))));
  }
  p*=vPower*seen;
  return vec4(col*p,min(1.,p));
}
`
// The tick takes a list: {s, from, to, open 0..1, power, wide, age}.
export function beams(group,{uniforms,detail}){
  const V=()=>({value:Array.from({length:BEAMS},()=>new Vector4())}),from=V(),to=V(),kind=V()
  hides(surface(group,{name:'Beams of both powers',columns:detail.pick(24,16,9),rows:detail.pick(72,46,26),closed:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:{...uniforms,uGrit:{value:gritTile()},uFrom:from,uTo:to,uKindOf:kind},shape:beam,paint:beamPaint,copies:copiesOf(BEAMS*3,i=>[[i%BEAMS,Math.floor(i/BEAMS),0,0],[0,0,0,0]])}),uniforms)
  return list=>{for(let i=0;i<BEAMS;i++){
    const b=list[i]
    // Who does not shoot leaves nothing behind, wherever the clock was before.
    if(!b){from.value[i].set(0,0,0,1);to.value[i].set(0,0,0,0);kind.value[i].set(0,0,0,1);continue}
    from.value[i].set(b.from.x,b.from.y,b.from.z,b.open);to.value[i].set(b.to.x,b.to.y,b.to.z,b.power);kind.value[i].set(b.s,b.age,b.wide,i)
  }}
}
