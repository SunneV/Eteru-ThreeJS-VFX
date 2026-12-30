import {Vector4} from 'three'
import {copiesOf,dice,surface,tornFire} from '../../../core/formKit/index.js'
import {grit,gritTile} from '../../../core/matter/grit.js'
import {heat} from '../../../core/matter/fire.js'
import {DEEP,TUBE} from './tunnel.js'
import {DOORS,turning} from './doors.js'
import {BEAT,DUEL,RINGS,SKY,eased,struck} from './score.js'

// What opens inside the great wheels: two doors into other worlds. Behind the left
// one lies the forge of the sun, a shaft of black rock with fire in its seams and
// ring after ring of stone before a burning star; behind the right one the heart
// of the storm, a gorge of cloud that turns round its eye. Nothing of it is a
// picture on a disc: every ray goes on through the door and meets things that
// stand at real distances, so what is near slides past what is far. Out of that
// depth come the two that are called, and nobody sees them past the door's edge.
// The same worlds lie behind the doors of the sky, and there they come out: the
// two on the lake drive the machine. Doors are counted as in `DOORS`.
const {meets,hushes,bird,dragon,rushes}=DUEL,f=x=>x.toFixed(3)
export const WIDE=RINGS[3].radius-RINGS[3].wide*.42
// How far door `k` is open: torn open with a swing on a beat, it draws itself
// together before it gives birth, and is thrown wide by it.
export const opensAt=k=>k>1?SKY.opens[k-2]:meets+BEAT*(k?1:.5)
export const openOf=(k,T)=>{
  const at=k%2?dragon:bird,u=T-opensAt(k)
  if(u<=0)return 0
  const grown=1-Math.exp(-u*4.6)*Math.cos(u*8.4),drawn=1-.10*eased(at-.62,at-.10,T)*(1-eased(at-.03,at+.09,T)),swing=.05*struck(at,.22,T)*Math.sin((T-at)*17)
  // Behind the one it gave birth to a door of the sky goes out.
  return Math.min(1.02,grown*drawn+swing)*(1-(k<2?eased(rushes-1.6,rushes+.6,T):eased(at+(k>2?1.05:.55),at+(k>2?1.75:1.5),T)))
}
// Lightning inside the gorge: where, and when. Each stands behind the dragon, nearer every time.
export const FLASHES=[]
for(let t=opensAt(1)+.05,i=0;t<rushes;i++){const a=i*2.39996+1;FLASHES.push([t,Math.cos(a)*15,Math.sin(a)*11+4,-22-((i*37)%90),1.0+.5*((i*7)%3)]);t+=.17+.34*((i*5)%4)/3}
for(const [t,z] of [[dragon-2.55,-134],[dragon-1.85,-108],[dragon-1.25,-84],[dragon-.72,-62],[dragon-.30,-42]])FLASHES.push([t,3,9,z,3.2])
FLASHES.sort((a,b)=>a[0]-b[0])
const world=grit+heat+TUBE+turning+`
uniform float uT;
// Middle and size of each door, how it is turned.
uniform vec4 uGate[4],uGateTurn[4],uPierce[4],uBolt[3];
uniform float uGlare;
uniform vec3 deep2,body2,glow2;
varying vec3 vIn;
mat2 rot2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
// Small bright things that come towards the door, sheet behind sheet.
float embers(vec3 o,vec3 d,float before,float quick,float much){
  float sum=0.;
  for(int i=0;i<5;i++){
    float k=float(i),z=2.+mod(k*13.3-uT*quick,66.),s=(z+o.z)/max(.03,-d.z);
    if(s>before)continue;
    vec2 at=(o+d*s).xy/2.6+k*7.3,cell=floor(at),w=at-cell-.5;
    vec4 r=texelFetch(uGrit,ivec3(ivec2(cell+128.)&31,int(k)*3+1+int(floor((k*13.3-uT*quick)/66.))&31),0);
    w-=(r.xy-.5)*.7;
    sum+=step(1.-much,r.z)*exp(-dot(w,w)*(90.+260.*r.w))*smoothstep(2.,7.,z)*smoothstep(68.,40.,z);
  }
  return sum;
}
// The forge. Rock and fire: a wall that is met, rings before it, flames in its air.
vec3 forge(vec3 o,vec3 d){
  float across=length(d.xy),t=.05,shut=0.;
  vec4 g=vec4(.5);vec3 p=o;
  for(int i=0;i<WALLS;i++){
    p=o+d*t;
    vec2 v=p.xy-tunnel(p.z,0.);float r=length(v)+1e-4;
    vec2 w=rot2(-p.z*.021)*(v/r);
    g=grit(vec3(w*2.7,p.z*.105));
    vec4 g2=grit(vec3(w*7.5+g.yz,p.z*.29));
    float away=tubeWide(p.z)+((g.x-.5)*8.5+(g2.x-.5)*2.6)*smoothstep(-1.,-14.,p.z)-r;
    shut=away;
    if(away<.05+.004*t||t>DEEPEST)break;
    t+=clamp(away*.62/max(across,.20),.12,13.);
  }
  vec3 end=vec3(tunnel(-DEEPEST,0.),-DEEPEST-14.),toEnd=normalize(end-o);
  float star=acos(clamp(dot(d,toEnd),-1.,1.));
  vec3 col;
  // The star at the end: a boiling face and what streams off it.
  vec4 boil=grit(vec3((d.xy/-d.z-toEnd.xy/-toEnd.z)*34.,uT*.9)),boil2=grit(vec3((d.xy/-d.z-toEnd.xy/-toEnd.z)*92.+boil.yz*1.6,uT*1.7));
  float ragged=star+.012*(boil.x-.5)+.008*(boil2.x-.5);
  vec3 face=heated(.86+.62*(boil.x-.5)+.42*(boil2.y-.5))*1.5;
  vec3 corona=mix(body,glow,.55)*1.25*exp(-max(0.,ragged-.085)*26.)+mix(deep,body,.55)*.30*exp(-max(0.,ragged-.085)*8.5);
  if(t<DEEPEST){
    // Slabs of black rock with fire between them. The near ones are cold.
    vec2 v=p.xy-tunnel(p.z,0.);float a=atan(v.y,v.x)-p.z*.021;
    vec2 slab=broken2(vec2(a*5.2,p.z*.17)+g.yz*.5);
    float seam=smoothstep(.15+.16*g.z,.0,slab.x),runs=.62+.38*sin(p.z*.22-uT*5.+slab.y*6.);
    vec4 fine=grit(vec3(a*21.,p.z*.8,slab.y*9.));
    float lit=exp((p.z+DEEPEST)*-.013);
    vec3 rock=mix(vec3(.007,.0045,.004),vec3(.052,.026,.016),fine.x*.7+.3*g.w)*(.30+1.9*lit)+mix(deep,body,.55)*lit*lit*.22*smoothstep(.35,.8,g.y);
    col=rock+heated(seam*runs*.80+.12*fine.y)*seam*(.80+.5*lit);
  }else col=face;
  // Ring behind ring of stone, each turning against the last, lit from behind.
  for(int k=0;k<8;k++){
    float z=-9.-15.*float(k)-1.3*float(k*k)*.35,s=(z-o.z)/d.z;
    if(s>t)break;
    vec3 q=o+d*s;vec2 v=q.xy-tunnel(z,0.);float r=length(v),far=float(k),inner=tubeWide(z)*(.70-.012*far);
    if(r<inner-1.2)continue;
    float a=atan(v.y,v.x)+(mod(far,2.)<.5?1.:-1.)*(uT*(.34+.05*far))+far*1.7,cells=20.+4.*mod(far,3.),cell=fract(a*cells/6.28318);
    float tooth=smoothstep(.06,.12,cell)*smoothstep(.56,.50,cell),edge=r-inner+1.1*tooth;
    if(edge<0.)continue;
    vec4 grain=grit(vec3(v*.8,far*3.7)),grain2=grit(vec3(v*2.9,far*2.3));
    float lit=exp((z+DEEPEST)*-.013),thick=2.9+.25*far;
    float line1=exp(-abs(edge-thick*.32)*11.)+exp(-abs(edge-thick)*9.),beat=.55+.45*sin(a*3.-uT*6.+far);
    vec3 stone=mix(vec3(.010,.008,.008),vec3(.080,.058,.046),.6*grain.x+.4*grain2.x)*(.55+1.6*lit);
    // Its inner edge catches the star, the joints of its stones are dark.
    stone+=mix(deep,body,.80)*(1.25*exp(-edge*3.4)*(.30+lit)+line1*beat*.62+.08*lit*smoothstep(.5,.8,grain.y));
    stone*=1.-.75*smoothstep(.030,.0,min(cell,1.-cell));
    col=stone;t=s;break;
  }
  // What hangs between: the further, the more of the star's light.
  float veil=1.-exp(-t*.0095);
  vec3 air=mix(mix(deep,body,.22)*.085,mix(body,glow,.25)*.62,exp(-star*11.));
  col=mix(col,air,t<DEEPEST?veil:.12)+(t<DEEPEST?corona*veil*.85:corona*.4);
  // Fire turns round the middle and is drawn towards the door.
  float to=min(t,120.),left=1.,spread=.5+.5*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671106,.00583715)))+floor(uT*240.)*.618034);
  vec3 flames=vec3(0.);
  for(int i=0;i<FLAMES;i++){
    float u=(float(i)+spread)/float(FLAMES),s=to*u*sqrt(u);
    vec3 q=o+d*s;vec2 v=q.xy-tunnel(q.z,0.);float r=length(v);
    vec2 w=rot2(q.z*.060-uT*1.5)*v;
    vec4 a=grit(vec3(w*.13,q.z*.040+uT*1.15)),b=grit(vec3(w*.36+(a.yz-.5)*1.4,q.z*.12+uT*2.3));
    float ridge=1.-abs(2.*(.62*a.x+.38*b.x)-1.),tongue=smoothstep(.80,.985,ridge)*smoothstep(4.,12.,r)*smoothstep(27.,17.,r);
    flames+=heated(.30+.50*tongue+.34*(b.y-.5))*tongue*exp(-s*.011)*(1.0+1.0*u)*to/float(FLAMES)*.036;
  }
  return col+flames+mix(body,glow,.35)*embers(o,d,t,30.,.40)*2.0;
}
// The gorge: cloud is not met, it gets thicker. Its own lightning lights it from
// inside, the eye at its end from behind.
vec3 gale(vec3 o,vec3 d){
  vec3 sum=vec3(0.),end=vec3(tunnel(-DEEPEST,1.),-DEEPEST-10.),toEnd=normalize(end-o);
  float left=1.,spread=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671106,.00583715)))+floor(uT*240.)*.618034),met=DEEPEST;
  for(int i=0;i<CLOUDS;i++){
    float u=(float(i)+spread)/float(CLOUDS),t=.3+DEEPEST*pow(u,1.65),dt=DEEPEST*1.65*pow(u,.65)/float(CLOUDS);
    vec3 p=o+d*t;vec2 v=p.xy-tunnel(p.z,1.);float r=length(v);
    vec2 w=rot2(-p.z*.030+uT*.62)*v;
    vec4 a=grit(vec3(w*.082,p.z*.055+uT*.42)),b=grit(vec3(w*.215+(a.yz-.5)*1.5,p.z*.15+uT*.75)),c=grit(vec3(w*.60+(b.yz-.5)*1.3,p.z*.42+uT*1.1)),e=grit(vec3(w*1.55+(c.yz-.5)*1.4,p.z*1.1+uT*1.6));
    float n=.43*a.x+.31*b.x+.17*c.x+.09*e.x,thick=smoothstep(.485,.585,n+(r-tubeWide(p.z)*.80)/19.);
    if(thick<.004)continue;
    if(met>DEEPEST-1.)met=t;
    // The skin of a roll is lit, its folds are not.
    vec3 on=p+toEnd*5.5;vec4 past=grit(vec3((rot2(-on.z*.030+uT*.62)*(on.xy-tunnel(on.z,1.)))*.082,on.z*.055+uT*.42));
    float edge=clamp(.22+(a.x-past.x)*2.3+(b.x-.5)*1.1+(c.x-.5)*.8,0.,1.6),fold=smoothstep(.62,.42,.40*b.y+.36*c.y+.24*e.y),skin=edge*(1.-.72*fold),lit=exp((p.z+DEEPEST)*-.0145);
    vec3 col=mix(vec3(.0025,.0034,.0062),vec3(.026,.036,.058),n)*(.30+.9*skin)+mix(body2,glow2,.40)*(lit*1.15+.075*exp(p.z*.045))*skin;
    for(int k=0;k<3;k++){vec3 l=uBolt[k].xyz-p;col+=mix(body2,glow2,.55)*uBolt[k].w*(.05+1.3*skin)/(1.+dot(l,l)/110.);}
    float cover=1.-exp(-thick*dt*.52);
    sum+=left*cover*col;left*=1.-cover;
    if(left<.015)break;
  }
  // The eye of the storm.
  float star=acos(clamp(dot(d,toEnd),-1.,1.));vec2 seen=rot2(uT*.9+star*17.)*((d.xy/-d.z-toEnd.xy/-toEnd.z)*30.);
  vec4 whirl=grit(vec3(seen,uT*.4)),whirl2=grit(vec3(seen*2.7+whirl.yz,uT*.8));
  vec3 eye=mix(body2,glow2,.45+.5*whirl.x)*(.35+1.5*smoothstep(.27,.04,star+.17*(whirl2.x-.5)+.13*(whirl.y-.5)))+glow2*1.1*smoothstep(.14,.0,star+.075*(whirl2.y-.5)+.05*(whirl.z-.5));
  sum+=left*eye;
  sum+=mix(body2,glow2,.45)*(.42*exp(-star*8.)+.07*exp(-star*3.))+glow2*.85*exp(-star*star*110.);
  for(int k=0;k<3;k++){vec3 l=normalize(uBolt[k].xyz-o);sum+=mix(body2,glow2,.6)*uBolt[k].w*.13*exp(-acos(clamp(dot(l,d),-1.,1.))*13.)*(.25+.75*left);}
  // What comes out of it is seen against its light.
  sum*=1.+1.35*uGlare;
  return sum+glow2*embers(o,d,met,38.,.26)*.9;
}
`
const disc=turning+`
varying vec3 vIn;
uniform vec4 uGate[4],uGateTurn[4];
uniform vec4 uOpen;
vec3 surface(vec2 u){
  int s=int(seat.x);float open=uOpen[s];
  if(open<.004)return vec3(0.,-60.,0.);
  float a=u.x*6.28319,r=u.y*(${f(WIDE)}*min(1.,open)+1.7);
  vIn=vec3(cos(a)*r,sin(a)*r,open);
  return uGate[s].xyz+turnBy(uGateTurn[s],vec3(vIn.xy,0.))*uGate[s].w;
}
`
const door=world+`
vec4 paint(Hit h){
  int s=int(h.seat.x+.5);bool storm=(s&1)==1;
  float open=vIn.z,turn=storm?-1.:1.,tm=uT;vec2 q=vIn.xy;float r=length(q)+1e-4;
  // The rim is torn: matter that is flung round and never closes to a circle.
  float a=atan(q.y,q.x);vec2 way=q/r,w=rot2(-turn*tm*2.6+r*.10)*way;
  vec4 n1=grit(vec3(w*2.1,tm*1.3+h.seat.x*9.)),n2=grit(vec3(w*6.3+n1.yz,tm*2.6)),n3=grit(vec3(w*19.+n2.yz*1.4,tm*4.4));
  float fresh=1.-smoothstep(.55,1.,open),torn=(n1.x-.5)*(1.5+3.4*fresh)+(n2.x-.5)*(.9+1.2*fresh)+(n3.x-.5)*.45,edge=${f(WIDE)}*open-r+torn;
  if(edge<-1.1)discard;
  vec3 d=normalize(turnBack(uGateTurn[s],h.pos-cameraPosition));
  // From behind one looks into the same depth: a door has no back.
  if(d.z>0.)d.z=-d.z;
  // The air bends at the rim, and where something breaks through a ring runs out.
  vec4 hit=uPierce[s];vec2 off=q-hit.xy;float ring=length(off)+1e-3,wave=hit.w*exp(-pow((ring-hit.z*25.)/1.6,2.))*exp(-hit.z*2.4);
  d.xy+=way*.42*exp(-max(0.,edge)*1.25)+off/ring*wave*.42;
  d.z=min(d.z,-.05);d=normalize(d);
  vec3 o=vec3(q,0.),col=storm?gale(o,d):forge(o,d);
  col*=smoothstep(0.,.5,edge+.4)*(1.+(storm?.25:.8)*wave);
  // Rim: fire that pours round, or current that jumps.
  float band=exp(-max(0.,edge)*1.5)*smoothstep(-1.1,.1,edge),hot;
  if(storm){
    // Black cloud that is torn round the edge, and current that glows through it.
    float rag=smoothstep(.30,.70,band+.9*(n2.x-.5)+.5*(n3.x-.5));
    col=mix(col,vec3(.006,.009,.016)+mix(deep2,body2,.6)*.10*n1.y,rag*.85)+mix(body2,glow2,.45)*band*band*(.25+1.5*smoothstep(.50,.78,n2.y))+vec3(.16,.42,1.05)*wave*(.15+1.15*smoothstep(.36,.70,n2.y));
  }else{
    hot=.30+.95*band+.75*(n2.y-.5)+.5*(n3.y-.5);
    col=mix(col,heated(hot)*1.25,smoothstep(.12,.62,band+.35*(n3.x-.5)))+mix(body,glow,.6)*wave*1.2;
  }
  col*=1.+1.3*fresh*band;
  return vec4(col,smoothstep(-1.1,-.15,edge)*smoothstep(.004,.05,open));
}
`
// Tongues on the rims of the wheels of fire. When the bird comes those in the sky are
// thrown after her, else they lick round it. seat: angle, door, layer, number.
const lick=grit+turning+`
uniform float life,uT;
uniform vec4 uGate[4],uGateTurn[4],uOpen;
float bornAt(){float s=uT-${f(bird)};return exp(-max(0.,s)*1.7)*step(0.,s)*step(.5,seat.y);}
vec3 wayOf(float v){
  int k=int(seat.y);
  float born=bornAt(),a=seat.x+uT*.85+v*(.55+.35*trait.x)*(1.-.6*born),r=${f(WIDE)}*min(1.05,uOpen[k])*(1.-.10*seat.z)-v*(1.4+1.8*trait.y)*(1.-born)+born*v*(2.+3.*trait.x);
  return uGate[k].xyz+uGate[k].w*turnBy(uGateTurn[k],vec3(cos(a)*r,sin(a)*r+v*v*1.3,(.6+1.6*trait.z)*v+born*v*(9.+9.*trait.y))+wander(uT*.8-v*.7+trait.y*9.,seat.w*5.)*(.35+.9*born)*v);
}
float girthOf(float v){return (.42+.42*trait.z+1.0*bornAt())*(.7+.5*v)*uGate[int(seat.y)].w;}
`
const lickPower=`uniform float life,pattern,uT;
uniform vec4 uOpen;
float powerOf(vec4 seat,vec4 trait,float v){
  float s=uT-${f(bird)};
  float open=uOpen[int(seat.y+.5)];
  if(open<.12)return 0.;
  warm=s<0.?-.03:.22*exp(-s*1.4)-.05;
  return smoothstep(.12,.6,open)*(.72+.28*sin(uT*9.+seat.w*3.))*(1.-.35*v);
}
`
export function castGates(group,{roll,plan,uniforms,detail}){
  const own1=dice(plan.seed,23)
  const own={...uniforms,uGrit:{value:gritTile()},uOpen:{value:new Vector4()},uGate:{value:DOORS.map(({at,size})=>new Vector4(...at.toArray(),size))},uGateTurn:{value:DOORS.map(({turn})=>turn)},uPierce:{value:DOORS.map(()=>new Vector4(0,4,9,0))},uGlare:{value:0},uBolt:{value:[0,1,2].map(()=>new Vector4(0,0,-60,0))}}
  const door1=surface(group,{name:'Doors in the wheels',columns:detail.pick(64,48,32),rows:2,flat:true,transparent:true,order:2.05,uniforms:own,detail,shape:disc,paint:door,copies:copiesOf(DOORS.length,i=>[[i,0,0,0],[(i<2?roll:own1).next(),0,0,0]])})
  Object.assign(door1.material.defines,{WALLS:detail.pick(30,20,12),FLAMES:detail.pick(16,9,4),CLOUDS:detail.pick(38,24,13),DEEPEST:f(DEEP)})
  const tongues=detail.pick(54,34,18)
  tornFire(group,{name:'Tongues on the wheels of fire',uniforms:own,detail,way:lick,power:lickPower,long:2.4,run:44,torn:1.1,soot:.8,order:4,
    rows:Array.from({length:tongues*2},(_,i)=>[[i*2.39996,i<tongues?0:2,i%3,i+1],[0,0,0,0].map(()=>(i<tongues?roll:own1).next())])})
  return Object.assign(T=>{
    const open=own.uOpen.value.set(openOf(0,T),openOf(1,T),openOf(2,T),openOf(3,T))
    door1.visible=Math.max(open.x,open.y,open.z,open.w)>.004
    if(!door1.visible)return
    ;[bird,dragon].forEach((at,s)=>{const age=T-at-.04;own.uPierce.value[2+s].set(0,0,Math.max(0,age),age>0&&age<1.6?1:0)})
    own.uGlare.value=eased(dragon-.7,dragon+.05,T)*(1-eased(dragon+1.6,dragon+2.6,T))
    const now=FLASHES.filter(([t])=>T>=t&&T<t+.7).slice(-3)
    own.uBolt.value.forEach((b,k)=>{const q=now[k];if(!q){b.w=0;return}const age=T-q[0];b.set(q[1],q[2],q[3],q[4]*2.1*Math.min(1,age/.02)*(.75*Math.exp(-age*13)+.45*Math.exp(-age*5)*(.6+.4*Math.sin(age*97))))})
  },{open:own.uOpen})
}
