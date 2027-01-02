import {dice} from '../../../core/formKit/recipe.js'
import {smooth,clamp} from '../motion.js'

// Project neighbouring beads apart along each edge once, before
// sampling the launch velocities. Keep the largest bead clear of the track down the midrib.
export function beadSeats(seed,count){
  const rng=dice(seed,817)
  const seats=Array.from({length:count},(_,i)=>({
    u:i?rng.range(.074,.92):.89,
    v:i?(i%2?1:-1)*rng.range(.726,.961):-.823,
    radius:i?rng.range(.034,.102):.191,
    adhesion:rng.range(.86,1.15),
    sideways:i?rng.range(-.46,.69):1.13
  }))
  const gap=(a,b)=>1.13*(a.radius+b.radius)/5.17
  for(const sign of [-1,1]){
    const edge=seats.slice(1).filter(d=>d.v*sign>0).sort((a,b)=>a.u-b.u)
    for(let i=1;i<edge.length;i++){
      const left=edge[i-1],right=edge[i]
      right.u=Math.max(right.u,left.u+gap(left,right))
    }
    let next=sign*seats[0].v>0?seats[0]:null
    for(let i=edge.length-1;i>=0;i--){
      const dot=edge[i]
      dot.u=Math.min(dot.u,next?next.u-gap(dot,next):.932)
      next=dot
    }
  }
  return seats
}

// Reject downward and returning strokes. A bead stays attached until
// the upward-moving blade brakes harder than gravity plus capillary hold.
// Compare successive samples at the same material point, including curl.
export function release(seats,sample,hit){
  const step=1/120
  const path=Array.from({length:48},(_,i)=>sample(hit+i*step,{}))
  for(const dot of seats){
    const x=5.17*dot.u-2.59,wing=.718*smooth(.83,2.46,x)
    const height=f=>f.stem*(1+.274*x)+f.curl*wing
    const limit=11.6+dot.adhesion*.39/dot.radius
    dot.leave=100
    dot.stem=dot.curl=dot.speed=0
    for(let i=2;i<path.length-2;i++){
      const before=height(path[i-2]),now=height(path[i]),after=height(path[i+2])
      const speed=(after-before)/(4*step)
      const brake=(2*now-before-after)/(4*step*step)
      if(speed<.56||brake<limit)continue
      dot.leave=hit+i*step
      dot.stem=path[i].stem
      dot.curl=path[i].curl
      dot.speed=clamp(speed+.31,.88,5.75)
      break
    }
  }
  return seats
}
