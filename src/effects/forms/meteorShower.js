import * as T from 'three'
import {bodies,boulder,burning,clockOf,copiesOf,detailOf,dice,emberSkin,falls,FIRE,gainOf,mark,motes,paletteOf,strikes as strikesOf,surface,volume} from '../../core/formKit/index.js'

// The clouds burn from inside and let boulders through, each at its own
// moment and on its own way. They drag black smoke and strike small craters
// that spit fire and close before the next stone comes.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(4,7),direction:roll.sign(),rhythm:roll.range(0,1),path:roll.range(.5,1.5),size:roll.range(.9,1.12),pattern:roll.range(0,40)}
}
const MOST=7,STRIKE=.55
// Landing places: scattered, along a line that walks, or in a ring.
const fields=[
  (roll,i)=>{const a=i*2.4+roll.range(-.3,.3),r=.7+.85*Math.sqrt(i);return [Math.cos(a)*r*1.15,Math.sin(a)*r*.7+.2]},
  (roll,i,n,way)=>[way*((i+.5)/n*2-1)*3+roll.range(-.2,.2),(i%2?.6:-.5)+roll.range(-.3,.3)],
  (roll,i,n)=>{const a=i/n*6.283+roll.range(-.25,.25);return [Math.cos(a)*2.6,Math.sin(a)*1.35]}
]
// A strike: landing x and z, phase, radius of the stone.
const falling=`
uniform float way,wild;
const float HIT=${STRIKE};
float ownOf(vec4 s,float t){return fract(t+s.z);}
vec3 topOf(vec4 s){return vec3(s.x-way*(2.6+1.6*fract(s.z*7.3)),5.3,s.y-1.1-fract(s.z*5.1));}
vec3 fallAt(vec4 s,float u){
  float q=clamp(u/HIT,0.,1.);
  return mix(topOf(s),vec3(s.x,s.w*.4,s.y),q*(.7+.3*q))+wander(q*.6+s.z,s.z*9.)*.35*wild*q*(1.-q);
}
mat3 fallFrame(vec4 s){
  vec3 y=normalize(vec3(s.x,0.,s.y)-topOf(s)),x=normalize(cross(y,vec3(0.,0.,1.)));
  return mat3(x,y,cross(x,y));
}
`
// trait: size, kind (0 stone, 1 broken piece), id, angle.
const pose=falling+`
uniform float life;
void pose(inout vec3 p,inout vec3 n){
  float u=ownOf(seat,life),id=trait.z;
  vec3 slab=.7+cellular3(vec3(id*71.,id*13.,5.))*vec3(.6,.5,.5);
  p*=slab;n=normalize(n/slab);
  if(trait.y<.5){
    if(u>HIT){p=vec3(0.);return;}
    p*=seat.w*smoothstep(0.,.08,u);
    mat2 a=spun(u*(9.+9.*id)+id*9.),b=spun(u*(6.-14.*id));
    p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
    p+=fallAt(seat,u);
    return;
  }
  float t=(u-HIT)*1.5;
  if(t<=0.){p=vec3(0.);return;}
  p*=trait.x*(1.-smoothstep(.8,.98,u));
  float s=min(t,.42);
  mat2 a=spun(s*(24.*id-8.)),b=spun(s*(10.-22.*id)+id*9.);
  p.xy=a*p.xy;n.xy=a*n.xy;p.yz=b*p.yz;n.yz=b*n.yz;
  vec3 c=vec3(seat.x,0.,seat.y)+vec3(cos(trait.w),0.,sin(trait.w))*(.3+(.5+1.5*fract(id*7.))*(1.-exp(-4.*t)));
  c.y=max(.35*trait.x,.1+(1.5+3.4*fract(id*3.7))*t-6.6*t*t);
  p+=c;
}
`
const paint=emberSkin+falling+`
uniform float life,pattern;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  float u=ownOf(h.seat,life),id=h.trait.z,piece=h.trait.y,size=mix(h.seat.w,h.trait.x,piece);
  float heat=mix(.75+.35*lattice(vec3(life*40.,id*9.,1.)),1.2*exp(-(u-HIT)*6.),piece);
  vec3 col=emberSkin(h,h.rest*size*2.1+pattern+id*7.,id,heat);
  if(piece<.5){
    float brow=smoothstep(.0,.95,dot(h.normal,fallFrame(h.seat)[1]));
    col+=mix(body,glow,.45)*brow*(.25+.6*strata(h.rest*3.+pattern))+deep*.45*fresnel(h.normal,h.view,1.6);
  }
  return vec4(col,1.);
}
`
// Tongues: dragged behind the stone, then thrown up out of the crater.
// trait: angle, length, id, width.
const flame=falling+`
uniform float life;
vec3 surface(vec2 u){
  float t=ownOf(seat,life),v=u.y,id=trait.z,after=t-HIT;
  vec3 lick=wander(life*4.+trait.z*5.-v*.5,floor(id*40.))*wild;
  float beat=.7+.5*lattice(vec3(life*24.,id*31.,2.));
  float bell=pow(max(0.,sin(3.1416*min(1.,.16+v*.84))),.8);
  if(after<0.){
    float gather=smoothstep(.02,.12,t),reach=trait.y*beat*gather;
    mat3 frame=fallFrame(seat);
    float a=trait.x+.9*v+.4*lick.z,r=seat.w*(.95-.6*v*v)+.25*seat.w*sin(v*2.6);
    vec3 ring=vec3(cos(a),0.,sin(a));
    vec3 p=ring*(r+lick.x*.22*v)+vec3(-ring.z,0.,ring.x)*(u.x-.5)*trait.w*bell*gather;
    p.y-=reach*v-.35*seat.w;
    return fallAt(seat,t)+frame*p;
  }
  float grow=1.-exp(-after*40.),fade=1.-smoothstep(.12,.34,after),r=seat.w*(1.1+.5*v+2.*after);
  vec3 ring=vec3(cos(trait.x),0.,sin(trait.x)),side=vec3(-ring.z,0.,ring.x);
  return vec3(seat.x,0.,seat.y)+ring*(r+lick.x*.3*v)+side*((u.x-.5)*trait.w*bell*fade+lick.y*.2*v)+vec3(0.,v*trait.y*.75*grow*beat*fade,0.);
}
`
const flamePaint=falling+burning+`
uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float t=ownOf(h.seat,life),after=max(0.,t-HIT),v=h.uv.y,id=h.trait.z,across=1.-abs(h.uv.x*2.-1.);
  vec3 q=vec3(h.uv.x*2.+id*17.,v*3.4*h.trait.y-life*26.,id*5.);
  float n=strata(q+vec3(1.1*lattice(q*.8+5.)));
  float left=across*.95+.42*(1.-v)+.95*(n-.5)-.34-.42*v*v-after*2.4;
  if(left<=0.||t<.02)discard;
  float heat=clamp(left*1.1+.34*(1.-v)-.14,0.,.95)*(.72+.3*n);
  return vec4(burning(heat,deep,body,glow)*mix(.62,1.,smoothstep(0.,.55,across)),smoothstep(0.,.13,left)*(.96-.35*v));
}
`
// Smoke stays where the stone has been, swells and drifts up.
const lag=falling+`
uniform float life;
vec3 surface(vec2 u){
  float t=ownOf(seat,life),head=min(t,HIT),at=head*(1.-u.y),age=t-at;
  vec3 go=fallFrame(seat)[1],side=normalize(cross(go,vec3(0.,0.,1.)));
  float wide=(seat.w*.75+1.5*age)*trait.w*smoothstep(0.,.06,at)*smoothstep(0.,.05,head-at+.02);
  return fallAt(seat,at)+side*(u.x-.5)*wide+wander(at*2.4+trait.x,trait.z*9.)*wild*(.05+.55*age)+vec3(0.,.8*age*age,trait.y*age);
}
`
const lagPaint=falling+`
uniform float life;
uniform vec3 deep,body;
vec4 paint(Hit h){
  float t=ownOf(h.seat,life),head=min(t,HIT),at=head*(1.-h.uv.y),age=t-at,across=1.-abs(h.uv.x*2.-1.),id=h.trait.z;
  vec3 q=vec3(h.uv.x*2.2+id*19.,at*11.,id*5.+age*2.);
  float n=strata(q+.9*lattice(q*1.4)),roll=1.-abs(2.*lattice(q*2.2+n)-1.);
  float a=smoothstep(.32+.75*age,.68+.5*age,n+.35*across-.08)*pow(across,.7)*(1.-smoothstep(.35,.62,age))*(1.-smoothstep(.85,.98,t));
  if(a<.005)discard;
  vec3 col=mix(vec3(.012,.01,.011),vec3(.075,.062,.06),roll*(.35+.65*(1.-h.uv.x)));
  col+=mix(deep,body,.4)*.6*exp(-age*16.)*(.3+n);
  return vec4(col,a*.86);
}
`
const field=falling+burning+`
uniform float life,pattern;
uniform vec4 strikes[${MOST}];
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  vec3 light=vec3(0.);float cover=0.,n=strata(vec3(p*2.4,pattern));
  vec2 c=plates(vec3(p*2.3,pattern)+.3*n);
  float seam=c.y-c.x;
  for(int i=0;i<${MOST};i++){
    vec4 s=strikes[i];
    if(s.w<=0.)continue;
    vec2 q=p-s.xy;
    float d=length(q)/s.w,t=ownOf(s,life),after=t-HIT;
    if(d>8.)continue;
    if(after<0.){float u=t/HIT;light+=mix(deep,body,.4)*exp(-d*d*.35/(1.8-1.4*u))*u*u*.5*(.4+n);cover=max(cover,exp(-d*d*.35)*u*u*.4);}
    // The soot lasts into the next fall.
    float old=after<0.?t+1.-HIT:after,b=atan(q.y,q.x),ray=lattice(vec3(cos(b)*3.,sin(b)*3.,s.z*9.));
    float wide=2.1+1.9*(ray-.5)+.7*(n-.5),soot=smoothstep(wide*1.35,wide*.4,d)*(1.-smoothstep(.55,.98,old));
    float pit=smoothstep(1.15,.7,d+.5*(n-.5)),crack=smoothstep(.09,.01,seam)*smoothstep(wide*1.3,wide*.3,d);
    float hot=exp(-old*7.),ring=exp(-pow((d-7.*(1.-exp(-old*14.)))/.4,2.))*exp(-old*15.);
    light+=(mix(mix(deep,body,.6),glow,.4*hot)*max(crack,pit*(.35+.8*n))*hot*1.25+mix(body,glow,.3)*ring*.7*n);
    cover=max(cover,max(soot*.85,max(crack*hot,ring*.5)));
  }
  if(cover<.005)discard;
  return vec4(vec3(.012,.009,.008)*(1.+n)+light,min(.95,cover));
}
`
// Clouds that burn from inside where a stone comes through.
const density=falling+`
uniform float life,pattern;
float density(vec3 p){
  float rim=1.9*(1.-length(p*vec3(1.,1.1,1.)))-.66;
  if(rim<-1.2)return 0.;
  vec3 q=vec3(p.x*4.6,p.y*1.7+pattern,p.z*2.2)+vec3(.5*cos(life*6.2832),.3*sin(life*6.2832),0.);
  float n=strata(q+.8*lattice(q*.9)),puff=1.-abs(2.*lattice(q*2.1+n)-1.);
  return max(0.,rim+3.3*(n-.5)+.8*(puff-.5));
}
`
const tint=`
uniform vec4 strikes[${MOST}];
uniform vec3 deep,body,glow;
vec3 tint(vec3 p,float d,float depth){
  float hot=0.;
  vec3 w=p*vec3(4.6,1.05,1.6)+vec3(0.,4.85,-1.5);
  for(int i=0;i<${MOST};i++){
    vec4 s=strikes[i];
    if(s.w<=0.)continue;
    float t=ownOf(s,life),near=t<HIT?exp(-t*13.):exp(-(1.-t)*16.);
    vec3 o=w-topOf(s)+vec3(0.,.4,0.);
    hot+=near*exp(-dot(o,o)*1.3);
  }
  vec3 col=mix(vec3(.02,.014,.014),vec3(.095,.075,.072),clamp(.45+.6*p.y,0.,1.))*(1.-.45*depth);
  col+=mix(deep,body,.25)*.13*smoothstep(.3,-.7,p.y)*(1.-depth);
  return col+(mix(deep,body,.6)+glow*.35*hot)*min(1.4,hot*1.5)*(.35+.8*(1.-depth));
}
`
const mote=falling+`
vec4 mote(float t){
  float u=ownOf(seat,t),id=trait.z,a=trait.x*6.2832,hitOnes=step(.5,fract(id*31.)),born=hitOnes>.5?HIT:trait.y*HIT,age=(u-born)/trait.w;
  if(age<=0.||age>=1.)return vec4(0.);
  vec3 from=fallAt(seat,born),go=vec3(cos(a),abs(sin(a*3.))*1.6,sin(a))*(hitOnes>.5?1.7*(.3+trait.y):.4);
  vec3 p=from+go*(1.-exp(-3.*age))+wander(age+id,id*23.)*.2*age*wild;
  p.y=max(.02,p.y-(hitOnes>.5?1.2:.3)*age*age);
  return vec4(p,(.012+.016*id)*(1.-age*age));
}
`
const speck=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  float c=pow(1.-r,1.8);
  return vec4(mix(mix(deep,body,fract(vTrait.z*7.)),glow,c*.8)*(.5+1.2*c),c);
}
`

export default function meteorShower(group,recipe){
  const {roll,layout,count,direction,rhythm,path,size,pattern}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe)
  // Even beats bent by the seed, so stones never march.
  const strikes=Array.from({length:count},(_,i)=>[...fields[layout](roll,i,count,direction),(i*.618+rhythm*.23*Math.sin(i*2.1+rhythm*9))%1,size*(i===0?.46:roll.range(.2,.36))])
  const uniforms={...paletteOf(recipe),...clock.uniforms,way:{value:direction},wild:{value:path*(recipe.turbulence??1)},pattern:{value:pattern},
    strikes:{value:Array.from({length:MOST},(_,i)=>new T.Vector4(...(strikes[i]??[0,0,0,0])))}}
  mark(group,{name:'Craters',radius:5,uniforms,detail,paint:field})
  const pieces=detail.pick(7,5,3),tongues=detail.pick(8,6,4)
  bodies(group,{name:'Stones',geometry:boulder(roll,{size:[2,2,2],detail:detail.pick(4,2,1),chips:12,rough:.045}),uniforms,detail,pose,paint,
    copies:copiesOf(count*(1+pieces),i=>i<count?[strikes[i],[1,0,roll.next(),0]]:[strikes[i%count],[roll.range(.05,.16),1,roll.next(),roll.range(0,6.28)]])})
  surface(group,{name:'Smoke',columns:detail.pick(6,4,2),rows:detail.pick(28,18,9),uniforms,detail,shape:lag,paint:lagPaint,transparent:true,order:3,
    copies:copiesOf(count*2,i=>[strikes[i%count],[roll.next(),roll.range(-.6,.6),roll.next(),roll.range(.9,1.5)]])})
  surface(group,{name:'Fire',columns:detail.pick(6,4,2),rows:detail.pick(16,10,6),uniforms,detail,shape:flame,paint:flamePaint,transparent:true,order:4,
    copies:copiesOf(count*tongues,i=>{const s=strikes[i%count];return [s,[Math.floor(i/count)/tongues*6.283+roll.range(-.4,.4),s[3]*roll.range(2.6,5.4),roll.next(),s[3]*roll.range(1,1.8)]]})})
  volume(group,{name:'Burning clouds',centre:[0,4.85,-1.5],radii:[4.6,1.05,1.6],uniforms,detail,density,tint,strength:6,steps:[13,9,6],order:2})
  motes(group,{name:'Sparks',detail,uniforms,mote,speck,stretch:2.4,copies:copiesOf(detail.copies(200,32),i=>[strikes[i%count],[roll.next(),roll.next(),roll.next(),roll.range(.1,.32)]])})
  // Every strike explodes: the sky lights up where a stone comes through, its
  // tail burns, the ground answers.
  const fract=x=>x-Math.floor(x),cycle=recipe.duration,hits=falls(strikes.map(([x,z,phase,r])=>({from:[x-direction*(2.6+1.6*fract(phase*7.3)),5.3,z-1.1-fract(phase*5.1)],to:[x,r*.4,z],at:fract(STRIKE-phase),span:STRIKE*cycle})))
  const a=gainOf(group,recipe,{size,path,direction,pattern},{spots:hits.spots,style:FIRE}),wide=strikes.map(s=>2+7*s[3])
  strikesOf(a,hits.hits(wide),{gather:.35,bells:[[1.2,1.9,.6]],span:.6,extra:hits.beads(a,{radius:1.5})})
  hits.tails(a,{per:3,wide:.5,length:[.2,.42]})
  a.sparks([...hits.bursts(380,1),...hits.sheds(a,160,.6)],{throwOf:[9,.8,8,.2],shedOf:[1.1,.1,1.4,.3],stretch:7})
  return a.with(clock.tick)
}
