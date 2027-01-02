import {seededVolume} from '../volumeNoise.js'
import * as T from 'three'
import {coreField} from './cores.js'
import {createElementalBatch} from './elementalBatch.js'
import {elementSurfaces} from './elementalSurfaces.js'
import {streamPath} from './elementalPaths.js'
import {stream} from './elementalStream.js'
import {breaker,geology} from './elementalSolids.js'

// Each school has its own motion graph, palette and phrasing. Variants select
// different timing, handedness, path count, width, reach and colour balance.
export function elemental(group,r){
  const variant=Number.isInteger(r.variant)?r.variant:(r.id-1741)
  const move=Math.floor(variant/10),v=variant%10
  const is=(...indices)=>indices.includes(move)
  const fire=is(13,14,15),water=is(0,1,2,3,4,23),air=is(5,10,11,12),rock=is(6,7,8,9),ice=is(4,23)
  const nature=is(17,18),arc=is(16),spirit=is(19,20,21,22)
  const film=r.style==='cinematic',natural=r.style==='natural',cel=r.style==='toon',brush=r.style==='stylized'
  const duration=r.duration||4
  const extra=v===6?1:v===7?2:v===9?3:0
  const paths=[2,1,1,3,2,6,1,2,1,3,8,3,6,5,9,3,6,9,8,12,6,5,3,3][move]+extra
  const detail=[1,.81,.62,.43][r.lod]??1
  const lod=r.quality==='eco'?.58:r.quality==='ultra'?1.18:1
  const density=(r.density||1)*lod*(film?1:natural?.79:brush?.42:.22)
  const width=[1,.72,1.22,.91,.98,1.24,.82,.62,.48,1.16][v]
  const stretch=[1,.78,1.16,.94,.92,1.07,1.08,.94,.84,1.11][v]
  const lift=[1,.83,1.07,.94,1.22,.61,1.1,.98,.91,1.07][v]
  const twist=[1,-1,.86,-1.24,.8,1.04,-.9,1.42,-.8,1.1][v]
  const {noise,random:rand}=seededVolume((r.seed||r.id)^Math.imul(variant+7,1799228463))
  const u=value=>({value})
  const uniforms:Record<string,import('three').IUniform>={
    t:u(0),phase:u(0),life:u(1),drift:u(new T.Vector2()),atlas:u(noise),
    deep:u(new T.Color(r.colors[0])),mid:u(new T.Color(r.colors[1])),hot:u(new T.Color(r.colors[2])),
    flowCount:u(paths),hand:u(twist),reach:u(stretch),heightScale:u(lift),girth:u(width),
    variation:u(v),style:u(film?0:natural?1:brush?2:3),energy:u(r.turbulence??1),randSeed:u(rand()*37.)
  }
  const gale=move===10&&r.loop
  if(gale){
    uniforms.period=u(duration)
    uniforms.eddy=u(new T.Vector2())
  }
  const batch=createElementalBatch({group,detail,rand,uniforms,gale})
  const path=streamPath({r,move,gale})
  const shape=is(3,12,20,21)?coreField(batch,move,detail,r.quality==='eco'):null
  const {waterShade,cloud,bead,spark}=elementSurfaces({move,gale})
  const ctx={move,gale,fire,water,air,nature,arc,film,natural,cel,brush,paths,detail,lod,batch,path,shape,waterShade,density,cloud,bead,spark,ice,extra}
  if(move===2)breaker(ctx)
  else if(!rock)stream(ctx)
  if(rock||ice)geology(ctx)
  // Contact on the floor is a separate translucent pass. It stays useful
  // on arbitrary geometry and also survives alpha-only frame export.
  batch('impact zone',{order:2,instances:1,columns:1,rows:1},`
    p=vec3(q.x*3.69,.035,q.y*3.28);
    p.xz*=reach;
  `,`
    float r=length(q);
    float m=V(q*8.+${gale?'eddy':'t'}*.41);
    float d=V(q*22.-drift*${gale?'eddy':'t'}*.026);
    float w=sin(r*43.-${gale?'turns(5.)':'t*5.'}+(d-.5)*2.12+(m-.5)*2.4);
    float ring=smoothstep(.62,.95,w)*(1.-smoothstep(.21,.82,r))*smoothstep(.16,.81,d);
    float pool=1.-smoothstep(.14,.83,r+.34*(m-.5));
    col=mix(deep*.36,mid,m*.61+.18);
    ${water?`col=mix(col,hot,ring*.48);col+=hot*pow(d,6.);
      alpha*=pool*.44+ring*.29;`:rock?`
      col=deep*.29;
      alpha*=.76*pool;`:`
      col=mix(mid,hot,sat(m*.46+ring*.52));
      alpha*=pool*.22+ring*.11;`}
    if(style==3.)alpha=pool*.37;
  `)
  if(gale){
    // The atmosphere joins this same layer after its renderer. Share the
    // sampled displacement and wind, including for a backwards seek.
    group.userData.atmosphereFlow={offset:uniforms.eddy.value,wind:uniforms.drift.value}
    return galeClock(r,uniforms,duration)
  }
  return (time,wx=0,wz=0)=>{
    const age=satTime(time)
    uniforms.phase.value=age/duration
    uniforms.t.value=age
    uniforms.life.value=r.loop?1:(smooth(.0,.056,age/duration)*(1.-smooth(.79,1.,age/duration)))
    uniforms.drift.value.set(wx,wz)
  }
  function satTime(time){
    const t=Math.max(0,r.loop?time:Math.min(time,duration))
    return t
  }
  function smooth(a,b,z){const t=Math.max(0,Math.min(1,(z-a)/(b-a)));return t*t*(3-2*t)}
}

// The ambient wind is sampled in scene time. At each join the wall takes
// its steady component alone, then smoothly admits the current gust.
function galeClock(r,uniforms,period){
  const tau=Math.PI*2,angle=(r.direction??0)*Math.PI/180
  const x=(r.wind??0)*Math.sin(angle),z=-(r.wind??0)*Math.cos(angle)
  return (time,wx=x,wz=z)=>{
    const turns=Math.max(0,time)/period
    const cycle=turns-Math.floor(turns)
    const phase=cycle>1-1e-10?0:cycle
    const a=phase*tau,bend=1-Math.cos(a)
    uniforms.phase.value=phase
    uniforms.t.value=phase*period
    uniforms.eddy.value.set(Math.sin(a),bend).multiplyScalar(period/tau)
    uniforms.drift.value.set(x+(wx-x)*bend*.5,z+(wz-z)*bend*.5)
  }
}
