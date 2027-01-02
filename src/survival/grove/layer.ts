import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {instancedPlane} from '../../core/geometry/instanced.js'
import {uploadPrefix} from '../../combat/uploads.js'
import {sheetsOf,uvRect} from '../../packs/grove/leafSheet.js'
import {sampleMotion} from '../../packs/grove/motion.js'
import {role,species} from '../../packs/grove/species.js'
import {bark,core,lichen,palettes} from './palette.js'
import {BUSH,SHAPES} from './plots.js'
import {advanceCover,createCover,hides,watchBodies} from './cover.js'
import {cardGrowth,CARD_SHARE,CLUMPS,clumpsOf,leafGeometry,shapeOf,trunkAt,trunkGeometry} from './shapes.js'
import {barkFragment,barkVertex,leafFragment,leafVertex,shadeFragment,shadeVertex} from './shaders.js'
import {createTornLeaves} from './tornLeaves.js'

const value=v=>({value:v}),vec=list=>new T.Vector4(...list)
const rows=(roles,index)=>{
  const out=Array.from({length:9},()=>new T.Vector4())
  for(const [name,table] of Object.entries(roles))out[role[name]].fromArray(table[index])
  return out
}
const reach=[[25,32,38],[20,27,34]]
const CAPACITY=48,POOLS=260
// What moves with a plant in every frame: floats and their place in a record.
const LIVE={stand:[4,0],pose:[4,4],state:[4,8],lean:[2,12]},RECORD=14
// Where the wind goes and how fast one gust crosses the meadow.
const WIND=new T.Vector2(.96,.28),GUST_SPEED=9
// The key light, turned a little to the side: seen along the light a crown
// has no shadow of its own.
const MOON=new T.Vector3(1.5,10,11).normalize()
// Spring of a plant after a shock: stiffness, damping, and the push of a wave.
const spring={tree:[54,2.5,4.4],bush:[120,4.6,4.8]}
const CLIP=1.05
const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

export function createGrove(root,{field,contact,flow=undefined}){
  const group=new T.Group()
  group.name='Grove'
  root.add(group)
  const seconds=value(0),seen=value(new T.Vector3())
  const shared={...flow,seconds,center:field.center,light:field.light,dusk:field.dusk}
  const inks={shades:value(palettes[0]),bodies:value(palettes[1]),lights:value(palettes[2])}
  const flowing={MIST_FLOW:!!flow}
  const treeSheet=sheetsOf(species[0].sheet).leaf,bushSheet=sheetsOf(species[BUSH].sheet).leaf

  // One slot per shape: its geometry changes with the seed of the run, its
  // materials and instance buffers stay.
  // All plants share one buffer, a part for each shape, and so one upload.
  const live=new T.InstancedInterleavedBuffer(new Float32Array(RECORD*CAPACITY*SHAPES.reduce((a,b)=>a+b)),RECORD)
  live.setUsage(T.DynamicDrawUsage)
  const slots=SHAPES.flatMap((count,kind)=>Array.from({length:count},(_,n)=>createSlot(kind,n)))
  const slotOf=plant=>slots[plant.species*SHAPES[0]+plant.shape]
  function createSlot(kind,n){
    const plant=species[kind],shrub=kind===BUSH
    const buffers:Record<string,T.InterleavedBufferAttribute>={}
    const part=(SHAPES.slice(0,kind).reduce((a,b)=>a+b,0)+n)*CAPACITY*RECORD
    for(const [name,[size,at]] of Object.entries(LIVE))buffers[name]=new T.InterleavedBufferAttribute(live,size,part+at)
    const slotsOf=()=>value(Array.from({length:CLUMPS},()=>new T.Vector4(0,0,0,1)))
    const form={height:value(1),joints:slotsOf(),middles:slotsOf(),supple:value(shrub?0:1),sag:value(plant.roles.outer[0][3]*.8),stump:value(shrub?-1:.92),middle:value(new T.Vector3()),heart:value(new T.Vector3()),heel:value(new T.Vector3()),
      grow:value(1),sun:value(MOON),heading:value(WIND),seen,top:value(new T.Vector3())}
    const mesh=(name,material)=>{
      const m=new T.Mesh(new T.BufferGeometry(),material)
      m.name='Grove '+name+' '+plant.key+' '+n
      m.userData.warmBatch=!n
      m.frustumCulled=m.visible=false
      // Leaves of all shapes, then all wood: two programs instead of a
      // switch with every tree.
      m.renderOrder=name==='wood'?.1:0
      group.add(m)
      return m
    }
    const leaves=mesh('leaves',fxMaterial({vertex:leafVertex,fragment:leafFragment(shrub),side:T.DoubleSide,
      defines:{...flowing,PAPER_LEAF:1},vertexChunks:['hash21_a','noise2d'],
      uniforms:{...shared,...inks,...form,contactField:contact,sheet:value(shrub?bushSheet:treeSheet),
        prints:value(['cluster','leaf','bud'].map(c=>vec(uvRect(c)))),
        beat:value(rows(plant.roles,1)),rule:value(rows(plant.roles,3)),
        flight:value(plant.flight.leaf.map(vec)),fade:value(new T.Vector2(...plant.flight.fade)),dim:value(shrub?.36:.40),duck:value(shrub?.58:0),
        form:value(new T.Vector2(plant.shading?.base??0,plant.shading?.under??0)),
        grain:value(.8),shine:value(.42),scale:value(shrub?.48:.65)}}))
    const w=plant.wood
    const wood=w&&mesh('wood',fxMaterial({vertex:barkVertex,fragment:barkFragment,side:T.DoubleSide,
      defines:{...flowing,...(w.soft&&{SOFT_BARK:1})},chunks:['hash21_a','noise2d'],
      uniforms:{...shared,...form,bark:value(bark),pale:value(lichen),core:value(core),grain:value(.8),
        collar:value(vec(w.wash))}}))
    return {kind,n,plant:null,seed:null,pending:null,form,buffers,leaves,wood,count:0,collar:wood?.material.uniforms.collar}
  }

  // Growing a shape takes a few milliseconds. Leaves and wood go in separate
  // frames, and the old shape stays up until both are ready.
  function dress(slot,geometry,mesh){
    for(const [name,buffer] of Object.entries(slot.buffers))geometry.setAttribute(name,buffer)
    // The shared buffer outlives the shape.
    for(const name of Object.keys(LIVE))mesh.geometry.deleteAttribute(name)
    mesh.geometry.dispose()
    mesh.geometry=geometry
  }
  function grow(slot,seed){
    if(slot.pending?.seed!==seed){
      const plant=shapeOf(seed,slot.kind,slot.n)
      slot.pending={seed,plant,leaves:leafGeometry(plant)}
      if(slot.wood)return
    }
    const {plant,leaves}=slot.pending,{form}=slot
    dress(slot,leaves,slot.leaves)
    if(slot.wood){
      dress(slot,trunkGeometry(plant),slot.wood)
      form.top.value.set(...plant.wood.top)
      slot.collar.value.set(...plant.wood.wash)
      form.heart.value.copy(trunkAt(plant,form.stump.value))
      form.heel.value.copy(trunkAt(plant,form.stump.value*.42))
    }
    form.height.value=plant.height
    const n=plant.lobes.length
    clumpsOf(plant).joints.forEach((at,i)=>{
      const [x,y,z]=plant.lobes[i],own=i*.618%1
      // The top of the crown sits on the trunk and gives less than a bough.
      form.joints.value[i].set(...at,slot.wood?i?1:.6:.9)
      form.middles.value[i].set(x,y,z,own)
    })
    form.middle.value.set(...[0,1,2].map(k=>plant.lobes.reduce((sum,l)=>sum+l[k],0)/n))
    slot.plant=plant
    slot.seed=seed
    slot.pending=null
  }
  for(const slot of slots)while(slot.seed!==1)grow(slot,1)

  const pool=instancedPlane({count:0,attributes:{
    pool:[new Float32Array(4*POOLS),4,true],mood:[new Float32Array(4*POOLS),4,true]
  }})
  const shade=new T.Mesh(pool,fxMaterial({vertex:shadeVertex,fragment:shadeFragment,fragmentChunks:['hash21_a','noise2d'],
    uniforms:{seconds},side:T.DoubleSide,transparent:true,depthWrite:false}))
  shade.name='Grove shade'
  shade.userData.warmBatch=true
  shade.renderOrder=1
  shade.frustumCulled=shade.visible=false
  group.add(shade)
  let pools=0
  function shadow(x,z,wide,strength,phase,sway){
    if(pools>=POOLS||strength<.01)return
    pool.attributes.pool.setXYZW(pools,x,z,wide,wide)
    pool.attributes.mood.setXYZW(pools++,strength,phase*6.28,phase*17,sway)
  }
  const torn=createTornLeaves(group,{...shared,...inks,sheet:value(treeSheet),cell:value(vec(uvRect('leaf')))})

  // What the arena has done to a plant. It lives as long as its district.
  let moods=new WeakMap(),owner=null,clock=0,enabled=true
  const waves=[]
  const moodOf=plant=>{
    let m=moods.get(plant)
    if(!m)moods.set(plant,m={cover:createCover(),x:0,z:0,vx:0,vz:0,shiver:0,torn:-1,broken:false})
    return m
  }

  // Every pressure wave of the arena arrives here with its place and size:
  // blows, dashes, explosions, meteors, the landing of the boss.
  function shock(x,z,dx,dz,size=3.2,peak=1.4,bias=.7){
    if(enabled&&waves.length<48&&peak>0&&size>0)waves.push([x,z,dx,dz,size,peak,bias])
  }
  function strike(plant,mood,shape,now){
    const wide=shape.extent[0]*plant.size,[,,push]=spring[plant.species===BUSH?'bush':'tree']
    for(const [x,z,dx,dz,size,peak,bias] of waves){
      const rx=plant.x-x,rz=plant.z-z,far=Math.hypot(rx,rz),range=size*1.2+wide
      if(far>=range)continue
      const force=(1-far/range)*Math.min(3,peak),along=Math.hypot(dx,dz)
      const lead=along>1e-4?Math.max(0,Math.min(1,bias)):0
      const ux=(far>1e-3?rx/far:0)*(1-lead)+(lead?dx/along*lead:0),uz=(far>1e-3?rz/far:0)*(1-lead)+(lead?dz/along*lead:0)
      mood.vx+=ux*force*push
      mood.vz+=uz*force*push
      mood.shiver=Math.min(2.2,mood.shiver+force*.8)
      if(force>.7&&now-mood.torn>.4&&!mood.broken){
        mood.torn=now
        const low=plant.species===BUSH?.75:shape.lobes[0][1]*.72
        torn.tear(now,plant.x,low*plant.size,plant.z,wide*.72,ux,uz,.8+force*.9,Math.min(6,Math.ceil(force*2.4)),plant.leaves)
      }
    }
  }
  function settle(plant,mood,dt){
    const [stiff,damp]=spring[plant.species===BUSH?'bush':'tree']
    mood.shiver=Math.max(0,mood.shiver-dt*1.5)
    if(!mood.x&&!mood.z&&!mood.vx&&!mood.vz)return
    for(let left=dt;left>1e-6;left-=1/120){
      const h=Math.min(left,1/120)
      mood.vx-=(mood.x*stiff+mood.vx*damp)*h
      mood.vz-=(mood.z*stiff+mood.vz*damp)*h
      mood.x+=mood.vx*h
      mood.z+=mood.vz*h
    }
    const far=Math.hypot(mood.x,mood.z)
    if(far>CLIP){mood.x*=CLIP/far;mood.z*=CLIP/far}
    if(far<1e-3&&Math.hypot(mood.vx,mood.vz)<1e-2)mood.x=mood.z=mood.vx=mood.vz=0
  }

  const watched=[]
  // The dolly of the boss entrance passes between the hero and the portal.
  function staged(c,plant,wide){
    if(!c?.blend)return 0
    const x=plant.x-c.x,z=plant.z-c.z,front=x*c.dx+z*c.dz,side=Math.abs(x*c.dz-z*c.dx)
    return front>0&&side<3.12+wide?smooth(c.blend,.08,.72):0
  }

  const eye=new T.Vector3(),pose:Partial<Record<'stem'|'crown'|'droop'|'flutter',number>>={}
  function sync(run,dt,lod,portrait,view){
    group.visible=!portrait
    if(portrait)return
    const now=run.airTime
    if(owner!==run){
      owner=run
      moods=new WeakMap()
      clock=now
      waves.length=0
      torn.clear()
    }
    // One step of growing per frame until every shape belongs to this run.
    if(run.trees.length||run.bushes.length){
      const stale=slots.find(slot=>slot.seed!==run.seed)
      if(stale)grow(stale,run.seed)
    }
    const step=Math.max(0,Math.min(.1,now-clock))
    clock=now
    seconds.value=now
    seen.value.set(run.x,.85,run.z)
    if(view?.eye)eye.copy(view.eye)
    else eye.set(run.x+11.1,11.8,run.z+11.1)
    watchBodies(run,watched)
    pools=0
    for(const slot of slots)slot.count=0
    for(const plant of run.trees)put(run,plant,run.broken.has(plant.id),dt,step,lod,view)
    for(const plant of run.bushes)put(run,plant,run.uprooted.has(plant.id),dt,step,lod,view)
    waves.length=0
    for(const slot of slots)flush(slot,lod)
    live.needsUpdate=true
    uploadPrefix(pool.attributes.pool,pools)
    uploadPrefix(pool.attributes.mood,pools)
    pool.instanceCount=pools
    shade.visible=pools>0
    torn.flush(now)
  }

  function put(run,plant,broken,dt,step,lod,view){
    const slot=slotOf(plant),shape=slot.plant,shrub=plant.species===BUSH
    if(slot.seed!==run.seed)return
    const far=(plant.x-run.x)**2+(plant.z-run.z)**2,limit=reach[+shrub][lod]
    if(far>limit*limit)return
    const now=run.airTime,mood=moodOf(plant),wide=shape.extent[0]*plant.size,tall=shape.extent[1]*plant.size
    if(waves.length)strike(plant,mood,shape,now)
    settle(plant,mood,step)
    if(broken&&!mood.broken){
      mood.broken=true
      const since=now-(shrub?run.uprooted.get(plant.id):run.broken.get(plant.id).time)
      if(since<.5)
        torn.tear(now,plant.x,tall*.62,plant.z,wide*.8,0,0,2.2,shrub?22:44,plant.leaves)
    }
    if(shrub&&!broken&&far<wide*wide*.7){
      // Somebody wades through. Speed decides how much comes off.
      const speed=Math.hypot(run.vx,run.vz)+(run.dash?9:0)
      if(speed>1.5){
        mood.shiver=Math.max(mood.shiver,Math.min(1.3,speed*.16))
        if(now-mood.torn>(run.dash?.05:.24)){
          mood.torn=now
          torn.tear(now,run.x,tall*.55,run.z,.45,run.vx/speed*.6,run.vz/speed*.6,run.dash?1.7:.8,run.dash?6:2,plant.leaves)
        }
      }
    }
    if(view&&!view.visible(plant.x,tall*.5,plant.z,Math.hypot(wide,tall*.5)+.6))return
    let hidden=false
    if(far<400)for(const [x,y,z,slack] of watched)if(hides(plant,shape,eye,x,y,z,slack+(mood.cover.held>0?.3:0))){hidden=true;break}
    const cut=Math.max(advanceCover(mood.cover,hidden,broken,dt),staged(run.arrival,plant,wide))
    if(slot.count>=CAPACITY)return
    const {stand,pose:breath,state,lean}=slot.buffers,i=slot.count++
    sampleMotion(shape.motion,now-(plant.x*WIND.x+plant.z*WIND.y)/GUST_SPEED+plant.phase*.7,1,pose)
    stand.setXYZW(i,plant.x,plant.z,plant.yaw,plant.size)
    breath.setXYZW(i,pose.stem,pose.crown,pose.droop,pose.flutter+mood.shiver*1.6)
    state.setXYZW(i,cut,plant.leaves,plant.tone,plant.phase)
    lean.setXY(i,mood.x,mood.z)
    const open=1-Math.min(1,cut),drop=tall*(shrub?.18:.34)
    shadow(plant.x-MOON.x*drop,plant.z-MOON.z*drop,wide*(shrub?1.02:.94),(shrub?.52:.46)*open,plant.phase,pose.stem*plant.size)
    if(!shrub)shadow(plant.x,plant.z,.62*plant.size/.65,.62,plant.phase,0)
  }

  function flush({count,leaves,wood,form},lod){
    for(const mesh of wood?[leaves,wood]:[leaves]){
      mesh.visible=count>0
      mesh.geometry.instanceCount=count
    }
    if(!count)return
    const [from,length]=leaves.geometry.userData.ranges[lod]
    leaves.geometry.setDrawRange(from,length)
    form.grow.value=cardGrowth(CARD_SHARE[lod])
  }
  // A rehearsed gift has its own arena without plants. Its blows must not
  // shake the trees of the frozen run.
  function reset(mode){
    enabled=mode!=='preview'
    if(mode==='play')waves.length=0
  }
  return {sync,shock,reset}
}
