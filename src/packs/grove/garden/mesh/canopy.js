import {impression} from '../paint/impressions.js'
import {InstancedBufferGeometry,InstancedInterleavedBuffer,InterleavedBufferAttribute,Float32BufferAttribute,Vector3} from 'three'
import {clamp,ink,stream,tangent,tau,up,vec} from './geometry.js'

const z=new Vector3(0,0,1)
const golden=2.39996323

// Rotate a unit sphere into the local ellipsoid. Positions and brush axes
// transform with the radii, surface normals with the inverse radii.
export function lobe({at,radii,tilt=0,turn=0}){
  const center=vec(at),size=vec(radii)
  const turnOut=v=>v.applyAxisAngle(z,tilt).applyAxisAngle(up,turn)
  const axis=v=>turnOut(v.clone().multiply(size))
  const normal=v=>turnOut(v.clone().divide(size)).normalize()
  return {center,size,axis,normal}
}

function patchBuffer(data){
  if(!data.length)return null
  // A diagonal rib lifts the middle of a spray and lets the tips fall
  // away on either side. Both triangles share the rib and its UVs.
  const g=new InstancedBufferGeometry()
  g.setIndex([0,2,1,2,3,1])
  g.setAttribute('position',new Float32BufferAttribute([
    -.48,.52,-.29, .51,.49,.11, -.52,-.49,.11, .45,-.54,-.27
  ],3))
  g.setAttribute('uv',new Float32BufferAttribute([0,1,1,1,0,0,1,0],2))
  const buf=new InstancedInterleavedBuffer(new Float32Array(data),24)
  ;['centerSize','alongShade','acrossFlex','faceLoad','tintKind','elastic'].forEach((name,i)=>{
    g.setAttribute(name,new InterleavedBufferAttribute(buf,4,i*4))
  })
  g.instanceCount=data.length/24
  return g
}

// Inner and outer sprays grow at staggered points. A third, overhanging
// spray keeps the volume from above. Single leaves break up the silhouette.
export function canopyGeometry(plant,lod,density,allowance=Infinity){
  const {stream:seed,clouds,height}=plant
  let cover=0
  const data=[],share=[1,.66,.295,.185][lod]
  const strokes=clouds.map(({radii:[x,y,z],density=1})=>{
    const area=(x*y+y*z+x*z)/(height*height)
    return Math.min(544,36+Math.sqrt(area)*624)*Math.max(.35,Math.min(1.7,density))
  })
  // Flower heads share much of their interior. Retain the same painted
  // area with wider marks there, leaving headroom for the depth pass.
  const dense=plant.refined&&['shrubs','flowers'].includes(plant.garden.group)
  const limit=dense?7480:9050
  const total=strokes.reduce((a,b)=>a+b,0)
  const budget=Math.min(1,limit/Math.max(1,total))
  // Pairs, exterior leaves and occasional horizontal strokes use at most
  // one quad per mark plus rounding. Redistribute before sampling, so all
  // lobes remain populated even when a long curtain uses most of the budget.
  const floor=lod>1?6:11
  const slots=Math.floor(allowance/4)-(floor+2)*clouds.length
  const fill=Math.min(1,Math.max(0,slots)/Math.max(1,total*budget*share*density**.56))
  const gain=1+.22*(1-fill)
  for(const [i,c] of clouds.entries()){
    const {form='leaf',shade=0,color,flex=.66}=c
    const flower=form==='bloom'||form==='berry',needle=form==='needle',lance=form==='lance'
    const brush=impression(plant,form)
    const {center,axis,normal}=lobe(c),rgb=ink(color),rand=stream(seed,i)
    const marks=strokes[i]*budget
    const rot=tau*rand()
    const size=Math.max(.56,Math.min(1.33,Math.sqrt(105/marks)))*share**-.36*gain
    const count=Math.max(floor,Math.round(marks*share*density**.56*fill))
    const tuples=Math.max(2,Math.floor(count*.41))
    const depth=clamp(center.y/height)
    const tint=shade*.85+.22*(depth-.61)+.09*(rand()-.5)
    function add(at,n,u,v,tone,phase,role,load,elasticity){
      cover+=Math.sqrt(Math.max(0,u.lengthSq()*v.lengthSq()-u.dot(v)**2))
      data.push(at.x,at.y,at.z,phase,u.x,u.y,u.z,tone,v.x,v.y,v.z,elasticity,
        n.x,n.y,n.z,load,...rgb,role+8*brush,...c.rig)
    }
    for(let j=0;j<tuples;j++){
      const inner=j%3===0,role=inner?1:2
      const angle=rot+j*golden+(rand()-.5)*.51
      const y=1-2*(j+.5)/tuples,radial=Math.sqrt(1-y*y)
      const dir=new Vector3(radial*Math.cos(angle),y,radial*Math.sin(angle))
      const distance=inner?.18+.47*Math.sqrt(rand()):.63+.36*rand()
      const at=axis(dir).multiplyScalar(distance).add(center)
      const n=normal(dir)
      n.y+=.13;n.normalize()
      const facing=dir.clone()
      facing.y=facing.y*.82+.12
      facing.normalize()
      const side=tangent(facing).applyAxisAngle(facing,rand()*tau)
      const peak=facing.clone().cross(side)
      const r=size*(.81+.38*rand())*(inner?.93:.83)
      const u=axis(side).multiplyScalar(r*(lance?1.13:1))
      const v=axis(peak).multiplyScalar(r*(.84+.24*rand())*(needle?.73:lance?.84:1))
      const b=axis(facing).multiplyScalar(r*.94)
      const tone=tint+rand()*.09-(inner?.26:.047)
      const catchment=plant.refined&&flower?.74:1
      const load=clamp(.24+n.y*.49+.28*y+.18*rand())*catchment
      const elastic=c.weight+flex*(inner?.06:.17)
      const phase=rand()
      add(at,n,u,v,tone,phase,role,load,elastic)
      // Crowded shelves share a dark interior. Keep the primary mark
      // there, and reserve the second spray for the exposed edge.
      if(inner&&c.openCore)continue
      // An oblique fork leaves a wedge of air between the two bent
      // sprays even when the camera sights along their common axis.
      const tip=phase>.5?1:-1
      const fork=at.clone().addScaledVector(u,(.095+.23*phase)*tip).addScaledVector(b,-.13).addScaledVector(v,.083)
      b.multiplyScalar(.86).addScaledVector(u,-tip*(.34+.31*phase))
      add(fork,n,b,v.clone().lerp(u,.26),tone-.027,(phase+.235)%1,role,load,elastic)
      if(!inner&&j%5===1){
        const flat=axis(new Vector3(1,.06,.24)).multiplyScalar(r*.83)
        const along=axis(new Vector3(-.2,.09,1)).multiplyScalar(r*.71)
        add(fork,n,flat,along,tone-.013,(phase+.63)%1,role,load,elastic)
      }
    }
    const edgeCount=Math.max(2,Math.ceil(count*.102))
    for(let j=0;j<edgeCount;j++){
      const y=2*rand()-1,a=j*golden+rot,h=Math.sqrt(1-y*y)
      const dir=new Vector3(h*Math.cos(a),y,h*Math.sin(a)),n=normal(dir)
      const side=tangent(dir).applyAxisAngle(dir,tau*rand())
      const peak=dir.clone().cross(side)
      const at=axis(dir).multiplyScalar(.91+.15*rand()).add(center)
      const lit=!flower&&n.y>.30&&rand()<.42
      const r=(lit?.31:.21)*size*(.84+.37*rand())
      add(at,n,axis(side).multiplyScalar(r),axis(peak).multiplyScalar(r*(lit?.9:.62)),
        tint+.08,rand(),lit?3:flower?4:7,clamp(n.y+.18),c.weight+.39*flex)
    }
  }
  const geometry=patchBuffer(data)
  if(geometry)geometry.userData.cover=cover/Math.max(plant.extent[0]*2,height)**2
  return geometry
}
