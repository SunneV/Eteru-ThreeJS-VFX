import {Vector4} from 'three'
import {sailCarry,sailFlight,wingCarry,wingFlight} from '../wings/index.js'
import {scoreContacts} from '../scoreContacts.js'

// The cues that carry weight: wings on a body, a fan of feathers, hands that
// close, and single feathers in the draught of all of them. A cue lives in its
// own window of the score, see `ageAt` in shaders.js.
const starts=[0,.088,.29,.505],lengths=[.61,.74,.62,.495]
const flights={
  wings:{form:'wing',size:4.1,lead:.72,trail:-1,fold:-1.32,swing:.72,loose:.62},
  void:{form:'wing',size:4.4,lead:.72,trail:-1,fold:-1.32,swing:.72,loose:.62},
  feathers:{form:'fan',size:3.7,lead:.16,trail:1.57,fold:1.44,swing:.72,loose:.5,low:-.16},
  hands:{form:'grip',size:3.4,lead:1.96,trail:1.8,fold:2.62,swing:.58,keeps:.8,loose:.12,beats:2,low:1.1,high:3},
  flock:{form:'sail'}
}
export const carries=name=>Object.hasOwn(flights,name)

// The blow of a take: where another cue of the score strikes, else the moment
// the next one stands in full light. Wings wait for a hard blow until `late` of
// their own window, hands for a cut as well; an arrow is no reason to wait. A
// loop has no blow, its stroke lands a little before the middle, where the
// picture is at its fullest.
const usual=.64,late=.72
function blowsOf(r,score,key,least){
  if(r.loop)return [(.45+.04*((r.seed||r.id||1)*.618%1))*r.duration]
  const span=lengths[key],inside=(at,end)=>at>starts[key]+Math.max(.5/r.duration,.17*span)&&at<starts[key]+end*span
  const hard=scoreContacts({score,duration:r.duration}).sort((a,b)=>b.power-a.power).filter(e=>inside(e.at,e.power>least?late:usual)).map(e=>e.at)
  const crests=score.map((_,k)=>k>key?starts[k]+.21*(lengths[k]??.5):-1).filter(at=>inside(at,usual))
  return (hard.length?hard:crests.length?crests.slice(0,1):[starts[key]+.34*span]).map(at=>(at-starts[key])*r.duration)
}

// One flight for every cue that has weight. `centres(key)` are the feathers of
// a flock. Gives the uniforms and what the shader needs of each.
export function scoreFlights(r,score,centres){
  const list=[],uniforms:Record<string,import('three').IUniform>={},gusts=[],fades=[.62,.62,.62,.62]
  score.forEach((name,key)=>{
    if(typeof name!=='string'||!carries(name)||key>3)return
    const {form,...build}=flights[name],baseFlight={form,name:form+key,key},flight:typeof baseFlight & {plan?:unknown}=baseFlight,seconds=r.loop?r.duration:lengths[key]*r.duration
    list.push(flight)
    if(form==='sail')return
    // After a late blow there is no time to leave: it swings over in the light
    // that waited for it and goes out.
    const hits=blowsOf(r,score,key,form==='grip'?.3:.4),waits=!r.loop&&hits[0]>usual*seconds
    if(waits)fades[key]=hits[0]/seconds+.09
    // A hand that closes again and again has to open in between.
    if(r.loop)build.keeps=0
    const {plan,uniforms:own}=wingFlight({name:flight.name,seed:(r.seed||r.id||1)+131*key,seconds,loop:!!r.loop,opens:.02*seconds,hits,leaves:r.loop||waits?null:.63*seconds,...build})
    flight.plan=plan
    Object.assign(uniforms,own)
    for(const [land,,power] of plan.strokes)gusts.push([land+(r.loop?0:starts[key]*r.duration),power*(form==='grip'?.4:1),0,form==='fan'?.9:2.2,-.2])
  })
  for(const {form,name,key} of list)if(form==='sail'){
    const from=r.loop?0:starts[key]*r.duration,seconds=r.loop?r.duration:lengths[key]*r.duration
    const near=gusts.map(([at,...g])=>[at-from,...g]).filter(([at])=>r.loop||at>.2&&at<seconds)
    // Without wings the flock starts on a breath of its own.
    if(!r.loop)near.unshift([.02,1.15,0,.2,0])
    else if(!near.length)near.push([.21*seconds,.8,0,.2,0],[.68*seconds,1,.4,.1,0])
    if(!r.loop&&near.length===1)for(const e of scoreContacts({score,duration:r.duration})){const at=e.at*r.duration-from;if(at>.3&&at<.8*seconds)near.push([at,.9*e.power+.3,0,.6,0])}
    Object.assign(uniforms,sailFlight({name,seed:(r.seed||r.id||1)+57*key,seconds,loop:!!r.loop,centres:centres(key),gusts:near}).uniforms)
  }
  if(list.length)uniforms.fading={value:new Vector4(...fades)}
  return {list,uniforms}
}

// GLSL of the flights in one score: `airborne` moves a point of the resting
// shape, `shed` a mote that left it `old` seconds ago, `airOf` gives the heat of
// a stroke on its way to the tips and the load of the air.
// Motion ids: 14 wings, 15 fan, 16 single feathers, 17 hands. What follows the
// point is how far back a feather or finger lies, or which feather it is.
const seat={
  wing:`float side=p.x<0.?-1.:1.,late=t-.10*back;vec3 at=vec3(side*.1,2.38,0.);const float reach=4.1;`,
  // Each feather turns by its share of the whole angle, so that the row opens and
  // closes evenly and never parts in the middle. The outer ones pull, the inner
  // ones come after them. The fan stands wider than it is drawn: a stroke that
  // comes to the viewer would do that by itself, but it would also push the tips
  // out of the picture.
  fan:`p.x*=1.18;vec3 at=vec3(0.,1.04,0.);float side=back*16./11.-1.,late=t-.07*(1.-abs(side));const float reach=3.7;`,
  // Fingers close towards the middle, one after the other. They curl: the tip
  // turns the whole way, the knuckle at the ground half of it.
  grip:`float hand=p.x<0.?1.:-1.,side=hand*(.55+.45*u),late=t-.16*back;vec3 at=vec3(-hand*(.35+.3*back),.13,-1.+2.*back);float reach=length(vec2(.73+.7*back,1.56+2.3*back));`
}
// Feathers of a fan and fingers know their place, `u` runs along them. All of
// them hang on the arm of the flight, none on its trailing feathers. A short
// finger is stiff: it takes the middle of the arm, a long one all of it.
const place={wing:'',fan:',u,0.',grip:',mix(.3-.3*back,.75+.25*back,u),0.'}
const windows=`float since(float k){return sustain>.5?phase*span:(phase-(k==0.?0.:k==1.?.088:k==2.?.29:.505))*span;}`
export function flightCode(list,fine){
  if(!list.length)return ''
  const each=(pick,line)=>list.filter(pick).map(f=>`if(k==${f.key}.){${line(f)}}`).join('\n      ')
  const wing=f=>f.form!=='sail',sail=f=>f.form==='sail'
  return `uniform float span;
    uniform vec4 fading;
    float fades(float k){return k==0.?fading.x:k==1.?fading.y:k==2.?fading.z:fading.w;}
    ${windows}
    ${list.map(f=>wing(f)?wingCarry(f.name,fine):sailCarry(f.name)).join('')}
    vec3 airborne(vec3 p,float m,float k,float u,float t){
      float back=fract(m)*2.;
      ${each(wing,f=>`${seat[f.form]}return ${f.name}Carry(p,at,side,reach${place[f.form]},late);`)}
      ${each(sail,f=>`return ${f.name}Carry(p,fract(m)*32.,u,t);`)}
      return p;
    }
    vec3 shed(vec3 p,float m,float k,float u,float t,float old){
      float back=fract(m)*2.;
      ${each(wing,f=>`${seat[f.form]}return ${f.name}Shed(p,at,side,reach${place[f.form]},late,old);`)}
      return airborne(p,m,k,u,t-old);
    }
    vec2 airOf(vec3 p,float m,float k,float u,float t){
      float back=fract(m)*2.;
      ${each(wing,f=>`${seat[f.form]}return vec2(${f.name}Flush(u,late),${f.name}Load(side,u,late));`)}
      return vec2(0.);
    }
`
}
