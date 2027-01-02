import {AdditiveBlending} from 'three'
import {copiesOf,mark,motes,surface} from '../../../core/formKit/index.js'
import {common,gl,lamp,TONES,wonder} from '../kit.js'

// A shell climbs, breaks and lets a willow of gold hang in the night. Every
// branch is one star that burns: its glow stays where it flew and sinks, so
// the older end droops and crumbles into glitter that crackles on the ground.
const LIFT=.45,BREAK=2.35,HIGH=7.7
// The break: a round ball, a wide umbrella, a crown with a hollow heart.
const shells=[{flat:1,heart:.32},{flat:.55,heart:.2},{flat:.8,heart:.62}]
export const plan=seed=>common(seed,roll=>({layout:roll.int(0,2),count:roll.int(130,190),after:roll.int(3,5)}))

const gold=TONES+gl`
// Gold cools from white over gold to a dark ember.
vec3 cooling(float heat){vec3 c=mix(deep*.35,body,smoothstep(.04,.5,heat));return mix(c,mix(glow,vec3(1.),.4),smoothstep(.55,1.2,heat))*(.25+1.5*heat);}
`
const fly=gl`
uniform vec4 breaks[7];
// breaks: place of a break and its moment. seat: which break, two angles,
// speed. trait: seconds it burns, own number, free, free.
vec3 aimOf(vec4 seat){float h=seat.z;return vec3(vec2(cos(seat.y),sin(seat.y))*sqrt(max(0.,1.-h*h)),h).xzy;}
// Where the star was s seconds after the break, thrown and braked by the air.
vec3 starAt(vec4 seat,vec4 trait,float s){
  vec4 b=breaks[int(seat.x+.5)];
  float q=(1.-exp(-2.3*s))/2.3;
  vec3 p=b.xyz+aimOf(seat)*vec3(1.,.8,1.)*seat.w*q*size*force;
  // Out first, then it hangs over and sinks: that is what makes a willow.
  p.y-=1.02*s*s/(1.+.24*s);
  p.x+=breezeOf*s*s*.10;
  return p;
}
`
const branch=fly+gl`
vec3 leftAt(vec4 seat,vec4 trait,float s,float old){
  // What a star leaves hangs in the air, sinks slowly and is blown about.
  vec3 p=starAt(seat,trait,s);
  p.y-=.10*old+.045*old*old;
  p=p+wander(s*.31*way+old*.12,trait.y*40.)*wild*(.012+.045*old)*vec3(1.,.5,1.);
  p.y=max(p.y,.03);
  return p;
}
vec3 surface(vec2 u){
  float t=now()-breaks[int(seat.x+.5)].w,burn=trait.x;
  if(t<0.||t>burn+2.4)return vec3(0.,-9.,0.);
  float head=min(t,burn),tail=max(0.,t-(2.5+1.3*trait.z)),s=mix(head,min(tail,head),u.y),old=t-s;
  vec3 p=leftAt(seat,trait,s,old),go=leftAt(seat,trait,s+.03,old)-p,toEye=eyePoint()-p;
  vec3 side=normalize(cross(go,toEye)+1e-5);
  float wide=(.060+.030*old)*(.7+.6*trait.w);
  return p+side*(u.x-.5)*max(wide,.0034*length(toEye));
}
`
const glitter=gold+fly+gl`
vec4 paint(Hit h){
  float t=now()-breaks[int(h.seat.x+.5)].w,burn=h.trait.x;
  float head=min(t,burn),tail=max(0.,t-(2.5+1.3*h.trait.z)),s=mix(head,min(tail,head),h.uv.y),old=t-s;
  float x=abs(h.uv.x*2.-1.),cool=exp(-.52*old)*(1.-smoothstep(burn*.75,burn+2.2,t+1.1*(h.trait.y-.5)));
  // The trail is no line but a chain of grains that go out one by one.
  float grain=lattice(vec3(s*74.,h.trait.y*60.,floor(t*18.)*.35+h.uv.x*2.)),fine=lattice(vec3(s*170.,h.trait.y*30.,t*7.));
  float keep=smoothstep(.86-.95*cool,1.10-.62*cool,grain+.22*fine);
  float line=pow(1.-x,2.),core=smoothstep(.55,.05,x);
  float heat=cool*(.34+.62*keep)+1.3*exp(-old*14.)*step(t,burn+.1);
  float a=(line*(.30+.75*keep)+core*keep*.4)*min(1.,cool*2.2);
  a+=exp(-old*22.)*line*step(t,burn+.1);
  if(a<.006)discard;
  return vec4(cooling(heat),min(1.,a));
}
`
// The shell on its way up, with a tail of sparks that winds.
const climb=gl`
float went(float t){float q=clamp((t-${LIFT})/${BREAK-LIFT},0.,1.);return 1.-pow(1.-q,1.9);}
vec3 shellAt(float t){float q=went(t);return vec3(.55*(1.-q)*turn+.16*sin(q*7.*way)*(1.-q),.1+${HIGH-.1}*q,-.35*q+.10*cos(q*8.)*(1.-q));}
`
const tail=climb+gl`
vec3 surface(vec2 u){
  float t=now(),lag=u.y*.62,s=max(${LIFT},min(t,${BREAK})-lag),old=t-s;
  vec3 p=shellAt(s)+wander(s*1.1,2.)*.06*old,go=shellAt(s+.02)-shellAt(s-.02),toEye=eyePoint()-p;
  p.y-=.4*old*old;
  vec3 side=normalize(cross(go,toEye)+1e-5);
  return p+side*(u.x-.5)*(.10+.34*u.y);
}
`
const rocket=gold+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,x=abs(h.uv.x*2.-1.),out1=smoothstep(${LIFT},${LIFT+.1},t)*(1.-smoothstep(${BREAK},${BREAK+.35},t));
  float n=strata(vec3(h.uv.x*3.,v*8.-t*9.,2.)),torn=smoothstep(1.,.2,x+.9*(n-.5)+.4*v);
  float a=torn*pow(1.-v,1.3)*out1,heat=(1.-v)*(1.-v)*smoothstep(.6,.0,x)*1.3+.35*n;
  if(a<.01)discard;
  return vec4(cooling(heat*torn),min(1.,a));
}
`
// Loose sparks: from the climbing shell, off the branches, on the ground.
const crumbs=climb+fly+gl`
vec4 mote(float l){
  float t=l*cycle,k=trait.w,b,s;
  if(k<.5){
    float at=mix(${LIFT},${BREAK},seat.y);s=t-at;b=s/(.5+.9*trait.x);if(b<0.||b>1.)return vec4(0.);
    vec3 p=shellAt(at)+wander(s*.6,trait.y*30.)*.28*s+vec3((trait.x-.5)*.5,0.,(trait.y-.5)*.5)*s;p.y-=1.5*s*s*.7;
    return vec4(max(p,vec3(-99.,.03,-99.)),(.010+.020*trait.z*trait.z)*(1.-b));
  }
  vec4 br=breaks[int(seat.x+.5)];
  if(k<1.5){
    // Crackle: a grain falls out of the branch, waits, and snaps.
    float left=trait.z*3.4+.3;s=t-br.w-left;b=s/(1.0+1.1*trait.x);if(b<0.||b>1.)return vec4(0.);
    vec3 p=starAt(seat,vec4(4.,trait.y,.5,.5),left)+wander(s*.4,trait.y*50.)*.25*s;p.y-=.55*s+.30*s*s;
    if(p.y<.03)p.y=.03;
    float snap=smoothstep(.78,.80,b)*smoothstep(.90,.82,b);
    return vec4(p,(.007+.007*trait.x)*(1.-b)*(.4+.6*step(.4,fract(t*13.+trait.y*17.)))+.050*snap*(.4+.6*trait.x));
  }
  // The stars of the break itself, white hot.
  s=t-br.w;b=s/trait.x;if(b<0.||b>1.)return vec4(0.);
  return vec4(starAt(seat,trait,s),.036*(1.-b*b));
}
`
const ember=TONES+gl`
vec4 speck(vec2 f,float speed){
  float r=length(f);if(r>1.)discard;
  float cross1=max(exp(-13.*abs(f.x))*(1.-abs(f.y)),exp(-13.*abs(f.y))*(1.-abs(f.x))),core=pow(1.-r,2.);
  return vec4(mix(body,glow,.35+.65*core)*(1.+2.4*core+cross1),min(1.,core+.8*cross1));
}
`
const field=gold+gl`
vec4 mark(vec2 p,float r,float a){
  float t=now(),s=t-${BREAK},n=strata(vec3(p*1.3,pattern)),up=t-${LIFT};
  float shine=s>0.?exp(-.62*s)*(1.-exp(-14.*s)):0.,wet=lattice(vec3(p*7.,t*.6));
  // Gravel glitters under the gold light.
  vec2 q=p*13.;vec3 c=cellular3(vec3(floor(q),3.));float stone1=smoothstep(.45,.1,length(fract(q)-.5+(c.xy-.5)*.5))*step(.62,c.z)*pow(.5+.5*sin(t*7.+c.x*40.),4.);
  float fire1=up>0.?exp(-3.2*up)*exp(-r*r*1.6)*1.4:0.,ring=up>0.?exp(-pow((r-up*4.)/(.12+.2*up),2.))*exp(-4.*up):0.;
  float light=shine*exp(-r*r*.045)*(.10+.12*n+.85*stone1)+fire1+ring*.6;
  return vec4(cooling(.35+.9*stone1*shine+fire1),min(1.,light));
}
`
// 6. The golden willow.
export default (group,recipe)=>{
  const own=plan(recipe.seed),{roll,direction}=own,{flat,heart}=shells[own.layout]
  // Smaller willows answer the great one, each at its own place and moment.
  const small=Array.from({length:own.after},(_,i)=>{const side=(i%2?-1:1)*direction;return [side*roll.range(3.4,5.6),roll.range(4.2,6.6),roll.range(-2.2,.4),BREAK+1.7+i*.48+roll.range(0,.2)]})
  const breaks=Array.from({length:7},(_,i)=>i?small[i-1]??[0,-20,0,99]:[0,HIGH,-.35,BREAK])
  const w=wonder(group,recipe,own,{spots:breaks.map(b=>b.slice(0,3)).concat([[.55*direction,.04,0]]),uniforms:{breaks:{value:breaks.flat()}}}),{H,M,G,s,detail,uniforms,crowd,thin}=w,base={uniforms,detail}
  // `wind` of the fall: the willow leans the way it was shot.
  const wind=gl`const float breezeOf=${direction*.55};\n`,stars=own.count,little=34
  const star=(which,i,n,speed,burn)=>{const h=(1-2*(i+.5)/n)*flat+(1-flat)*.25,a=i*2.39996+roll.range(-.12,.12),core=i%5===0
    return [[which,a,Math.max(-1,Math.min(1,h)),speed*(core?heart:roll.range(.86,1.06))],[burn*roll.range(.8,1.1),roll.next(),roll.next(),roll.next()]]}
  const rows=thin([...Array.from({length:stars},(_,i)=>star(0,i,stars,12.6,3.5)),...small.flatMap((_,k)=>Array.from({length:little},(_,i)=>star(k+1,i,little,6.2,2.1)))])
  mark(group,{name:'Gold light',radius:9,...base,paint:G+field,order:1})
  surface(group,{name:'Branches',columns:1,rows:detail.pick(84,46,24),...base,copies:copiesOf(rows.length,i=>rows[i]),shape:H+wind+branch,paint:H+wind+glitter,transparent:true,blending:AdditiveBlending,order:4})
  surface(group,{name:'Rising shell',columns:4,rows:detail.pick(40,24,12),...base,shape:H+tail,paint:H+rocket,transparent:true,blending:AdditiveBlending,order:4})
  const total=crowd(2400,160)
  motes(group,{name:'Crackle',...base,mote:M+wind+crumbs,speck:ember,stretch:2.6,copies:copiesOf(total,i=>{
    if(i%7===0)return [[0,roll.next(),0,0],[roll.next(),roll.next(),roll.next(),0]]
    const from=rows[i%rows.length]
    return [from[0],i%9===1?[from[1][0]*.55,roll.next(),roll.next(),2]:[roll.next(),roll.next(),roll.next(),1]]})})
  w.sparks([{mode:'burst',spot:7,at:s(LIFT),count:150,span:.9},{mode:'gather',spot:7,at:s(LIFT),count:40,span:.4}],{throwOf:[5.5,.55,4,.2],pullOf:[1.1,.3,.5,.2],grain:[.008,.024],stretch:6})
  w.puffs({name:'Powder smoke',spot:7,at:s(LIFT),span:2.2,count:14,push:[1.5,.5,.7],dark:true,dense:.34})
  w.lights([{kind:'flash',spot:7,at:s(LIFT),span:.35,radius:1.6,power:1},{kind:'flash',spot:0,at:s(BREAK),span:.6,radius:6.4,power:1.4},...small.map((b,i)=>({kind:'flash',spot:i+1,at:s(b[3]),span:.45,radius:2.4,power:.9}))])
  return lamp(w,[{at:LIFT,rise:.04,fall:.5,power:16,place:[.5*direction,.8,.4]},{at:LIFT+.3,rise:.3,hold:1.2,fall:.3,power:5,place:t=>[0,1+t*2,.6]},{at:BREAK,rise:.05,hold:.2,fall:4.6,power:46,place:[0,4.6,1.2]}])
}
