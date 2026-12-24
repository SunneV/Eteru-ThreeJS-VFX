import {Color,Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {gl,TONES} from '../kit.js'
import {CLOCK,HIGH,TICK,TICKS,tickAt} from './timing.js'

// The works of the clock. Everything that moves as one body is worked out here
// once a frame, as a pure function of the moment, and handed to all shaders.
const {first,strike,blow}=CLOCK
export const held=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
// A blow of the clockwork: a part jumps, runs over its mark and rings down.
const spring=s=>s<=0?0:1-Math.exp(-8.5*s)*(Math.cos(31*s)+.27*Math.sin(31*s))
// Parts that are drawn by the running spark: seconds at which it passes.
export const DRAW=[.05,.68]
// Seconds at which the glass springs in the great breath, each time a bit
// more of it, and the first time right across the dial.
export const BURSTS=[12.2,12.74,13.12,13.42,13.62]

// Twelve kinds of golden light: colour, hot core, what its matter is like (0
// tongues, 1 forks, 2 silk, 3 grains, 4 crystals), girth, how torn, how fast.
// All of them are one quiet gold from copper to champagne, so that nothing on
// the dial is louder than its numerals and its hands.
const matter=[
  ['#c9782c','#ffe0ac',0,1.25,1,1.5],['#e6bd74','#fff6e2',4,.95,.2,.7],['#dcae62','#fff3dc',1,1.1,.5,2.4],['#cf9440','#ffeac4',2,1.15,.15,1],
  ['#dba650','#fff0d0',2,.8,.35,.6],['#d28e36','#ffe8bc',3,1.2,.8,1.2],['#c47a30','#ffdfb0',0,1.35,.8,.7],['#ecc885','#fffaec',3,.9,.1,.9],
  ['#cc8638','#ffe5b8',2,1,.3,.8],['#e2b566','#fff4de',2,1.3,.75,1.9],['#d79c46','#ffecc8',3,1,.3,1],['#d08a3a','#ffe6bc',0,1,.35,.6]]
// Neighbours on the dial have to differ: of some shuffles the one wins whose
// closest pair is farthest apart, in its matter first and then in its tone.
export function orderOf(roll){
  const tone=matter.map(([hex])=>new Color(hex)),apart=(a,b)=>Math.hypot(tone[a].r-tone[b].r,tone[a].g-tone[b].g,tone[a].b-tone[b].b)+(matter[a][2]!==matter[b][2]?.35:0)
  let best=null,most=-1
  for(let n=0;n<24;n++){
    const row=matter.map((_,i)=>i)
    for(let i=11;i>0;i--){const j=roll.int(0,i);[row[i],row[j]]=[row[j],row[i]]}
    const near=Math.min(...row.map((a,i)=>apart(a,row[(i+1)%12])))
    if(near>most){most=near;best=row}
  }
  return best
}

export function worksOf(own){
  const rows=own.order.map(i=>matter[i]),flat=j=>rows.flatMap(r=>new Color(r[j]).toArray())
  const u={hue:{value:flat(0)},hot:{value:flat(1)},manner:{value:rows.flatMap(r=>r.slice(2))},flow:{value:own.flow.flat()},
    stand:{value:new Matrix3()},shift:{value:new Vector3()},beat:{value:new Vector4()},core:{value:new Vector4()},mood:{value:new Vector4()},stir:{value:new Vector4()}}
  const turned=new Matrix4(),angles=new Euler()
  const set=time=>{
    // What is broken keeps the pose of its last moment.
    const t=Math.min(time,blow),k=Math.min(TICKS,Math.max(-1,Math.floor((t-first)/TICK+1e-4))),s=k<0?9:t-first-k*TICK
    // Every tick is a little heavier than the one before, the twelfth stroke
    // is the great bell.
    const bell=k===TICKS,hit=bell?1.9:.72+.045*Math.max(0,k),knock=hit*Math.exp(-6.5*s)*Math.sin(25*s),shiver=held(12.4,blow,t)**2,born=1-held(.2,1.3,t)
    // Towards midnight the works begin to tremble. Just before the stroke all
    // light is held back for a moment.
    const near=held(tickAt(6),strike,t)*(bell?Math.exp(-5*(t-strike)):1),dark=bell?0:held(strike-.18,strike-.05,t),gulp=held(blow-.18,blow-.03,t)
    const springs=(rate,wave)=>BURSTS.reduce((sum,b,i)=>sum+(t>b?(i?.4:1)*Math.exp(-rate*(t-b))*wave(t-b):0),0),jerk=springs(7,x=>Math.sin(34*x)),snap=springs(8,()=>1)
    const quake=.0035*near+.007*shiver
    angles.set(-.055+.028*Math.sin(t*.83+1)+.022*knock+.020*jerk+quake*Math.sin(t*71),own.direction*(.30+.055*Math.sin(t*.61+.4)+.35*born)+.012*knock-.014*jerk,.020*Math.sin(t*.74)-.020*knock+quake*Math.sin(t*83))
    u.stand.value.setFromMatrix4(turned.makeRotationFromEuler(angles))
    // The stroke of midnight throws the whole clock towards the watcher.
    u.shift.value.set(.03*Math.sin(t*.5),.045*Math.sin(t*.9)-.035*knock,(bell?.85*Math.exp(-4.5*s)*Math.sin(10*s):.10*hit*Math.exp(-8*s)*Math.sin(19*s))+.05*jerk)
    // beat: number of the last blow, seconds since, steps the gears have made
    // with their rebound, angle of the minute hand from twelve.
    const steps=k<0?0:k+spring(s)
    u.beat.value.set(k,s,steps,Math.PI/6*(steps/(TICKS+1)-1))
    // core: radius, light and number of the elements in the heart, the angle
    // of the hour hand. From the eighth tick on it beats between the ticks.
    let count=0,swell=0
    for(let i=0;i<TICKS;i++){
      const a=t-tickAt(i)-.42,b=t-tickAt(i)-.36
      count+=held(0,.3,a);if(a>0)swell+=Math.exp(-6*a)*held(0,.06,a)
      if(i>6&&b>0)swell+=.13*(i-6)*Math.exp(-9*b)*held(0,.05,b)
    }
    const last=held(13.3,13.92,t),fed=held(11,13,t)
    u.core.value.set((held(.7,1.1,t)*.10+.012*count+.030*swell+.07*fed)*(1-.40*last)*(1-.42*gulp)*(1+.03*Math.sin(t*9)+.05*shiver*Math.sin(t*47)),held(.6,1.1,t)*(.8+.2*fed+.8*last)*(1-.35*dark),count,-.095*(1-(bell?spring(s):0)))
    // mood: light of the gold, light of a crack that springs, how much has been
    // drawn in, the blaze before the end.
    u.mood.value.set((1+.30*hit*Math.exp(-5*s)-.90*held(11,13.1,t))*(1-.72*dark),snap,held(11,13.3,t),held(13.42,13.8,t))
    // stir: light of the streams, the ringing of the great bell, the clock by
    // which matter flows (it runs faster and faster towards midnight), the last
    // gulp before the blow, when all light is swallowed by the heart.
    const u0=Math.min(1,Math.max(0,(t-tickAt(6))/(strike-tickAt(6)))),ring=bell?Math.exp(-2.1*(t-strike)):0
    u.stir.value.set((1-.8*dark)*(1-.6*ring),ring,t+1.3*(strike-tickAt(6))*(u0**3-u0**4/2)+1.3*Math.max(0,t-strike),gulp)
  }
  return {uniforms:u,set}
}

// Shader side of the works.
export const works=TONES+gl`
uniform vec3 hue[12],hot[12],shift;
uniform vec4 manner[12],flow[12],beat,core,mood,stir;
uniform mat3 stand;
const float FIRST=${first},STEP=${TICK},STRIKE=${strike},BLOW=${blow},HIGH=${HIGH};
// From the space of the clock (twelve is up, z runs to the watcher) into the world.
vec3 hung(vec3 p){return vec3(0.,HIGH,0.)+shift+stand*p*size;}
// Seconds since the tick that lit the k-th hour.
float sinceTick(float k){return now()-FIRST-STEP*k;}
// Angle with the hands, from twelve, 0 to 1.
float roundOf(vec2 p){return fract(atan(p.x,p.y)/6.2831853+1.);}
// The spark that draws the clock passes an angle at this moment. Behind its
// start the light creeps back to meet it.
float sparkAt(float turned){return ${DRAW[0]}+${DRAW[1]-DRAW[0]}*pow(turned,.85);}
float drawnAt(float turned){return min(sparkAt(turned),${DRAW[0]}+3.4*(1.-turned));}
// Metres the sound of the bell has run from the middle.
float bellAt(){return .2+8.*(now()-STRIKE);}
// The colours of the year round a circle, each runs into the next one.
vec3 yearly(float x){float q=fract(x)*12.,e=floor(q);return mix(hue[int(min(e,11.))],hue[int(mod(e+1.,12.))],smoothstep(.2,.8,q-e));}
// Metres from a point of the dial to the nearer hand.
float toHand(vec2 p,float a,float foot,float tip){vec2 d=vec2(sin(a),cos(a));float y=dot(p,d);return length(vec2(dot(p,vec2(d.y,-d.x)),y-clamp(y,-foot,tip)));}
float toHands(vec2 p){return min(toHand(p,core.w,.5,1.45),toHand(p,beat.w,.85,2.15));}
`
// The way of an element in the space of the clock: from its numeral (v 0)
// through the air before the glass to the heart (v 1). flow: how far it comes
// forward, its turn, its bow, own number.
export const ways=gl`
const vec3 HEART=vec3(0.,0.,.06);
vec3 streamAt(float k,float v){
  vec4 f=flow[int(k+.5)];
  float t=now(),e=v*v*(3.-2.*v),air=sin(3.1416*v),a=(k+1.)*.5235988+turn*f.y*e+.10*sin(t*.9+f.w+v*4.)*air;
  float r=mix(1.98,.04,pow(v,.85))+f.z*air;
  vec3 p=vec3(sin(a)*r,cos(a)*r,mix(.10,HEART.z,e)+f.x*sin(3.1416*pow(v,.75)));
  return p+wander(v*.55*way+stir.z*.10,f.w)*wild*.17*air;
}
// The stream runs out of its numeral, and in the great breath it runs in.
float headOf(float k){float s=sinceTick(k)/.55;return s<=0.?0.:1.-pow(max(0.,1.-min(1.,s)),2.2);}
float tailOf(float k){return smoothstep(0.,1.,(now()-STRIKE-.25-.075*k)/1.25);}
`
// Polished gold is what it mirrors: a dark night, a warm horizon, a broad
// lamp above and a narrow cold one at the side.
export const gold=gl`
// A line of a width in metres that never gets thinner than a pixel, px is
// the size of one: a width taken from the distance itself breaks where the
// drawing jumps from one cell to the next.
float hair(float d,float wide,float px){return smoothstep(wide+px,max(0.,wide-px*.5),abs(d))*min(1.,(wide+.35*px)/px);}

vec3 mirrored(vec3 r){
  float key=dot(r,vec3(-.449,.748,.489));
  vec3 c=mix(vec3(.026,.016,.012),vec3(.022,.026,.042),r.y*.5+.5);
  c+=vec3(1.,.50,.18)*.34*exp(-22.*pow(r.y+.12,2.))*(.6+.4*sin(r.x*9.));
  c+=vec3(1.,.86,.62)*(1.25*smoothstep(.80,.93,key)+.22*smoothstep(.1,.9,key));
  c+=vec3(.74,.78,.92)*.42*smoothstep(.91,.97,dot(r,vec3(.85,.10,.517)));
  return c;
}
// Metal that was turned on a lathe: the light lies across its grooves and
// runs round as two bright sheaves.
vec3 turnedLight(vec3 along,vec3 v){
  float a=dot(along,normalize(KEY+v)),b=dot(along,normalize(vec3(.75,-.35,.56)+v));
  return (vec3(1.,.60,.20)*(.62*pow(max(0.,1.-a*a),26.)+.13*pow(max(0.,1.-a*a),5.))+vec3(.75,.42,.55)*.20*pow(max(0.,1.-b*b),40.))*force;
}
vec3 gilded(vec3 n,vec3 v){
  float f=pow(1.-clamp(dot(n,v),0.,1.),4.);
  return (mix(vec3(1.,.55,.13),vec3(1.,.90,.75),f)*mirrored(reflect(-v,n))+vec3(.21,.066,.006)*(.25+.75*keyed(n)))*force;
}
`
