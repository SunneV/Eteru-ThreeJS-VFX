import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {fxMaterial} from '../core/material.js'
import {flightPhase,sat,smooth,stream} from './plan.js'

// The longest branch is the 64-segment leader.
const widths=Array.from({length:65},(_,i)=>.9+.12*Math.sin(i*8.46))

// One indexed mesh carries the leader, return stroke, branches and streamers.
// Its centreline lives in world space. Only the luminous cross section faces the camera.
function dischargeMesh(group,colors){
  const max=3072
  const attr=size=>new T.BufferAttribute(new Float32Array(max*2*size),size).setUsage(T.DynamicDrawUsage)
  const position=attr(3),flow=attr(3),profile=attr(4)
  const index=new T.BufferAttribute(new Uint16Array(max*6),1).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry().setIndex(index)
    .setAttribute('position',position).setAttribute('flow',flow).setAttribute('profile',profile)
  const material=fxMaterial({
    uniforms:{body:{value:colors[1]},edge:{value:colors[2]},core:{value:colors[3]}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertex:`
      attribute vec3 flow;
      attribute vec4 profile;
      varying vec3 bolt;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 axis=mat3(modelViewMatrix)*flow;
        vec2 tangent=axis.xy-eye.xy*axis.z/min(-.0001,eye.z);
        vec2 lateral=normalize(vec2(-tangent.y,tangent.x)+vec2(.00001));
        eye.xy+=lateral*profile.x*profile.y;
        gl_Position=projectionMatrix*eye;
        bolt=vec3(profile.x,profile.zw);
      }`,
    fragment:`
      varying vec3 bolt;
      uniform vec3 body,edge,core;
      void main(){
        float x=abs(bolt.x);
        float aa=clamp(.51*fwidth(bolt.x),.008,.49);
        float hot=1.-smoothstep(.028,.081+aa,x);
        float skin=exp(-x*10.4);
        float halo=exp(-x*3.65)*(1.-smoothstep(.56,1.,x));
        float surge=bolt.z;
        vec3 rgb=body*(.86+.25*surge)+edge*skin*1.35+core*hot*(1.9+surge);
        float light=hot+skin*.63+halo*(.48+.38*surge);
        gl_FragColor=vec4(rgb,clamp(light*bolt.y,0.,1.));
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Forked lightning'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.renderOrder=7
  group.add(mesh)
  let vertices=0,indices=0,previous=0,changed=false
  const tangent=new T.Vector3(),tip=new T.Vector3()
  function draw(path,reveal,width,power,tail=0,returnAt=-1){
    const n=path.length-1
    const limit=n*sat(reveal),end=Math.ceil(limit)
    if(!end||power<.006||vertices+2*(end+1)>max*2)return
    // Clip the last segment, leaving the preceding knots and fork origins in place.
    tip.lerpVectors(path[end-1],path[end],limit-end+1)
    for(let i=0;i<=end;i++){
      const centre=i===end?tip:path[i]
      tangent.subVectors(i>=end-1?tip:path[i+1],path[Math.max(0,i-1)])
      const u=Math.min(i,limit)/n
      const surge=Math.exp(-Math.abs(u-returnAt)*11)
      const radius=width*(1-tail*u)*(widths[i]+.41*surge)
      const gain=power*(1-tail*u*u)*(.93+.56*surge)
      position.setXYZ(vertices,centre.x,centre.y,centre.z)
      position.setXYZ(vertices+1,centre.x,centre.y,centre.z)
      flow.setXYZ(vertices,tangent.x,tangent.y,tangent.z)
      flow.setXYZ(vertices+1,tangent.x,tangent.y,tangent.z)
      profile.setXYZW(vertices,-1,radius,gain,surge)
      profile.setXYZW(vertices+1,1,radius,gain,surge)
      vertices+=2
      if(!i)continue
      const k=vertices-4,a=index.array
      // Only a new fork boundary changes the six fixed offsets.
      if(a[indices+1]!==k+2){
        changed=true
        a[indices]=k;a[indices+1]=k+2;a[indices+2]=k+1
        a[indices+3]=k+1;a[indices+4]=k+2;a[indices+5]=k+3
      }
      indices+=6
    }
  }
  return {draw,reset(){vertices=indices=0},flush(){
    mesh.visible=indices>0
    geometry.setDrawRange(0,indices)
    uploadPrefix(position,vertices)
    uploadPrefix(flow,vertices)
    uploadPrefix(profile,vertices)
    // Growing again after a seek may expose an unrendered tail.
    if(changed||indices>previous)uploadPrefix(index,indices)
    previous=indices
    changed=false
  }}
}

const points=n=>Array.from({length:n+1},()=>new T.Vector3())
const up=new T.Vector3(0,1,0),east=new T.Vector3(1,0,0)
const tau=2*Math.PI

export function createLightning(group,colors,emit,compact=false){
  const mesh=dischargeMesh(group,colors)
  const trunk=points(64),parallel=points(32),branch=points(16),twig=points(8)
  const forward=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3()
  const dest=new T.Vector3(),v=new T.Vector3(),spark=new T.Vector3()
  let tick=0,morph=0
  // Keep the broad bends recognizable between flickers. Only the high frequencies
  // redraw rapidly. Seeds depend on absolute time so scrubbing reproduces a stroke.
  function trace(path,from,to,amount,seed,key){
    const n=path.length-1
    path[0].copy(from)
    path[n].copy(to)
    const shape=stream(seed,key),a=stream(seed,key+1000+tick),b=stream(seed,key+1001+tick)
    let change=.18
    for(let step=n/2;step>=1;step/=2){
      for(let i=step;i<n;i+=2*step){
        const x=shape()-.5,y=shape()-.5
        const dx=(a()*(1-morph)+b()*morph-.5)*change+x*(1-change*.53)
        const dy=(a()*(1-morph)+b()*morph-.5)*change+y*(1-change*.53)
        path[i].lerpVectors(path[i-step],path[i+step],.5)
          .addScaledVector(side,dx*amount).addScaledVector(normal,dy*amount)
      }
      change=Math.min(1,change+.23)
      amount*=.655
    }
  }
  function corona(center,radius,power,seed,clock,count){
    if(power<.015)return
    const rng=stream(seed,730)
    for(let i=0;i<(compact?3:count);i++){
      const angle=i*2.39996+clock*3
      v.set(Math.cos(angle),rng()*2-1,Math.sin(angle)).normalize()
      dest.copy(center).addScaledVector(v,radius*(.5+.62*rng()))
      dest.y=Math.max(.035,dest.y)
      trace(twig,center,dest,radius*.53,seed,800+i)
      mesh.draw(twig,1,.13*radius+.043,power*(.78+.22*Math.sin(clock*44+i)),.87)
      emit(dest,v,.013,.064,colors[2],power*.87)
    }
  }
  function strike(e,t,muzzle,first){
    const age=t-e.contact,hold=e.hold??.23,miss=e.defense==='evade'
    const sky=e.variant==='thunder'||e.variant==='cloud'
    const start=first&&!sky?muzzle:e.origin
    const progress=flightPhase(e,t)
    if(t<e.launch||age>hold+.105)return
    const length=start.distanceTo(e.end)
    if(length<.0001)return
    forward.subVectors(e.end,start).normalize()
    side.crossVectors(forward,Math.abs(forward.y)>.94?east:up).normalize()
    normal.crossVectors(side,forward).normalize()
    const strength=e.radius??1,seed=e.seed
    const spread=Math.min(1.34,length*.16)*(sky?1.26:1)
    const voltage=(.84+.16*Math.cos(t*86+seed))*(1-smooth((age-hold*.5)/(hold*.5+.105)))
    const width=(sky?.54:.38)*Math.sqrt(strength)
    const surge=age<0?progress:1-age*8
    trace(trunk,start,e.end,spread,seed,1)
    mesh.draw(trunk,progress,width,voltage,0,surge)
    // An ionized secondary path rejoins the conductor at both ends.
    if(!compact)for(let i=0;i<=32;i++){
      const k=Math.sin(Math.PI*i/32)*spread*.15,a=i*.51+t*14
      parallel[i].copy(trunk[2*i]).addScaledVector(normal,k*Math.sin(a)).addScaledVector(side,k*Math.cos(a))
    }
    if(!compact)mesh.draw(parallel,progress,width*.28,voltage*.66,0,surge)
    const rng=stream(seed,402)
    const forks=Math.min(compact?2:10,Math.ceil(length*1.35))
    for(let i=0;i<forks;i++){
      const knot=Math.floor(4+52*(i+.58*rng())/forks)
      const reach=sat((progress-knot/64)*6)
      if(!reach)break
      const a=i*2.39996+rng()*1.34,size=spread*(.43+.94*rng())
      v.copy(forward).multiplyScalar(.48+rng()*.49).addScaledVector(side,Math.cos(a)).addScaledVector(normal,Math.sin(a))
      dest.copy(trunk[knot]).addScaledVector(v,size)
      dest.y=Math.max(.04,dest.y)
      trace(branch,trunk[knot],dest,.47*size,seed,31+i)
      mesh.draw(branch,reach,width*.41,voltage*(.65+.25*rng()),.83)
      if(i%2===0&&reach>.5){
        dest.copy(branch[8]).addScaledVector(v,size*.24).addScaledVector(normal,-size*.42)
        trace(twig,branch[8],dest,.21*size,seed,61+i)
        mesh.draw(twig,reach*2-1,width*.14,voltage*.58,.9)
      }
      const k=Math.floor(16*reach)
      spark.copy(branch[k]).addScaledVector(v,(t*7%1)*.095)
      emit(spark,v,.011,.078,colors[4],voltage*.89)
    }
    // A receiving corona forms just ahead of contact, then discharges outwards.
    if(!miss&&progress>.74){
      const size=(.19+.83*smooth((age+.015)/.14))*strength
      corona(e.end,size,voltage*smooth((progress-.74)/.26),seed+109,t,8)
    }
  }
  return function update(t,b,muzzle,shots){
    mesh.reset()
    tick=Math.floor(t*22)
    morph=smooth((t*22-tick-.53)/.47)
    if(shots.length&&t>=b.ready){
      const wind=sat((t-b.ready)/Math.max(.001,b.release-b.ready))
      const charge=smooth(wind)*(1-smooth((t-b.release)/.18))
      side.set(1,0,0);normal.set(0,1,0)
      corona(muzzle,(.22+.78*wind)*(b.power??1),charge,shots[0].seed+718,t,9)
      for(let i=0;i<shots.length;i++)strike(shots[i],t,muzzle,i===0)
    }
    mesh.flush()
  }
}
