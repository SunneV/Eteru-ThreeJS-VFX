import * as T from 'three'
import {smooth} from './poseCurve.js'

const tau=2*Math.PI

// All rotations happen in the hilt's frame. Twist from the hand is preserved.
// The shortest rotation aligns the actual orb axis with the target direction.
export function castAim(tracks){
  const axis=new T.Vector3(),goal=new T.Vector3(),other=new T.Vector3()
  const swing=new T.Quaternion(),query=new T.Quaternion(),start=new T.Quaternion()
  return (skel,time)=>{
    if(!tracks.length)return
    const {hilt,sockets}=skel
    // A follow-up may gather energy before contact ends. Yield the shaft
    // to the next gesture only as the active cast releases its hold.
    let occupiedUntil=-Infinity
    for(const cue of tracks){
      if(time<cue.from||time>cue.until)continue
      if(!cue.points&&!cue.axis)continue
      if(cue.points){
        const index=(time-cue.from)/(cue.until-cue.from)*(cue.points.length-1)
        const i=Math.min(cue.points.length-2,Math.floor(index))
        goal.fromArray(cue.points[i]).lerp(other.fromArray(cue.points[i+1]),index-i)
        sockets.hand_R.worldToLocal(goal)
      }else{
        sockets.hand_R.getWorldQuaternion(query)
        goal.fromArray(cue.axis).applyQuaternion(query.invert())
      }
      if(goal.lengthSq()<1e-8)continue
      const acquire=Math.max(cue.from,Math.min(occupiedUntil,cue.start-.04))
      const strength=smooth(acquire,cue.start,time)*(1-smooth(cue.end,cue.until,time))
      occupiedUntil=Math.max(occupiedUntil,cue.end)
      axis.copy(sockets.staff_orb.position).normalize().applyQuaternion(hilt.quaternion)
      swing.setFromUnitVectors(axis,goal.normalize())
      start.copy(hilt.quaternion)
      hilt.quaternion.slerpQuaternions(start,swing.multiply(start),strength)
      hilt.updateMatrixWorld(true)
    }
  }
}

export function castDetail(socket,tracks){
  const cloud=new T.Group()
  cloud.name='Casting focus'
  socket.add(cloud)
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),material,84)
  flecks.name='Inward sparks'
  flecks.frustumCulled=false
  flecks.renderOrder=8
  flecks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const ring=new T.Mesh(new T.TorusGeometry(1,.018,4,52,5.56),material)
  ring.renderOrder=8
  cloud.add(flecks,ring)
  const particle=new T.Object3D(),hue=new T.Color(),white=new T.Color(0xffffff)
  function update(time){
    const cue=tracks.findLast(c=>time>=c.from&&time<c.start+.135)
    cloud.visible=!!cue
    if(!cue)return
    const u=smooth(cue.from,cue.start,time),release=smooth(cue.start,cue.start+.135,time)
    const power=u*(1-release)
    const arc=.7+Math.sin(7*u)*.08
    const size=cue.clash?1.38:1
    hue.set(cue.color).lerp(white,.14+.24*u)
    material.color.copy(hue).multiplyScalar(1.05+u)
    material.opacity=smooth(0,.27,u)*(1-release)*.85
    // Fine orbiting fragments accelerate inwards, collapse and vent forward.
    for(let i=0;i<flecks.count;i++){
      const n=(i*.618034)%1,near=i%4===0
      const f=(i*.2171+time*(.8+.28*n)+u*u*.62)%1
      const a=i*2.39996+(i%2?1:-1)*(f*arc+u*2.3)
      const r=size*(.073+(1-f)**2*(.32+.51*n))*(1-release*.7)
      const w=size*(.0028+.0046*n)*Math.sin(f*Math.PI)*(.38+power)
      particle.position.set(Math.cos(a)*r,Math.sin(a)*r,(n-.6)*r*1.52+release*.84)
      particle.rotation.set(0,release*1.47,a)
      particle.scale.set(w*(near?1:3+u*4),w,w)
      particle.updateMatrix()
      flecks.setMatrixAt(i,particle.matrix)
    }
    flecks.instanceMatrix.needsUpdate=true
    ring.rotation.set(.16*Math.sin(u*6),.14*Math.sin(u*5),time*2.9+u*u*5)
    ring.position.z=.035+release*.33
    ring.scale.setScalar(size*(.046+.16*u+.065*Math.sin(u*Math.PI)+.28*release))
  }
  update.group=cloud
  return update
}
