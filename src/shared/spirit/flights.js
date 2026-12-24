import {DataUtils,Vector4} from 'three'
import {lcg} from '../../core/rng.js'
import {spiritContacts} from '../spiritContacts.js'
import {givenAt,keptAt,wingGive,wingKept} from '../wingGive.js'
import {bodyAt,sailCarry,sailFlight,wingCarry,wingFlight} from '../wings/index.js'

// Wings of brush strokes. The gesture `wings` draws them at rest, here they get
// a body, muscles and air: the ink runs into the feathers while they unfold, the
// heaviest stroke lands on the blow of the score, then the ink leaves them from
// the shoulder out. The single feather `quill` swings down through the air. A
// score may ask for four of each, every one on its own flight.
const {min,max,cos,sin,hypot}=Math
export const wings=4
const joint=[0,-.52,0],reach=4.57,lead=.8,trail=-.38
// How far a feather gives way and how far out a wing gets that a stroke lays
// flat, as a share of its reach, see wingGive.js.
const give={bend:.6,close:.2,part:.35},edge=.92

// How each creature flies. size: slower the bigger it is, tempo: its clock, a
// moth lives faster than a crane, fold: where its closed wings lie, over the
// back like those of a butterfly or hanging. Wings that rise further than `high`
// close to a fir tree. `blow`: when the heaviest stroke lands, as a share of the
// gesture, for a pair that the next gesture is going to cover. The others are
// the options of wingFlight().
const up={fold:1.4,high:1.22,low:-.5,swing:.76,loose:.6,size:3.4},hung={...up,fold:-.62,high:1.12,low:-.36}
const creatures={
  2843:{...up,swing:.8},                                        // Wings After Rain
  2849:{...up,size:1.5,tempo:1.75,beats:4,swing:.72,loose:.9},  // Moon Moth
  2891:{...hung,size:6,beats:2,swing:.64,loose:.45},            // Feather Sanctuary
  2894:{...hung,size:5.6,beats:2,swing:.7,loose:.5},            // Abyss Awakening
  3542:{...up,size:2.4,tempo:1.25,swing:.68,low:-.1,blow:.37},  // Raven Rib, before the spiral
  3546:{...up,size:3.6,swing:.72,loose:.75},                    // Copper Bird
  3820:{...up,swing:.84},                                       // Scarlet Wildfire
  3835:{...up,size:2.6,beats:4,blow:.4},                        // Migration Arc
  3838:{...up,size:1.7,tempo:1.45,beats:4},                     // Swallow Curtain
  3847:{...up,size:1.2,tempo:1.9,beats:4,swing:.66,loose:.8},   // Twilight Sting
  3873:{...hung,size:4.2,swing:.86,loose:.9},                   // Dancing Sleeves
  3889:{...up,size:6,beats:2,swing:.62,loose:.4},               // Northern Lights
  3892:{...up,size:5,swing:.76},                                // Day of Burning Skies
  3894:{...up,size:2.6,tempo:1.25,beats:4,swing:.7},            // Flowers on Four Winds
  3900:{...hung,size:5.2,beats:2,swing:.7,loose:.45}            // Breath of First Light
}
const sizes={small:{...up,size:2.2},medium:up,epic:{...up,size:4.4}}

// The blow of a pair: where the score strikes while the wings stand open, else
// the moment the next gesture breaks out of them.
function blowOf(r,windows,beat,hits){
  const inside=at=>at>beat.start+.3*beat.span&&at<beat.start+.64*beat.span
  const hit=hits.filter(e=>inside(e.at)).sort((a,b)=>b.power-a.power)[0]
  const next=windows.map(b=>b.start+.14*b.span).filter(at=>at>beat.start+.14*beat.span)
  return hit?.at??next.find(inside)??beat.start+min(.52,max(.4,(next[0]-beat.start)/beat.span||0))*beat.span
}

// A feather is thrown up a little as it is drawn, and by what strikes near it.
function feather(r,beat,i,hits){
  const name='sail'+i,from=beat.start*r.duration,seconds=beat.span*r.duration
  const near=hits.map(e=>[e.at*r.duration-from,.7*e.power,.8,.2,0]).filter(([at])=>at>.25*seconds&&at<.8*seconds)
  const flight=sailFlight({name,seed:(r.seed??r.id??1)+57*i,seconds,centres:[[0,2.46,0,2.6]],gusts:[[.02,1.1,.25,.4,0],...near]})
  const {data,width}=flight.map.image
  // The same numbers as sailCarry() reads, for the motes.
  const at=(t,k)=>{
    const x=min(1,max(0,t/seconds))*(width-1),c=min(width-2,Math.floor(x)),u=x-c
    return DataUtils.fromHalfFloat(data[c*4+k])*(1-u)+DataUtils.fromHalfFloat(data[c*4+4+k])*u
  }
  return {beat,name,key:wings+1+i,flight,rate:r.duration,sails:true,at}
}

// Flights of one score. `of(beat)` is that of one gesture.
export function scoreFlights(r,windows){
  const beats=windows.filter(b=>b.shape==='wings').slice(0,wings),quills=windows.filter(b=>b.shape==='quill').slice(0,wings)
  const uniforms={},hits=beats.length||quills.length?spiritContacts(r):[]
  const size=r.scaleTag==='small'?.81:r.scaleTag==='medium'?.924:1
  const list=beats.map((beat,i)=>{
    const {tempo=1,blow:early,...build}=creatures[r.id]??sizes[r.scaleTag]??up,name='wing'+i
    const rate=r.duration*tempo,seconds=min(1-beat.start,1.1*beat.span)*rate,blow=(early?early*beat.span:blowOf(r,windows,beat,hits)-beat.start)*rate
    // They stay a little longer than their gesture, to be seen going.
    const leaves=min(.78*seconds,max(.68*beat.span*rate,blow+.36*Math.sqrt(build.size/4)))
    const flight=wingFlight({name,seed:(r.seed??r.id??1)+131*i,seconds,lead,trail,hits:[blow],leaves,...build})
    const turn=beat.rotation*Math.PI/180
    const pair={beat,name,key:i+1,flight,rate,leaves,opens:flight.plan.unfolds,turn,reach:reach*size,
      shoulder:[-joint[1]*size*sin(turn),2.46+joint[1]*size*cos(turn),0],dice:lcg((r.seed??r.id??1)*31+i)}
    Object.assign(uniforms,flight.uniforms,{
      [name+'Seat']:{value:new Vector4(pair.shoulder[0],pair.shoulder[1],pair.reach,turn)},
      [name+'Time']:{value:new Vector4(beat.start,rate,pair.opens,leaves)}})
    return pair
  })
  for(const [i,beat] of quills.entries()){
    const sail=feather(r,beat,i,hits)
    list.push(sail)
    Object.assign(uniforms,sail.flight.uniforms,{[sail.name+'Time']:{value:new Vector4(beat.start,sail.rate,0,0)}})
  }
  return {list,uniforms,of:beat=>list.find(pair=>pair.beat===beat)}
}

// A place of the resting wing at `t` seconds of the flight, the same as aloft()
// gives on the card. v: 0 the front edge, 1 the last feather, it comes `late`.
function carried({flight,shoulder,reach,turn},p,side,v,t,late){
  const c=cos(turn),s=sin(turn),X=p[0]-shoulder[0],Y=p[1]-shoulder[1]
  let x=X*c+Y*s,y=Y*c-X*s,z=p[2]
  const l=hypot(x,y),[w,deep,g]=givenAt(flight,side,min(1,l/reach),v,t,late,give),b=bodyAt(flight,t-late),a=w*side
  ;[x,y]=[g*(x*cos(a)-y*sin(a)),g*(x*sin(a)+y*cos(a))]
  z+=deep*l
  ;[y,z]=[y-b[1]*z,z+b[1]*y]
  ;[x,y]=[x-b[3]*y,y+b[3]*x+b[0]*reach]
  ;[x,y]=keptAt(x,y,reach,edge*reach)
  return [shoulder[0]+x*c-y*s,max(.04,shoulder[1]+x*s+y*c),z]
}

// A mote of a feather: when it lets go, where it is then and the speed it keeps
// from its feather. A few drip while the ink runs in, most are torn off by the
// strokes. `f` runs along the feather, `life` is a share of the effect.
export function shed(pair,p,[side,v],f,life,flight,born){
  if(pair.sails){
    const t=(born-pair.beat.start)*pair.rate,a=pair.at(t,3),x=p[0],y=p[1]-2.46
    return {at:[x*cos(a)-y*sin(a)+pair.at(t,0),max(.04,2.46+x*sin(a)+y*cos(a)+pair.at(t,1)),p[2]+pair.at(t,2)],flight,born}
  }
  const {dice,rate,opens,leaves,beat}=pair,strokes=pair.flight.plan.strokes,late=.09*v
  let t=opens*(.2+.8*f)+.3*dice()
  if(dice()<.68){
    const stroke=strokes[Math.floor(dice()*strokes.length)]
    t=stroke[0]+.1*f+.24*dice()-.09
  }
  t=min(max(.05,t),leaves+.2)
  const at=carried(pair,p,side,v,t,late),was=carried(pair,p,side,v,t-.05,late)
  const keeps=min(1,9/(hypot(at[0]-was[0],at[1]-was[1],at[2]-was[2])*20*rate*life/1.7+1e-6))*life*rate*20/1.7*.62
  return {at,flight:flight.map((x,k)=>.55*x+(at[k]-was[k])*keeps),born:beat.start+t/rate}
}

// GLSL. `air` of a vertex: side, place from the front edge to the last feather,
// which pair. For a single feather: how far the stroke runs along its shaft,
// where it starts, which feather. Without a flight all of it is 0 and the point
// stays where it is. `aloft` moves a point, `inked` tells how far the ink of a
// feather is: x share of its time, y its age in the units of the brush, z the
// heat of a stroke, w the load of the air.
export function flightCode(list,fine){
  if(!list.length)return ''
  const sails=list.filter(f=>f.sails),pairs=list.filter(f=>!f.sails)
  const each=line=>pairs.map(f=>`if(air.z==${f.key}.){${line(f.name)}}`).join('\n      ')
  return `
    attribute vec3 air;
    ${pairs.map(({name})=>`uniform vec4 ${name}Seat,${name}Time;${wingCarry(name,fine)}${wingGive(name,give)}`).join('')}${pairs.length?wingKept:''}${sails.map(({name})=>`uniform vec4 ${name}Time;${sailCarry(name)}`).join('')}
    vec3 aloft(vec3 p,float f){
      ${sails.map(({key,name:n})=>`if(air.z==${key}.)return ${n}Carry(p,0.,sat(air.y+air.x*f),(age-${n}Time.x)*${n}Time.y);`).join('\n      ')}
      ${each(n=>`
        vec4 seat=${n}Seat;
        mat2 turn=rot(seat.w);
        vec3 q=vec3(p.xy-seat.xy,p.z);
        q.xy=q.xy*turn;
        q=${n}Give(q,vec3(0.),air.x,seat.z,min(1.,length(q.xy)/seat.z),air.y,(age-${n}Time.x)*${n}Time.y,.09*air.y);
        q.xy=turn*wingKept(q.xy,seat.z,${edge}*seat.z)+seat.xy;
        return q;`)}
      return p;
    }
    vec4 inked(float f){
      ${each(n=>`
        vec4 take=${n}Time;
        float t=(age-take.x)*take.y,late=t-.09*air.y,s=f*(1.-.5*air.y);
        float drawn=sat((late-take.z*(.1*air.y+.62*f))/(.55*take.z));
        float gone=sat((late-take.w-.42*f*(${n}Take.x-take.w))/(.5*(${n}Take.x-take.w)));
        return vec4(t/${n}Take.x,.24*drawn+.46*gone,${n}Flush(s,late),${n}Load(air.x,s,late));`)}
      return vec4(0.);
    }
`
}
