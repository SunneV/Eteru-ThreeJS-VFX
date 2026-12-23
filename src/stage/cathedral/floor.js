import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {floorPaint,stone} from './stonework.js'

const SLAB=1.55,ACROSS=29,ALONG=63,SPEED=24
const ease=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)}
// Loose slabs on sand. A hit runs through them as a wave that lifts one after
// the other, sinks a dish where it struck and leaves the rest askew.
export function slabFloor(parent,{seed,candle}){
  const random=lcg(seed),count=ACROSS*ALONG,geo=new T.BoxGeometry(SLAB-.012,.30,SLAB-.012),seat=new Float32Array(count*2),hurt=new Float32Array(count),rest=new Float32Array(count)
  const material=stone({color:0x5a6880,rough:.4,metal:.05,blocks:[0,0],dirt:0,candle,key:'floor',moon:2.1,physical:{clearcoat:.28,clearcoatRoughness:.34},defines:{SLAB:SLAB.toFixed(3)},
    extraHead:floorPaint.head,extra:floorPaint.body,vertexHead:floorPaint.vertexHead,vertex:floorPaint.vertex,roughAt:floorPaint.rough,metalAt:floorPaint.metal,glow:1.3})
  const mesh=new T.InstancedMesh(geo,material,count),dice=[]
  mesh.name='cathedral_floor'
  mesh.receiveShadow=true
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for(let j=0,i=0;j<ALONG;j++)for(let k=0;k<ACROSS;k++,i++){
    seat[i*2]=(k-(ACROSS-1)/2)*SLAB
    seat[i*2+1]=(j-(ALONG-1)/2)*SLAB
    rest[i]=-.15+(random()-.5)*.012
    dice.push([random()*2-1,random()*2-1,random()])
  }
  geo.setAttribute('seat',new T.InstancedBufferAttribute(seat,2))
  const hurtAt=new T.InstancedBufferAttribute(hurt,1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('hurt',hurtAt)
  parent.add(mesh)
  const bed=new T.Mesh(new T.PlaneGeometry(46,98),new T.MeshStandardMaterial({color:0x07090d,roughness:1}))
  bed.rotation.x=-Math.PI/2
  bed.position.y=-.29
  parent.add(bed)
  const matrix=new T.Matrix4(),q=new T.Quaternion(),axis=new T.Vector3(),at=new T.Vector3(),one=new T.Vector3(1,1,1),sum=new Float32Array(count*4)
  const write=i=>{
    const dy=sum[i*4],tx=sum[i*4+1],tz=sum[i*4+2],l=Math.hypot(tx,tz)
    q.identity()
    if(l>1e-5)q.setFromAxisAngle(axis.set(tx/l,0,tz/l),Math.min(.5,l))
    mesh.setMatrixAt(i,matrix.compose(at.set(seat[i*2],rest[i]+dy,seat[i*2+1]),q,one))
    hurt[i]=Math.min(1,sum[i*4+3])
  }
  for(let i=0;i<count;i++)write(i)
  let hits=[],last='x'
  function strike(list){
    hits=list.filter(h=>h.at[1]<3.6).map(h=>{
      const near=[],reach=h.radius*2.1,dish=h.radius*.52
      for(let i=0;i<count;i++){
        const dx=seat[i*2]-h.at[0],dz=seat[i*2+1]-h.at[2],d=Math.hypot(dx,dz)
        if(d>reach)continue
        const u=d/dish,[a,b,c]=dice[i],l=d||1,inside=Math.max(0,1-u),rim=Math.exp(-(((u-1.05)/.28)**2)),deep=h.power*Math.max(.35,1-h.at[1]/4)
        near.push({i,late:d/SPEED,x:dx/l,z:dz/l,hop:.20*deep*Math.exp(-d/(h.radius*.8))*(.7+.6*c),
          sink:(-.17*inside**1.5+.07*rim*c)*deep,tilt:(.13*inside*Math.min(1,u*2)-.10*rim)*deep,ta:a*.05*deep*Math.exp(-u*1.2),tb:b*.05*deep*Math.exp(-u*1.2),hurt:Math.min(1,Math.max(0,1.25-u*(.8+.4*c)))*Math.min(1,deep)})
      }
      return {t:h.t,near,done:reach/SPEED+.7}
    })
    last='x'
  }
  function update(t){
    const key=hits.map(h=>t<h.t?'-':t-h.t>h.done?'+':(t-h.t).toFixed(4)).join()
    if(key===last)return
    last=key
    const touched=new Set()
    for(const h of hits)for(const n of h.near){
      if(!touched.has(n.i)){touched.add(n.i);sum.fill(0,n.i*4,n.i*4+4)}
      const s=t-h.t-n.late
      if(s<=0)continue
      const lift=s<.32?Math.sin(Math.PI*s/.32):s<.50?.28*Math.sin(Math.PI*(s-.32)/.18):0,set=ease(s/.16),slope=s<.32?Math.cos(Math.PI*s/.32)*.5*n.hop:0
      const k=n.i*4,lean=n.tilt*set-slope
      // Tilt about the axis across the way to the hit.
      sum[k]+=n.hop*lift+n.sink*set
      sum[k+1]+=n.z*lean+n.ta*set
      sum[k+2]+=-n.x*lean+n.tb*set
      sum[k+3]+=n.hurt*ease(s/.10)
    }
    for(const i of touched)write(i)
    mesh.instanceMatrix.needsUpdate=true
    hurtAt.needsUpdate=true
  }
  return {update,strike,mesh}
}
