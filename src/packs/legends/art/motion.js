import {TAU,arc,copy,point,radial,shift,up,Y,Z} from './mesh.js'

// Closed hexagonal fracture with an asymmetric shoulder.
export function shard({body,light},root,axis,r,tone,gain=1){
  if(r<.002)return
  const tip=shift(root,axis)
  const dir=copy(axis).normalize()
  const x=copy(dir).cross(Math.abs(dir.y)>.9?Z:Y).normalize(),z=copy(dir).cross(x)
  const section=i=>{
    const a=TAU*i/6
    const spoke=copy(x).multiplyScalar(r*Math.cos(a)).addScaledVector(z,r*Math.sin(a))
    return [shift(root,spoke,.78),shift(shift(root,axis,.71+.12*Math.sin(a)),spoke)]
  }
  let [a,b]=section(0)
  for(let i=0;i<6;i++){
    const [c,d]=section(i+1),weight=gain*(.57+.22*(i*3%5))
    body.facet(a,b,c,tone,weight,1)
    body.facet(b,c,d,tone,weight*1.08,1)
    body.facet(b,d,tip,Math.min(1,tone+.21),weight*1.36,1)
    body.facet(root,a,c,tone,gain*.48,1)
    if(i%2===0)light.streak(b,tip,r*.16,.92,gain*1.43)
    a=c;b=d
  }
}

// Ballistic trails sampled directly from the launch phase, independent of playback order.
export function burst(f,origin,age,spread,height,tone){
  if(age<0||age>1)return
  const {light,random,wind}=f
  for(let i=0;i<f.count(59);i++){
    const u=(age-.14*random(i+60))*(1.09+.51*random(i+430))
    if(u<=0||u>=1)continue
    const r=(.24+.76*random(i))*spread
    const reach=radial(i*2.4,r)
    const peak=height*(.13+.87*random(i+207))
    const path=s=>shift(up(shift(origin,reach,s),4*peak*s*(1-s)),wind,s*s*.12)
    const p=path(u)
    light.streak(path(Math.max(0,u-.047)),p,.024,tone,2.4*(1-u))
    if(i%3===0)light.flare(p,.078,tone,1.52*(1-u))
  }
}

export function sparks(f,at,growth,r,age,tone){
  const {light,random}=f
  for(let i=0;i<f.count(49);i++){
    const s=(random(i+71)+age*.81)%1
    const a=i*2.4+age
    const p=shift(at,radial(a,r*(.35+.72*random(i)),growth*s))
    const w=arc(s)
    light.flare(p,.095*w,tone,1.24*w,i%5?1:2)
  }
}

export function frame(path,u){
  const at=path(u)
  const forward=copy(path(u-.008)).sub(path(u+.008)).normalize()
  const side=copy(Y).cross(forward).normalize()
  const high=copy(forward).cross(side)
  return {at,forward,side,high,
    local:(x,y,z)=>shift(at,side,x).addScaledVector(high,y).addScaledVector(forward,z)}
}
