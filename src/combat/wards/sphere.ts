import * as T from 'three'
import {stream} from '../plan.js'
import {chips,clipLine,polygonOf,solid} from './pieces.js'

// Three ways to divide a dome. Every piece lies in its own tangent plane: a
// great circle is a straight line there, so neighbours fit without a gap.
const east=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0)
function tangent(centre,radius){
  const c=centre.clone().normalize(),x=new T.Vector3().crossVectors(Math.abs(c.y)>.9?east:up,c).normalize(),y=new T.Vector3().crossVectors(c,x)
  return {c,x,y,place:(u,v,z)=>new T.Vector3().copy(c).addScaledVector(x,u).addScaledVector(y,v).normalize().multiplyScalar(radius+z)}
}
const floorOf=(poly,f)=>clipLine(poly,f.x.y,f.y.y,f.c.y)

// Honeycomb with a will of its own: large and small cells pack each other
// into six sides without ever repeating. Around a hole the same division is
// broken glass: dust at the wound, long panes far from it, nothing evened out.
function cells(rng,count,radius,hole?){
  const mood=Math.floor(rng()*3),turn=rng()*6.28,sites=[]
  const base=Math.sqrt(2*Math.PI/count)*.86
  const wound=hole?.clone().normalize()
  const size=p=>wound?base*(.26+1.15*Math.min(1,p.distanceTo(wound)/1.25))*(.55+.9*rng()):base*(mood===0?.72+.75*Math.max(0,p.y):mood===1?1.35-.75*Math.max(0,p.y):.72+.62*(.5+.5*Math.sin(p.x*3.1+turn)*Math.cos(p.z*2.7+turn*2)))
  for(let i=0;i<count*28;i++){
    const y=-.22+1.22*rng(),a=rng()*6.2832,r=Math.sqrt(Math.max(0,1-y*y)),p=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)
    const own=size(p)
    if(sites.every(q=>p.distanceTo(q.p)>(own+q.own)*.5))sites.push({p,own})
  }
  function cellOf(site){
    const f=tangent(site.p,radius),far=site.own*2.2
    // Glass breaks along slanting lines, a comb does not.
    let poly=[[-far,-far],[far,-far],[far,far],[-far,far]]
    for(const other of sites){
      if(other===site||other.p.distanceTo(site.p)>(site.own+other.own)*2.1)continue
      const n=new T.Vector3().subVectors(site.p,other.p)
      poly=clipLine(poly,n.dot(f.x),n.dot(f.y),n.dot(f.c))
      if(poly.length<3)break
    }
    return {f,poly}
  }
  // One step towards even weights straightens the slivers.
  if(!wound)for(const [i,p] of sites.map(s=>{
    const {f,poly}=cellOf(s)
    if(poly.length<3)return s.p
    const {x,y}=polygonOf(poly)
    return f.place(x,y,0).normalize()
  }).entries())sites[i].p=p
  return sites.map(site=>{
    const {f,poly}=cellOf(site)
    return {poly:floorOf(poly,f),place:f.place,deep:wound?.05:.16+.16*rng(),lift:wound?0:-.05*rng()}
  })
}

// Cut stone: triangles with raised points, no two of the same size.
function facets(rng,detail,radius){
  const ball=new T.IcosahedronGeometry(1,detail),at=ball.attributes.position,moved=new Map(),out=[]
  const corner=i=>{
    const p=new T.Vector3().fromBufferAttribute(at,i),key=[p.x,p.y,p.z].map(v=>Math.round(v*1e4)).join()
    if(!moved.has(key)){
      const k=.52/(detail+1)
      moved.set(key,new T.Vector3(rng()-.5,(rng()-.5)*.8,rng()-.5).multiplyScalar(k).add(p).normalize())
    }
    return moved.get(key)
  }
  const turn=new T.Quaternion().setFromEuler(new T.Euler(rng()*3,rng()*6,rng()*3))
  for(let i=0;i<at.count;i+=3){
    const corners=[corner(i),corner(i+1),corner(i+2)].map(p=>p.clone().applyQuaternion(turn))
    const f=tangent(corners[0].clone().add(corners[1]).add(corners[2]),radius)
    const poly=floorOf(corners.map(p=>{const w=p.dot(f.c);return [p.dot(f.x)/w,p.dot(f.y)/w]}),f)
    out.push({poly,place:f.place,deep:.09,crest:radius*(.012+.03*rng())/(detail*.4+.4)})
  }
  ball.dispose()
  return out
}

// crackAt: the moment a piece gives way, baked once from all contacts, so
// forty hits cost no more than one.
export function domeGeometry(matter,{seed,radius,hits,center,compact}){
  const rng=stream(seed,901),hole=hits.at(-1)?.end.clone().sub(center)??new T.Vector3(0,radius,0)
  // A small dome is made of fewer pieces, not of smaller ones.
  const many=Math.max(.34,Math.min(1,(radius/5.4)**1.3))
  const pieces=matter==='hex'?cells(rng,(compact?90:210)*many,radius):matter==='prism'?facets(rng,compact||many<.6?2:4,radius):cells(rng,(compact?90:230)*many,radius,hole)
  const usable=pieces.filter(p=>p.poly.length>2&&polygonOf(p.poly).area>1e-5)
  const top=tangent(up,radius)
  const dust=chips(rng,compact?30:120,.045/radius).map(chip=>({...chip,place:top.place}))
  const geometry=solid([...usable,...dust],{thickness:.05,rng})
  const {hub,dice}=geometry.attributes,at=new Float32Array(hub.count).fill(1e5),p=new T.Vector3()
  const wounds=hits.map(e=>({point:e.end.clone().sub(center),reach:radius*(.16+.95*e.groupWard.damage),at:e.contact}))
  for(let i=0;i<hub.count;i++){
    p.fromBufferAttribute(hub,i)
    const own=dice.getX(i)
    for(const w of wounds){
      const gap=p.distanceTo(w.point)
      if(gap>w.reach*(.42+own*.7))continue
      at[i]=w.at+.05*gap+.03*own
      break
    }
  }
  geometry.setAttribute('crackAt',new T.BufferAttribute(at,1))
  return geometry
}
