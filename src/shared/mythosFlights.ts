import {mulberry32} from '../core/rng.js'
import {spellSchedule} from '../engine/events/flames.js'
import {spellContacts} from './spellContacts.js'
import {wingGive} from './wingGive.js'
import {sailCarry,sailFlight,wingCarry,wingFlight} from './wings/index.js'

// The two gestures of a score that carry weight. `bird` is a pair of wings on
// an unseen body, `feather` are single feathers that sail down in its draught.
const {max,min,sin,cos,PI}=Math,tau=2*PI
const forms={bird:'wing',feather:'sail'}
export const flies=key=>Object.hasOwn(forms,key)

// Where the wings of the stroke `bird` hang and how long they are, then how they
// rest and how far they swing.
const shoulder=[.12,1.78,0],reach=5.4
const build={lead:.78,trail:-.55,fold:-1.24,swing:.7,loose:.6,high:1.14}

// The line a loose feather comes down on, from the top (0) to the ground (1).
const count=22
const fall=(u,a)=>[3.4*cos(a)+.72*sin(u*5+a),4.4-3.93*u+.31*sin(a),1.49*sin(a+u*.44)]
// Each one has its own place on that line, its slope and its length.
export function looseFeathers(seed){
  const roll=mulberry32(Math.imul(seed|0,1597334677)^0x2f6e2b),first=roll()
  return Array.from({length:count},(_,i)=>{
    const a=tau*i/count,at=.27+.56*((first+i*.618)%1),hand=roll()<.5?-1:1,slope=.25+.85*roll(),long=.95+.5*roll(),bow=.13+.1*roll()
    const middle=fall(at,a),wide=hand*cos(slope),high=sin(slope)
    return {
      middle:[...middle,long],
      plume:u=>{
        const x=(u-.5)*long,b=bow*long*(sin(PI*u)-.6)
        return [middle[0]+wide*x+high*hand*b,middle[1]+high*x-cos(slope)*b,middle[2]+.12*hand*(u-.5)]
      },
      // What it leaves in the air behind it.
      wake:u=>fall(at*(1-.94*u),a)
    }
  })
}

// Time of the wings in seconds. A pause of the score stops them as well, but
// what comes after it runs faster than the clock: they keep their own pace.
const clockOf=(long,hold)=>x=>long*(hold&&x>hold[0]?hold[0]+(x-hold[0])*(1-hold[0]-hold[1])/(1-hold[0]):x)
// The window of a cue. Wings that a pause catches in the air stay for the
// stroke that breaks it.
export function flightWindow(kind,tick,key,hold){
  const [start,span]=spellSchedule(kind)[tick]
  return [start,key==='bird'&&hold&&hold[0]>start&&hold[0]<start+span?max(span,hold[0]-start+.27):span]
}

// The blow of a take: where another gesture of the score strikes, else the
// moment the next one breaks out.
function blowsOf(r,score,tick,[start,span]:readonly number[],hold){
  if(hold&&hold[0]>start&&hold[0]<start+span)return [hold[0]+.3/r.duration]
  const inside=at=>at>start+max(.5/r.duration,.17*span)&&at<start+.64*span
  const hard=spellContacts()({kind:r.kind,score,duration:r.duration,variant:r.variant,quietContacts:r.quietContacts})
    .sort((a,b)=>b.power-a.power).map(e=>e.at).filter(inside)
  const next=spellSchedule(r.kind)[tick+1],breaks=next&&next[0]+.06*next[1]
  return hard.length?hard:[breaks&&inside(breaks)?breaks:start+.42*span]
}

// Gestures that are a ring to look through. Wings that stand in front of one
// leave as soon as they have struck and swung back.
const rings=new Set(['arch','vortex','gate','portal','orbit'])

// One flight for every such gesture. Gives the uniforms, what the shader needs
// of each, and the clock they run on.
export function scoreFlights(r,score,hold?){
  const list=[],uniforms={},gusts=[],clock=clockOf(r.duration,hold),seed=r.seed||r.id||1
  score.split(' ').forEach((beat,tick,beats)=>beat.split('+').forEach(key=>{
    if(!flies(key))return
    const window=flightWindow(r.kind,tick,key,hold),from=clock(window[0]),seconds=clock(window[0]+window[1])-from
    const form=forms[key],name=form+tick
    if(list.some(f=>f.name===name))return
    list.push({form,name,tick,start:window[0],from,seconds})
    uniforms[name+'From']={value:from}
    if(form==='sail')return
    const hits=blowsOf(r,score,tick,window,hold).map(at=>clock(at)-from),yields=beats[tick+1]?.split('+').some(key=>rings.has(key))
    const {plan,uniforms:own}=wingFlight({name,seed:seed+131*tick,seconds,opens:.02*seconds,hits,leaves:max(yields?0:.64*seconds,hits[0]+.4),
      // A short window or an early blow leaves no time for a big slow wing.
      size:4.7*min(1,max(.42,(min(seconds/2.7,(hits[0]+.5)/1.6))**2)),...build})
    Object.assign(uniforms,own)
    Object.assign(list.at(-1),{plan,hits,burns:yields&&[(hits[0]+.25)/seconds,.3]})
    for(const [land,,power] of plan.strokes)gusts.push([land+from,.7*power,0,1.9,-.2])
  }))
  const blows=spellContacts()({kind:r.kind,score,duration:r.duration,variant:r.variant,quietContacts:r.quietContacts})
  for(const {form,name,tick,from,seconds} of list)if(form==='sail'){
    const near=gusts.map(([at,...g])=>[at-from,...g])
    for(const e of blows)if(near.every(g=>Math.abs(g[0]+from-clock(e.at))>.3))near.push([clock(e.at)-from,.6*min(1.3,.9*e.power+.3),0,.5,0])
    // The breath they come in on.
    const own=near.filter(([at])=>at>.25&&at<seconds)
    own.unshift([.02,1.1,0,.3,0])
    Object.assign(uniforms,sailFlight({name,seed:seed+57*tick,seconds,centres:looseFeathers(seed+tick).map(f=>f.middle),gusts:own}).uniforms)
  }
  return {list,uniforms,clock}
}

// How the vertices tell what they are: 8 to 9 a wing and how far back in it,
// 16 on a loose feather, 48 on the wake of one.
export const onWing=back=>8+back,onPlume=i=>16+i,onWake=i=>48+i

// GLSL. `airborne` puts a point of the resting shape in its place, `old` is how
// many seconds ago it let go. `airOf`: heat of a stroke on its way to the tips
// and load of the air. `heart` moves what hangs between the wings.
export function flightCode(list,fine){
  const number=x=>x.toFixed(5),wings=list.filter(f=>f.form==='wing'),sails=list.filter(f=>f.form==='sail')
  const each=(some,line)=>some.map(f=>`if(tick==${f.tick}.){${line(f.name)}}`).join('\n      ')
  // All feathers spring from the shoulder, one comes a little after the other.
  const seat=name=>`float back=way-8.,side=p.x<0.?-1.:1.,t=flown-${name}From,late=.08*back+.012*k,s=u*(1.-.3*back);vec3 at=vec3(side*${shoulder[0]},${shoulder[1]},0.);`
  return `
    uniform float flown;
    ${list.map(f=>`uniform float ${f.name}From;`+(f.form==='wing'?wingCarry(f.name,fine)+wingGive(f.name,{close:.1,part:.7}):sailCarry(f.name))).join('')}
    float ground(float y){y-=.09;return .09+.5*(y+sqrt(y*y+.02));}
    vec3 airborne(vec3 p,float u,float k,float way,float tick,float old){
      if(way<10.){
      ${each(wings,name=>`${seat(name)}
        vec3 q=${name}Give(p,at,side,${reach},s,.6*back,t-old,late);
        // What has let go flies on with the speed its feather had.
        if(old>0.)q+=(q-${name}Give(p,at,side,${reach},s,.6*back,t-old-.04,late))*7.*(1.-exp(-3.4*old));
        return q;`)}
      }else{
      ${each(sails,name=>`float t=flown-${name}From;
        if(way<47.5)p=${name}Carry(p,way-16.,u,t);
        else p+=${name}Row(way-48.,t-1.25*u-old).xyz*(1.-.45*u);
        p.y=ground(p.y);`)}
      }
      return p;
    }
    vec2 airOf(vec3 p,float u,float k,float way,float tick){
      if(way<10.){
      ${each(wings,name=>`${seat(name)}return vec2(${name}Flush(s,t-late),${name}Load(side,s,t-late));`)}
      }
      return vec2(0.);
    }
    // When a feather burns down, as shares of its window: from, for how long.
    vec2 burning(float way,float tick){
      ${wings.filter(f=>f.burns).map(({tick,burns:[from,long]})=>`if(way<10.&&tick==${tick}.)return vec2(${number(from)},${number(long)});`).join('\n      ')}
      return vec2(.66,.34);
    }
    vec3 heart(vec3 p,float start){
      ${wings.map(({name,start})=>`if(abs(start-${number(start)})<.0005)p=${name}Hold(p,vec3(0.,${shoulder[1]},0.),${reach},flown-${name}From);`).join('\n      ')}
      return p;
    }
`
}
