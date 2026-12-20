import * as T from 'three'
import {byTarget,lastContact} from './events.js'
import '../blocks/barriers.js'
import {blockBuilderOf,createBlockContext,defaultsForBlock} from '../core/blocks.js'
import {breaksGround,breaksOnHit,smooth,stream} from './plan.js'

// Resolve by arrival, not launch. A faster bolt can overtake a slower one.
// The breaking blow is intercepted for its full duration, including beam holds.
export function applyBarriers(plan){
  let targets
  for(const {i,defense:mode} of plan.enemies){
    if(!breaksOnHit(mode))continue
    targets??=byTarget(plan)
    const hits=targets[i].filter(e=>!e.groupWard).sort((a,b)=>a.contact-b.contact||a.id-b.id)
    const capacity=mode==='fracture'?hits.length:breaksGround(plan.config.power)?1:2
    for(const [index,e] of hits.entries()){
      if(index<capacity){
        e.defense='ward'
        e.barrier={mode,damage:(index+1)/capacity,breaks:index+1===capacity}
      }else{
        e.defense='hit'
        delete e.barrier
      }
    }
  }
  return plan
}

// Draw a fractured edge across the gaps between tiles. Each branch is
// generated once, then exposed from its root outwards by the damage clock.
function fissures(root,seed,radius,color){
  const rng=stream(seed,174),vertices=[],steps=12
  const rays=Array.from({length:11},(_,i)=>({angle:(i+rng()*.52)*Math.PI*2/11,x:0,y:0}))
  for(let j=0;j<steps;j++){
    for(const ray of rays){
      const {x,y,angle}=ray,a=angle+(rng()-.5)*.24
      const reach=(j+1)/steps*radius
      const nx=Math.cos(a)*reach,ny=Math.sin(a)*reach
      const width=.014*(1-j/steps*.86),wx=Math.sin(angle)*width,wy=Math.cos(angle)*width
      vertices.push(x-wx,y+wy,0,x+wx,y-wy,0,nx+wx,ny-wy,0,
        x-wx,y+wy,0,nx+wx,ny-wy,0,nx-wx,ny+wy,0)
      ray.x=nx;ray.y=ny
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  const material=new T.MeshBasicMaterial({color,transparent:true,side:T.DoubleSide,
    depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Barrier fissures'
  mesh.renderOrder=5
  root.add(mesh)
  return {
    update(damage,alpha){
      const count=Math.floor(steps*Math.sqrt(damage))*rays.length*6
      geometry.setDrawRange(0,count)
      mesh.visible=count>0&&alpha>0
      material.opacity=alpha
    },
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}
  }
}

const forward=new T.Vector3(0,0,1)
export function barrierWindow(hits,ready){
  const first=hits[0],last=hits.at(-1),start=Math.max(ready,first.contact-.54)
  const breach=last.barrier.breaks?last.contact+last.hold:Infinity
  const raiseTime=Math.min(.26,first.contact-start)
  const radius=first.barrier.mode==='shatter'?1.32:1.16
  return {start,breach,radius,riseAt:t=>t>=first.contact?1:smooth((t-start)/Math.max(.0001,raiseTime))}
}

function defense(group,o,hits,ready,config){
  const first=hits[0],last=hits.at(-1),wall=first.barrier.mode==='shatter'
  const {breach,radius,riseAt}=barrierWindow(hits,ready)
  const root=new T.Group()
  root.name='Barrier '+first.barrier.mode+' '+(o.enemy.i+1)
  group.add(root)
  const palette=wall?['#6d3112','#ffad35','#fff2ab']:['#122885','#159bed','#afffff']
  const block='blk-hex-barrier'
  const impactAt=.16,breachAt=.44
  const ctx=createBlockContext({group:root,duration:1,palette,seed:first.seed,lod:config.compact?2:0})
  const glass=blockBuilderOf(block)(ctx,{...defaultsForBlock(block),radius,
    shape:wall?'wall':'single',intensity:1.12,stress:1,breach:last.barrier.breaks,
    impactAt,breachAt,count:1,spread:0})
  const panel=root.getObjectByName('hex-barrier'),u=panel.material.uniforms
  // Surface effects follow the same moving tiles and recoil as the actual barrier.
  o.reactionPanel={root,panel,radius}
  const shards=root.getObjectByName('hex-breach-shards')
  // Studio frames show the entire cast. Enlarge the glass splinters without
  // changing their radius or the distance travelled from the point of impact.
  shards?.geometry.scale(2.15,1.85,1)
  // A slash draws the actual blade track over these cells. A second,
  // isotropic fracture would obscure the direction of the incoming blade.
  const cracks=config.type==='slash'?null:fissures(root,first.seed,radius*.81,palette[2])
  const base=new T.Color(palette[1]),hot=new T.Color(wall?'#ff5429':'#bb69ff')
  const next=o.events.find(e=>e.defense==='hit')
  const vanish=Math.min(breach+.097,next?.contact??Infinity)

  function update(t){
    const after=t-breach
    const rise=riseAt(t)
    root.visible=rise>0&&after<.72
    // Shards remain in the original impact plane when the victim is knocked back.
    root.position.copy(after>=0?last.end:o.ward)
    root.quaternion.setFromUnitVectors(forward,after>=0?last.barrier.normal:o.front)
    const current=lastContact(hits,t)
    const hit=hits[current]
    const age=hit?t-hit.contact:0
    const prior=hits[current-1]?.barrier.damage??0
    const damage=hit?prior+(hit.barrier.damage-prior)*smooth(age/Math.max(.115,hit.hold)):0
    // Sample the native panel ripple in real seconds. Drive the crack and
    // shard phases separately, so a long combo never slows the impact pulse.
    const pulse=hit?impactAt+.05*smooth(age/.16)+Math.max(0,age-hit.hold)*.82:.1*rise
    glass.update(pulse)
    u.uTime.value=t
    u.uPhase.value=after>=0?Math.min(1,breachAt+after*.78):
      hit?impactAt+(breachAt-impactAt-.022)*damage:.1*rise
    u.uEnv.value=rise*(1-smooth((after-.52)/.2))
    u.uMid.value.copy(base).lerp(hot,damage*.82)
    panel.visible=t<vanish
    if(shards)shards.visible=after>=0&&after<.67
    cracks?.update(after>=0?1:damage,panel.visible?(1-smooth(after/.09))*.94:0)
  }
  function dispose(){
    delete o.reactionPanel
    cracks?.dispose()
    glass.dispose()
    root.removeFromParent()
  }
  return {update,dispose}
}

export function createBarriers(group,plan,cast){
  const instances=[]
  for(const {i,defense:mode} of plan.enemies){
    if(!breaksOnHit(mode))continue
    const o=cast.opponents[i]
    const hits=o.events.filter(e=>e.barrier)
    if(hits.length)instances.push(defense(group,o,hits,plan.groupWard?.breach??0,plan.config))
  }
  const update=t=>{for(const instance of instances)instance.update(t)}
  update.dispose=()=>{for(const instance of instances)instance.dispose();instances.length=0}
  return update
}
