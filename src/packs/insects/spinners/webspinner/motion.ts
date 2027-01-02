import {bell,hz,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {duration,hit,start,finish} from './score.js'

export const base=1.573
export function bark(x,z,p){
  return base+.021*Math.sin(x*3.71+z*2.39+p.bark)+.047*Math.sin(z*7.61+x*.67)
    +.013*Math.sin(13.71*z+x*2.87)-.013*z*z
}

// Four slow forward strides lengthen the roof. On retreat the feet reuse
// the same solid footholds in reverse but the body trails the new direction.
const gait=route([
  [0,0],[.44,0],[.831,.5],[1.382,1],[start,1],[2.537,1.5],[3.423,2.034],
  [4.243,2.5],[5.173,3.014],[6.201,3.621],[hit,4],[7.016,4],
  [8.207,4.62],[8.93,5],[9.431,5],[9.78,4.53],[10.078,3.65],
  [10.394,2.5],[10.69,1.5],[11.177,.414],[11.713,0],[duration,0]
])

export function spin(p,power){
  const mass=p.load*power,rate=Math.sqrt(mass),keys=[]
  const head=joint(),tilt=joint(),brace=joint(),tail=joint(),flex=joint(),bounce=joint(),pull=joint()
  const base={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,walk:0,wave:0,turn:0,look:0,
    bend:0,sweep:0,air:0,pulse:0,reel:0,anchor:0,sag:0}
  let wasX=0,last=0
  return track(duration,base,(t,f)=>{
    gait(t,keys)
    const w=keys[0],phase=w*Math.PI*2,s=t*p.rhythm
    const retreat=smooth(9.27,9.757,t)*(1-smooth(11.02,11.83,t))
    const lay=smooth(start-.38,start,t)*(1-smooth(finish,finish+.428,t))
    const cycle=cycles(p,t)*Math.PI*2
    const pinch=bell((t-hit)*14.)
    const tension=pull.step(.064*lay*Math.cos(cycle-.74)-.19*pinch,216,14,mass)
    const sway=.046*Math.sin(phase)+.033*Math.sin(cycle)*lay
    const roll=.071*Math.sin(phase-.484)+.132*lay*Math.sin(cycle+.278)
    const push=bell((t-hit-.176)*9.93)
    const x=-1.482+.45*w
    // At rest on frame zero. The first position is not a displacement.
    const v=t>0?(x-wasX)*hz:0
    if(t>0)tail.kick(-.552*(v-last))
    wasX=x
    last=v
    f.walk=w
    f.wave=s
    f.anchor=lay
    f.x=x+.033*Math.sin(2*phase)+.61*tension-.064*push+.019*Math.cos(s*4.42)
    f.z=p.path*sway+.077*retreat*Math.sin(s*4.83)
    f.pulse=bounce.step(-.036*Math.sin(2*phase)+.051*lay*Math.cos(cycle)-.17*pinch*mass,287,17,mass)
    f.y=bark(x,f.z,p)+p.size*(.311+f.pulse-.046*retreat+.021*Math.cos(s*5.11))
    f.bank=brace.step(roll,386,19,mass)
    f.pitch=.037+.043*Math.cos(phase)+.064*lay*Math.sin(cycle+.61)-.087*pinch
    f.yaw=.041*Math.sin(phase+1.317)+.044*lay*Math.sin(cycle)
    f.turn=head.step(.217*lay*Math.sin(cycle-.39)+.139*Math.sin(4.716*s),287,19,mass)
    f.look=tilt.step(-.194*lay*Math.cos(cycle)+.084*Math.sin(s*4.39)+.213*pinch,268,22,rate)
    f.bend=tail.step(.112*Math.sin(phase+.539)+.092*Math.cos(4.27*s)-.084*retreat,173,9.96,mass)
    f.sweep=lay*Math.sin(cycle+.11)
    f.reel=retreat
    f.air=.047*Math.cos(s*4.743)+.087*push
    f.sag=flex.step(-.043*lay-.088*tension-.161*pinch+.078*push,183,8.7,rate)
  })
}

// The same number of complete casts on every detail level. The long
// reinforcing stroke lands on the bark at the score impact for every seed.
export function cycles(p,t){
  const before=Math.round(p.count*.671)
  if(t<=start)return 0
  if(t>=finish)return p.count
  if(t===hit)return before
  const u=t<hit?before*(t-start)/(hit-start):before+(p.count-before)*(t-hit)/(finish-hit)
  // Vary the duration of a reach and return without shifting the
  // reinforcing stamp at the score impact away from its integer stroke.
  const linger=Math.sin(Math.PI*u)**2
  return u+linger*(.029*Math.sin(1.913*u+p.pattern)-.019*Math.cos(2.1*u))
}
