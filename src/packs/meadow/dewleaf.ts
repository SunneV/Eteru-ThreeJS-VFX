import {Group,Vector4} from 'three'
import {dice} from '../../core/formKit/recipe.js'
import {joint,track,smooth,bell,hz} from '../../shared/meadow/motion.js'
import {leaf} from '../../shared/meadow/blade/leaf.js'
import {beads} from '../../shared/meadow/blade/dew.js'
import {dew} from './list.js'
import {rain} from './rain.js'
import {contactLight,release} from './lens.js'

export function plan(seed){
  const rng=dice(seed,269)
  return {count:rng.int(...dew.seed.count as Parameters<typeof rng.int>),layout:rng.int(0,dew.seed.layout-1),
    direction:rng.sign(),size:rng.range(.931,1.076),path:rng.range(.68,1.25),
    rhythm:rng.range(.711,1.19),pattern:rng.range(0,40)}
}

// Each impact propagates out along the rib. The softer tip stores energy
// while the stem is already on its way back up.
export function bounce(p,power){
  const bend=joint(),tip=joint()
  const {duration,hit,echoes}=dew,first=echoes[0][0]
  return track(duration,{stem:0,curl:0,reach:0},(t,f)=>{
    const breeze=Math.sin(3.12*t*p.rhythm+p.pattern)
    const impact=Math.round(t*hz)
    if(impact===Math.ceil(first*hz))bend.kick(-1.54*power)
    if(impact===Math.ceil(hit*hz))bend.kick(-5.83*power)
    if(impact===Math.ceil((hit+release)*hz)+1)tip.kick(1.056*Math.cbrt(power))
    const tail=Math.max(0,t-hit)
    const weight=.082*power*(1-Math.exp(-tail*13))*Math.exp(-tail*1.72)
    const hem=.128*bell((t-hit-release+.297)*3.76)*p.path
    f.stem=bend.step(.041*breeze-weight-hem,167,5.83,p.size)
    f.curl=tip.step(.923*f.stem+.106*breeze+.023*Math.sin(t*7.9)-hem,98,5.11,p.size)
    f.reach=smooth(.028,1.086,t)*(1-smooth(duration-1.58,duration-.031,t))
  })
}
export default function show(s){
  const sample=bounce(s.own,s.power),state={},axis=new Group()
  const values=new Vector4()
  s.uniforms.uLeaf={value:values}
  axis.scale.setScalar(s.own.size)
  s.group.add(axis)
  const stage={...s,group:axis}
  leaf(stage,contactLight)
  beads(stage,sample)
  const water=rain(stage,sample)
  return t=>{
    const f=sample(t,state),pulse=bell((t-s.hit-.163)*8.)
    water(t)
    values.set(f.stem,f.curl,f.reach,100)
    s.group.visible=f.reach>.0001
    s.light.intensity=(1.03+2.18*pulse)*f.reach
    s.picture.hush*=.23
    s.picture.blur=0
    s.picture.shaft=.047*pulse
  }
}
