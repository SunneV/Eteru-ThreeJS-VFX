import {AdditiveBlending,NormalBlending} from 'three'
import {contacts} from '../../engine/events/index.js'
import {block,bodies,clockOf,copiesOf,detailOf,dice,falls,gainOf,hammer,mark,metalSkin,motes,paletteOf,SOFT,stoneSkin,strikes,surface,volume} from '../../core/formKit/index.js'

// The clouds are torn open, a war hammer is pushed through the slit, hangs
// for a heartbeat and falls. It ends as leaves of gold.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(9,16),pattern:roll.int(6,11),direction:roll.range(-1,1),size:roll.range(1.08,1.36),order:roll.range(0,30)}
}
const pose=`
uniform float life,hit,lean,size;
void pose(inout vec3 p,inout vec3 n){
  // Pushed through the slit in jerks, held for a moment, then let go.
  float out3=smoothstep(.05,hit*.72,life),jerk=.1*sin(out3*9.)*(1.-out3);
  float drop=pow(clamp((life-hit*.7)/(hit*.3),0.,1.),2.4),after=max(0.,life-hit);
  if(life<.05){p=vec3(0.);return;}
  float tremble=.02*sin(after*330.)*exp(-after*30.)*step(.0001,after);
  float turn=(1.-drop)*(.9*lean+.5*out3)+tremble;
  float tilt=lean*(.26*(1.-drop)*out3+.1*drop)+.05*sin(life*31.)*(1.-drop)*out3+tremble;
  mat2 a=spun(turn),b=spun(tilt);
  p*=size;
  p.xz=a*p.xz;n.xz=a*n.xz;p.xy=b*p.xy;n.xy=b*n.xy;
  p.y+=mix(4.6-.9*out3-jerk,.36*size,drop);
}
`
const paint=metalSkin+`
uniform float life,hit,carves,order;
uniform vec3 deep,body,glow;
// Rays and feathers cut into the sides of the head.
float carving(vec3 q){
  vec2 p=abs(q.z)>.35?q.xy:q.xz;
  float r=length(p*vec2(.9,1.15)),a=atan(p.y,p.x);
  float w=6.2832/carves,b=abs(mod(a,w)-w*.5);
  float rays=smoothstep(.05,.02,abs(b-w*.25)*r)*step(.12,r)*step(r,.36+.06*cos(a*carves));
  return max(rays,max(smoothstep(.016,.006,abs(r-.1)),smoothstep(.016,.006,abs(r-.4))));
}
vec4 paint(Hit h){
  if(h.pos.y<.0||h.pos.y>4.35)discard;
  float after=max(0.,life-hit),id=h.part;
  float carve=h.part<.5?carving(h.rest):0.;
  vec3 tone=h.part<.5?vec3(.62,.44,.2):h.part<1.5?vec3(.82,.6,.27):h.part<2.5?vec3(.3,.2,.12):vec3(.5,.3,.13);
  float wrap=h.part>2.5&&h.rest.y<2.46?abs(fract(h.rest.y*13.+atan(h.rest.z,h.rest.x)*.159)-.5):0.;
  vec3 col=metalSkin(h,h.rest,id*3.,tone*mix(1.,.45,smoothstep(.36,.5,wrap)),carve*.8);
  // Light stands in the carving: strong when it is born and when it strikes.
  float beat=.22+1.2*exp(-after*13.)*step(.0001,after)+.5*(1.-smoothstep(.1,hit,life));
  col+=mix(deep,body,.5)*carve*beat;
  col+=mix(deep,body,.4)*.6*smoothstep(.9,.0,4.3-h.pos.y)*(1.-smoothstep(hit*.7,hit,life));
  // It comes apart in plates, from the pommel down to the head.
  float gone=smoothstep(.17,.56,after)*1.5;
  if(gone>0.){
    vec2 c=plates(h.rest*vec3(5.,4.,5.)+order);
    float when=1.-h.rest.y/3.1+.42*(lattice(floor(h.rest*vec3(5.,4.,5.)+order))-.5)+.25*c.x;
    float left=when-gone+.12;
    if(left<0.)discard;
    float seam=smoothstep(.12,0.,c.y-c.x)*smoothstep(.45,.05,left);
    col+=mix(body,glow,.4)*(1.1*smoothstep(.09,0.,left)+.8*seam);
  }
  return vec4(col*mix(.3,1.,smoothstep(0.,.35,h.pos.y)),1.);
}
`

// Two lips of cloud with daylight behind them.
const density=`
uniform float life,hit,order;
float slit(vec3 p){
  float open=smoothstep(.0,.11,life)*(1.-smoothstep(hit+.02,hit+.24,life));
  float jag=.5*(lattice(vec3(p.x*2.6,order,life*1.5))-.5);
  return open*(.42+jag*.6)*(1.-pow(abs(p.x)/.82,2.2))-abs(p.z+.25*jag);
}
float density(vec3 p){
  float rim=1.-length(p*vec3(1.,1.05,1.));
  vec3 q=vec3(p.x*3.4,p.y*1.7+order,p.z*2.4)+vec3(life*.8,0.,life*.5);
  float n=strata(q+.8*lattice(q*.9)),puff=1.-abs(2.*lattice(q*1.9+n)-1.);
  float body0=rim*1.3+1.9*(n-.55)+.75*(puff-.5)-.3*max(0.,-p.y);
  float cut=smoothstep(.02,-.16,slit(p));
  return max(0.,body0)*cut*smoothstep(0.,.05,life)*(1.-smoothstep(hit+.16,hit+.42,life+.3*n-.15));
}
`
const tint=`
uniform vec3 deep,body,glow;
vec3 tint(vec3 p,float d,float depth){
  float s=slit(p),edge=smoothstep(-.34,.0,s);
  float top=.5+.5*p.y,shade=mix(.05,.3,top*top)*(1.-.45*depth);
  vec3 col=mix(vec3(.07,.065,.08),deep*.55,.35+.4*top)*shade*1.6;
  return col+mix(deep,body,.6)*edge*edge*.85*(1.-.5*depth);
}
`
// Light falls through the slit in uneven shafts.
const shaft=`
uniform float life,hit;
vec3 surface(vec2 u){
  float v=u.y,sway=.12*sin(life*7.+trait.x*9.);
  float wide=mix(trait.y,trait.y*1.9+.1,v);
  return vec3(seat.x*(1.+.45*v)+(u.x-.5)*wide+sway*v,mix(4.25,seat.w,v),seat.y+.9*v*trait.z);
}
`
const shaftPaint=`
uniform float life,hit;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float across=1.-abs(h.uv.x*2.-1.),id=h.trait.x*7.;
  float on=smoothstep(.03+.05*h.trait.x,.12+.05*h.trait.x,life)*(1.-smoothstep(hit-.04,hit+.12+.1*h.trait.x,life));
  float dust=strata(vec3(h.uv.x*3.+id,h.uv.y*5.-life*3.,id));
  float a=across*across*(1.-h.uv.y)*(1.-.4*h.uv.y)*on*(.35+dust);
  return vec4(mix(deep,body,.4)*.5,a*.55);
}
`
// Ground: plates tilt up, cracks fill with gold.
const slab=`
uniform float life,hit;
void pose(inout vec3 p,inout vec3 n){
  float t=life-hit-seat.w;
  if(t<=0.){p=vec3(0.);return;}
  float up=1.-exp(-t*46.)*cos(t*60.),sink=smoothstep(.34,.56,t);
  p*=trait.xyz;n=normalize(n/trait.xyz);
  p.y+=.2*trait.y;
  mat2 tip=spun(-trait.w*up*(1.-.6*sink)),face=spun(seat.z);
  p.xy=tip*p.xy;n.xy=tip*n.xy;p.xz=face*p.xz;n.xz=face*n.xz;
  p.xz+=seat.xy;p.y-=.12+.5*sink;
}
`
const slabPaint=stoneSkin+`
uniform float life,hit;
uniform vec3 deep,body;
vec4 paint(Hit h){
  if(h.pos.y<0.)discard;
  vec3 col=stoneSkin(h,h.rest*h.trait.xyz*1.6,h.seat.z,vec3(.13,.115,.1));
  float hot=exp(-(life-hit)*7.);
  return vec4(col+mix(deep,body,.3)*(.9*max(0.,.25-h.normal.y)*smoothstep(.5,0.,h.pos.y)+.1)*hot,1.);
}
`
const ground=`
uniform float life,hit,carves,order;
uniform vec3 deep,body,glow;
vec4 mark(vec2 p,float r,float a){
  float t=life-hit;
  if(t<0.||r>4.2)discard;
  float run=4.*(1.-exp(-t*24.)),leave=smoothstep(.3,.56,t);
  float w=6.2832/carves,crook=.5*(strata(vec3(p*1.5,order))-.5);
  float arm=floor((a+crook+3.1416)/w),b=abs(mod(a+crook+3.1416,w)-w*.5)*r;
  float reach=run*(.42+.58*cellular(vec3(arm,order,1.)));
  vec2 c=plates(vec3(p*1.9,order));
  float line=smoothstep(.13*(1.-r/reach)+.02,0.,b)*step(r,reach);
  float web=smoothstep(.11,0.,c.y-c.x)*smoothstep(reach*.75,reach*.2,r);
  float crack=max(line,web*.85),pit=smoothstep(1.05,.5,r+.3*crook);
  float heat=exp(-t*3.6)*(1.-r/4.6);
  // A lumpy wave of light and dust runs out once.
  float front=run*1.05,wave=smoothstep(.5,0.,abs(r-front+.5*crook))*exp(-t*13.)*smoothstep(.35,.7,lattice(vec3(p*3.,order+t*4.)));
  vec3 col=vec3(.012,.01,.008)+mix(deep,mix(body,glow,.3),heat)*(crack*heat*1.25+.55*wave+.2*pit*heat);
  return vec4(col,clamp(max(crack*.92,pit*.7)+.7*wave,0.,1.)*(1.-leave));
}
`
// Sparks and grit at the blow, then leaves of gold that curl upward.
const mote=`
uniform float hit;
vec4 mote(float t){
  float age=(t-hit-seat.w)/trait.w,id=trait.z,a=trait.x*6.2832;
  if(age<=0.||age>=1.)return vec4(0.);
  if(seat.z>.5){
    vec3 p=vec3(seat.x,0.,0.)+vec3(cos(a),0.,sin(a))*(.12+.5*age*trait.y)+wander(age*.7+id,id*27.)*vec3(.55,.2,.45)*age;
    p.y+=seat.y+1.5*age*age*(.5+trait.y)+.2*age;
    return vec4(p,mix(.028,.07,fract(id*13.))*sin(3.1416*pow(age,.6)));
  }
  vec3 p=vec3(cos(a),0.,sin(a)*.8)*(.4+(.6+2.6*trait.y)*(1.-exp(-3.*age)));
  p.y=.05+(1.+2.6*id)*age-(1.2+2.8*id)*age*age;
  return vec4(p,p.y<0.?0.:mix(.01,.034,fract(id*13.))*(1.-age*age));
}
`
const speck=`
uniform float life;
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){
  float leaf=step(.5,vSeat.z);
  // A leaf is a torn flake that turns its bright and its dark side.
  float turn=cos(life*40.*(.4+vTrait.y)+vTrait.z*40.);
  vec2 q=vec2(f.x/max(.18,abs(turn)),f.y);
  float torn=length(q)+.45*(lattice(vec3(q*2.4,vTrait.z*30.))-.5);
  float a=mix(smoothstep(1.,.75,length(f)),smoothstep(.8,.66,torn),leaf);
  vec3 gold=mix(deep*.22,mix(deep,body,.45)*1.05,smoothstep(-.3,1.,turn));
  vec3 grit=fract(vTrait.z*7.)<.5?vec3(.05,.043,.036)*(1.2+f.y):mix(body,glow,.4)*1.1;
  return vec4(mix(grit,gold,leaf),a);
}
`

export default function divineHammer(group,recipe){
  const {roll,layout,count,pattern,direction,size,order}=plan(recipe.seed),detail=detailOf(recipe),clock=clockOf(recipe)
  const hit=contacts(recipe)[0]?.at??.41
  const uniforms={...paletteOf(recipe),...clock.uniforms,hit:{value:hit},lean:{value:direction},size:{value:size},carves:{value:pattern},order:{value:order}}
  bodies(group,{name:'War hammer',geometry:hammer(layout,detail.pick(20,11,5)),uniforms,detail,pose,paint})
  volume(group,{name:'Torn cloud',centre:[0,4.45,-.1],radii:[2.9,.8,1.35],uniforms,detail,density,tint,strength:7,steps:[26,16,10]})
  surface(group,{name:'Shafts of light',columns:4,rows:detail.pick(10,6,4),uniforms,detail,shape:shaft,paint:shaftPaint,transparent:true,blending:AdditiveBlending,order:2,
    copies:copiesOf(detail.pick(8,6,4),()=>[[roll.range(-1.7,1.7),roll.range(-.4,.3),0,roll.range(.2,2.4)],[roll.next(),roll.range(.12,.7),roll.range(-1,1),0]])})
  bodies(group,{name:'Ground plates',geometry:block({bevel:detail.pick(.12,.12,0),taper:.86}),uniforms,detail,pose:slab,paint:slabPaint,copies:copiesOf(count,i=>{
    const a=(i+roll.range(-.35,.35))/count*6.283,r=roll.range(1.1,2.1)
    return [[Math.cos(a)*r,Math.sin(a)*r*.8,-a+roll.range(-.3,.3),roll.range(0,.03)*r],[roll.range(.55,1.25),roll.range(.18,.36),roll.range(.5,1.1),roll.range(.5,1.2)]]
  })})
  mark(group,{name:'Golden cracks',radius:4.3,uniforms,detail,paint:ground})
  motes(group,{name:'Grit and gold leaf',detail,uniforms,mote,speck,stretch:.5,blending:NormalBlending,copies:copiesOf(detail.copies(230,34),i=>{
    const leaf=i%5>1,y=roll.range(.2,3)*size
    return [[leaf?roll.range(-.12,.12)*(y<1?6:1):0,y,leaf?1:0,leaf?.15+.3*(1-y/3.2)+roll.range(0,.08):0],[roll.next(),roll.next(),roll.next(),leaf?roll.range(.16,.3):roll.range(.09,.22)]]
  })})
  // Sparks pour out of the sky around it, rings of light turn about the head
  // while it falls, and the blow opens the ground in gold.
  const cycle=recipe.duration,span=Math.min(.42,hit*cycle),fall=falls([{from:[0,4.2,0],to:[0,.5,0],at:hit,span}],{more:[[0,.04,0],[0,4.3,-.1]],ease:[.3,.7]}),a=gainOf(group,recipe,{size,direction:Math.sign(direction)||1,pattern:order},{spots:fall.spots,style:SOFT})
  strikes(a,[{at:hit,ground:2,radius:7,power:.85},{at:hit+.16/cycle,ground:2,radius:8.4,power:.6}],{gather:0,bells:[[1.52,4.6,.3],[1.05,4.2,1.3],[.4,3.4,2.4]],span:.95,shell:.62,extra:[{kind:'gather',spot:3,at:hit-span/cycle,span:.8,radius:4.4,power:1.3},...fall.beads(a,{radius:2.2,power:.8})]})
  a.ribbons({name:'Rings about the head',count:14,wide:.26,rows:[44,26,14],extra:{hit:{value:hit}},way:`
uniform float hit;
vec3 wayOf(float v){float s=min(life,hit),a=trait.x*6.2832+turn*(s*cycle*7.-v*2.6),r=(1.25+.7*trait.y)*(1.+2.6*smoothstep(0.,.35,past(life,hit)*step(hit,life)))*size;vec3 p=spot(1.,s);return p+vec3(cos(a)*r,(trait.z-.5)*1.1+.18*sin(a*2.),sin(a)*r);}
float powerOf(vec4 seat,vec4 trait,float v){float b=(hit-life)*cycle;return smoothstep(.02,.12,life)*(b>0.?1.:exp(b*4.5))*smoothstep(0.,.06,v)*(1.-v);}
`,fill:(i,m)=>[[1,0,0,i+1],[(i+a.roll.next()*.6)/m,a.roll.next(),a.roll.next(),0]]})
  // Rain of sparks from the torn cloud, all through the fall.
  a.ribbons({name:'Rain of sparks',count:90,wide:.075,rows:[6,5,4],way:`
vec3 wayOf(float v){float u=fract(life*cycle*(.8+.5*trait.w)+trait.y),r=.5+2.6*sqrt(trait.z),a=trait.x*6.2832+turn*u*1.3;return vec3(cos(a)*r,4.5*(1.-u*u)+.42*v,sin(a)*r*.7);}
float powerOf(vec4 seat,vec4 trait,float v){float u=fract(life*cycle*(.8+.5*trait.w)+trait.y);return 1.5*smoothstep(0.,.08,u)*smoothstep(.0,.08,life)*smoothstep(.9,.6,life);}
`,fill:i=>[[0,0,0,i+1],[a.roll.next(),a.roll.next(),a.roll.next(),a.roll.next()]]})
  a.sparks([...fall.sheds(a,130,1),{mode:'burst',spot:0,at:hit,count:360,span:1.7},{mode:'rise',spot:2,at:hit,count:110,span:2.2}],{throwOf:[13,.85,7,.22],shedOf:[2.6,.1,1.4,.4],airOf:[3.4,3,1,.6],stretch:8,grain:[.014,.05]})
  return a.with(clock.tick)
}
