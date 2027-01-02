import * as T from 'three'
import {furrowFlight} from './furrows.js'
import {fxMaterial} from '../core/material.js'
import {projectileMesh} from './archery.js'
import {isRanged,flightPhase,sat,smooth,stream} from './plan.js'
import {volume,eddy} from './volume.js'
import {strip,seal} from './surfaces.js'
import {waveRenderer} from './bladeFlight.js'
export {bladeWake,bladeEmbers} from './bladeFlight.js'

const up=new T.Vector3(0,1,0),forward=new T.Vector3(0,0,1)

export const missedTail=.34

export function missilePoint(e,type,t,out){
  return missileAt(e,type,t,out,flightPhase(e,t))
}

function missileAt(e,type,t,out,u){
  const k=Math.sin(Math.PI*u)
  const bend=type==='volley'?1.2:type==='orb'?.52:0
  out.lerpVectors(e.origin,e.end,u)
  out.y+=k*bend*(.47+e.curve)
  out.addScaledVector(e.side,bend*e.curve*Math.sin(Math.PI*2*u))
  if(e.drop)out.y+=e.drop*4*u*(1-u)
  if(e.variant==='furrows')out.addScaledVector(e.side,e.fan*1.35*k)
  if(e.variant==='lob')out.y+=3.07*4*u*(1-u)
  if(e.variant==='spiral'){
    const a=3.75*Math.PI*u+e.roll
    out.addScaledVector(e.side,Math.cos(a)*k*1.14)
    out.y+=Math.sin(a)*k*.8+.38*k
  }
  if(e.variant==='sway')out.addScaledVector(e.side,1.35*Math.sin(u*2*Math.PI))
  if(e.defense==='evade'&&t>e.contact)out.addScaledVector(e.heading,(t-e.contact)*12)
  return out
}

function sphereMaterial(colors,seed){
  return fxMaterial({
    uniforms:{uTime:{value:0},uSeed:{value:seed},base:{value:colors[0]},mid:{value:colors[1]},rim:{value:colors[2]},hot:{value:colors[3]}},
    fragmentChunks:['hash21_a','noise2d','fbm3'],
    vertex:`
      uniform float uTime,uSeed;
      varying vec3 local;
      varying float facing;
      void main(){
        local=normal;
        float a=uTime*7.+uSeed;
        vec3 q=position*(1.+.055*sin(a+normal.y*7.)*sin(normal.z*9.+a*.65)+.037*cos(normal.x*13.-a));
        vec4 mv=modelViewMatrix*vec4(q,1.);
        facing=max(0.,dot(normalMatrix*normal,normalize(-mv.xyz)));
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform float uTime,uSeed;
      uniform vec3 base,mid,rim,hot;
      varying vec3 local;
      varying float facing;
      void main(){
        vec2 q=vec2(local.x+.28*local.z,local.y+.58*local.z);
        float heat=fbm(q*2.7+vec2(uSeed,uTime*1.55));
        float lava=fbm(q*4.8+vec2(heat*2.7-uTime,heat*2.-uTime*.43));
        float vein=pow(max(0.,1.-abs(lava-.46)*7.),2.);
        vec3 col=mix(base,mid,smoothstep(.15,.55,lava));
        col=mix(col,rim,smoothstep(.39,.8,lava)+.18*vein);
        col+=hot*(.7*vein+.67*pow(1.-clamp(facing,0.,1.),2.));
        gl_FragColor=vec4(col,1.);
      }`
  })
}
function coreMesh(group,orb,colors,seed){
  const color=colors[2]
  const geo=orb?new T.IcosahedronGeometry(1,4):new T.OctahedronGeometry(1)
  const mesh=new T.Mesh(geo,orb?sphereMaterial(colors,seed):new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.75,roughness:.18,metalness:.18,flatShading:true}))
  if(!orb){const material=mesh.material as T.MeshStandardMaterial;material.color=color;material.emissive=color}
  group.add(mesh)
  return mesh
}

const profiles=[16,36,72].map(segments=>Array.from({length:segments+1},(_,i)=>{
  const f=i/segments,arc=Math.sin(f*Math.PI)
  return {arc,arrow:arc**.62,taper:f**.58}
}))
const fletching=Array.from({length:38},(_,i)=>[Math.sin(i*2.39996),Math.cos(i*2.39996)])

export function flightRenderer(group,c,colors,flavor,emit){
  if(c.variant==='furrows')return furrowFlight(group,c,colors,missedTail)
  const type=c.type,beam=type==='beam',wave=type==='wave',orb=type==='orb'
  const ranged=isRanged(type),bolt=type==='crossbow'
  const head=ranged?projectileMesh(group,type,colors):orb||type==='volley'?coreMesh(group,orb,colors,c.seed%149):null
  const halo=seal(group,colors,orb?1:0)
  const profile=profiles[beam&&c.fineBeam?2:c.compact?0:1],segments=profile.length-1
  const strips=Array.from({length:orb&&c.externalTrail?0:wave&&c.wave==='cross'?4:2},()=>strip(group,colors,flavor,segments))
  const body=volume(group,colors,flavor,c.compact)
  const crossing=wave&&c.wave==='cross'?volume(group,colors,flavor,c.compact):null
  const point=new T.Vector3(),start=new T.Vector3(),v=new T.Vector3(),dir=new T.Vector3(),edge=new T.Vector3()
  const lateral=new T.Vector3(),arc=new T.Vector3(),right=new T.Vector3()
  const end=new T.Vector3(),spray=new T.Vector3()
  const waveFlight=wave?waveRenderer(c,colors,emit,{strips,body,crossing,point,dir,lateral,segments}):null
  const path=beam||wave?null:new Float64Array(3*(segments+1))
  // Strip zero always has the larger gain and is sampled first. Keep
  // its double-precision centreline for the perpendicular ribbon.
  function sampleTrail(e,t,f,length,index,j){
    if(index)arc.fromArray(path,3*j)
    else missilePoint(e,type,Math.max(e.launch,t-(1-f)*length),arc).toArray(path,3*j)
  }
  function hide(){
    body()
    crossing?.()
    if(head)head.visible=false
    halo(null,null,0,0,0)
    for(const strip of strips)strip.mesh.visible=false
  }
  function update(t,e,b?,muzzle?){
    const age=t-e.launch,after=t-e.contact
    const missed=e.defense==='evade'
    const appear=type==='volley'?e.launch-b.release+Math.min(.53,b.release-b.ready)-.19*e.index/c.shots:orb?.46:.012
    const tail=missed?missedTail:beam?e.hold:ranged?.16:.12
    if(age< -appear||after>=tail){hide();return}
    const pulse=c.variant==='pulse'
    const spiral=c.variant==='vortex'
    // A live channel can supply its normalized hit cycle. Recorded casts
    // retain the original three pulses per second and their exact timing.
    const cycle=e.pulsePhase===undefined?Math.max(0,age)*Math.PI*6:e.pulsePhase*Math.PI*2
    const size=e.radius*(e.variant==='pillar'?2.08:pulse?.65+.64*(.5+.5*Math.cos(cycle))**3:spiral?1.31:1)
    const gain=smooth((age+appear)/(type==='volley'?.38:appear))*(1-smooth(after/tail))
    const u=flightPhase(e,t)
    missileAt(e,type,t,point,u)
    dir.copy(e.heading)
    if(orb&&age<0)point.copy(muzzle)
    if(type==='volley'&&age<0){
      // A stream leaves the focus and branches out to its overhead sockets.
      const k=smooth((age+appear)/.39)
      point.lerpVectors(muzzle,e.origin,k)
      point.y+=.32*Math.sin(k*Math.PI)
      if(k<1){
        for(let i=0;i<10;i++){
          const f=i*.1,reach=k*(1-.64*f)
          v.lerpVectors(muzzle,e.origin,reach)
          v.y+=.32*Math.sin(reach*Math.PI)
          eddy(v,t,e.seed,.07*f)
          emit(v,dir,.018,.062,colors[2],(1-f)*Math.sin(Math.PI*k))
        }
      }
    }
    const pillar=e.variant==='pillar'
    start.copy(beam&&!pillar?muzzle:e.origin)
    end.copy(e.end)
    if(missed&&beam&&after>0)end.addScaledVector(e.heading,3.8*smooth(after/.13))
    if(beam)point.lerpVectors(start,end,u)
    if((!wave||e.variant==='sway'||e.variant==='spiral')&&!beam&&age>=0){
      missilePoint(e,type,t+.005,v).sub(point)
      if(v.lengthSq()>1e-8)dir.copy(v).normalize()
    }
    const charging=sat((age+appear)/(type==='volley'?.38:appear))
    if(ranged){
      if(age<0){hide();return}
      // Keep the fletching on the string at release, then follow the path tangent.
      dir.lerp(e.heading,1-smooth(age/.08)).normalize()
      return arrowFlight(t,e,after,gain,size)
    }
    if(head){
      head.visible=true
      head.position.copy(point)
      head.quaternion.setFromUnitVectors(forward,dir)
      head.rotateZ(t*(orb?4:1.6)+e.roll)
      if(orb)(head as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.uniforms.uTime.value=t
      const r=(orb?.32:.074)*size*(.07+.93*charging)*gain
      head.scale.set(r,r,r*(orb?1.1:4.7))
      halo(orb?point:e.origin,e.heading,(orb?.76:.38)*size,gain*(orb?.6:1-smooth(age/.15)),t*1.35+e.roll)
      if(orb){
        for(let i=0;i<32;i++){
          const a=t*7+i*2.39996,f=(t*1.15+i*.618)%1
          v.copy(point).addScaledVector(e.side,Math.cos(a)*r*(.8+f)).addScaledVector(up,Math.sin(a)*r*(.74+f))
          v.addScaledVector(dir,-f*r*2)
          emit(v,dir,r*.045,r*(.28+f*.23),colors[i%2?1:3],(1-f)*2.1)
        }
      }
    }else if(wave)halo(e.origin,dir,size*(.52+age*2.7),gain*(1-smooth(age/.29)),t)
    else halo(start,dir,(pillar?1.24:.44)*size,gain*.83,t*2)
    if(wave)waveFlight(t,e,b,size,gain,u)
    else{
      if(beam){
        v.lerpVectors(start,point,.5)
        dir.subVectors(point,start)
        const half=dir.length()*.5
        body(v,dir.normalize(),size*.57,size*.57,half,t,gain,2,u,e.seed)
      }else if(orb){
        const r=size*gain*(.56+.47*charging)
        v.copy(point).addScaledVector(dir,-.25*r)
        body(v,dir,r,r,1.42*r,t,.79*gain,0,charging,e.seed)
      }else{
        const r=.39*size*gain
        body(point,dir,r,r,.79*size*gain,t,gain*.85,4,u,e.seed)
      }
      if(pillar)right.set(1,0,0)
      else right.crossVectors(dir,up).normalize()
      for(let index=0;index<strips.length;index++){
        const thick=(beam?.224:orb?.31:.087)*size*(index?.77:1)
        strips[index].draw(t,gain*(index?.77:1),(f,a,z,j)=>{
          if(beam){
            arc.lerpVectors(start,point,f)
            const a0=spiral?t*17+f*27+index*Math.PI:t*13+f*16+e.roll
            const d=thick*(spiral?1.83:.48)*profile[j].arc
            arc.addScaledVector(up,Math.sin(a0)*d).addScaledVector(right,Math.cos(a0)*d)
          }else sampleTrail(e,t,f,orb?.31:.18,index,j)
          const width=thick*(beam?.73+.25*Math.sin(f*13+t*21):profile[j].taper)
          edge.copy(index?right:up).multiplyScalar(width)
          z.copy(arc).add(edge)
          a.copy(arc).addScaledVector(edge,-1)
        })
      }
    }
    if(beam&&(pulse||spiral)){
      for(let j=0;j<90;j++){
        const f=j/90,angle=f*28-t*15
        const r=size*(spiral?.48:.32)*Math.sin(f*Math.PI)
        v.lerpVectors(start,point,f).addScaledVector(right,Math.cos(angle)*r).addScaledVector(up,Math.sin(angle)*r)
        emit(v,dir,.014*size,.084,colors[2],gain*1.7)
      }
    }
    if(age>=0){
      const random=stream(e.seed,14)
      for(let j=0;j<(c.compact?(beam?12:5):beam?36:14);j++){
        const f=(t*1.8+random())%1
        const delta=(random()-.5)*size
        if(beam)v.lerpVectors(start,point,f).addScaledVector(up,delta*.73)
        else v.copy(point).addScaledVector(dir,-f*1.65).addScaledVector(wave?lateral:up,delta*(wave?2.45:.61))
        v.addScaledVector(e.side,(random()-.5)*.49)
        eddy(v,t,e.seed,.13*size)
        emit(v,dir,.006+.011*random(),.035+random()*.16,colors[j%2?2:4],gain*1.9*(1-f))
      }
    }
  }
  // Long twisting feather wakes follow arrows. A bolt has a short hot
  // tracer, a pressure ring and a sharp burst of particles at the stock.
  function arrowFlight(t,e,after,gain,size){
    const age=t-e.launch,rail=c.variant==='pierce'
    const visible=e.defense==='evade'||after<=0
    head.visible=visible
    head.position.copy(point)
    head.quaternion.setFromUnitVectors(forward,dir)
    head.scale.set(1+.36*(size-1),1+.36*(size-1),1)
    right.crossVectors(dir,up).normalize()
    const strength=gain*(visible?1:1-smooth(after/.14))
    halo(e.origin,e.heading,(.23+age*2.7)*size,(1-smooth(age/.23))*gain,t*3)
    const length=bolt?(rail?.22:.083):.32
    for(let i=0;i<strips.length;i++){
      strips[i].draw(t,strength*(i?.72:1),(f,a,z,j)=>{
        sampleTrail(e,t,f,length,i,j)
        const phase=f*11+e.roll+t*6+i*Math.PI
        const reach=bolt?0:profile[j].arc*.18*size
        arc.addScaledVector(up,Math.cos(phase)*reach).addScaledVector(right,Math.sin(phase)*reach)
        const w=(bolt?rail?.095:.041:.072)*profile[j].arrow*size
        edge.copy(i?right:up).multiplyScalar(w)
        a.copy(arc).sub(edge);z.copy(arc).add(edge)
      })
    }
    if(rail&&visible)body(v.lerpVectors(e.origin,point,.5),dir,.23,.23,e.origin.distanceTo(point)*.5,t,gain*.8,2,1,e.seed)
    else body()
    const random=stream(e.seed,71)
    for(let i=0;i<fletching.length;i++){
      const f=random()
      spray.copy(up).multiplyScalar(fletching[i][0]).addScaledVector(e.side,fletching[i][1])
      if(bolt){
        v.copy(e.origin).addScaledVector(spray,(.11+.42*f)*sat(age*7)).addScaledVector(e.heading,f*age*6)
        emit(v,e.heading,.009,.13*size,colors[3],gain*(1-smooth(age/.18))*2)
      }else{
        missilePoint(e,type,Math.max(e.launch,t-length*f),v)
        v.addScaledVector(spray,.28*f)
        eddy(v,t,e.seed,.13*f)
        emit(v,spray,.012,.06*size,colors[2],strength*(1-f))
      }
    }
  }
  return {update,hide}
}
