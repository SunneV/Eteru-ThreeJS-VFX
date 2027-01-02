import {blow} from './accent.js'
import {trails} from './accentShot.js'

// A strong hit in one call: what gathers before it, the flash with its rings,
// the torn crown and, with `shell`, a shock dome (its share of the radius).
// hits: {at,spot,ground,radius,power}. `extra` are further lights.
export function strikes(a,hits,{gather=.8,bells=[[1.4,2.8,.6],[.7,2.8,1.6]],span=.8,shell=0,tall=.8,whole=false,extra=[]}={}){
  const cycle=a.uniforms.cycle.value,list=hits.map(h=>({spot:0,ground:1,radius:4,power:1,...h})),at=list.map(h=>h.at)
  a.lights([...extra,...list.flatMap(({at,spot,ground,radius,power})=>[...(gather?[{kind:'gather',spot,at,span:gather,radius:radius*.62,power:1.2*power}]:[]),
    ...blow(spot,ground,at,radius,at+.14/cycle,power)])])
  // What points sideways tears at the hit, not on the ground below it.
  if(bells)a.crown({spot:list.map(h=>a.uniforms.axis.value.y>.5?h.ground:h.spot),at,span,bells})
  if(shell)a.dome({spot:list.map(h=>whole?h.spot:h.ground),at,span:.7,radius:list.map(h=>h.radius*shell),tall,whole})
}

// A shot of the original from the hand to the hit: what gathers before it,
// its wake, the hit with its rings and crown, all the sparks. Gives the moment
// of the hit.
export function shoots(a,shot,debris,{radius=4.6,power=1,wake={},bells=[[1.5,2.8,.4],[1.1,2.4,1.1]],look={},shell=0,extra=[]}={}){
  const hit=a.when(shot.hit)
  a.lights([{kind:'gather',at:a.when(0,.08),span:.68,radius:2.5,power:1.3},{kind:'flash',at:a.when(0,.05),span:.4,radius:2.1},{kind:'wheel',at:a.when(0,.04),span:.45,radius:1.6,power:.8},...blow(1,2,hit,radius,a.when(shot.hit,.13),power),...extra])
  a.crown({spot:1,at:hit,span:.75,bells})
  if(shell)a.dome({spot:1,at:hit,span:.6,radius:radius*shell,whole:true,tall:1})
  trails(a,{count:10,wide:.3,length:.2,radius:.55,turns:1.1,...wake})
  a.sparks([{mode:'gather',at:a.when(0,.05),count:debris*.13,span:.6},{mode:'shed',spot:3,at:[a.when(.02),hit],count:debris*.35,span:1.1},{mode:'burst',spot:1,at:hit,count:debris*.4,span:1.5},{mode:'rise',spot:2,at:hit,count:debris*.12,span:2}],
    {throwOf:[12,.95,8,.22],pullOf:[2.4,.5,.7,0],shedOf:[1.1,.1,1.4,.4],airOf:[1.6,2.2,1,.5],stretch:7,...look})
  return hit
}

// Bodies that fall from the sky. rows: {from,to,at: moment of the hit, span:
// seconds of the fall}. Places: 0…n-1 where they land, n…2n-1 the bodies on
// their way, then the `more` places.
const f=x=>x.toFixed(4)
export function falls(rows,{more=[[0,.04,0]],ease=[.7,.3]}={}){
  const n=rows.length,vec=p=>`vec3(${p.map(f).join()})`
  const pick=(type,name,values)=>`${type} ${name}(float k){return ${values.map((v,i)=>`${i<values.length-1?`k<${i}.5?`:''}${v}`).join(':')};}\n`
  const spots=pick('vec3','footOf',rows.map(r=>vec(r.to)))+pick('vec3','topOf',rows.map(r=>vec(r.from)))+pick('vec2','timeOf',rows.map(r=>`vec2(${f(r.at)},${f(r.span)})`))+pick('vec3','moreOf',more.map(vec))+`
vec3 spot(float k,float t){
  if(k<${n-1}.5)return footOf(k);
  if(k>${2*n-1}.5)return moreOf(k-${2*n}.);
  k-=${n}.;
  vec2 w=timeOf(k);
  float b=ahead(t,w.x),q=b>.5*(cycle+w.y)?1.:clamp(1.-b/w.y,0.,1.);
  return mix(topOf(k),footOf(k),q*(${f(ease[0])}+${f(ease[1])}*q));
}
`
  const cycle=a=>a.uniforms.cycle.value
  return {spots,more:2*n,
    beads:(a,{radius=1.4,power=1.4}={})=>rows.map(({at,span},i)=>({kind:'bead',spot:n+i,at:at-span/cycle(a),span,radius,power})),
    tails:(a,look)=>a.tails(rows.map(({at,span},i)=>({spot:n+i,at:at-span/cycle(a),span})),look),
    sheds:(a,count,span=1)=>rows.map(({at,span:s},i)=>({mode:'shed',spot:n+i,at:[at-s/cycle(a),at],count:count/n,span})),
    bursts:(count,span=1.2)=>rows.map(({at},i)=>({mode:'burst',spot:i,at,count:count/n,span})),
    hits:(radius,more={})=>rows.map(({at},i)=>({at,spot:i,ground:i,radius:Array.isArray(radius)?radius[i]:radius,...more}))}
}
