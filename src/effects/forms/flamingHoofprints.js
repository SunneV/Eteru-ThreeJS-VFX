import {NormalBlending} from 'three'
import {bodies,burning,clockOf,copiesOf,detailOf,dice,emberSkin,FIRE,gainOf,joined,limb,mark,metalSkin,motes,paletteOf,reshaped,surface,tongues,turned} from '../../core/formKit/index.js'

// Only the hooves of the horse can be seen: iron shoes, charred horn and a
// mane of fire above them. They gallop round, and every shoe that comes down
// throws up soil and leaves a print that melts, burns and goes out.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(3,5),direction:roll.sign(),rhythm:roll.int(0,2),path:roll.range(.7,1.35),pattern:roll.range(0,40),size:roll.range(.95,1.12),debris:roll.int(60,110)}
}
const ride=`
uniform float order,way,size,strides,form;
uniform vec4 beats;
const float TURN=6.28318531;
float beatOf(float leg){return leg<.5?beats.x:leg<1.5?beats.y:leg<2.5?beats.z:beats.w;}
vec2 trackAt(float s){
  float a=TURN*s*way+order;
  // A ring, a long oval that leans, or a figure of eight.
  return (form<.5?vec2(cos(a)*2.45,sin(a)*1.5):form<1.5?spun(.3)*vec2(cos(a)*2.9,sin(a)*1.05):vec2(cos(a)*2.9,sin(2.*a)*1.15))*size;
}
// Where the leg stands in a stride: x, z and the heading.
vec3 printAt(float stride,float leg){
  float s=(stride+beatOf(leg)+(leg<1.5?-.12:.26))/strides,e=.004;
  vec2 p=trackAt(s),go=normalize(trackAt(s+e)-trackAt(s-e)+1e-6);
  float side=(mod(leg,2.)<.5?-1.:1.)*(leg<1.5?.24:.19)*size;
  p+=vec2(-go.y,go.x)*side;
  return vec3(p,atan(go.x,go.y)+.12*(cellular(vec3(stride,leg,order))-.5));
}
// Moves a leg: xyz its hoof, w the pitch. u is the share of the stride since
// it came down; it stands for the first quarter.
vec4 hoofAt(float leg,float t,out float head,out float u){
  float k=t*strides-beatOf(leg),stride=floor(k);u=k-stride;
  vec3 a=printAt(mod(stride,strides),leg),b=printAt(mod(stride+1.,strides),leg);
  float q=smoothstep(.24,1.,u),d=b.z-a.z;d-=TURN*floor(d/TURN+.5);
  head=a.z+d*q;
  float up=sin(3.1416*pow(clamp((u-.24)/.76,0.,1.),.8));
  // It folds back when it leaves and reaches forward before it lands.
  float pitch=-1.25*smoothstep(.2,.42,u)*(1.-smoothstep(.45,.8,u))+.35*smoothstep(.72,.9,u)*(1.-smoothstep(.93,1.,u));
  return vec4(mix(a.x,b.x,q),up*.62*size,mix(a.y,b.y,q),pitch);
}
`
// Hoof 0, shoe 1.
const pose='uniform float life;\n'+ride+`
void pose(inout vec3 p,inout vec3 n){
  float head,u;vec4 h=hoofAt(seat.x,life,head,u);
  p*=1.75*size;
  mat2 a=spun(h.w),b=spun(-head);
  p.yz=a*p.yz;n.yz=a*n.yz;p.xz=b*p.xz;n.xz=b*n.xz;
  p+=vec3(h.x,h.y+.02,h.z);
}
`
const paint='uniform float life;\n'+emberSkin+metalSkin+burning+ride+`
vec4 paint(Hit h){
  float head,u;hoofAt(h.seat.x,life,head,u);
  float n=strata(h.rest*vec3(9.,24.,9.)+h.seat.x*7.+order),struck=exp(-u*7.);
  if(h.part>.5){
    vec3 iron=metalSkin(h,h.rest*3.,order,vec3(.17,.16,.17),0.);
    return vec4(iron+burning(clamp(.45+.5*struck+.3*(n-.5),0.,.96),deep,body,glow)*(.45+.8*struck),1.);
  }
  // Horn: rings of growth, cracks that glow, fire at the coronet.
  float ring=.5+.5*sin(h.rest.y*120.+3.*n),up=smoothstep(.12,.3,h.rest.y+.05*(n-.5));
  vec3 col=mix(vec3(.02,.014,.012),vec3(.11,.075,.055),n)*(.25+keyed(h.normal))*(.65+.5*ring);
  col=mix(col,emberSkin(h,h.rest*1.4,h.seat.x*9.,.55+.45*struck),.45+.5*up);
  return vec4(col+burning(clamp(up*(.6+.5*n),0.,.95),deep,body,glow)*up*.9+mix(deep,body,.5)*struck*.25*smoothstep(.1,-.5,h.normal.y),1.);
}
`
// Prints. seat: stride, leg.
const print='uniform float life;\n'+ride+`
varying float age1;
float shoe(vec2 q){float r=abs(length(q*vec2(1.08,.95))-.30)-.075,open=smoothstep(-.12,-.24,q.y)*smoothstep(.16,.10,abs(q.x));return r+open*.3;}
vec3 surface(vec2 u){
  float t=fract(life-(seat.x+beatOf(seat.y))/strides);vec3 a=printAt(seat.x,seat.y);
  age1=t;
  vec2 q=(u*2.-1.)*.62;float d=shoe(q),in1=smoothstep(.0,.05,t);
  float lip=exp(-pow((d-.055)/.05,2.))*.05*in1*(.5+lattice(vec3(q*9.,seat.x*7.+seat.y)));
  vec2 w=spun(-a.z)*q*size*1.12;
  return vec3(a.x+w.x,.012+lip*smoothstep(.62,.5,length(q)),a.y+w.y);
}
`
const printPaint='uniform float life;\n'+burning+'uniform vec3 deep,body,glow;\n'+ride+`
varying float age1;
float shoe(vec2 q){float r=abs(length(q*vec2(1.08,.95))-.30)-.075,open=smoothstep(-.12,-.24,q.y)*smoothstep(.16,.10,abs(q.x));return r+open*.3;}
vec4 paint(Hit h){
  vec2 q=(h.uv*2.-1.)*.62;float id=h.seat.x*4.+h.seat.y,n=strata(vec3(q*7.,id+order)),t=age1,d=shoe(q)+.035*(n-.5),gone=smoothstep(.78,.98,t);
  vec2 c=plates(vec3(q*8.,id)+.3*n);
  float in1=smoothstep(.02,-.02,d),soot=smoothstep(.26,.0,d+.18*(n-.5)),cool=exp(-t*3.);
  float heat=clamp(in1*(1.15*cool+.35*smoothstep(.2,.02,c.y-c.x)*exp(-t*1.6)+.35*(n-.5))+soot*(1.-in1)*smoothstep(.12,.0,c.y-c.x)*cool*.8,0.,.97);
  vec3 col=mix(vec3(.016,.013,.012)*(.6+n)+vec3(.05,.042,.036)*max(0.,h.normal.x+.3)*(1.-in1),burning(heat,deep,body,glow),smoothstep(.05,.4,heat));
  float light=exp(-max(0.,d)*9.)*cool,a=max(soot*.9,light*.5)*(1.-gone)*smoothstep(.62,.48,length(q));
  if(a<.01)discard;
  return vec4(col+mix(deep,body,.5)*light*(1.-in1)*.5,a);
}
`
// Flames: the mane above each hoof (trait.w 0) and the prints that burn.
const root=ride+`
vec3 rootOf(vec4 seat,vec4 trait){
  float t=fract(life*trait.z+seat.z);
  if(trait.w<.5){
    float head,u;vec4 h=hoofAt(seat.x,life,head,u);float a=seat.w*TURN;
    vec3 p=vec3(cos(a)*.17,.4+.12*seat.y,sin(a)*.17-.05)*size;
    p.yz=spun(h.w)*p.yz;p.xz=spun(-head)*p.xz;
    return p+h.xyz;
  }
  float stride=mod(floor(seat.x/4.),strides),leg=mod(seat.x,4.),age=fract(life-(stride+beatOf(leg))/strides);
  if(age-t/trait.z<.0||age-t/trait.z>.34)return vec3(0.,-9.,0.);
  vec3 a=printAt(stride,leg);float g=-.9+seat.y*4.9;
  return vec3(a.x,.02,a.y)+vec3(spun(-a.z)*vec2(cos(g)*.29,sin(g)*.31),0.).xzy*size*1.12;
}
vec3 riseOf(vec4 seat,vec4 trait){
  if(trait.w>.5)return vec3(0.,1.,0.);
  // The mane streams behind the leg.
  float h1,u1;vec4 a=hoofAt(seat.x,life,h1,u1),b=hoofAt(seat.x,life-.012,h1,u1);
  vec3 v=b.xyz-a.xyz;
  return normalize(vec3(0.,1.,0.)+v*vec3(5.,2.5,5.));
}
`
const ground='uniform float life;\n'+ride+burning+`
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.3,order)),near=9.,light=0.;
  for(int i=0;i<24;i++)near=min(near,length(p-trackAt(float(i)/24.)));
  for(int l=0;l<4;l++){float h1,u;vec4 h=hoofAt(float(l),life,h1,u);vec2 d=p-h.xz;light+=exp(-dot(d,d)*1.5)*exp(-h.y*1.2)*.55+exp(-dot(d,d)*2.4)*exp(-u*8.)*.8;}
  float worn=smoothstep(.75,.2,near+.6*(n-.5));
  vec3 col=mix(vec3(.026,.02,.018),vec3(.06,.048,.04),n)*(.6+n)+mix(deep,body,.55)*min(1.8,light)*(.15+1.1*n*n)*.7;
  return vec4(col,clamp(worn*.65+min(1.,light)*.35,0.,.9)*smoothstep(4.6,3.8,r));
}
`
const mote=ride+`
uniform float wild;
vec4 mote(float t){
  float stride=mod(floor(seat.x/4.),strides),leg=mod(seat.x,4.),id=trait.z,age=fract(t-(stride+beatOf(leg))/strides)/trait.w;
  if(age>=1.)return vec4(0.);
  vec3 a=printAt(stride,leg);
  // Soil flies back from the hoof.
  vec2 back=spun(-a.z)*vec2((trait.x-.5)*1.5,-(.35+1.5*trait.y));
  vec3 p=vec3(a.x,.05,a.y)+vec3(back.x,0.,back.y)*(.45+.8*id)*(1.-exp(-2.2*age))+vec3(0.,(1.1+2.3*id)*age*(1.-age)*1.5,0.)+wander(age+id,id*31.)*.15*age*wild;
  return vec4(p,(seat.w<.45?.022+.03*fract(id*7.):.01+.016*fract(id*7.))*(1.-age*age));
}
`
const speck=burning+`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float r=length(f);
  if(r>1.)discard;
  if(vSeat.w<.45){
    float e=cellular(vSeat.xyz*7.+vTrait.xyz);
    if(r>.6+.4*e)discard;
    return vec4(vec3(.05,.036,.028)*(.4+.9*e)*(1.2-f.y*.6),.95);
  }
  float c=pow(1.-r,1.4);
  return vec4(burning(.45+.5*c,deep,body,glow)*(.7+.9*c),smoothstep(1.,.4,r));
}
`

export default function flamingHoofprints(group,recipe){
  const {roll,layout,count,direction,rhythm,path,pattern,size,debris}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe)
  // Gallop, trot (diagonal pairs) and canter: when each leg comes down.
  const beats=[[0,.13,.3,.43],[0,.5,.52,.03],[0,.3,.27,.6]][rhythm]
  const uniforms={...paletteOf(recipe),...clock.uniforms,order:{value:pattern},way:{value:direction},size:{value:size},strides:{value:count},form:{value:layout},beats:{value:beats},wild:{value:path*(recipe.turbulence??1)}}
  const round=detail.pick(20,13,8),few=detail.pick(8,6,4)
  // Horn is long in front and low at the heels.
  const horn=reshaped(turned([[.175,0],[.178,.02],[.15,.13],[.128,.2],[.135,.22],[.118,.25],[.1,.29],[.075,.33],[0,.34]],round),(x,y,z)=>[x,y+(z<0?.16*z*y*3.2:0),z*1.12+.12*(.3-y)+(z<-.1?.03:0)])
  const shoe=limb(Array.from({length:9},(_,i)=>{const a=-2.45+4.9*i/8;return [Math.sin(a)*.165,-.012,Math.cos(a)*.18+.036]}),{sides:few,rows:detail.pick(26,16,9),flat:1.5,radius:v=>.03*(1-.25*Math.abs(v-.5)*2)})
  mark(group,{name:'Trodden soil',radius:4.6,uniforms,detail,paint:ground})
  const prints=count*4
  surface(group,{name:'Prints',columns:detail.pick(18,12,6),rows:detail.pick(18,12,6),uniforms,detail,shape:print,paint:printPaint,transparent:true,order:1,side:2,copies:copiesOf(prints,i=>[[Math.floor(i/4),i%4,0,0],[0,0,0,0]])})
  bodies(group,{name:'Hooves',geometry:joined([horn,shoe]),uniforms,detail,pose,paint,side:2,copies:copiesOf(4,i=>[[i,0,0,0],[0,0,0,0]])})
  const mane=detail.pick(13,9,4),burn=detail.pick(9,6,3)
  tongues(group,{name:'Manes and burning prints',root,uniforms,detail,order:5,curl:.26,copies:copiesOf(mane*4+prints*burn,i=>i<mane*4?[[i%4,roll.next(),roll.next(),Math.floor(i/4)/mane+roll.range(0,.05)],[roll.range(.2,.4),roll.range(.5,1.25),roll.int(4,7),0]]:[[(i-mane*4)%prints,roll.next(),roll.next(),roll.next()],[roll.range(.13,.27),roll.range(.25,.7),roll.int(4,7),1]])})
  motes(group,{name:'Soil and sparks',detail,uniforms,mote,speck,stretch:1.5,blending:NormalBlending,copies:copiesOf(detail.copies(debris*4,55),i=>[[i%prints,0,0,roll.next()],[roll.next(),roll.next(),roll.next(),roll.range(.14,.3)]])})
  // Every step strikes: a flash under the shoe, a ring and a spray of sparks.
  const track=s=>{const a=Math.PI*2*s*direction+pattern,x=Math.cos(a),z=Math.sin(a);return layout===0?[x*2.45*size,z*1.5*size]:layout===1?[(Math.cos(.3)*x*2.9-Math.sin(.3)*z*1.05)*size,(Math.sin(.3)*x*2.9+Math.cos(.3)*z*1.05)*size]:[x*2.9*size,Math.sin(2*a)*1.15*size]}
  const steps=Array.from({length:prints},(_,i)=>{
    const leg=i%4,stride=Math.floor(i/4),s=(stride+beats[leg]+(leg<2?-.12:.26))/count,[x,z]=track(s),[u,w]=track(s+.004),l=Math.hypot(u-x,w-z)||1,side=(leg%2?1:-1)*(leg<2?.24:.19)*size
    return {p:[x-(w-z)/l*side,.05,z+(u-x)/l*side],at:((stride+beats[leg])/count)%1}
  }),spots=steps.map((_,i)=>i),at=steps.map(s=>s.at)
  const a=gainOf(group,recipe,{size,path,direction,pattern},{spots:steps.map(s=>s.p),style:FIRE})
  a.lights(steps.flatMap((s,i)=>[{kind:'flash',spot:i,at:s.at,span:.45,radius:1.9,power:1.2},{kind:'ring',spot:i,at:s.at,span:.6,radius:1.6},{kind:'glow',spot:i,at:s.at,span:1.3,radius:1.5,power:1.3}]))
  a.crown({spot:spots,at,span:.6,bells:[[1,1.3,1.2]]})
  a.sparks(steps.map((s,i)=>({mode:'burst',spot:i,at:s.at,count:340/prints,span:.9})),{throwOf:[6.5,.8,8,.2],stretch:7})
  return a.with(clock.tick)
}
