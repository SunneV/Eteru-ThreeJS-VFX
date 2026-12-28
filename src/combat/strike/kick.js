import {smooth} from '../plan.js'

// The camera is a body too. It leans in while a blow comes, is thrown along it
// and swings back. Its reach follows the distance, so a wide shot is not still.
const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false

export function strikeKick(marks,delay=0){
  return (camera,t)=>{
    if(calm)return camera
    let mark=null
    for(const m of marks)if(t>=m.at-delay-.32&&t<m.at+.75)mark=m
    if(!mark)return camera
    const age=t-mark.at,{force,heading}=mark
    if(age<0){
      camera.fov*=1-.035*force*smooth((age+delay+.32)/(delay+.3))
      return camera
    }
    const [ex,ey,ez]=camera.eye,[ax,ay,az]=camera.aim
    const reach=Math.hypot(ex-ax,ey-ay,ez-az)*.0125*force
    const fall=Math.exp(-age*7.2),swing=fall*Math.cos(age*62),cross=fall*Math.sin(age*47)
    const push=reach*(1.5*Math.exp(-age*11)+.5*swing)
    camera.eye=[ex+heading.x*push,Math.max(.4,ey+reach*.75*cross),ez+heading.z*push]
    camera.aim=[ax+heading.x*push*.45,ay-reach*.5*cross,az+heading.z*push*.45]
    camera.fov*=1+.045*force*fall-.035*force*Math.exp(-age*26)
    camera.roll=(camera.roll??0)+1.25*force*cross
    return camera
  }
}
