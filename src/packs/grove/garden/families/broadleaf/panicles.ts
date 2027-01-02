import {ink,samplePath,tau} from '../../mesh/geometry.js'

const axisGreen=ink('#899451'),rose=ink('#d84b58'),saffron=ink('#c16515')
const shadow=ink('#9485bd'),throat=ink('#783993'),pollen=ink('#ffe3a2')
const spiral=tau*(3-Math.sqrt(5))*.5
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

// Each flower faces outwards from its own short pedicel. The standard
// has a notch in the centre. Folded wings meet at the projecting keel.
const wing=[[0,.48,.42],[.22,.56,.45],[.43,.49,.48],[.54,.28,.51],
  [.48,.08,.54],[.31,-.02,.58],[.43,-.14,.79],[.32,-.33,.81],[0,-.43,1.02]]
const pea=wing.concat(wing.slice(1,-1).reverse().map(([x,y,z])=>[-x,y,z]))
const horse=Array.from({length:15},(_,i)=>{
  const a=i*tau/15,r=i%3?.56:.29
  return [r*Math.sin(a),r*Math.cos(a),.76-.24*r+.16*Math.cos(a+.9)]
})

function flower({out,lod},joint,ray,width,pigment,mark,candle,fall,shade){
  const {axis,at,weight,rig}=joint
  const side=ray.clone().cross(axis)
  const front=ray.clone().addScaledVector(axis,fall).normalize()
  const above=front.clone().cross(side)
  if(candle)above.negate()
  const rim=candle?horse:pea
  const vertex=(x,y,z,n,tone,color)=>{
    const p=at.clone().addScaledVector(front,width*z).addScaledVector(above,width*y).addScaledVector(side,width*x)
    return out.point(p,n,.5+x*.8,.5+y*.79,3,tone+shade,weight+.039*z,.11,color,rig)
  }
  const base=vertex(0,0,0,ray.clone().negate(),-.18,mix(mark,pigment,.54))
  const center=vertex(0,0,.62,front,-.06,mark)
  const step=lod>1?2:1
  let prev
  for(let i=0;i<rim.length;i+=step){
    const [x,y,z]=rim[i]
    const normal=front.clone().multiplyScalar(.51).addScaledVector(side,x*1.47).addScaledVector(above,y*1.6).normalize()
    const id=vertex(x,y,z,normal,.088+.12*y,pigment)
    if(i){
      out.triangle(center,prev,id)
      out.triangle(base,id,prev)
    }
    prev=id
  }
  out.triangle(center,prev,center+1)
  out.triangle(base,center+1,prev)
  if(lod)return
  // Small patches of warm pollen catch the light inside the cool throat.
  const k=vertex(0,.23,.65,front,.06,pollen)
  vertex(-.18,.06,.74,front,.05,mark)
  vertex(.16,.045,.72,front,.11,mark)
  vertex(0,-.26,candle?.73:1.04,front,.17,mix(pollen,pigment,.67))
  out.quad(k,k+1,k+2,k+3)
}

export function panicle(ctx,stem){
  const {s,lod,rgb,random}=ctx
  const candle=s.botany==='candle',gold=s.botany==='gold'
  const mark=candle?rose:gold?saffron:throat
  const turn=random()*tau
  const count=Math.ceil(s.count*[1,.81,.56,.44][lod])
  const guide=samplePath(s.path,count,s.side)
  stem({...ctx,rgb:axisGreen},guide)
  for(let i=1;i<=count;i++){
    const node=guide[i],{axis,cross,t}=node
    const a=turn+spiral*i+(random()-.5)*.84
    const ray=cross.clone().applyAxisAngle(axis,a)
    const size=s.width*(.77+.39*random())*(lod>1?1.18:1)
    const taper=candle?.57-.34*t:gold?.54-.27*t:.63-.44*t**1.5
    const fall=candle?.13+.32*t:.17+.61*t+.21*random()
    const pigment=candle?mix(shadow,rgb,.51+.49*t):mix(mark,rgb,.63+.35*random())
    if(!lod&&!candle&&i%5===3&&random()<.38)continue
    flower(ctx,node,ray,size*taper,pigment,mark,candle,fall,(random()-.51)*.21+.11*t)
  }
}
