import * as T from 'three'
import {sat,smooth,stream} from '../math.js'
import {classes} from './classes.js'

const {abs,min,max,sin,cos,PI}=Math
const TAU=2*PI

function envelope(units){
  const r={x:0,y:0,z:0}
  for(const ship of units){
    const radii=classes[ship.key].radii
    r.x=max(r.x,abs(ship.home[0]-units[0].home[0])+radii[0])
    r.y=max(r.y,abs(ship.home[1]-units[0].home[1])+radii[1])
    r.z=max(r.z,abs(ship.home[2]-units[0].home[2])+radii[2])
  }
  return r
}

// Separate the diving and climbing pairs in both transverse axes. The
// outgoing leg changes planes behind the target to expose the stern.
function strikeRun(plan,unit,rng){
  const {config:c,right}=plan
  const [x,y,z]=right[0].home
  const i=unit.index,d=x-unit.home[0]
  const bank=i%2?1:-1,altitude=i%4<2?-1:1
  const rank=Math.floor(i/4),hull=envelope(right)
  const wide=c.tactic==='raid',pincer=c.tactic==='pincer'
  const extra=rank*6+.67*rng(),r=classes[unit.key].radii
  const length=max(8,hull.x+r[0]+3.7+extra)
  const ceiling=hull.y+r[1]+3.2+extra
  const rim=hull.z+r[2]+3.2+extra
  const point=(dx,dy,dz)=>new T.Vector3(x+dx,y+dy*altitude,z+dz*bank)
  const side=wide?rim*.76:3.65+extra,high=wide?ceiling*.67:ceiling
  const bend=wide?rim*.95:rim*.65
  if(pincer||wide)return [
    new T.Vector3(...unit.home),point(-.61*d,.73*high,side*.88),
    point(-.67*length,high,side),point(.57*length,high*1.09,side*.87),
    point(1.28*length,.97*high,side*.85),point(1.58*length,.76*high,bend),
    point(1.31*length,.55*high,rim*1.24),point(.44*length,.41*high,rim*1.39),
    point(-.74*length,.51*high,rim*1.28),
    point(-.67*d,.78*high,rim*1.15),point(-1.09*d,.61*high,rim*.79)
  ]
  // A full revolution in the XZ plane. Separate inclination and radius
  // keep companions from flying the same wake on the return half.
  const path=[new T.Vector3(...unit.home)]
  const slope=.31+.23*rng(),ring=1.09+.084*i
  const band=.61+.57*(i%2)
  for(let n=0;n<11;n++){
    const a=PI*(.204+.157*n)
    path.push(point(-length*cos(a)*ring,ceiling*(band+slope*sin(a)),rim*sin(a)*ring))
  }
  path.push(point(-.65*d,ceiling*band,-.34*rim),point(-.83*d,ceiling*band,.91*rim))
  return path
}

export function approach(plan,unit){
  const {tactic,seed}=plan.config
  if(!unit.left||classes[unit.key].mass>1.3||!['raid','pincer','orbit'].includes(tactic))return null
  const rand=stream(seed,unit.id+935)
  const curve=new T.CatmullRomCurve3(strikeRun(plan,unit,rand))
  curve.arcLengthDivisions=360
  curve.updateArcLengths()
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const heading=new T.Vector3(),outgoing=new T.Vector3(),turn=new T.Vector3()
  const shift=rand()*.041+.016*(unit.index%2)
  const sense=unit.index%2?1:-1
  const tilt=rand()*.14-.07
  return function pass(progress,p,pose){
    const u=sat(progress*(1.-shift))
    curve.getPointAt(u,p)
    curve.getPointAt(max(0,u-.023),a)
    curve.getPointAt(min(1,u+.023),b)
    curve.getPointAt(min(1,u+.051),c)
    heading.subVectors(b,a).normalize()
    outgoing.subVectors(c,p).normalize()
    turn.crossVectors(heading,outgoing)
    const lean=1.07*Math.tanh(-turn.y*3.1)+.21*sense*sin(u*TAU*1.74)+tilt
    const inclination=Math.asin(max(-1,min(1,heading.y)))
    const yaw=Math.atan2(-heading.z,heading.x)
    const bank=smooth(u/.057)
    pose.set(bank*lean,bank*yaw,bank*inclination,'YZX')
    return .45+.3*abs(lean)+.21*sin(TAU*u)
  }
}
