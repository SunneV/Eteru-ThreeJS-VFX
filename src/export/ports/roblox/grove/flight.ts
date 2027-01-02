import {Vector3,Vector4} from 'three'
import {clamp,detach,release,smooth} from './load.js'
import {displacement} from './wind.js'

const {sin,cos}=Math
const tau=2*Math.PI
const frost=new Vector3(.84,.93,1)
const vec=(a,i)=>new Vector4().fromBufferAttribute(a,i)
const place=(v,b,f,y,d)=>v.set(b.x*f-b.z*d,y,b.z*f+b.x*d)

// The folded blade rotates about its midrib. Flecks use solid tetrahedra
// so a moving camera never sees the back of a flat particle.
function spin(out,turn,tilt,span,width){
  const c=cos(turn),s=sin(turn),t=sin(tilt)
  out.u.set(c,0,s).multiplyScalar(span*width)
  out.v.set(-s*t,cos(tilt),c*t).multiplyScalar(span)
  return true
}

function shoot(plant,u,a,i){
  const {height:h,reach,snow}=plant
  const p=vec(a.anchor,i),f=vec(a.flight,i),hue=vec(a.hue,i),rig=vec(a.elastic,i)
  const kind=hue.w
  const at=new Vector3(p.x,p.y,p.z)
  if(kind===2){
    const r=Math.min(h,reach*2.08)*(.0079+.018*f.w)*.32
    const color=u.glow.clone().lerp(frost,snow).multiplyScalar(.92)
    return {kind,color,r,sample(b,o){
      const angle=f.y*tau+b.time*.1*tau*(1+Math.floor(f.z*2))
      const gain=Math.min(h,reach*1.72)*.032
      o.p.set(sin(angle),cos(angle),sin(angle+f.z)).multiplyScalar(gain).add(at)
      o.p.x+=b.x*h*b.wind*b.gust*f.w*.113
      o.p.z+=b.z*h*b.wind*b.gust*f.w*.113
      const light=(.48+.38*sin(2*angle+f.x*tau))*smooth(0,.135,o.p.y/h)
      return spin(o,angle,angle*.5,r*light,1)
    }}
  }
  if(kind===1&&!snow)return
  const born=kind?detach(plant,at,rig.y,rig.w)+f.x*.43:1.55+f.x*4.54
  const life=kind?1.34+.91*f.y:2.48+f.y*1.25
  const r=h*(.006+.026*f.w)*(kind?.255:.5)
  const color=kind?frost:hue.x<0?u.light.clone().multiplyScalar(1+.23*f.z):new Vector3(hue.x,hue.y,hue.z)
  const anchor={x:p.x,y:p.y,z:p.z,flex:p.w,load:rig.y,trail:rig.w,thrust:rig.z}
  const span=Math.hypot(p.x,p.z)/reach,root=smooth(0,.21,p.y/h)
  at.y-=h*root*(rig.x+snow*(rig.y+.007*span*span+.006*p.w*root*plant.spring))
  return {kind,color,r,sample(b,o){
    const t=(b.time-born)/life
    if(t<=0||t>=1)return false
    const phase=t*12+f.y*6.28,turn=phase*(.76+f.z*.55)
    const glide=(.65+f.z*.57)*t*(1-t*.26),across=sin(phase)*.077+.31*(f.z-.5)
    const lift=t*(.14+.09*f.w+.12*cos(phase)-(.77+.21*kind)*t)
    place(o.p,b,h*b.wind*glide*(kind?.56:.83),h*lift,h*across*t)
    o.p.add(at).add(displacement(plant,anchor,b))
    const fade=smooth(0,.08,t)*(1-smooth(.72,1,t))*smooth(0,.044,o.p.y/h)
    const density=kind?snow*Math.min(1,release(b.wind)):(1-snow*.8)*smooth(.03,.89,b.wind)
    if(fade*density<.015)return false
    return spin(o,turn,sin(.91*phase+f.w*5)*1.35,r*Math.sqrt(fade*density),kind?1:.73)
  }}
}

function original(u,a,i){
  const p=vec(a.origin,i),f=vec(a.flight,i),seed=f.z
  const at=new Vector3(p.x,p.y,p.z),k=p.w
  const color=u.light.clone().lerp(u.glow,.18+.57*seed)
  if(k===4){
    const r=u.moteSize*(19+22*seed)*(.68+.52*u.shine)*.28
    return {kind:2,color,r,sample(b,o){
      const angle=b.time*.1*tau*f.y+f.x,v=u.moteWay
      place(o.p,b,sin(angle)*v.x+b.gust*v.w*b.wind*seed,cos(angle)*v.y,sin(angle+.3*f.x)*v.z).add(at)
      return spin(o,angle,angle*.5,r*(.58+.29*sin(b.time*.3*tau+f.x)),1)
    }}
  }
  if(k===2||k<2&&seed>u.density)return
  const size=u.size[k],r=Math.max(size.x,size.y)*.5*f.w
  return {kind:k===3?1:0,color,r,sample(b,o){
    const t=((b.time-f.x+10)%10)/f.y
    if(t<=0||t>=1)return false
    const [gain,path,sink,arc]=k===1?u.sliver:u.leaf
    const drive=(gain.x+gain.y*seed)*(gain.z+gain.w*b.wind)
    const glide=path.x+seed*2.5
    if(k===3)place(o.p,b,u.dewWay.x*t*b.wind,-u.dewWay.y*t*t,0)
    else if(k===1){
      place(o.p,b,drive*t**.78+sin(t*sink.x+seed*sink.y)*path.x,
        sin(t*Math.PI)*arc.z-path.y*t*t+sin(t*6+seed*7)*path.z,cos(t*sink.z+seed*sink.w)*path.w*t)
    }else{
      const loft=sink.w*sin(Math.min(t*3.2,Math.PI))*(.4+.26*seed)*Math.min(1.5,Math.max(.3,b.wind))
      place(o.p,b,drive*t**path.y+sin(t*glide+seed*12)*path.z*t,
        loft-(sink.x*t+sink.y*t*t)*(.85+.3*seed)+sin(t*glide*1.5+seed*6)*sink.z,
        cos(t*glide*.9+seed*9)*arc.x*t+(seed-arc.y)*arc.z*t)
    }
    o.p.add(at)
    const fade=smooth(0,.09,t)*(1-smooth(.74,1,t))*smooth(0,.48,o.p.y)
    if(fade<.015)return false
    const turn=t*(k===1?6.5:3.8+3*seed)+seed*tau
    return spin(o,turn,sin(t*glide+seed*4)*1.15,r*fade,Math.min(1,size.y/size.x))
  }}
}

export function falling(plant){
  const mesh=plant.group.getObjectByName('Drift'),items=[]
  if(!mesh)return items
  const {geometry:g,material}=mesh,a=g.attributes
  const u=Object.fromEntries(Object.entries<import('three').IUniform>(material.uniforms).map(([k,v])=>[k,v.value]))
  for(let i=0;i<g.instanceCount;i++){
    const item=a.anchor?shoot(plant,u,a,i):original(u,a,i)
    if(item)items.push(item)
  }
  return items
}
