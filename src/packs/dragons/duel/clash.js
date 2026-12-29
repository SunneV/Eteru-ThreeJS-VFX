import {AdditiveBlending,Vector3,Vector4} from 'three'
import {copiesOf,motes,surface} from '../../../core/formKit/index.js'
import {createDetonation} from '../../../core/matter/detonation.js'
import {createPressure} from '../../../core/matter/pressure.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {heat} from '../../../core/matter/fire.js'
import {beamTarget,birdAt,clashAt,dragonAt} from './flights.js'
import {DUEL,clears,eased,held,struck} from './score.js'

// Where both powers meet: a needle from each, then in one blow the whole width
// of two rivers, the ball between them that goes to and fro, half fire and half
// storm, and what is left of all that holds it when it goes off.
const {take,bird,dragon,stops,passes,misses,above,parts,spits,widens,cracks,bursts,hits}=DUEL
const f=x=>x.toFixed(3)
export const both=heat.replace('uniform vec3 deep,body,glow;','uniform vec3 deep,body,glow,deep2,body2,glow2;')
const beam=grit+`
uniform float uT;
// Place and how wide open, target and how much of it is there. 0 fire, 1 storm.
uniform vec4 uFrom[2],uTo[2];
varying float vFar,vOpen,vLeft,vPower;
vec3 surface(vec2 u){
  int s=int(seat.x);
  vec3 at=uFrom[s].xyz,to=uTo[s].xyz,z=to-at;
  vOpen=uFrom[s].w;vPower=uTo[s].w;
  if(vPower<=.01)return vec3(0.,-99.,0.);
  float whole=length(z),d=u.y*whole,a=u.x*6.2832,k=u.y,l=seat.y;z/=whole;
  vec3 x=normalize(cross(z,vec3(.13,1.,.2))),y=cross(x,z);
  vFar=d;vLeft=whole-d;
  float lump=grit(vec3(d*.13-uT*6.5,l*3.+float(s)*7.,1.)).x,rough=grit(vec3(cos(a)*.8,sin(a)*.8+l*3.,d*.18-uT*7.6)).x-.5,age=max(0.,uT-${f(widens)});
  float full=mix(.34,1.75,smoothstep(0.,.32,k))*(1.+.12*k)*(.80+.42*lump)*(1.+.65*exp(-age*7.)+.05*sin(uT*47.));
  float wide=mix(.050+.02*k,full,vOpen)*mix(1.,mix(1.5,2.2,step(1.5,l))+1.3*rough,step(.5,l));
  // Against the other one it is dammed up and runs apart.
  wide*=1.+(l<.5?.9:.5)*vOpen*smoothstep(whole*.24,0.,vLeft);
  vec3 off=(grit(vec3(d*.07-uT*3.2,4.+float(s),2.)).xyz-.5)*sin(3.1416*k)*1.2*vOpen;
  return at+z*d+off+(x*cos(a)+y*sin(a))*wide;
}
`
const beamPaint=grit+both+`
uniform float uT;
varying float vFar,vOpen,vLeft,vPower;
vec4 paint(Hit h){
  bool storm=h.seat.x>.5;
  float nv=abs(dot(h.normal,h.view)),a=h.uv.x*6.2832,twist=a+vFar*.34*(storm?1.:-.6)-uT*9.,l=h.seat.y;
  vec4 n=grit(vec3(cos(twist)*1.1,sin(twist)*1.1,vFar*.16-uT*8.5)),m=grit(vec3(cos(twist)*2.7+n.x,sin(twist)*2.7,vFar*.48-uT*15.)),e=grit(vec3(cos(twist)*6.+m.x,sin(twist)*6.,vFar*1.1-uT*24.));
  float seen=smoothstep(1.5,6.,distance(cameraPosition,h.pos)),p;
  vec3 col;
  if(l<.5){
    float hot=smoothstep(.22,1.02,nv+.60*(m.x-.5)-.40*smoothstep(.48,.80,n.y)+.25*(e.x-.5));
    p=smoothstep(0.,.45,nv);
    // The needle is white all through.
    hot=mix(1.,hot,vOpen);
    if(storm)col=mix(mix(deep2,body2,.75)*1.25,vec3(.62,.90,1.30)*1.55,hot*hot);
    // A river of fire has red banks and dark folds in it.
    else{col=heated(.36+1.02*hot*hot);p*=mix(1.,.62+.38*smoothstep(.15,.6,hot),vOpen);}
  }else{
    float outer=step(1.5,l);
    if(storm){
      float thread=smoothstep(.15,.02,abs(n.x-.5))*.9+smoothstep(.11,.0,abs(m.y-.5))*.6;
      p=pow(nv,1.3)*(thread*2.4*smoothstep(.3,.55,m.z)*mix(1.,.55,outer)+mix(.20,.05,outer))*vOpen;
      col=mix(deep2*1.6+body2*.6,vec3(.55,.88,1.35),thread*.6);
    }else{
      // Rags of flame that are torn off along it.
      float rag=smoothstep(.40,.72,.6*n.x+.3*m.x+.2*e.x);
      p=pow(nv,1.2)*rag*mix(1.3,.75,outer)*vOpen;
      col=heated(.22+.75*rag*(.5+.6*m.y)*mix(1.,.8,outer));
    }
    p*=smoothstep(.2,3.5,vLeft);
  }
  p*=vPower*seen;
  return vec4(col*p,min(1.,p));
}
`
// The ball. seat.x 0 the heart, 1 the shell that is torn off it.
const ball=grit+`
uniform float uT;
uniform vec4 uBall;
varying vec3 vWay;
varying float vHigh;
vec3 surface(vec2 u){
  if(uBall.w<.02)return vec3(0.,-99.,0.);
  float a=u.x*6.2832,b=(u.y-.5)*3.1416;
  vec3 n=vec3(sin(b),cos(b)*cos(a),cos(b)*sin(a));
  vWay=n;
  vec4 g=grit(n*1.7+vec3(uT*2.1,0.,seat.x*4.)),h=grit(n*4.4+(g.yzw-.5)*1.4-vec3(0.,uT*3.3,0.)),e=grit(n*10.+(h.yzw-.5)*1.2+uT*2.);
  vHigh=.55*g.x+.30*h.x+.15*e.x;
  // Both press it flat between them, it breaks out to the sides.
  vec3 shape1=vec3(.80,1.12,1.12)+(seat.x>.5?.30:0.);
  return uBall.xyz+n*shape1*uBall.w*(.62+.85*vHigh+(seat.x>.5?.55*max(0.,h.y-.5):0.));
}
`
const ballPaint=grit+both+`
uniform float uT;
uniform vec4 uBall;
varying vec3 vWay;
varying float vHigh;
vec4 paint(Hit h){
  float nv=abs(dot(h.normal,h.view));
  vec4 g=grit(vWay*2.3+vec3(0.,-uT*1.9,uT)),m=grit(vWay*6.1+(g.yzw-.5)*1.6+vec3(uT*3.,0.,0.));
  // The border between them is a storm of its own.
  float side=vWay.x+.75*(g.x-.5)+.45*(m.x-.5),storm=smoothstep(-.05,.05,side),seam=exp(-abs(side)*9.),fold=smoothstep(.62,.38,.6*vHigh+.4*m.y);
  float hot=.35+.95*fold+.4*(m.z-.5)+1.0*seam;
  vec3 fire=heated(hot*1.05),volt=mix(deep2*.8,body2,smoothstep(.25,.75,hot));
  volt=mix(volt,vec3(.62,.90,1.30)*1.8,smoothstep(.75,1.35,hot+.5*smoothstep(.07,.0,abs(m.w-.5))));
  vec3 col=mix(fire,volt,storm)+vec3(1.5,1.4,1.45)*seam*seam*.8;
  if(h.seat.x>.5){float rag=smoothstep(.50,.72,.55*vHigh+.45*m.x)*pow(nv,.7);return vec4(col*rag,rag*.75);}
  return vec4(col*(.75+.5*nv),smoothstep(0.,.25,nv));
}
`
// Sparks that the ball throws off, each of the side it comes from.
const spray=`
uniform float uT;
uniform vec4 uBall;
varying float vLit;
vec4 mote(float x){
  float t=uT+(x-life)*${f(take)}-seat.w;
  vLit=0.;
  if(t<0.||t>1.1||uBall.w<.02)return vec4(0.);
  vec3 way=normalize(seat.xyz);
  vec3 p=uBall.xyz+way*(uBall.w*.8+(9.+16.*trait.x)*(1.-exp(-2.6*t))/2.6)-vec3(0.,4.9*t*t,0.);
  vLit=(1.-t/1.1)*(1.-t/1.1)*(.6+.8*trait.y);
  return vec4(p,.035+.05*trait.z*trait.z);
}
`
const speck=`
uniform vec3 body,glow,body2,glow2;
varying float vLit;
vec4 speck(vec2 q,float speed){
  float r=length(q);
  if(r>1.)discard;
  vec3 a=vSeat.x>0.?mix(body2,glow2,.6):mix(body,glow,.6);
  float core=smoothstep(.55,0.,r),halo=pow(1.-r,2.);
  return vec4((a*halo+mix(a,vec3(1.),.5)*core*2.)*vLit,min(1.,(core+halo)*vLit));
}
`
const beaks=[new Vector3(),new Vector3()]
export function castClash(group,{roll,uniforms,detail,phoenix,wyrm}){
  const from={value:[new Vector4(),new Vector4()]},to={value:[new Vector4(),new Vector4()]},core={value:new Vector4()},own={...uniforms,uGrit:{value:gritTile()},uFrom:from,uTo:to,uBall:core}
  surface(group,{name:'Rivers of power',columns:detail.pick(24,16,9),rows:detail.pick(72,46,26),closed:true,transparent:true,blending:AdditiveBlending,order:6,detail,uniforms:own,shape:beam,paint:beamPaint,copies:copiesOf(6,i=>[[i%2,Math.floor(i/2),0,0],[0,0,0,0]])})
  surface(group,{name:'The ball between them',columns:detail.pick(56,36,20),rows:detail.pick(40,26,14),closed:true,transparent:true,premultiplied:true,order:6.2,detail,uniforms:own,shape:ball,paint:ballPaint,copies:copiesOf(2,i=>[[i,0,0,0],[0,0,0,0]])})
  motes(group,{name:'Sparks of the ball',uniforms:own,detail,mote:spray,speck,stretch:9,order:6.5,copies:copiesOf(detail.copies(420,60),()=>{
    const b=roll.range(-1,1),a=roll.range(0,6.2832),r=Math.sqrt(1-b*b)
    return [[b*.55,r*Math.cos(a),r*Math.sin(a),spits+.4+roll.next()**.8*(bursts-spits-.4)],[roll.next(),roll.next(),roll.next(),0]]
  })})
  // One blow as two halves: what is right of its middle burns blue.
  const blow=createDetonation(group,{uniforms,detail,seed:roll.int(1,16),look:{low:11,high:8,lasts:3.4,cool:.72,char:1.15,dark:'vec3(.0050,.0044,.0060)',pale:'vec3(.036,.032,.038)',extra:'float half1=smoothstep(-.10,.10,q.x+.16*(top-.5));lit=mix(lit,lit.bgr*vec3(1.2,1.25,1.1),half1);'}})
  const air={pale:'vec3(.20,.19,.21)',tone:'mix(vec3(.55,.66,.85),vec3(1.,.94,.88),.5)',shine:1}
  const shells=[
    createPressure(group,{uniforms,detail,look:air,waves:[{at:bird,size:24,power:.9,lasts:.9},{at:stops-.02,size:25,power:1.2,lasts:1},{at:passes,size:30,power:1.1,lasts:.8},{at:parts-.02,size:20,power:1,lasts:.8},{at:bursts,size:44,power:1.3,lasts:1.1},{at:hits,size:46,power:1.3,lasts:1.1}]}),
    createPressure(group,{uniforms,detail,look:air,waves:[{at:dragon,size:24,power:.9,lasts:.9},{at:stops+.04,size:25,power:1.2,lasts:1},{at:above+.05,size:20,power:1,lasts:.8},{at:widens,size:26,power:1,lasts:.8}]})]
  const at=[(i,p)=>[()=>p.set(-14.5,5,-5),()=>birdAt(stops,p),()=>p.set(0,4.8,0),()=>p.set(0,4.4,-1),()=>clashAt(bursts,p),()=>p.set(0,17,0)][i](),(i,p)=>[()=>p.set(14.5,5,-5),()=>dragonAt(stops,p),()=>birdAt(above,p),()=>clashAt(widens,p)][i]()]
  const place=new Vector3(),goal=new Vector3()
  return {ball:core.value,
    tick(T,force){
      const needle=eased(spits-.02,spits+.04,T)*(1-eased(bursts-.02,bursts+.06,T)),open=eased(widens-.02,widens+.05,T),missed=eased(misses-.02,misses+.03,T)*(1-eased(above-.10,above-.02,T))
      phoenix.beak(T,beaks[0]);wyrm.head(T,beaks[1]);clashAt(T,place)
      // The needles need a moment to find each other.
      const grown=held((T-spits)/.16)
      for(const s of [0,1]){
        const m=beaks[s],on=s?Math.max(needle,missed):needle
        goal.copy(place)
        if(s&&T<parts)goal.fromArray(beamTarget(T))
        goal.lerp(m,T<parts?1-held((T-misses)/.10):1-grown)
        from.value[s].set(m.x,m.y,m.z,T<parts?0:open);to.value[s].set(goal.x,goal.y,goal.z,on*(.9+.1*Math.sin(T*61+s))*force)
      }
      const size=T<spits+.14?0:(.55+.25*Math.sin(T*23))*(1-open)+open*(2.5+1.5*eased(widens,cracks,T)+1.1*eased(cracks,bursts-.25,T)+1.5*struck(widens,.16,T)-3.9*eased(bursts-.16,bursts-.01,T))
      core.value.set(place.x,place.y,place.z,T>bursts?0:Math.max(0,size))
      const last=T>=hits?hits:bursts
      blow(clears(T-last),goal.set(0,.05,last===hits?-1:1),{reach:last===hits?25:22})
      shells.forEach((s,i)=>s(T,at[i]))
    }}
}
