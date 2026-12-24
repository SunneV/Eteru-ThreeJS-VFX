import {AdditiveBlending,Vector3} from 'three'
import {wingCarry,wingFlight} from '../../shared/wings/index.js'
import {clockOf,copiesOf,detailOf,dice,mark,motes,paletteOf,surface,gainOf,SOFT,strikes,wingArm} from '../../core/formKit/index.js'

// Two wounds of light open at shoulder height. Wings grow from them, feather
// over feather. They hang on a body that falls and is thrown up again: they
// rise with the hand folded in, slam down, swing over and settle. Every stroke
// sends light through the quills and a gust over the ground.
export function plan(seed){
  const roll=dice(seed)
  return {roll,layout:roll.int(0,2),count:roll.int(8,12),size:roll.range(.92,1.16),shape:roll.next(),rhythm:roll.next(),path:roll.range(.6,1.3)}
}
// One wing: lift and spread of its arm, scale, how much it beats and lags
// (share of the loop).
const pairs=[
  ({shape})=>[[.5+.35*shape,1,1,1,0]],
  ({shape})=>[[1.15+.3*shape,.82,1.05,.8,0]],
  ({shape})=>[[1.05+.3*shape,.86,.86,.8,0],[.34,1.02,.8,1,.03],[-.42+.2*shape,.8,.72,.7,.06]]
]
// Most strokes in a loop. When they come and how hard is up to the seed, the
// heaviest lands in the middle, where the camera comes in.
const rhythms=[3,2,4]
// Every pair has a flight of its own on the same body: one that stands high
// has little way left to rise, the lowest must not dig into the ground.
function flightsOf({layout,rhythm,size,...form},{seed,duration:seconds=5,loop=true},fine){
  const beats=rhythms[Math.min(2,Math.floor(rhythm*3))]
  const list=pairs[layout](form).map(([lift,,,beat],k)=>wingFlight({name:'wing'+k,seed,seconds,loop:!!loop,beats,opens:.02*seconds,
    hits:[(loop?.5:.4)*seconds],leaves:loop?null:.72*seconds,size:5.2*size,lead:lift,trail:-1.6,fold:-1.45,swing:.7*beat,loose:.42,
    high:k||lift<1?lift+.62:1.52,...(k>1?{low:-1}:{})}))
  // `borne` moves a point of the resting wing, x outward, to where it is at the
  // second `t`. `airOn` is the air under it, `torn` a mote that left it.
  const each=line=>list.map((_,k)=>(k<list.length-1?`if(k<${k}.5)`:'')+line('wing'+k)).join('\n  ')
  const seat='float far=(3.3*spread+1.15)*reach;p.x*=side;vec3 hangs=vec3(.13*side,2.35,-.12);'
  const code=wingArm+list.map((_,k)=>wingCarry('wing'+k,fine)).join('')+`
uniform float cycle;
vec3 borne(vec3 p,float k,float spread,float side,float t){
  ${seat}
  ${each(name=>`return ${name}Carry(p,hangs,side,far,t);`)}
}
vec3 torn(vec3 p,float k,float spread,float side,float t,float age){
  ${seat}
  ${each(name=>`return ${name}Shed(p,hangs,side,far,t,age);`)}
}
float airOn(float k,float side,float s,float t){
  ${each(name=>`return ${name}Load(side,s,t);`)}
}
`
  return {code,strokes:list[0].plan.strokes,uniforms:Object.assign({},...list.map(f=>f.uniforms))}
}
// Rows of feathers: share of the arm they cover, length, width, how far they
// lie in front of the row below.
const rows=[
  {from:.03,to:.6,long:1.02,wide:.27,lift:.03,many:1},
  {from:.58,to:1,long:1.55,wide:.24,lift:0,many:1},
  {from:.02,to:.98,long:.62,wide:.2,lift:.07,many:1.7},
  {from:.02,to:.97,long:.36,wide:.16,lift:.105,many:1.9}
]
function plumage({roll,layout,count,size,...form},level){
  const out=[]
  pairs[layout](form).forEach(([lift,spread,scale,,lag],w)=>{
    for(const side of [-1,1])rows.forEach((row,r)=>{
      const n=Math.round(count*row.many*(level>1?.6:1))
      for(let i=0;i<n;i++){
        const s=row.from+(row.to-row.from)*(i+.5+roll.range(-.12,.12))/n
        const tip=r===1?1-.28*Math.max(0,(s-.8)/.2)**2:r===0?.72+.5*s:.8+.35*s
        out.push([[side,s,lift+w*10,spread+Math.round(lag*100)],[roll.next(),scale*size*row.long*tip*roll.range(.94,1.06),scale*size*row.wide*(level>1?1.5:1)*roll.range(.9,1.12),row.lift*scale]])
      }
    })
  })
  return out
}

const feather=code=>code+`
uniform float life,lively;
vec3 surface(vec2 u){
  float side=seat.x,s=seat.y,w=floor((seat.z+3.)/10.),lift=seat.z-w*10.,late=.01*floor(seat.w+.0001),spread=seat.w-floor(seat.w+.0001);
  if(spread<.3){spread+=1.;late-=.01;}
  float raise=trait.w,id=trait.x,v=u.y;
  vec3 root=armAt(s,lift,spread);
  float a=layAt(s,lift)+.05*wander(life+id,id*7.).x*lively;
  // The tip of a feather follows its quill a moment later, each in its own time.
  float t=(life-late)*cycle-v*(.012+.035*id),air=airOn(w,side,.25+.7*s,t);
  vec2 way=vec2(cos(a),sin(a)),across=vec2(-way.y,way.x);
  // Vane: narrow quill, full middle, round tip that curls away.
  float vane=pow(max(0.,sin(3.1416*pow(v*.93+.035,.72))),.55)*smoothstep(1.02,.86,v);
  float x=(u.x-.5)*trait.z*(.12+.88*vane)*(u.x<.5?.78:1.2);
  float curl=(.17+.55*air)*v*v*trait.y+.05*trait.y*sin(6.2832*(life*2.+id)-v*3.)*v*lively;
  vec3 p=root+vec3(way*v*trait.y+across*(x+.16*trait.y*v*v*.5),raise+.02*id);
  // The air bows it and shakes its end in a hard stroke, in whole turns of the loop.
  p.z+=curl*.55-.7*abs(x)*abs(x)/max(.05,trait.z)-w*.12;
  p.xy+=across*.03*air*v*v*sin(6.2832*floor(cycle*3.4)*life+id*41.);
  return borne(p,w,spread,side,t);
}
`
const vane=`
uniform float life;
uniform vec3 deep,body,glow;
uniform vec3 strokes[3];
// Light that a stroke drives from the shoulder out to the tips.
float flushAt(float s){
  float sum=0.;
  for(int i=0;i<3;i++){float u=fract(life-strokes[i].x)/strokes[i].y-.6-.75*s;sum+=strokes[i].z*smoothstep(-.12,0.,u)*exp(-4.5*max(0.,u))*step(u,4.);}
  return sum;
}
vec4 paint(Hit h){
  float v=h.uv.y,x=h.uv.x*2.-1.,id=h.trait.x*47.;
  float shaft=smoothstep(.055*(1.-v)+.02,0.,abs(x+.12));
  // Barbs run obliquely to the shaft and part in a few places.
  float barb=v*34.-abs(x+.12)*7.,strand=.5+.5*sin(barb*6.2832*.5);
  float split=lattice(vec3(floor(barb*.33),id,sign(x)))*smoothstep(.25,1.,abs(x));
  float edge=1.-abs(x);
  if(edge<.2*smoothstep(.72,.9,split)+.02)discard;
  if(v>.93&&edge<(v-.93)*7.)discard;
  float lit=keyed(h.normal),soft=.5+.5*h.normal.y;
  vec3 shade=mix(deep*.1,vec3(.05,.055,.095),.6),light=mix(body*.5,vec3(.5,.48,.44),.55);
  float fall=smoothstep(.05,.8,v),tone=clamp(.62*lit+.2*soft+.22*fall-.12,0.,1.);
  vec3 col=mix(shade,light,tone)*(.66+.34*strand)*mix(.82,1.1,cellular(vec3(id,2.,3.)));
  // The feather above lays its shadow on the upper half, the rim stays thin.
  col*=mix(.2,1.,fall)*mix(.62,1.,smoothstep(0.,.34,edge));
  // Light from the wound runs through the quills in slow waves.
  float wave=pow(.5+.5*sin(6.2832*(life*2.-h.seat.y*1.3-v*.35+h.trait.x*.1)),5.)*.6+1.5*flushAt(h.seat.y*.8+.3*v);
  col+=mix(deep,body,.6)*(.3+1.1*wave)*(shaft*.95+.2*smoothstep(.5,0.,v)+.2*strand*wave);
  col+=mix(body,glow,.5)*.3*pow(1.-edge,5.)*(.3+lit)+mix(deep,body,.5)*.35*fresnel(h.normal,h.view,2.5)*.5;
  col+=mix(deep,body,.5)*.9*exp(-h.seat.y*5.)*(1.-v);
  return vec4(col,1.);
}
`
// Shed feathers: they rock from side to side, turn and dissolve in light.
const loose=code=>code+`
uniform float life;
vec3 surface(vec2 u){
  float q=fract(life*trait.w+trait.x),id=trait.x*31.,v=u.y-.5;
  float grow=smoothstep(0.,.05,q)*(1.-smoothstep(.86,1.,q));
  // It leaves the wing where that was then, with some of its speed.
  vec3 from=torn(armAt(seat.y,seat.z,seat.w)+vec3(0.,-.5,.1),0.,seat.w,seat.x,life*cycle,q*cycle/trait.w);
  float rock=sin(q*13.+id);
  vec3 c=from+vec3(.5*rock*q+.35*sin(id)*q,-2.25*q-.1*abs(rock)*q,.35*cos(q*9.+id)*q+.8*q);
  float a=.95*cos(q*13.+id)+id,b=.5*rock+.35;
  vec2 way=vec2(cos(a),sin(a)*.55);
  float vane=pow(max(0.,sin(3.1416*pow(u.y*.93+.035,.72))),.6),x=(u.x-.5)*trait.z*(.1+.9*vane);
  return c+grow*vec3(way*v*trait.y+vec2(-way.y,way.x)*x,.25*v*b+.3*trait.y*v*v+x*b);
}
`
const looseVane=vane.replace('return vec4(col,1.);',`float q=fract(life*h.trait.w+h.trait.x),left=strata(h.pos*6.+id)-smoothstep(.6,1.,q)*1.05+.02;
  if(left<0.)discard;
  return vec4(col*1.05+body*.6*smoothstep(.09,0.,left)*step(.6,q),1.);`)
// The wounds: threads of light that fray along the shoulders.
const thread=code=>code+`
uniform float life,lively;
vec3 surface(vec2 u){
  float side=seat.x,v=u.y;
  vec3 a=armAt(v*seat.y,seat.z,seat.w),n=wander(life*2.+v*.7,trait.x*19.)*lively;
  a+=vec3(.0,.02,.13)+n*vec3(.1,.14,.08)*sin(3.1416*v)*(.4+trait.y);
  a.y+=(u.x-.5)*(.03+.1*sin(3.1416*min(1.,v*1.4+.12)))*trait.z;
  return borne(a,0.,seat.w,side,life*cycle-.03*v*trait.y);
}
`
const threadPaint=`
uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float x=1.-abs(h.uv.x*2.-1.),run=strata(vec3(h.uv.x*2.,h.uv.y*5.,h.trait.x*9.));
  float pulse=pow(.5+.5*sin(6.2832*(life*2.-h.uv.y*1.4+h.trait.x)),3.);
  float a=x*x*(1.-h.uv.y)*(.25+.75*pulse)*smoothstep(.25,.6,run);
  return vec4(mix(deep,mix(body,glow,.5),x*x)*.9,a*.9);
}
`
const halo=`
uniform float life;
uniform vec3 deep,body;
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*1.5,1.)+.4*vec3(cos(6.2832*life),sin(6.2832*life),0.)),soft=smoothstep(2.6,.2,r);
  // Light through feathers falls as ribbed patches.
  float rib=.5+.5*sin(a*22.+3.*n);
  return vec4(mix(deep,body,.4)*.3,soft*(.12+.4*smoothstep(.42,.75,n+.2*rib-.1))*.6);
}
`
const mote=code=>code+`
vec4 mote(float t){
  float q=fract(t*trait.w+trait.x),id=trait.x;
  vec3 p=torn(armAt(seat.y,seat.z,seat.w)+vec3(0.,-.25-1.3*trait.y,.25),0.,seat.w,seat.x,t*cycle,q*cycle/trait.w);
  p+=vec3(.3*sin(id*40.),0.,0.)+wander(q*.6+id,id*21.)*.45*(.3+q)+vec3(0.,.75*q,0.);
  return vec4(p,trait.z*smoothstep(0.,.2,q)*(1.-smoothstep(.5,1.,q)));
}
`
const speck=`
uniform vec3 deep,body,glow;
vec4 speck(vec2 f,float speed){float c=pow(max(0.,1.-length(f)),2.);return vec4(mix(deep,mix(body,glow,.4),c)*(.5+.8*c),c);}
`

export default function angelicWings(group,recipe){
  const form=plan(recipe.seed),{roll,layout,path}=form,detail=detailOf(recipe),clock=clockOf(recipe)
  const uniforms={...paletteOf(recipe),...clock.uniforms,lively:{value:path*(recipe.turbulence??1)},reach:{value:form.size}}
  const {code,strokes:beats,uniforms:masses}=flightsOf(form,recipe,detail.level<2),cycle=clock.uniforms.cycle.value
  Object.assign(uniforms,masses)
  uniforms.strokes={value:Array.from({length:3},(_,i)=>beats[i]?new Vector3((beats[i][0]-.72*beats[i][1])/cycle,beats[i][1]/cycle,beats[i][2]):new Vector3(0,1,0))}
  const quills=plumage(form,detail.level),[lift,spread]=pairs[layout](form)[0],arm=[lift,Math.min(.99,spread)]
  mark(group,{name:'Light on the ground',radius:2.8,uniforms,detail,paint:halo,blending:AdditiveBlending})
  surface(group,{name:'Feathers',columns:detail.pick(6,4,2),rows:detail.pick(14,8,5),copies:copiesOf(quills.length,i=>quills[i]),uniforms,detail,shape:feather(code),paint:vane})
  surface(group,{name:'Shed feathers',columns:detail.pick(4,4,2),rows:detail.pick(10,6,4),uniforms,detail,shape:loose(code),paint:looseVane,
    copies:copiesOf(detail.pick(9,7,4),i=>[[roll.sign(),roll.range(.2,.95),...arm],[(i+roll.next()*.8)/9,roll.range(.3,.62),roll.range(.12,.18),1]])})
  surface(group,{name:'Threads of light',columns:2,rows:detail.pick(30,18,10),uniforms,detail,shape:thread(code),paint:threadPaint,transparent:true,blending:AdditiveBlending,order:5,
    copies:copiesOf(detail.pick(14,10,6),i=>[[i%2?1:-1,roll.range(.3,.95),...arm],[roll.next(),roll.next(),roll.range(.7,1.6),0]])})
  motes(group,{name:'Down and dust',detail,uniforms,mote:mote(code),speck,blending:AdditiveBlending,copies:copiesOf(detail.copies(90,14),()=>
    [[roll.sign(),roll.next(),...arm],[roll.next(),roll.next(),roll.range(.009,.022),roll.int(1,2)]])})
  // What the stroke does to the air: a gust over the ground, dust of light.
  const at=beats.map(([land])=>land/cycle),a=gainOf(group,recipe,{size:form.size},{spots:[[0,2,0],[0,.05,0],[-2.4*form.size,2.6,.2],[2.4*form.size,2.6,.2]],style:SOFT})
  strikes(a,at.map((when,i)=>({at:when,radius:3.9*beats[i][2],power:.4})),{gather:0,bells:[[1.52,3.6,.12]],span:1})
  a.ribbons({name:'Gust',count:22*at.length,wide:.3,wire:.4,rows:[24,14,8],way:`
vec3 wayOf(float v){float s=max(0.,past(life,seat.y)-v*.28),r=.6+4.6*(1.-exp(-2.1*s)),a=trait.x*6.2832+.5*s;return vec3(cos(a)*r*1.15,2.2*exp(-5.*s)*trait.y+.1+.5*trait.z*s,sin(a)*r*.8)+wander(s*2.+trait.x*20.,seat.w*7.)*wild*.35*s;}
float powerOf(vec4 seat,vec4 trait,float v){float s=past(life,seat.y);return s>1.5?0.:smoothstep(0.,.12,s-v*.1)*smoothstep(1.5,.5,s)*.6;}
`,fill:(i,m)=>[[0,at[i%at.length],0,i+1],[(i+a.roll.next())/m,a.roll.next(),a.roll.next(),0]]})
  a.sparks([...at.map(when=>({mode:'burst',spot:[2,3],at:when,count:240/at.length,span:1.6})),{mode:'drift',spot:1,count:110,span:4}],{throwOf:[5.5,.7,2.6,.12],airOf:[3.6,4,1,.5],stretch:4.5,grain:[.013,.042]})
  return a.with(clock.tick)
}
