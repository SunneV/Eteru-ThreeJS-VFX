import {ClampToEdgeWrapping,DataTexture,DataUtils,HalfFloatType,LinearFilter,RGBAFormat,RepeatWrapping,Vector4} from 'three'
import {dice} from './recipe.js'

// Broad wings of one sheet each, moved as butterflies and moths move them: a
// slow unfolding, a shiver that warms the muscles, a few quick flaps that nearly
// clap over the back, a glide on still wings. Every wing is a body of its own on
// its hinge, with its own weight, spring and delay; the front pair leads. Give
// `flaps(...)` to pinions() as `hang`: what flies off the wings then leaves them
// with the speed of the very wing it lay on.
const RATE=240,EVERY=4,CLOSED=1.42,GLIDE=.20,LINES=2
const {PI,min,max,abs,ceil,round,sin,tanh}=Math
const eased=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
const held=(x,most)=>most*tanh(x/most)

// When it flaps. `keys`: [moment, angle of the wings], 0 is spread flat, CLOSED
// is folded over the back. `strokes`: [moment a flap lands, seconds, strength].
export function flutterPlan({seed,seconds,loop=false,opens=0,hit,leaves=null}){
  const roll=dice(seed,11),pace=roll.range(.44,.56),keys=[],strokes=[],end=loop?hit+seconds-.75:leaves??seconds
  const unfolds=loop?.6:min(1.25,(hit-opens)*roll.range(.29,.36)),wakes=loop?hit-seconds*.5:opens+1.12*unfolds
  // Up, a blink at the top, down in a third of the time.
  const flap=(at,long,top,low,power)=>{
    keys.push([at-.40*long,top],[at-.33*long,top],[at,low]);strokes.push([at,1.5*long,power])
  }
  const starts=hit-.62,most=max(1,Math.floor((starts-wakes-.30)/pace)),before=min(roll.int(2,3),most)
  for(let i=before-1;i>=0;i--)flap(starts-i*pace,pace,.62+.42*(before-i)/before+roll.range(-.06,.06),-.30,.42+.16*(before-i)/before)
  const shiver=[max(wakes-.15,starts-before*pace-.75),starts-before*pace+.1]
  // The clap: both sides meet over the back, wait, and are thrown open.
  keys.push([hit-.30,CLOSED],[hit-.19,CLOSED],[hit,-.46]);strokes.push([hit,1.1,1.3])
  let at=hit+.36
  keys.push([at,GLIDE+.12])
  while(true){
    at+=roll.range(.42,.66)
    const bout=min(roll.int(1,2),max(1,Math.floor((end-at)/pace)))
    if(at+bout*pace>end)break
    keys.push([at-.55*pace,GLIDE])
    for(let i=0;i<bout;i++){at+=pace;flap(at,pace,roll.range(.72,1.0),-.24,roll.range(.36,.52))}
    at+=.32;keys.push([at,GLIDE])
  }
  if(!loop)keys.push([end,GLIDE],[seconds,GLIDE+roll.range(-.1,.5)])
  keys.sort((x,y)=>x[0]-y[0]);strokes.sort((x,y)=>y[2]-x[2])
  const wrapped=x=>loop?((x%seconds)+seconds)%seconds:x
  return {keys,shiver,unfolds,strokes:strokes.slice(0,5).map(([x,...rest])=>[wrapped(x),...rest]).sort((x,y)=>x[0]-y[0]),roll}
}

// Rows of the wings come from the front to the back, left before right. Two
// lines of numbers a wing: fold, bend, turn, twist and tail, sway, opened. The
// last line is the body: up, aside, lean, tilt.
export function flapFlight({seconds,loop=false,opens=0,rows,plan}){
  const {roll,keys,shiver,unfolds,response=1}=plan,wings=rows*2,frames=ceil(seconds*RATE/EVERY)+(loop?0:1),lines=wings*LINES+1,track=new Float32Array(frames*lines*4)
  const whole=perSecond=>loop?max(1,round(perSecond*seconds))/seconds:perSecond,first=keys[0][0]
  const goalAt=t=>{
    if(loop)t=first+(((t-first)%seconds)+seconds)%seconds
    let i=0
    while(i<keys.length&&keys[i][0]<=t)i++
    const from=keys[i-1]??[t-1,GLIDE],to=keys[i]??(loop?[first+seconds,keys[0][1]]:[t+1,from[1]])
    return from[1]+(to[1]-from[1])*eased(from[0],to[0],t)
  }
  const each=Array.from({length:wings},(_,wing)=>{
    const order=wing>>1
    return {order,side:wing%2?1:-1,late:.034*order+roll.range(-.012,.012),strong:[1,.90,.80][order]*roll.range(.94,1.06),spring:[27,20.5,15.5][order]*roll.range(.95,1.05),loose:[.50,.42,.34][order]*roll.range(.92,1.08),
      rest:roll.range(-.05,.05),idle:[whole(roll.range(.45,.7)),whole(roll.range(.8,1.2))],phase:[roll.range(0,6.28),roll.range(0,6.28)],shake:roll.range(0,6.28),lift:[.15,.05,-.12][order],soft:[25,21,17][order]*roll.range(.95,1.05),
      begins:opens+(.04+.20*order+roll.range(0,.06))*unfolds,flap:loop?GLIDE:CLOSED,speed:0,turn:0,turnSpeed:0,bend:0,bendSpeed:0,tail:0,tailSpeed:0,sway:0,swaySpeed:0}
  })
  const body={up:0,upSpeed:0,aside:0,asideSpeed:0,lean:0,leanSpeed:0,tilt:0,tiltSpeed:0},drift=[whole(roll.range(.5,.8)),roll.range(0,6.28),whole(roll.range(1.1,1.5)),roll.range(0,6.28)],dt=1/RATE,fast=whole(9)
  // A loop runs through once before it counts, so its end meets its start.
  for(let n=loop?-frames*EVERY:0;n<frames*EVERY;n++){
    const t=n/frames/EVERY*(loop?seconds:frames*EVERY/RATE),at=n/EVERY,keep=n>=0&&n%EVERY===0
    const warm=loop?0:eased(shiver[0],shiver[0]+.2,t)*(1-eased(shiver[1]-.15,shiver[1],t))
    let push=0,roll1=0
    each.forEach((w,wing)=>{
      const open=loop?1:eased(w.begins,w.begins+.8*unfolds,t)
      if(keep){
        track.set([w.flap,held(w.bend,.85),w.turn,held(-.026*w.speed,.36)],(wing*LINES*frames+at)*4)
        track.set([held(w.tail,.95),held(w.sway,.7),open,0],((wing*LINES+1)*frames+at)*4)
      }
      const calm=.045*sin(2*PI*w.idle[0]*t+w.phase[0])+.03*sin(2*PI*w.idle[1]*t+w.phase[1])
      const goal=(1-open)*CLOSED+open*(GLIDE+(goalAt(t-w.late)-GLIDE)*w.strong+w.rest+calm+.085*warm*sin(2*PI*fast*t+w.shake))
      // New wings are soft, they unfold slowly.
      const spring=w.spring*response*(.35+.65*open),pull=spring*spring*(goal-w.flap)-2*w.loose*spring*w.speed-.10*abs(w.speed)*w.speed
      w.speed+=pull*dt;w.flap+=w.speed*dt
      // Over the back it meets the wing of the other side.
      if(w.flap>1.49){w.flap=1.49;w.speed*=-.25}
      const lead=90*(w.lift*(w.flap-GLIDE)+.5*calm-w.turn)-8*w.turnSpeed
      w.turnSpeed+=lead*dt;w.turn+=w.turnSpeed*dt
      // The rim comes after the root, a tail after its wing.
      w.bendSpeed+=(-w.soft*w.soft*(w.bend+.0032*pull+.030*w.speed)-.7*w.soft*w.bendSpeed)*dt;w.bend+=w.bendSpeed*dt
      w.tailSpeed+=(-26*w.tail-2.4*w.tailSpeed-.20*pull-1.2*w.speed)*dt;w.tail+=w.tailSpeed*dt
      w.swaySpeed+=(-18*w.sway-1.6*w.swaySpeed-1.3*lead-1.2*body.asideSpeed)*dt;w.sway+=w.swaySpeed*dt
      const air=(w.speed<0?1:-.45)*min(1.6,w.speed*w.speed*.012)*open/wings
      push+=air;roll1+=air*w.side
    })
    // Every flap throws the light body up and tips it, in between it sinks.
    if(keep)track.set([body.up,body.aside,body.lean,body.tilt],((lines-1)*frames+at)*4)
    body.upSpeed+=(-15*body.up-3.4*body.upSpeed+9*push)*dt;body.up+=body.upSpeed*dt
    const goes=.10*sin(2*PI*drift[0]*t+drift[1])+.06*sin(2*PI*drift[2]*t+drift[3])
    body.asideSpeed+=(20*(goes-body.aside)-4*body.asideSpeed+7*roll1)*dt;body.aside+=body.asideSpeed*dt
    body.leanSpeed+=(-60*body.lean-7*body.leanSpeed-13*push)*dt;body.lean+=body.leanSpeed*dt
    body.tiltSpeed+=(-34*(body.tilt+.35*body.aside)-4*body.tiltSpeed-16*roll1)*dt;body.tilt+=body.tiltSpeed*dt
  }
  return {track,frames,lines}
}

function texture({track,frames,lines},loop){
  const half=new Uint16Array(track.length)
  for(let i=0;i<track.length;i++)half[i]=DataUtils.toHalfFloat(track[i])
  const map=new DataTexture(half,frames,lines,RGBAFormat,HalfFloatType)
  map.minFilter=map.magFilter=LinearFilter
  map.wrapS=loop?RepeatWrapping:ClampToEdgeWrapping
  map.needsUpdate=true
  return map
}
// A wing lies flat in its place at rest: x to its side, y up, z to the front. It
// folds round the upright through its hinge, square to the way it reaches out.
const code=(rows,frames,lines)=>`
uniform sampler2D flapMap;
uniform vec4 hinge[${rows}];
uniform vec2 flapTake;
vec4 flapAt(int line,float t){
  float x=flapTake.y>.5?t/flapTake.x*${frames}.:clamp(t/flapTake.x,0.,1.)*${frames-1}.;
  return textureLod(flapMap,vec2((x+.5)/${frames}.,(float(line)+.5)/${lines}.),0.);
}
int wingOf(float k,float side){return int(k+.5)*2+(side>0.?1:0);}
vec4 wingFree(float k,float side,float t){return flapAt(wingOf(k,side)*2+1,t);}
// q: from the hinge. The bend grows from the root to the rim, so the sheet keeps
// its length and its thickness however far it folds.
vec3 flapped(vec3 q,vec4 m,float span,float reach){
  float c=cos(m.z),s=sin(m.z);
  q.xy=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  vec2 way=vec2(cos(span),sin(span)),across=vec2(-way.y,way.x);
  float far=dot(q.xy,way),wide=dot(q.xy,across),u=clamp(far/reach,0.,1.2),root=m.x-m.w*wide/reach,mid=root+m.y*u*u*.25,rim=root+m.y*u*u;
  vec2 fold=far*(vec2(cos(root),sin(root))+4.*vec2(cos(mid),sin(mid))+vec2(cos(rim),sin(rim)))/6.+q.z*vec2(-sin(rim),cos(rim));
  return vec3(way*fold.x+across*wide,fold.y);
}
vec3 borne(vec3 p,float k,float side,float s,float v,float t){
  vec4 h=hinge[int(k+.5)],b=flapAt(${lines-1},t);
  vec3 q=flapped(vec3(p.xy-h.xy,p.z),flapAt(wingOf(k,side)*2,t),h.z,h.w);
  q=vec3((h.x+q.x)*side,h.y+q.y-2.6,q.z);
  q.yz+=b.z*vec2(-q.z,q.y);q.xy+=b.w*vec2(-q.y,q.x);
  return q+vec3(b.y,2.6+b.x,-.12);
}
vec3 torn(vec3 p,float k,float side,float s,float v,float t,float age){
  vec3 at=borne(p,k,side,s,v,t-age),was=borne(p,k,side,s,v,t-age-.04);
  return at+(at-was)*7.*(1.-exp(-3.4*age));
}
float airOn(float k,float side,float s,float t){return flapAt(wingOf(k,side)*2,t).w*2.8*(.3+.7*s);}
`
// `hinges`: one [x, y, angle it reaches out at, length] for each row of wings.
export const flaps=hinges=>({seed=undefined,seconds,loop=undefined,opens,hit=undefined,leaves=undefined,plan=flutterPlan({seed,seconds,loop,opens,hit,leaves})})=>{
  const {unfolds,strokes}=plan,flight=flapFlight({seconds,loop,opens,rows:hinges.length,plan})
  return {plan:{unfolds,strokes},code:code(hinges.length,flight.frames,flight.lines),uniforms:{flapMap:{value:texture(flight,loop)},flapTake:{value:[seconds,loop?1:0]},hinge:{value:hinges.map(h=>new Vector4(...h))}}}
}
