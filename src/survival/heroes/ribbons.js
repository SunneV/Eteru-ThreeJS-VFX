import * as T from 'three'

const {sin,cos,min,max}=Math
const n=14
const streamers={
  shinobi:{y:-.123,r:.194,z:-.119,length:1.04,width:.117,pitch:-.19,fabric:0x145568},
  ranger:{y:.908,r:.145,z:-.126,length:.89,width:.08,pitch:-.33,fabric:0x199c7a},
  binder:{y:.842,r:.241,z:-.055,length:.96,width:.125,pitch:-.43,fabric:0x068989},
  duelist:{y:.426,r:.201,z:.015,length:.71,width:.093,pitch:-.19,fabric:0xc64e98},
  regent:{y:.895,r:.23,z:-.058,length:.96,width:.16,pitch:-.62,fabric:0x662290}
}

// Positions are relative to the knot, so a blink cannot stretch silk across
// the arena. Only the free ends inherit the previous turn and wind.
export function windRibbons({id,head,torso,outfit}){
  const cut=streamers[id]
  if(!cut)return null
  const mask=id==='shinobi'
  const parent=mask?head:torso
  const geo=new T.BufferGeometry(),indices=[],colors=[]
  const dye=new T.Color(),light=new T.Color(outfit.light)
  const points=new T.BufferAttribute(new Float32Array(((n+1)*8+(mask?25*5:0))*3),3)
  points.setUsage(T.DynamicDrawUsage)
  function vertex(i,j,cols,color){
    const k=colors.length/3
    dye.set(color)
    colors.push(dye.r,dye.g,dye.b)
    if(i&&j)indices.push(k-cols-1,k-cols,k,k,k-1,k-cols-1)
  }
  if(mask){
    for(let i=0;i<25;i++){
      for(let j=0;j<5;j++)vertex(i,j,5,[0x37b9b8,0x144050,0x142335,0x112139,0x10726f][j])
    }
  }
  const ends=[-1,1].map(side=>{
    const start=colors.length/3
    for(let i=0;i<=n;i++){
      const c=i===n-2?outfit.trim:cut.fabric
      for(let j=0;j<4;j++)vertex(i,j,4,j===0?outfit.trim:j===3?light:c)
    }
    const length=cut.length*(side<0?.84:1)
    return {start,side,length,bend:0,lift:0}
  })
  geo.setAttribute('position',points)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  mesh.name=mask?'shinobi_wind_mask':id+'_streamers'
  mesh.frustumCulled=false
  parent.add(mesh)
  let yaw=null
  const across=[-1,-.82,.82,1]
  function update(time,dt,angle,vx,vz,flare){
    const drift=sin(time*2.39)+.46*sin(time*4.83)
    const wind=-(cos(angle)*vx-sin(angle)*vz)
    const speed=min(1,Math.hypot(vx,vz)*.19)
    const turn=yaw===null?0:Math.atan2(sin(angle-yaw),cos(angle-yaw))
    const damp=1-Math.exp(-9*dt)
    yaw=angle
    if(mask){
      for(let i=0;i<25;i++){
        const a=(i/24-.5)*4.26
        for(let j=0;j<5;j++){
          const v=j===0?0:j===1?.06:j===2?.47:j===3?.92:1
          const ripple=sin(a*4.6-time*6.3+v*5)*(.005+.007*speed)
          const r=.251-v*.037+v*(ripple+.009*drift)
          const y=-.069-.146*v+.021*Math.abs(sin(a))+.005*v*drift
          points.setXYZ(i*5+j,r*sin(a),y,r*cos(a)+.008)
        }
      }
    }
    for(const strip of ends){
      const {side,length,start}=strip
      const phase=time*5.7+side*.89
      const target=.24*drift+.09*wind
      strip.bend=max(-.75,min(.75,strip.bend+(target-strip.bend)*damp+turn*.59))
      strip.lift+=(speed*(.27-cut.pitch*.4)+flare*.205-strip.lift)*damp
      let x=side*cut.r,y=cut.y,z=cut.z
      for(let i=0;i<=n;i++){
        const v=i/n,q=v*v,flap=sin(phase-v*8.13)
        const curl=cos(phase*.74-v*6)
        const dx=side*(.72-.58*v)+v*(strip.bend+.23*curl)
        const dy=cut.pitch+strip.lift+(.14+.24*v)*flap+.067*drift
        if(i){
          const step=length/(n*Math.sqrt(1+dx*dx+dy*dy))
          x+=step*dx;y+=step*dy;z-=step
        }
        const twist=.39*side+v*1.41*curl
        const w=cut.width*(.54-.25*q)
        for(let j=0;j<4;j++){
          const k=across[j]*w
          const notch=i===n&&(j===1||j===2)?.055:0
          points.setXYZ(start+i*4+j,x+k*sin(twist),y+k*cos(twist),z+notch+k*.25*flap)
        }
      }
    }
    points.needsUpdate=true
  }
  function reset(){
    yaw=null
    for(const strip of ends)strip.bend=strip.lift=0
  }
  return {update,reset}
}
