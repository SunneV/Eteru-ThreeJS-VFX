import * as T from 'three'

// A toroidal, world-locked contact grid. Only occupied cells are visited
// while springing back. Signed coordinates disambiguate wrapping, including
// a discontinuous arrival several districts from the last rendered frame.
export const TRACK_SPAN=32
export const TRACK_SIZE=256
const SCALE=TRACK_SIZE/TRACK_SPAN
const MASK=TRACK_SIZE-1,CAPACITY=TRACK_SIZE**2
// Seconds between two prints on Low, Medium and High.
const TICKS=[1/20,1/30,1/30],HALF=TRACK_SPAN*.5
export const RECOVERY=3.45

export function createTracks(){
  const data=new Uint8Array(CAPACITY*4)
  const texture=new T.DataTexture(data,TRACK_SIZE,TRACK_SIZE,T.RGBAFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.userData.shared=true
  texture.needsUpdate=true
  const indices=new Uint16Array(CAPACITY)
  const worldX=new Int32Array(CAPACITY),worldZ=new Int32Array(CAPACITY)
  const pressure=new Float32Array(CAPACITY),contact=new Float32Array(CAPACITY)
  let count=0,x=0,z=0,last=-Infinity

  function release(i){
    pressure[i]=contact[i]=0
    data[i*4+2]=data[i*4+3]=0
  }

  function clear(){
    for(let n=0;n<count;n++)release(indices[n])
    count=0
    last=-Infinity
    texture.needsUpdate=true
  }

  function rebound(dt){
    for(let n=count-1;n>=0;n--){
      const i=indices[n]
      const v=pressure[i]-dt/RECOVERY
      if(v<=0||Math.abs(worldX[i]+.5-x*SCALE)>=TRACK_SIZE*.5||
        Math.abs(worldZ[i]+.5-z*SCALE)>=TRACK_SIZE*.5){
        release(i)
        indices[n]=indices[--count]
        continue
      }
      pressure[i]=v
      contact[i]=Math.max(0,contact[i]-dt*3.1)
      data[i*4+2]=Math.round(255*v)
      data[i*4+3]=Math.round(255*contact[i])
    }
  }

  // Closest point on a swept disk gives lateral parting down its length
  // and a full 360 degree fan around the leading foot. The central crease
  // lies in the direction of travel. A teleport never sweeps its gap.
  function press(body,radius,force,dt){
    const bx=body.x,bz=body.z
    if(Math.abs(bx-x)>HALF+radius||Math.abs(bz-z)>HALF+radius)return
    const vx=(body.vx||0)+(body.kx||0),vz=(body.vz||0)+(body.kz||0)
    const speed=Math.hypot(vx,vz)||1
    const reach=Math.min(.072,dt,1.8/speed)
    const dx=vx*reach,dz=vz*reach
    const inv=1/Math.max(.00001,dx*dx+dz*dz)
    const left=Math.floor((bx-Math.max(0,dx)-radius)*SCALE)
    const right=Math.ceil((bx-Math.min(0,dx)+radius)*SCALE)
    const top=Math.floor((bz-Math.max(0,dz)-radius)*SCALE)
    const bottom=Math.ceil((bz-Math.min(0,dz)+radius)*SCALE)
    for(let j=top;j<bottom;j++){
      const pz=(j+.5)/SCALE
      if(Math.abs(pz-z)>=HALF)continue
      for(let k=left;k<right;k++){
        const px=(k+.5)/SCALE
        if(Math.abs(px-x)>=HALF)continue
        const t=Math.min(1,Math.max(0,((bx-px)*dx+(bz-pz)*dz)*inv))
        const ax=px-bx+dx*t,az=pz-bz+dz*t
        const r2=ax*ax+az*az
        if(r2>=radius*radius)continue
        const distance=Math.sqrt(r2)
        const strength=force*(1-T.MathUtils.smoothstep(distance/radius,.22,1))
        const id=(j&MASK)*TRACK_SIZE+(k&MASK)
        if(strength<=pressure[id])continue
        if(!pressure[id])indices[count++]=id
        worldX[id]=k;worldZ[id]=j
        const follow=.19*radius*(1-distance/radius)/speed
        const nx=ax+vx*follow,nz=az+vz*follow
        const scale=127/Math.max(.01,Math.sqrt(nx*nx+nz*nz))
        data[id*4]=Math.round(128+nx*scale)
        data[id*4+1]=Math.round(128+nz*scale)
        data[id*4+2]=data[id*4+3]=Math.round(255*strength)
        contact[id]=pressure[id]=strength
      }
    }
  }

  function update(run,lod=2){
    const elapsed=run.airTime||0
    const dt=elapsed-last
    if(dt>=0&&dt<TICKS[lod]-1e-6)return
    if(dt<0)clear()
    last=elapsed
    x=run.x;z=run.z
    rebound(dt<0?0:dt)
    if(!run.cast?.flight||run.cast.age>=run.cast.impact)press(run,run.dash?1.09:.78,1,dt)
    if(run.enemies)for(const e of run.enemies){
      if(e.hp<=0||e.lift>.42)continue
      const heavy=e.isElite||e.isBoss
      press(e,(e.radius||.38)+(heavy?.48:.29),heavy?1:.82,dt)
    }
    texture.needsUpdate=true
  }
  function dispose(){texture.dispose()}
  return {texture,clear,update,dispose,get size(){return count}}
}
