import {girth} from './girth.js'
import {distribute,weightOf} from './load.js'

// A junction owns a single bending weight. A child always starts with its
// parent's weight, even where an outgoing shoot has a very different gauge.
// The joint belongs to the layout, independent of how finely it is tessellated.
const mix=(a,b,t)=>a+(b-a)*t
export const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const signature=p=>p.map(x=>Math.round(x*1e6)).join(',')
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

export function weightAt(stem,t){
  const u=t*(stem.weights.length-1)
  const a=Math.max(0,Math.min(Math.floor(u),stem.weights.length-2))
  return mix(stem.weights[a],stem.weights[a+1],u-a)
}

function nearest(spans,p){
  let limit=Infinity,best
  const [x,y,z]=p
  for(const s of spans){
    const {a,dx,dy,dz,inv}=s,u=x-a[0],v=y-a[1],w=z-a[2]
    const t=Math.max(0,Math.min(1,(u*dx+v*dy+w*dz)*inv))
    const sq=(u-t*dx)**2+(v-t*dy)**2+(w-t*dz)**2
    if(sq>=limit)continue
    limit=sq
    best={s,t}
  }
  if(!best)return
  const {s,t}=best
  return {owner:s.owner,t:mix(s.t0,s.t1,t),at:lerp(s.a,s.b,t),weight:mix(s.start,s.end,t),radius:mix(s.r,s.tip,t),
    gap:Math.sqrt(limit),order:s.order}
}

function bindPath(stem,joints,parent,end,radius,order,bones,height,spans?){
  const {path}=stem,n=path.length-1,weights=[]
  const lengths=[0]
  for(let i=1;i<=n;i++)lengths[i]=lengths[i-1]+length(path[i],path[i-1])
  const total=Math.max(1e-7,lengths[n])
  stem.length=total
  const bone=weightOf(stem,parent,height)
  bones.push(bone)
  bone.knots=[]
  for(let i=0;i<=n;i++){
    const at=path[i],key=signature(at),u=lengths[i]/total
    let knot=joints.get(key)
    const r=stem.profile?girth(stem,i/n):mix(radius,stem.tip??radius*.12,u)
    if(!knot){
      const weight=mix(parent?.weight??0,end,u*u*(1.55-.55*u))
      knot={owner:bone,t:i/n,at,weight,radius:r,order,gap:0}
      joints.set(key,knot)
    }
    bone.knots.push(knot)
    weights.push(knot.weight)
    if(i&&spans){
      const a=path[i-1],dx=at[0]-a[0],dy=at[1]-a[1],dz=at[2]-a[2]
      spans.push({owner:bone,t0:(i-1)/n,t1:i/n,a,b:at,dx,dy,dz,inv:1/Math.max(1e-15,dx*dx+dy*dy+dz*dz),
        start:weights[i-1],end:knot.weight,order,r:stem.profile?girth(stem,(i-1)/n):mix(radius,stem.tip,lengths[i-1]/total),tip:r})
    }
  }
  stem.weights=weights
  stem.order=order
}

export function link({branches,sprays,accents,clouds},height){
  const joints=new Map(),spans=[],bones=[],leaves=[]
  const support=p=>joints.get(signature(p))??nearest(spans,p)
  for(const b of branches){
    const start=b.path[0]
    const grounded=start[1]<.016*height||b.bark==='root'
    const parent=grounded?null:support(start)
    const join=b.bark==='root'?joints.get(signature(start)):parent
    const order=parent?parent.order+1:0
    const gauge=Math.min(1,Math.sqrt(b.base/height)*4.7)
    const give=(b.flex??.32)*(.88-.65*gauge)
    const end=Math.min(.71,(parent?.weight??0)+give)
    bindPath(b,joints,parent,end,b.base,order,bones,height,spans)
    if(join){
      b.socket=join.radius
      const {path}=join.owner.stem
      const k=join.t*(path.length-1)
      const before=path[Math.max(0,Math.ceil(k)-1)],after=path[Math.min(path.length-1,Math.floor(k)+1)]
      const axis=after.map((v,i)=>v-before[i])
      const norm=Math.hypot(...axis)
      if(norm>1e-6&&join.gap<join.radius*1.6){
        b.junction={at:join.at,axis:axis.map(v=>v/norm),end:join.t>.995}
      }
    }
  }
  for(const s of sprays){
    const parent=s.fixed?null:support(s.path[0])
    const give=(s.flex??.85)*.60
    const end=Math.min(1,(parent?.weight??0)+give)
    bindPath(s,joints,parent,end,s.width*.03,(parent?.order??0)+1,bones,height)
  }
  for(const item of [...accents,...clouds]){
    const anchor=item.fixed?null:support(item.at)
    item.weight=anchor?.weight??0
    leaves.push([item,anchor])
  }
  distribute(bones,leaves,height)
  return support
}
