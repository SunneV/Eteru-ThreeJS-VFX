import {smooth} from '../plan.js'

// The world holds its breath for a spell. Everything around it goes dark while
// it is on its way, the blow throws its light over the place, and then the
// daylight comes back slowly. What shines itself is never dimmed.
const depths={quick:.3,normal:.52,heavy:.78,ultimate:.95}
const lead=.5,rest=1.35

export function strikeHush(marks,power,share=1){
  const depth=depths[power]*share
  // One blow lights the place up. A row of them must not make it blink.
  const light=marks.map(m=>marks.some(o=>o!==m&&Math.abs(o.at-m.at)<.8)?.3:.7)
  return t=>{
    let most=0
    for(const [i,{at,launch,hold}] of marks.entries()){
      const from=Math.max(launch-lead,at-1.5),age=t-at
      if(t<=from||age>=hold+rest)continue
      const now=age<0?smooth((t-from)/((at-from)*.82)):
        (1-light[i]*smooth(age/.045)*Math.exp(-age*6.5))*(1-smooth((age-hold-.12)/(rest-.12)))
      if(now>most)most=now
    }
    return most*depth
  }
}
