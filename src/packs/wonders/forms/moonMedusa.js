import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A jellyfish the size of a man swims up through the air. Each beat of its bell
// pushes it a length further, arms and threads follow the way it took. The
// fourth beat is a blow: light runs down every thread and out as a wave.
const BEATS=[.9,2.55,4.2,5.85,7.7],BLOW=5.85
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(26,40),lobes:roll.int(3,6),young:roll.int(3,6)}))

// seat of every part: which animal, its number in the ring, size, own number.
const swim=gl`
uniform vec4 kin[7];
uniform float lobes,frill;
// One beat: a quick squeeze, a slow opening. 1 is squeezed.
float squeeze(float t){float a=0.;${BEATS.map((b,i)=>gl`{float s=(t-${b})/.95;if(s>0.&&s<1.6)a=max(a,${i===3?1.25:1}*smoothstep(0.,.24,s)*(1.-smoothstep(.24,1.45,s)));}`).join('')}return a;}
// The way gained by the beats so far: each one glides out.
float gained(float t){float y=0.;${BEATS.map((b,i)=>gl`y+=${i===3?1.05:.62}*(1.-exp(-1.5*max(0.,t-${b}-.05)));`).join('')}return y;}
vec3 place(float who,float t){
  vec4 k=kin[int(who+.5)];
  float late=k.x*.23,l=t-late;
  if(who<.5){
    vec3 p=vec3(.55*sin(t*.42*way+pattern)*turn,1.05+gained(t)*.72,.25*cos(t*.37+pattern));
    return p*vec3(size,1.,size);
  }
  // The young ones keep to the side of the old one and hurry after it.
  float a=k.y+turn*t*.30,r=k.z;
  return vec3(.55*sin((t-.8)*.42*way+pattern)*turn+cos(a)*r,.55+gained(l)*.80+k.w,sin(a)*r*.75);
}
float scaleOf(float who){return who<.5?1.:.20+.10*fract(kin[int(who+.5)].x*3.7);}
float beatOf(float who,float t){return who<.5?squeeze(t):squeeze(mod(t*1.35+kin[int(who+.5)].x,1.65)+.9);}
// Lean of the axis into the way it swims.
vec3 lean(float who,float t){vec3 v=place(who,t+.15)-place(who,t-.15);return normalize(vec3(v.x*.9,.55+max(0.,v.y),v.z*.9)+vec3(.10*sin(t*.9+who),0.,.08*cos(t*.7+who)));}
float shown(float t){return smoothstep(.0,1.3,t);}
float gone(float t){return smoothstep(8.0,10.0,t);}
// Light that the blow sends down: 1 at the front of the wave, d metres below.
float wave(float t,float d){float s=t-${BLOW}-.16;return s<0.?0.:exp(-pow((d-s*4.2)/(.28+.25*s),2.))*exp(-.55*s);}
`
const bell=swim+gl`
vec3 surface(vec2 u){
  float t=now(),who=seat.x,k=scaleOf(who)*size*seat.z,sq=beatOf(who,t),a=u.x*6.28318,v=u.y;
  vec3 c=place(who,t),up=lean(who,t),x,z;square(up,x,z);
  // From the crown down to the rim and a little way back in under it.
  float th=v*2.02,wide=1.38*(1.-.25*sq*smoothstep(.2,1.,v)),high=1.02*(1.+.22*sq);
  float r=sin(min(th,1.72))*wide,y=cos(th)*high;
  r-=smoothstep(1.72,2.02,th)*.22;
  float edge=smoothstep(.72,1.,v),lap=cos(a*frill)*edge;
  r*=1.+.045*lap+.02*sin(a*lobes+pattern)*v;y+=.05*lap*(1.-.5*sq)-.05*edge*sin(a*frill*2.+t*5.)*.4;
  r*=1.+.03*sin(a*2.+t*1.3);
  return c+(x*cos(a)*r+z*sin(a)*r+up*(y+.12*sq*edge))*k;
}
`
const membrane=TONES+swim+gl`
vec4 paint(Hit h){
  float t=now(),who=h.seat.x,a=h.uv.x*6.28318,v=h.uv.y,sq=beatOf(who,t),inner=1.-h.seat.z;
  float face=abs(dot(h.normal,h.view)),rim=pow(1.-face,2.2),skin=strata(vec3(cos(a)*2.,sin(a)*2.,v*2.4)*1.6+pattern+who*3.);
  // Canals run from the crown to the rim and fork on the way.
  float n=frill*.5,bend=.55*(lattice(vec3(v*4.,a*2.,who+pattern))-.5);
  float one=abs(sin(a*n*.5+bend)),two=abs(sin(a*n+bend*1.6+.6)),canal=smoothstep(.13,.0,one)*smoothstep(.12,.3,v)+.7*smoothstep(.17,.0,two)*smoothstep(.45,.75,v);
  // Horseshoes of light near the crown.
  float sector=6.28318/lobes,b=mod(a+pattern,sector)-sector*.5;
  vec2 q=vec2(b*v*lobes*.42,(v-.33)*2.6);
  float shoe=abs(length(q)-.36),open1=smoothstep(-.32,-.12,q.y+.10),moon=smoothstep(.17,.03,shoe)*open1;
  float halo1=exp(-7.*max(0.,shoe-.05))*open1;
  float frilled=smoothstep(.80,.96,v),charge=smoothstep(${BLOW-1.2},${BLOW},t)*(1.-smoothstep(${BLOW+.2},${BLOW+1.4},t));
  float hit=wave(t,v*1.5);
  vec3 col=mix(deep*.30,mix(deep,body,.7)*.40,.45*skin+.45*v)+mix(deep,body,.25+.6*v)*.62*rim;
  col+=mix(deep,glow,.72)*(moon*(.62+1.3*charge)+.22*halo1)+mix(body,glow,.25)*canal*(.16+.85*charge+.75*sq);
  col+=mix(deep,glow,.62)*frilled*(.26+.26*sin(a*frill)+.8*sq);
  // The blow runs through what the bell is made of, so its drawing stays seen.
  col+=glow*hit*(.22+.75*canal+1.15*moon+.45*rim+.35*frilled);
  // Beads of light round the rim run after each other.
  float bead=pow(.5+.5*cos(a*frill),18.)*smoothstep(.70,.76,v)*smoothstep(.84,.78,v);
  col+=glow*bead*(.8+1.5*sin(a*3.-t*4.)*step(0.,sin(a*3.-t*4.)));
  float alpha=.12+.20*skin*(1.-inner)+.58*rim+.70*moon+.20*halo1+.30*canal+.34*frilled+bead+hit*(.16+.3*canal);
  float left=smoothstep(0.,.35,1.05-gone(t)*1.35+.35*(skin-.5)-.2*v)*smoothstep(0.,.6,shown(t)*1.6-v*.6);
  alpha*=left*(1.-.45*inner);
  if(alpha<.01)discard;
  return vec4(col*(.8+.2*force),min(1.,alpha));
}
`
// What hangs below stands where the bell was when it passed there.
const hang=swim+gl`
vec3 trail(float who,float a,float r,float d,float t,float k,float id){
  float lag=d*.30/max(.35,k),l=t-lag;
  vec3 c=place(who,l),up=lean(who,l),x,z;square(up,x,z);
  float sq=beatOf(who,l),near=1.-exp(-d*1.6/k);
  float out1=r*(1.-.25*sq)*(1.-.42*near)+.10*near*sin(d*2.2/k-t*1.9+id*20.);
  vec3 p=c+(x*cos(a+.22*d/k*turn)*out1+z*sin(a+.22*d/k*turn)*out1)*k;
  // The part below the path of the crown: hang on the way first, then drop.
  p-=up*d*.62;
  p+=wander(t*.13*way-d*.22/k,id*9.)*wild*.20*near*d;
  // The blow throws them out like a skirt.
  float s=t-${BLOW}-.10-d*.10;if(s>0.)p+=(x*cos(a)+z*sin(a))*k*near*1.05*(exp(-1.5*s)-exp(-7.*s))*1.5;
  p.y=max(p.y,.04+.03*id);
  return p;
}
`
const arm=hang+gl`
vec3 surface(vec2 u){
  float t=now(),who=seat.x,k=scaleOf(who)*size,v=u.y,x=u.x*2.-1.,d=v*trait.y*k*shown(t);
  vec3 p=trail(who,trait.x,.20,d,t,k,trait.w),go=trail(who,trait.x,.20,d+.05*k,t,k,trait.w)-p;
  float a=trait.x+2.2*v*turn+.5*sin(t*.8+trait.w*9.);
  vec3 side=normalize(cross(go,vec3(cos(a),.2,sin(a)))+1e-5),face=normalize(cross(go,side)+1e-5);
  // Lace: the hem is far longer than the middle, so it stands up in folds.
  float wide=(.46*(1.-.70*v)+.05)*k*(.8+.4*trait.z),hem=abs(x);
  float ruff=sin(v*34.+trait.w*17.+sign(x)*1.3-t*2.6)*.62+sin(v*71.+trait.w*7.+x*2.-t*3.4)*.38;
  return p+side*x*wide+face*ruff*wide*.62*hem*hem*smoothstep(0.,.08,v);
}
`
const lace=TONES+swim+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,x=h.uv.x*2.-1.,hem=abs(x),id=h.trait.w,who=h.seat.x;
  float n=strata(vec3(x*2.5,v*14.,id*9.)),hole=lattice(vec3(x*7.,v*44.,id*5.)),face=abs(dot(h.normal,h.view)),fold=pow(1.-face,1.5);
  float hit=wave(t,.8+v*h.trait.y),vein=exp(-x*x*30.);
  vec3 col=mix(deep*.45,mix(deep,glow,.50),hem*hem*.8+.3*fold)*(.40+.7*n);
  col+=mix(deep,glow,.72)*(.62*smoothstep(.90,.99,hem)+.25*vein+.30*fold)+glow*hit*2.;
  float a=(.26+.42*fold+.30*vein+.55*smoothstep(.86,.98,hem))*mix(1.,smoothstep(.22,.46,hole),smoothstep(.45,.8,hem))*(1.-.75*v*v)*smoothstep(1.,.985,hem);
  a=(a+.5*hit)*smoothstep(0.,.3,1.-gone(t)*1.25+.3*(n-.5));
  if(a<.01)discard;
  return vec4(col,min(1.,a));
}
`
const thread=hang+gl`
vec3 surface(vec2 u){
  float t=now(),who=seat.x,k=scaleOf(who)*size,v=u.y,d=v*trait.y*k*shown(t);
  vec3 p=trail(who,trait.x,1.30,d,t,k,trait.w),go=trail(who,trait.x,1.30,d+.05*k,t,k,trait.w)-p,toEye=eyePoint()-p;
  vec3 side=normalize(cross(go,toEye)+1e-5);
  float hit=wave(t,.6+v*trait.y);
  return p+side*(u.x-.5)*max((.045*(1.-.6*v)+.05*hit)*k,.0028*length(toEye));
}
`
const nerve=TONES+swim+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,x=abs(h.uv.x*2.-1.),id=h.trait.w,d=v*h.trait.y;
  float line=pow(1.-x,1.6),beads=pow(.5+.5*cos(d*30.+id*6.),6.),run=exp(-pow((fract(d*.16-t*.24+id)-.5)*9.,2.));
  float hit=wave(t,.6+d),p=(.24+.34*beads+1.1*run)*(1.-.7*v)+2.8*hit;
  p*=line*(1.-gone(t))*smoothstep(0.,.03,v);
  if(p<.006)discard;
  return vec4(mix(mix(deep,body,.2+.6*beads),glow,clamp(run*.6+hit,0.,1.))*(.6+.8*run+hit*1.6),min(1.,p));
}
`
// Small life in the air: it drifts, and lights up when the wave goes by.
const plankton=swim+gl`
vec4 mote(float l){
  float t=l*cycle;
  if(seat.w>.5){
    // At the end the animal falls apart into light that keeps on rising.
    // From the crown down, the way the skin goes; a third come off the arms.
    float s=t-8.05-(1.-seat.y)*.62-trait.x*.35,b=s/trait.w;if(b<0.||b>1.)return vec4(0.);
    vec3 c=place(0.,t-s*.6),d=normalize(vec3(cos(seat.x),max(seat.y,-.05),sin(seat.x)));
    vec3 p=c+(seat.y<0.?vec3(d.x*.5,seat.y*3.2,d.z*.5):d*vec3(1.35,1.,1.35))*size+wander(s*.3*way,trait.y*30.)*.42*s+vec3(0.,.42*s+.22*s*s,0.);
    return vec4(p,(.011+.034*pow(trait.z,4.))*smoothstep(0.,.12,b)*(1.-b*b));
  }
  vec3 p=seat.xyz+wander(t*.07*way+trait.x,trait.y*30.)*.55;
  float s=t-${BLOW}-.15,r=length(p-place(0.,${BLOW})),w1=s>0.?exp(-pow((r-s*5.4)/.55,2.))*exp(-.6*s):0.;
  if(s>0.)p+=normalize(p-place(0.,${BLOW}))*.55*smoothstep(0.,1.,s-r/5.4)*exp(-.4*r);
  return vec4(p,(.006+.011*pow(trait.z,3.))*(1.+2.6*w1)*smoothstep(.3,1.8,t)*(1.-gone(t)));
}
`
const spark=TONES+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float core=pow(1.-r,2.4),ring=smoothstep(.5,.8,r)*smoothstep(1.,.85,r)*.35;
  return vec4(mix(body,glow,core)*(.8+2.*core),min(1.,core+ring));
}
`
const pool=swim+TONES+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),n=strata(vec3(p*.9,t*.16+pattern)),s=t-${BLOW}-.35,below=length(p-place(0.,t).xz);
  float light=.30*exp(-below*below*.20)*(.4+n)*shown(t)*(1.-gone(t));
  float ring=0.;
  for(int i=0;i<3;i++){float q=s-float(i)*.22;if(q>0.)ring+=exp(-pow((r-q*4.6-.3*(n-.5))/(.13+.14*q),2.))*exp(-1.25*q)*(1.-float(i)*.25);}
  return vec4(mix(mix(deep,body,.5),glow,min(1.,ring*.7))*(.8+1.6*ring),min(1.,light+ring*.9));
}
`
// 5. A jellyfish made of moonlight.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll,layout}=own
  // Bell frills: fine lace, broad lobes, or something between.
  const kin={value:Array.from({length:7},(_,i)=>i&&i<=own.young?[1+i*.77,i/own.young*6.283+roll.range(-.3,.3),roll.range(1.9,3.1),roll.range(-.5,1.5)]:[0,0,0,0])}
  const w=wonder(group,recipe,own,{spots:[[0,3.4,0],[0,.04,0]],uniforms:{kin:{value:kin.value.flat()},lobes:{value:own.lobes},frill:{value:[24,12,18][layout]}}}),{H,M,G,s,detail,uniforms,crowd,thin}=w,base={uniforms,detail}
  const many=detail.level>1?Math.min(3,own.young):own.young,who=i=>i+1
  const arms=[...Array.from({length:own.lobes+1},(_,i,)=>[[0,i,1,0],[i/(own.lobes+1)*6.283,roll.range(2.9,4.3),roll.next(),roll.next()]]),...Array.from({length:many*2},(_,i)=>[[who(i>>1),i,1,0],[i*3.14,roll.range(1.8,2.6),roll.next(),roll.next()]])]
  const lines=[...thin(Array.from({length:own.count},(_,i,)=>[[0,i,1,0],[(i+roll.range(0,.6))/own.count*6.283,roll.range(2.8,5.4)*[1,.8,1.2][layout],roll.next(),roll.next()]])),
    ...Array.from({length:many*detail.pick(7,5,3)},(_,i)=>[[who(i%many),i,1,0],[roll.range(0,6.283),roll.range(1.8,3.6),roll.next(),roll.next()]])]
  const list=rows=>copiesOf(rows.length,i=>rows[i]),bells=[...Array.from({length:many},(_,i)=>[[who(i),0,1,0],[0,0,0,i]]),[[0,0,.78,0],[0,0,0,0]],[[0,0,1,0],[0,0,0,0]]]
  mark(group,{name:'Light in the water',radius:7.2,...base,paint:G+pool,order:1})
  surface(group,{name:'Threads',columns:1,rows:detail.pick(72,42,22),...base,copies:list(lines),shape:H+thread,paint:H+nerve,transparent:true,blending:AdditiveBlending,order:3})
  surface(group,{name:'Lace arms',columns:detail.pick(10,6,4),rows:detail.pick(110,64,30),...base,copies:list(arms),shape:H+arm,paint:H+lace,transparent:true,order:4})
  surface(group,{name:'Bell',columns:detail.pick(112,64,30),rows:detail.pick(40,24,12),closed:true,...base,copies:list(bells),shape:H+bell,paint:H+membrane,transparent:true,order:5})
  motes(group,{name:'Plankton',...base,mote:M+plankton,speck:spark,stretch:1.2,copies:copiesOf(crowd(1500,110),i=>{const last=i%4
    return [last?[roll.range(0,6.283),roll.range(-.5,1),0,1]:[roll.range(-4.5,4.5),roll.range(.2,6.4),roll.range(-3,2.6),0],[roll.next(),roll.next(),roll.next(),roll.range(.8,1.7)]]})})
  w.lights([{kind:'glow',spot:0,at:s(BLOW+.05),span:.9,radius:3.2,power:.5}])
  return lamp(w,[{at:.2,rise:1.8,hold:3.6,fall:.4,power:8,place:t=>[0,1.4+t*.35,.8]},{at:BLOW+.08,rise:.06,hold:.1,fall:1.3,power:26,place:[0,3,.8]},{at:BLOW+.7,rise:.5,hold:1.6,fall:1.8,power:7,place:[0,3.6,.8]}])
}
