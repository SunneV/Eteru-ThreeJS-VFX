import * as T from 'three'
import {createArcSources} from './mistArcs.js'
import {MAX_BLADES,MAX_WAVES} from './arena.js'
import {createEddyTrail} from './mistEddies.js'
import {uploadPrefix} from '../combat/uploads.js'

interface WakeMotion {
  ax?:number
  bx?:number
  az?:number
  bz?:number
  radius?:number
  spin?:number
  clear?:number
  push?:number
}


const {clamp,lerp}=T.MathUtils
// A crowd cannot evict a blade, projectile, sustained field or shock front.
const ACTORS=128,SHOTS=48,BLADES=48,FIELDS=16,WAVES=16
const EDDIES=[12,30,54]
const ATTRIBUTES=['endpoints','motion','shape','limits','crest']

export function createMistSplat(capacity,attributes){
  const plane=new T.PlaneGeometry()
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex(plane.index)
  geo.setAttribute('position',plane.attributes.position)
  geo.setAttribute('uv',plane.attributes.uv)
  plane.dispose()
  for(const name of attributes){
    const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
    geo.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
  }
  geo.instanceCount=0
  return geo
}

// Between solver ticks, adjacent samples of a flight or a body are a single
// sweep. Stationary shapes replace their previous sample instead. Keep a
// vanished source until the tick, even if it lasted just one display frame.
function channel(limit,sweep,slop){
  const entries=Array.from({length:limit},()=>({
    ax:0,az:0,bx:0,bz:0,y0:0,y1:0,vx:0,vz:0,push:0,spin:0,radius:0,clear:0,heat:0,reach:0
  }))
  let cursor=0,count=0
  function add(ax,az,bx,bz,y0,y1,vx,vz,push,spin,radius,clear,heat,reach){
    if(cursor>=limit||radius<=0||!Number.isFinite(ax+az+bx+bz+y0+y1+vx+vz+push+spin+radius+clear+heat+reach))return
    // Stable ordering usually matches the first candidate. When a projectile
    // disappears, the remaining paths can still join by their endpoints.
    let index=cursor
    for(;index<count;index++){
      const s=entries[index]
      if(Math.abs(s.bx-(sweep?ax:bx))<=slop&&Math.abs(s.bz-(sweep?az:bz))<=slop)break
    }
    const match=index<count
    if(!match&&count===limit)index=cursor
    else if(!match)count++
    const s=entries[index]
    entries[index]=entries[cursor]
    entries[cursor++]=s
    if(!sweep||!match){s.ax=ax;s.az=az;s.y0=y0}
    s.bx=bx;s.bz=bz;s.y1=y1
    s.vx=vx;s.vz=vz;s.push=push;s.spin=spin
    s.radius=radius;s.clear=clear;s.heat=heat;s.reach=reach
  }
  function flush(write,from,to){
    for(let i=0;i<count;i++)write(entries[i],sweep?from:0,sweep?to:1)
  }
  function endFrame(consumed){
    cursor=0
    if(consumed)count=0
  }
  return {add,flush,endFrame}
}

export function createMistSources(heights,span,sharedGeometry){
  const capacity=(ACTORS+SHOTS+BLADES+MAX_BLADES+MAX_WAVES+FIELDS+WAVES+EDDIES[2])*heights.length
  const geometry=sharedGeometry??createMistSplat(capacity,ATTRIBUTES)
  const {endpoints,motion,shape,limits,crest}=geometry.attributes
  const arcs=createArcSources(geometry,heights)
  const actors=channel(ACTORS,true,.002)
  const shots=channel(SHOTS,true,.002)
  const blades=channel(BLADES,false,.35)
  const fields=channel(FIELDS,false,.4)
  // Each orbit slot has a stable index. Collapse all display frames into
  // one rotating inlet per solver tick, even during a fast dash.
  const rotors=channel(MAX_BLADES,false,Infinity)
  let rotorIndex=0
  const trail=createEddyTrail()
  let tick=0
  const waves=Array.from({length:WAVES},()=>({
    x:0,z:0,dx:0,dz:0,size:0,life:0,peak:0,width:0,bias:0,turn:0,seed:0,age:0
  }))
  let seed=1,originX=0,originZ=0,clock=0,eddyCount=0,eddyLimit=EDDIES[2]

  function emitActor(prevX,prevZ,x,z,vx,vz,opts){
    const jump=(x-prevX)**2+(z-prevZ)**2>4
    const speed=Math.hypot(vx,vz)
    const run=Math.min(speed/8,1)
    const scale=Math.min(.68,6.8/Math.max(.001,speed))
    const heat=(opts?.baseHeat??.12)*.18+(opts?.runHeat??.28)*run
    // Body heat is deliberately weak. Many slow enemies must not paint
    // a brighter trail than a shot or the cutting edge of the sword.
    actors.add(jump?x:prevX,jump?z:prevZ,x,z,0,1.45,vx*scale,vz*scale,.12+.71*run,0,
      (opts?.radius??.66)+.53*run,(opts?.clear??.92)*(.2+.46*run),heat,opts?.reach??1.38)
  }

  function emitBlade(ax,ay,az,bx,by,bz,vx,vz,power=1){
    if(power<=0)return
    const drive=Math.min(3.5,power)
    const scale=2.4*drive/Math.max(.001,Math.hypot(vx,vz))
    blades.add(ax,az,bx,bz,ay,by,vx*scale,vz*scale,2.4*drive,1.35*drive,
      .72*Math.sqrt(drive),.79*drive,.52*drive,1.68)
  }

  function emitRotor(x,z,dx,dz,radius,rate){
    if(radius<=0||!rate)return
    const drive=clamp(.65*Math.sqrt(radius)+.14*Math.abs(rate),.65,1.64)
    rotors.add(x,z,x,z,.36,1.02,dx*drive,dz*drive,-.72*drive,Math.sign(rate)*3.76*drive,
      radius*1.93,.32*drive,.14*drive,1.06)
  }

  function emitProjectile(ax,ay,az,bx,by,bz,radius,speed,heat=0){
    if(radius<=0||speed<=0)return
    const reach=.68+radius
    if(Math.min(ay,by)>heights[heights.length-1]+reach)return
    const dx=bx-ax,dz=bz-az
    const gain=Math.min(speed/13,1.65)*Math.min(.46+Math.sqrt(radius),1.85)
    const scale=1.5*gain/Math.max(.001,Math.hypot(dx,dz))
    shots.add(ax,az,bx,bz,ay,by,dx*scale,dz*scale,3.8*gain,.12*gain,
      .23+1.32*radius,.77*gain,.48*clamp(heat,0,2)*gain,reach)
  }

  function emitField(x,z,radius,radial=0,spin=0,heat=0){
    if(!radial&&!spin&&!heat)return
    const push=clamp(radial,-3,3)
    // Negative pressure carries mist towards the core, while outflow
    // displaces it towards the rim. Fields run every tick, unlike bursts.
    fields.add(x,z,x,z,0,1.4,0,0,.53*push,.36*clamp(spin,-3,3),
      radius,push*(push>0?.12:.013),.103*clamp(heat,0,2),1.3)
  }

  function emitImpulse(x,z,dx,dz,size=3.2,peak=1.4,bias=.7,turn=1.1,duration=.35+.072*size){
    if(size<=0||peak<=0||duration<=0||!Number.isFinite(x+z+dx+dz+size+peak+bias+turn+duration))return
    // Only the least energetic remaining wave can be displaced on overflow.
    let weakest=peak*Math.sqrt(size),slot
    for(const w of waves){
      if(w.age>=w.life){slot=w;break}
      const strength=w.peak*Math.sqrt(w.size)*(1-w.age/w.life)
      if(strength<weakest){weakest=strength;slot=w}
    }
    if(!slot)return
    const len=Math.max(.001,Math.hypot(dx,dz))
    slot.x=x;slot.z=z;slot.dx=dx/len;slot.dz=dz/len
    slot.size=size;slot.life=duration;slot.peak=Math.min(peak,5)
    slot.width=.28+Math.min(.43,size*.079)
    slot.bias=clamp(bias,0,1);slot.turn=clamp(turn,-4,4)
    slot.seed=seed++%1024;slot.age=0
  }

  function writeWave(w,dt){
    if(w.age>=w.life)return
    const t=Math.min(1,(w.age+dt)/w.life)
    const mid=.5*(w.age/w.life+t)
    w.age+=dt
    const radius=w.size*(1-(1-t)**2)
    const amp=w.peak*(1-mid*mid)
    const drive=2.4*w.bias*amp
    const x=w.x-originX,z=w.z-originZ
    const band=w.width+.19*t
    for(let i=0;i<heights.length;i++){
      const index=geometry.instanceCount++
      endpoints.setXYZW(index,x,z,x,z)
      limits.setXYZW(index,.2,1.6,i,heights[i])
      motion.setXYZW(index,w.dx*drive,w.dz*drive,4.2*amp,w.turn*amp)
      shape.setXYZW(index,radius,.82*amp,.71*amp,4.8)
      crest.setXYZW(index,band,w.bias,w.seed,w.age)
    }
    // A pressure crest overturns at its flanks. Opposite spins peel a
    // fraction of the displaced air into pockets behind the advancing rim.
    if(t<.19||w.size<2.1)return
    const count=Math.min(w.size>5?9:5,eddyLimit-eddyCount-4)
    if(count<4)return
    const shed=w.life>.2&&t>=.79&&(w.age-dt)/w.life<.79
    const spin=Math.sign(w.turn)||1
    const energy=w.peak*Math.sin(Math.PI*t)
    const core=Math.min(1.43,.58+w.size*.086)
    for(let i=0;i<count;i++){
      const a=i*6.2831853/count+w.seed*4.6+.27*Math.sin(w.seed+3.46*i)+.81*t*spin
      const dx=Math.cos(a),dz=Math.sin(a)
      const facing=1+w.bias*(dx*w.dx+dz*w.dz)*.21
      const offset=radius*(.87+.09*Math.sin(w.seed+5.42*i))*facing
      const side=i%2?-spin:spin
      if(shed){
        const edge=w.size*(.98+.09*Math.sin(w.seed+i*3.1))*facing
        const reach=core*(1.12+.32*Math.cos(i*1.26))
        trail.shed(w.x+dx*edge,w.z+dz*edge,dx,dz,reach,
          side*Math.min(4.62,w.peak*1.76),.44+.058*w.size)
      }
      vortex(w.x+dx*offset,w.z+dz*offset,core*(.65+.43*t),
        side*energy*1.41,-.09*energy,-.32*energy)
    }
  }

  function writePath(s,from,to,projectile=false,lobes=0){
    const ax=lerp(s.ax,s.bx,from)-originX,az=lerp(s.az,s.bz,from)-originZ
    const bx=lerp(s.ax,s.bx,to)-originX,bz=lerp(s.az,s.bz,to)-originZ
    const edge=span*.5+1.6*s.radius
    if(Math.min(ax,bx)>edge||Math.max(ax,bx)<-edge||Math.min(az,bz)>edge||Math.max(az,bz)<-edge)return
    const y0=projectile?lerp(s.y0,s.y1,from):s.y0
    const y1=projectile?lerp(s.y0,s.y1,to):s.y1
    // The Combat shaft profile splits air across the flight path. A
    // vertical descent has no horizontal tangent, so use a radial capsule.
    const shaft=projectile&&Math.abs(ax-bx)+Math.abs(az-bz)>.001
    const reach=s.reach*(shaft?1:1.6)
    for(let i=0;i<heights.length;i++){
      const h=heights[i]
      // The pressure cone of a fast shaft reaches just below its flight
      // altitude. The solver transfers the rest down over successive ticks.
      const drop=shaft?clamp(((y0+y1)*.5-h)*.52,0,.73):0
      if(h+drop<Math.min(y0,y1)-reach||h+drop>Math.max(y0,y1)+reach)continue
      const index=geometry.instanceCount++
      endpoints.setXYZW(index,ax,az,bx,bz)
      limits.setXYZW(index,y0,y1,i,h)
      motion.setXYZW(index,s.vx,s.vz,s.push,s.spin)
      shape.setXYZW(index,s.radius,s.clear,s.heat,s.reach)
      crest.setXYZW(index,0,shaft?1:-lobes,drop,heights[heights.length-1]+reach)
    }
  }
  function writeShot(s,from,to){
    writePath(s,from,to,true)
    const speed=Math.hypot(s.vx,s.vz)
    if(s.radius<.42||speed<.73||eddyCount+4>eddyLimit)return
    const x=lerp(s.ax,s.bx,to),z=lerp(s.az,s.bz,to)
    const y=lerp(s.y0,s.y1,to)
    if(y>1.82||Math.abs(x-originX)>15||Math.abs(z-originZ)>15)return
    const dx=s.vx/speed,dz=s.vz/speed,r=clamp(s.radius,.49,1.28)
    if(tick%4===0&&s.radius>.57&&y<1.46){
      const side=tick%8===0?-1:1
      const offset=side*r*1.17
      trail.shed(x-dz*offset,z+dx*offset,dx*.32-dz*side,dz*.32+dx*side,
        r*1.18,side*speed*1.74,.61)
    }
    const wave=Math.sin(clock*20+x*.53-z*.21)
    const power=clamp(speed,1,2.4)*clamp(1.85-y*.74,.28,1)
    for(let i=-1;i<=1;i+=2){
      const offset=r*i*(1.09+.18*wave)
      const wake=r*(1.27+.54*wave*i)
      vortex(x-dx*wake-dz*offset,z-dz*wake+dx*offset,r*(.77+.22*wave*i),
        i*power*(1.67+.94*i*wave),-.12*power,-.41*power)
    }
  }

  // Reuse the base capsule profile for all rotating pockets. These are
  // forces, not rendered particles. The solver carries them downwind.
  const baseEddy={y0:0,y1:1,reach:1.04,vx:0,vz:0,heat:0}
  const eddy:typeof baseEddy & WakeMotion=baseEddy
  function vortex(x,z,radius,spin,clear,push){
    eddy.ax=eddy.bx=x
    eddy.az=eddy.bz=z
    eddy.radius=radius;eddy.spin=spin;eddy.clear=clear;eddy.push=push
    eddyCount++
    writePath(eddy,0,1,false,2)
  }
  function writeRotor(s,from,to){
    writePath(s,from,to,false,4)
    if((tick+rotorIndex++*3)%6!==0)return
    const x=s.bx-.37*s.radius*s.vx,z=s.bz-.37*s.radius*s.vz
    trail.shed(x,z,-s.vx*.48,-s.vz*.48,.86*s.radius,s.spin*.88,.51)
  }

  function writeBody(s,from,to){
    writePath(s,from,to)
    const speed=Math.hypot(s.vx,s.vz)
    if(speed<1.88||eddyCount+2>eddyLimit)return
    const x=lerp(s.ax,s.bx,to),z=lerp(s.az,s.bz,to)
    if(Math.abs(x-originX)>13||Math.abs(z-originZ)>13)return
    const dx=s.vx/speed,dz=s.vz/speed
    const surge=clamp((speed-1.8)/2.86,0,1)
    const r=clamp(s.radius,.64,1.64)
    // Shed a pair with alternating strength and offset. A perfectly
    // symmetric pair tends to form two straight parallel lanes.
    if(tick%5===0&&s.radius>.91){
      const side=tick%10===0?-1:1
      const offset=side*r*.93
      trail.shed(x-r*dx-dz*offset,z-r*dz+dx*offset,-dx*.32-dz*side,-dz*.32+dx*side,
        r*1.17,side*(2.27+surge*2.15),.62+.23*surge)
    }
    const beat=Math.sin(clock*(11+surge*7)+x*.19-z*.31)
    for(let side=-1;side<=1;side+=2){
      const strength=1+side*.58*beat
      const trail=r*(1.57-.67*beat*side)
      const offset=r*side*(.8+.13*strength)
      vortex(x-dx*trail-dz*offset,z-dz*trail+dx*offset,r*(.92+.24*strength),
        side*(1.02+3.26*surge)*strength,-(.084+.13*surge)*strength,-.37*strength)
    }
  }
  function writeField(s,from,to){
    const swirl=Math.abs(s.spin)>.18&&s.radius>=1.2
    writePath(s,from,to,false,swirl?3:0)
    if(!swirl||eddyCount+3>eddyLimit)return
    // Feed the whirl from three rotating lobes rather than adding equal
    // density on every radius. Shear stretches each lobe into a spiral.
    for(let i=0;i<3;i++){
      const angle=clock*s.spin*.74+i*2.0944
      const r=s.radius*(.69+.043*Math.sin(angle*2.))
      vortex(s.bx+r*Math.cos(angle),s.bz+r*Math.sin(angle),s.radius*.21,
        s.spin*.36,.15+.044*Math.abs(s.spin),-.3)
    }
  }

  function flush(dt,x,z,from,to){
    originX=x;originZ=z
    clock+=dt
    tick++
    eddyCount=0
    geometry.instanceCount=0
    for(const w of waves)writeWave(w,dt)
    fields.flush(writeField,from,to)
    blades.flush(writePath,from,to)
    arcs.flush(x,z,tick,eddyLimit-eddyCount,trail)
    rotorIndex=0
    rotors.flush(writeRotor,from,to)
    shots.flush(writeShot,from,to)
    actors.flush(writeBody,from,to)
    trail.advance(dt,eddyLimit-eddyCount,vortex)
    if(geometry.instanceCount){
      for(const name of ATTRIBUTES)uploadPrefix(geometry.attributes[name],geometry.instanceCount)
    }
  }

  function endFrame(consumed){
    actors.endFrame(consumed)
    fields.endFrame(consumed)
    blades.endFrame(consumed)
    if(consumed)arcs.clear()
    rotors.endFrame(consumed)
    shots.endFrame(consumed)
  }

  function reset(){
    endFrame(true)
    geometry.instanceCount=0
    for(const w of waves)w.age=w.life
    clock=0
    tick=0
    trail.clear()
    seed=1
  }

  return {geometry,emitActor,emitArc:arcs.emitArc,emitBlade,emitRotor,emitProjectile,emitField,emitImpulse,flush,endFrame,reset,
    setLod(level){eddyLimit=EDDIES[level]}}
}
