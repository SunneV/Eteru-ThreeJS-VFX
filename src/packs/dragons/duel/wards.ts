import {Vector3,Vector4} from 'three'
import {copiesOf,surface} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {both} from '../marched.js'
import {COMETS} from './feathers.js'
import {DUEL,FEUD,eased,metAt} from './score.js'

// The ward each mage holds up. It is not seen until something strikes it: then
// its plates give way round that place, a wave runs out over them, cracks stay
// behind and grow with every blow, and the last one breaks it. Scales of ember on
// the left, plates of current on the right, both as thick as a hand. They stand
// against each other's spells and against what comes back from the great blows.
const {bolts,comets,lines,meetsA,crash,bursts,last}=DUEL
export const BOLTS_AT=[0,.8,1.2,1.6,2.4,2.8].map(t=>bolts+t)
// from, to: how long it is held. hits: seconds, great ones from the middle of the
// valley. breaks: the second it flies to pieces.
const great=[{from:meetsA-.25,to:meetsA+1.0,hits:[meetsA+.10]},{from:crash-.45,to:crash+2.1,hits:[crash+.28,crash+.75]},{from:bursts-.6,to:bursts+.7,hits:[bursts+.18,bursts+.42],breaks:bursts+.46},{from:last-.4,to:last+1.2,hits:[last+.35]}]
// Behind the fight they go on: every spell of the other one ends on a ward.
const feud=s=>FEUD.filter(f=>f.s!==s&&!great.some(g=>f.t>g.from-.6&&f.t<g.to+.4)).map(({t})=>{const value={from:t-.34,to:t+1.05,hits:[t]};return value as typeof value & {breaks?:boolean}})
const HELD=[[{from:bolts-.5,to:BOLTS_AT.at(-1)+.3,hits:BOLTS_AT,breaks:BOLTS_AT.at(-1)+.02},...great,...feud(0)],[{from:comets-.35,to:COMETS.at(-1)+.3,hits:COMETS,breaks:COMETS.at(-1)+.02},...great,...feud(1)]]
const RADIUS=[2.55,2.85,2.75],HITS=3
const ward=`
uniform float uT;
uniform vec4 uWard[2],uStruck[${2*HITS}];
uniform float uCrack[2];
// What the last blows do at a place of the shell. x: how far it gives way,
// y: the ring that runs, z: how hot it still is.
vec3 blowsAt(int s,vec3 way){
  vec3 all=vec3(0.);
  for(int i=0;i<${HITS};i++){
    vec4 b=uStruck[s*${HITS}+i];float age=uT-b.w;
    if(age<0.||age>2.)continue;
    float far=acos(clamp(dot(way,normalize(b.xyz)),-1.,1.)),ring=exp(-pow((far-age*4.6)/(.16+.12*age),2.))*exp(-age*2.6);
    all+=vec3(exp(-far*far*5.)*exp(-age*7.)*cos(age*17.)-.35*ring,ring,exp(-far*2.9)*exp(-age*3.6));
  }
  return all;
}
`
const shape=ward+`
varying vec3 vWay;
vec3 surface(vec2 u){
  int s=int(seat.x);
  if(uWard[s].w<.01)return vec3(0.,-99.,0.);
  float a=u.x*6.2832,b=u.y*1.72,side=s==0?1.:-1.;
  vWay=vec3(side*cos(b),sin(b)*sin(a),sin(b)*cos(a));
  // The inner skin, seat.y 1, lies a hand behind the outer one.
  return uWard[s].xyz+vWay*vec3(${RADIUS.join()})*mix(.55,1.,min(1.,uWard[s].w*1.6))*(1.-.055*seat.y-.13*blowsAt(s,vWay).x);
}
`
const paint=grit+both+ward+`
varying vec3 vWay;
// Distance to the border of the next cell and the number of the cell.
vec2 cells(vec2 p,bool scales){
  if(scales){
    float row=floor(p.y),x=p.x+.5*mod(row,2.);vec2 q=vec2(fract(x)-.5,fract(p.y));
    return vec2(abs(length(vec2(q.x,q.y*.86-.02))-.52),cellular(vec3(floor(x),row,3.)));
  }
  vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;
  vec2 k=abs(g);return vec2(.5-max(dot(k,normalize(r)),k.x),cellular(vec3(floor(p-g+.5),5.)));
}
// Glass that broke: how near the next crack is, between points strewn at will.
float cracksAt(vec2 p){
  vec2 c=floor(p);float one=9.,two=9.;
  for(int k=0;k<9;k++){vec2 o=c+vec2(float(k%3)-1.,float(k/3)-1.),q=o+vec2(cellular(vec3(o,1.3)),cellular(vec3(o,8.1)))-p;float d=dot(q,q);if(d<one){two=one;one=d;}else two=min(two,d);}
  return sqrt(two)-sqrt(one);
}
vec4 paint(Hit h){
  int s=int(h.seat.x);bool storm=s==1;
  vec3 way=normalize(vWay),n0=h.normal;
  float nv=abs(dot(n0,h.view)),rim=pow(max(0.,1.-nv),2.4),up=min(1.,uWard[s].w);
  vec3 b3=blowsAt(s,way);
  float a=atan(way.y,way.z),b=acos(clamp(abs(way.x),0.,1.));
  vec2 flat1=vec2(sin(a),cos(a))*b*5.2,see=vec2(h.view.z,h.view.y)*.42*(1.-h.seat.y);
  // One looks into the plates: their walls go in, lit at the lip.
  vec2 c=cells(flat1,!storm);
  float wall=0.;
  for(int i=1;i<4;i++)wall=max(wall,smoothstep(.075,.01,cells(flat1-see*float(i)*.13,!storm).x)*(1.-.27*float(i)));
  float line=smoothstep(.050,.010,c.x),n=grit(h.pos*.8+vec3(0.,-uT*(storm?3.:1.4),0.)).x,fine=grit(h.pos*2.6+n).y;
  // Cracks run from where it was struck.
  float near1=0.;
  for(int i=0;i<${HITS};i++){vec4 k=uStruck[s*${HITS}+i];if(uT>k.w)near1=max(near1,smoothstep(.25+1.35*uCrack[s],.05,acos(clamp(dot(way,normalize(k.xyz)),-1.,1.))+.25*(n-.5)));}
  float broken=uCrack[s]*near1,crack=smoothstep(.060,.006,cracksAt(flat1*.75+fine*.10))*broken;
  float lit1=b3.y*(1.7*line+.9*wall+.45*c.y*(.4+n))+b3.z*(1.1*line+1.0*wall+.50*(.3+fine)),still=.055*rim+.012*line;
  float p=(still+lit1)*(h.seat.y>.5?.45:1.)+crack*(.5+1.6*b3.z)+.55*rim*(b3.y+b3.z);
  // Its edge burns away and is no clean cut.
  p*=smoothstep(1.72,1.22,b+.45*(n-.5))*up;
  float heat=clamp(.25+.75*(b3.y+b3.z)+.30*crack,0.,1.);
  vec3 col=storm?mix(body2,glow2,heat):heated(.42+.62*heat);
  // The matter of it: a dark glass that only shows where it is hit.
  float body1=clamp((b3.z*.55+b3.y*.30+.10*rim)*up*(.5+.5*c.y),0.,.55);
  return vec4(col*p*1.7,clamp(body1+min(.5,p*.4),0.,.9));
}
`
// The pieces it flies into. seat: which break, two angles, number.
const PIECES=`
uniform vec4 uBreak[4];
varying float vLife;
vec3 turnBy(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
vec3 surface(vec2 u){
  int e=int(seat.x);
  float age=uT-uBreak[e].w,lasts=.75+.9*trait.x;vLife=age/lasts;
  if(age<0.||vLife>1.)return vec3(0.,-99.,0.);
  float side=mod(seat.x,2.)<.5?1.:-1.;
  vec3 way=vec3(side*cos(seat.z),sin(seat.z)*sin(seat.y),sin(seat.z)*cos(seat.y)),c=uBreak[e].xyz+way*vec3(${RADIUS.join()});
  // Driven in by the blow, then thrown out by what the ward still held.
  vec3 v=way*(2.4+5.5*trait.y*trait.y)+vec3(-side*(3.2+5.*trait.z),1.8+2.6*trait.w,0.);
  float slow=(1.-exp(-age*2.4))/2.4;
  c+=v*slow+vec3(0.,-4.4*age*age,0.);
  vec3 k=normalize(trait.xyz-.5),x=normalize(cross(way,vec3(.13,.98,.07))),y=cross(way,x);
  float spin=(4.+11.*trait.y)*age,big=.16+.34*trait.z*trait.z;
  return c+turnBy(x*(u.x-.5)+y*(u.y-.5)*(.7+.6*trait.x),k,spin)*2.*big;
}
`
const piecePaint=grit+both+`
varying float vLife;
vec4 paint(Hit h){
  // A corner of a plate: cut along lines that lie as they will.
  vec2 q=h.uv-.5;float cut=-9.;
  for(int i=0;i<5;i++){float a=float(i)*1.2566+1.1*(cellular(vec3(h.seat.w,float(i),2.))-.5);cut=max(cut,dot(q,vec2(cos(a),sin(a)))-.20-.22*cellular(vec3(h.seat.w,float(i),7.)));}
  if(cut>0.)discard;
  bool storm=mod(h.seat.x,2.)>.5;
  float lip=smoothstep(-.055,-.005,cut),rim=pow(1.-abs(dot(h.normal,h.view)),2.),flash1=pow(abs(dot(h.normal,normalize(vec3(-.459,.788,.410)+h.view))),26.),n=grit(vec3(q*3.,h.seat.w)).x,dies=smoothstep(1.,.45,vLife);
  float p=(1.5*lip+.35*rim+.22*n)*dies*(.35+.65*exp(-vLife*2.));
  vec3 col=storm?mix(body2,glow2,.35+.6*lip):heated(.95-.6*vLife+.2*lip);
  return vec4(col*p*1.6+vec3(.62,.74,.95)*flash1*.8*dies,min(.8,.30*dies+.5*p));
}
`
export function wards(group,{roll,uniforms,detail,mages}){
  const held={value:[new Vector4(),new Vector4()]},hit={value:Array.from({length:2*HITS},()=>new Vector4(1,0,0,-99))},crack={value:[0,0]},breaks=[0,1].flatMap(k=>[0,1].map(s=>({s,t:HELD[s].filter(w=>w.breaks)[k].breaks})))
  const own={...uniforms,uGrit:{value:gritTile()},uWard:held,uStruck:hit,uCrack:crack,uBreak:{value:breaks.map(b=>{const p=mages.stand(b.s,b.t,new Vector3());return new Vector4(p.x+(b.s?-.35:.35),1.9+p.y-.62,p.z,b.t)})}},n=detail.copies(84,24)
  surface(group,{name:'Wards of both mages',columns:detail.pick(48,30,18),rows:detail.pick(26,16,10),closed:true,transparent:true,premultiplied:true,order:5.2,detail,uniforms:own,shape,paint,copies:copiesOf(detail.pick(4,4,2),i=>[[i%2,i>1?1:0,0,0],[0,0,0,0]])})
  surface(group,{name:'Pieces of the wards',columns:2,rows:2,transparent:true,premultiplied:true,order:5.3,detail,uniforms:own,shape:ward+PIECES,paint:piecePaint,copies:copiesOf(4*n,i=>[[i%4,roll.range(0,6.2832),Math.acos(1-roll.next()*1.05),i],[roll.next(),roll.next(),roll.next(),roll.next()]])})
  const p=new Vector3()
  return T=>{
    for(const s of [0,1]){
      const x=s?1:-1,now=HELD[s].find(w=>T>w.from&&T<w.to);mages.stand(s,T,p)
      held.value[s].set(p.x-x*.35,1.9+p.y-.62,p.z,now?eased(now.from,now.from+.35,T)*(1-eased(now.breaks??now.to-.4,now.breaks?now.breaks+.03:now.to,T)):0)
      if(!now)continue
      const struck=now.hits.filter(t=>t<=T),big=now.hits.length<3
      for(let k=0;k<HITS;k++){const i=struck.length-1-k,v=hit.value[s*HITS+k];if(i<0)v.w=-99;else if(big)v.set(-x,.16+.3*i,-.10+.4*i,struck[i]);else{metAt(s,i,v);v.w=struck[i]}}
      crack.value[s]=Math.min(1,struck.reduce((n,t)=>n+(big?.42:.2)*eased(t,t+.06,T),0))
    }
  }
}
