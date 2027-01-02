import {smooth} from '../plan.js'
import {calm,leading} from './post.js'

// The camera is a body too. It leans in while a blow comes, is thrown along it
// and swings back, and it trembles as long as a beam keeps pushing. Its reach
// follows the distance, so a wide shot is not still.
const early=.34

// Three waves that never meet again: a shake without a rhythm. It is a
// function of time, so a scrubbed timeline shakes the same way.
const tremble=(t,k)=>.52*Math.sin(t*41+k)+.31*Math.sin(t*67+k*1.7)+.17*Math.sin(t*103+k*2.9)

// How hard the ground shakes at `age` seconds after the contact.
export function tremor(age,hold){
  if(age<0)return .1*smooth(1+age/early)**2
  const blow=Math.exp(-age*4.4),push=hold>.05?.36*smooth(age/.12)*(1-smooth((age-hold)/.35)):0
  return Math.max(blow,push)
}

export function strikeKick(marks,delay=0){
  return (camera,t)=>{
    if(calm)return camera
    const mark=leading(marks,t,delay+early,.95)??marks.find(m=>t>=m.at&&t<m.at+m.hold+.35)
    if(!mark)return camera
    // A beam that still pushes keeps the ground trembling under the next blow.
    const age=t-mark.at,{shake,heading}=mark,power=Math.max(...marks.map(m=>t-m.at<-early||t-m.at>m.hold+.95?0:tremor(t-m.at,m.hold)*m.shake))
    const [ex,ey,ez]=camera.eye,[ax,ay,az]=camera.aim
    const span=Math.hypot(ex-ax,ey-ay,ez-az),reach=span*.0125*shake,sway=span*.0105*power
    // Thrown along the blow once, then only the ground is left to shake it.
    const thrown=age<0?0:1.7*reach*Math.exp(-age*9)*smooth(age/.03)
    camera.eye=[ex+heading.x*thrown+sway*tremble(t,1),Math.max(.4,ey+.8*sway*tremble(t,2)),ez+heading.z*thrown+sway*tremble(t,3)]
    camera.aim=[ax+heading.x*thrown*.45+.6*sway*tremble(t,4),ay+.7*sway*tremble(t,5),az+heading.z*thrown*.45+.6*sway*tremble(t,6)]
    camera.fov*=age<0?1-.045*shake*smooth(1+age/(delay+early)):
      1+.05*shake*Math.exp(-age*6)*smooth(age/.05)-.045*shake*Math.exp(-age*24)
    camera.roll=(camera.roll??0)+1.15*power*tremble(t,7)
    return camera
  }
}
