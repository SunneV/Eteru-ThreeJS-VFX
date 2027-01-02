import {gate} from './gate.js'
import {streams} from './streams.js'
import {buffer} from './mesh.js'

function identify(object,material,count){
  if(count!==1||!object.isMesh||!material.isShaderMaterial||!material.transparent)return
  const g=object.geometry,{position,gateInfo,paint,flow}=g.attributes,u=material.uniforms
  if(!position?.array||position.itemSize!==3||!u?.ink?.value?.isColor||!u.ray?.value?.isColor||
    !u.star?.value?.isColor||!u.t||!u.phase||!u.chaos||!u.mode||!u.strength||!u.level)return
  const vs=material.vertexShader
  if(!g.index&&position.count%6===0&&gateInfo?.itemSize===4&&gateInfo.count===position.count&&
    gateInfo.array&&vs.includes('attribute vec4 gateInfo'))return gate
  if(g.index&&position.count%2===0&&paint?.itemSize===4&&flow?.itemSize===3&&
    paint.count===position.count&&flow.count===position.count&&paint.array&&flow.array&&
    vs.includes('attribute vec4 paint')&&vs.includes('attribute vec3 flow'))return streams
}

// The discovery pass observes changing draw ranges. Freeze the resulting
// islands only at topology selection, never on a possibly empty first frame.
export function portalSource(object,material,count){
  const adapter=identify(object,material,count)
  if(!adapter)return null
  const geometry=object.geometry,source=material.uniforms,keys=Object.keys(source),u:Record<string,unknown> & {strength?:number,uPlayEnvelope?:number}={}
  const budget=adapter===gate?[240,520,1100,1720]:[360,840,1800,2880]
  const groups=new Map(),slots=[],tiers=[]
  const probe=buffer(2,new Uint16Array(),[])
  const overflow=[]
  let current=probe,peak=0,used=0
  function observe(key,first,last,rank,taper=false){
    if(!Number.isFinite(rank))return
    let group=groups.get(key)
    if(current!==probe){
      const s=group?.slots[group.count++]
      if(s?.selected){s.first=first;s.last=last}
      else if(adapter===streams&&used<current.slots.length){
        const row=overflow[used]??={}
        row.first=first;row.last=last;row.key=key
        used++
      }
      return
    }
    if(!group){group={count:0,slots:[]};groups.set(key,group)}
    const i=group.count++
    let s=group.slots[i]
    if(!s){
      s={key,rank:0,taper}
      slots.push(s)
      group.slots.push(s)
    }
    s.first=first;s.last=last
    s.taper&&=taper
    s.rank=Math.max(s.rank,rank)
    if(rank<=peak)return
    peak=rank
    const p=geometry.attributes.position.array
    probe.put(0,p[first*3],p[first*3+1],p[first*3+2],0,1,1,1)
    probe.put(1,p[last*3],p[last*3+1],p[last*3+2],0,1,1,1)
  }
  // Chain lengths can change between survey probes. Borrow a dormant tube,
  // never a flare or a neighbouring section of an already visible stroke.
  function recover({first,last,key}){
    let best,distance=Infinity
    for(const {s} of current.slots){
      if(s.first>=0||(s.key===0)!==(key===0))continue
      const d=Math.abs(s.key-key)
      if(d<distance){distance=d;best=s}
    }
    if(best){best.first=first;best.last=last}
  }
  function read(){
    for(const k of keys)u[k]=source[k].value
    current.begin(object.matrixWorld.elements,u)
    if(!(u.strength>0)||u.uPlayEnvelope===0||!(geometry.drawRange.count>0))return
    peak=used=0
    for(const g of groups.values())g.count=0
    if(current!==probe)for(const {s} of current.slots)s.first=-1
    adapter.scan(geometry,observe)
    for(let i=0;i<used;i++)recover(overflow[i])
    if(current!==probe)for(const row of current.slots){
      if(row.s.first>=0)adapter.render(row,geometry.attributes,u,current)
    }
  }
  function build(){
    if(!tiers.length&&slots.length){
      // Narrow peaks of short strokes or lights can fall between probes.
      // Leave a bounded reserve in dense fields, inside the vertex budget.
      if(adapter===streams){
        const lights=groups.get(0)?.slots.length??0
        const short=slots.filter(s=>s.key>=6&&s.key<=10).length
        const extra=slots.length>=128&&short>=8?Math.ceil(slots.length*.22):0
        for(let i=0;i<extra;i++)slots.push({key:8,rank:.05,taper:true})
        if(lights>12)for(let i=0;i<Math.ceil(.08*lights);i++)slots.push({key:0,rank:.05})
      }
      for(let i=0;i<budget.length;i++)tiers.push(adapter.build(slots,budget[i],i))
    }
    return tiers
  }
  function select(a,level){
    current=build()[level]??probe
    for(const s of slots)s.selected=false
    for(const {s} of current.slots)s.selected=true
    const {n,indices,world,colors}=current
    Object.assign(a,{n,indices,world,colors,offset:0})
  }
  return {portal:true,geometry,additive:true,select,read,get tiers(){return build()}}
}

export function appendPortals(items,limit,append){
  const rows=items.filter(a=>a.volume?.portal&&a.weight[0]>0)
  const budget=Math.floor(limit*.5)
  let used=0
  for(let i=0;i<rows.length;i++){
    const a=rows[i],tiers=a.volume.tiers
    const cap=(budget-used)/(rows.length-i)
    const level=tiers.findLastIndex(t=>t.n<=cap)
    if(level<0)continue
    a.volume.select(a,level)
    const vertices=Uint16Array.from({length:a.n},(_,j)=>j)
    a.pool=[0];a.unit=a.cost=a.budget=a.n
    append(a,[0],{vertices,indices:a.indices})
    used+=a.n
  }
  return used
}
