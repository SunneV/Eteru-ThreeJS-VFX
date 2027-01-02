import * as T from 'three'
import {uploadPrefix} from './uploads.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../core/matter/stone.js'
import {crater} from './craterSurface.js'
import {fxMaterial} from '../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../engine/soundstage.js'
import {sat,smooth,stream,breaksGround,explosive,fromSky} from './plan.js'
import {waterWeight} from '../reactions/shoreMask.js'

const tau=2*Math.PI
const cutRadius=.9
const gravity=11.4
const chipLife=1.53

// Ballistic fragments are baked once per event. Keep only the live stones
// in the instance buffer. Older impacts survive as the shared broken rim.
function chips(event,count){
  const rng=stream(event.seed,172)
  return Array.from({length:count},()=>{
    const angle=rng()*tau
    const radius=.17+.47*rng(),size=(count===9?.038:.056)+.127*rng()**2
    const velocity=1.7+3.38*rng()
    const fall=Math.sqrt(velocity*velocity+2*gravity*.082)
    return {angle,dx:Math.cos(angle),dz:Math.sin(angle),radius,size,velocity,
      land:(velocity+fall)/gravity,bounce:.23*fall,
      speed:1.75+2.99*rng(),spin:(rng()-.5)*15,lag:.042*rng()}
  })
}

function stoneBatch(group,capacity,colors,skin,compact){
  const rock=stoneGeometry(compact?1:3,53)
  const heat=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  heat.setUsage(T.DynamicDrawUsage)
  rock.setAttribute('aHeat',heat)
  const material=fxMaterial({
    uniforms:{...stoneTones(skin),uBody:{value:colors[1]},uEdge:{value:colors[4]??colors[2]},uCore:{value:colors[3]}},
    vertex:`
      attribute float aHeat;
      varying float flash,seed,size;
      varying vec3 face,at,spot;
      void main(){
        flash=aHeat;at=position;seed=fract(float(gl_InstanceID)*.61803);
        mat3 turn=mat3(instanceMatrix);
        size=length(turn[1]);
        face=turn*(normal/vec3(dot(turn[0],turn[0]),dot(turn[1],turn[1]),dot(turn[2],turn[2])));
        vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);
        spot=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragment:stoneSurface+`
      uniform vec3 uBody,uEdge,uCore;
      varying float flash,seed,size;
      varying vec3 face,at,spot;
      void main(){
        // Lit from below by what still burns in the hole.
        gl_FragColor=vec4(stoneLight(at,seed,spot,normalize(face),size,flash,vec3(0.,-.6,0.),flash*.5,uBody,uEdge,uCore),1.);
      }`
  })
  const mesh=new T.InstancedMesh(rock,material,capacity)
  mesh.name='Ejected basalt'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),fxMaterial({
    transparent:true,depthWrite:false,
    vertex:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragment:`
      varying vec2 p;
      void main(){gl_FragColor=vec4(.001,.002,.004,.71*pow(max(0.,1.-dot(p,p)),2.));}`
  }),capacity)
  shadow.name='Basalt contact shadows'
  shadow.frustumCulled=false
  shadow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(mesh,shadow)
  const pivot=new T.Object3D(),floor=new T.Matrix4()
  let count=0
  function add(position,angle,tilt,size,energy){
    if(size<.002)return
    const {x,y,z}=position
    pivot.position.copy(position)
    pivot.rotation.set(tilt,angle,tilt*.52,'YXZ')
    pivot.scale.set(size,size*.96,size*1.37)
    pivot.updateMatrix()
    mesh.setMatrixAt(count,pivot.matrix)
    heat.setX(count,energy)
    const w=4.7*size/(1+Math.max(0,y)*.42)
    floor.makeScale(w,1,w).setPosition(x+.08*y,floorY+.006,z+.04*y)
    shadow.setMatrixAt(count++,floor)
  }
  return {
    add,begin(){count=0},
    end(){
      shadow.count=mesh.count=count
      shadow.visible=mesh.visible=count>0
      if(!count)return
      uploadPrefix(mesh.instanceMatrix,count)
      uploadPrefix(shadow.instanceMatrix,count)
      uploadPrefix(heat,count)
    }
  }
}

// One terrain opening per opponent. Repeated salvos deepen the old basin
// rather than stacking coplanar disks. All animation uses absolute seconds.
export function createCraters(group,plan,colors,skin='fire'){
  const meteor=fromSky(plan.config)
  const {shore,compact}=plan.config
  const coast=meteor&&plan.config.variant==='comet'&&Number.isFinite(shore)
  if(coast&&shore>=1)return ()=>{}
  const events=meteor?plan.events.filter(e=>!e.index&&!e.groupWard).map(e=>({...e,end:e.landing,target:0})):
    plan.events.filter(e=>e.defense==='hit'&&e.end&&!e.secondary).sort((a,b)=>a.contact-b.contact)
  if(!events.length||(!meteor&&!breaksGround(plan.config.power)&&!explosive(plan.config.variant)))return ()=>{}
  const root=new T.Group()
  root.name='Impact terrain'
  group.add(root)
  const sites=new Map()
  const volley=plan.config.type==='volley'
  const chipsPerHit=meteor?(compact?18:58):volley?9:24
  for(const event of events){
    let target=sites.get(event.target)
    if(!target){
      target=crater(root,{id:event.target,x:event.end.x,z:event.end.z,seed:event.seed,hits:[],shore:coast?shore:undefined},colors,true,skin)
      sites.set(event.target,target)
    }
    const stones=chips(event,chipsPerHit)
    if(coast)for(const chip of stones){
      chip.size*=1-waterWeight(.77*chip.dx,.77*chip.dz,shore)
      chip.lag+=.048
    }
    target.hits.push({event,stones})
  }
  const pits=[...sites.values()]
  const force=plan.config.force/100
  for(const pit of pits){
    pit.radius=(meteor?{cataclysm:3.76,phoenix:3.5}[plan.config.variant]??2.44:volley?1.12:plan.config.power==='ultimate'?2.17:1.55)*(.81+.19*force)
    for(const other of pits){
      if(other===pit)continue
      pit.radius=Math.min(pit.radius,.48*Math.hypot(pit.x-other.x,pit.z-other.z))
    }
  }
  const cuts=group.userData.craterCuts=pits.map(p=>p.cut)
  // Size the pool to the peak overlap, not the length of the sequence.
  let start=0,peak=0
  for(let i=0;i<events.length;i++){
    while(events[i].contact-events[start].contact>chipLife)start++
    peak=Math.max(peak,i-start+1)
  }
  const batch=stoneBatch(root,pits.reduce((n,p)=>n+p.lip.length,0)+peak*chipsPerHit,colors,skin,compact)
  const position=new T.Vector3()
  function update(t){
    root.visible=t>=events[0].contact
    batch.begin()
    for(let index=0;index<pits.length;index++){
      const pit=pits[index]
      const {uniforms,hits}=pit
      const age=t-hits[0].event.contact
      const growth=smooth(age/.128)
      pit.root.visible=growth>.002
      cuts[index].z=0
      if(!pit.root.visible){
        pit.root.scale.setScalar(0)
        uniforms.heat.value=uniforms.reach.value=uniforms.wave.value=0
        continue
      }
      let stress=0,heat=0,last=0
      for(const {event,stones} of hits){
        const dt=t-event.contact
        if(dt<0)break
        stress+=smooth(dt/.24)
        last=dt
        heat=Math.max(heat,1-smooth((dt-event.hold)/1.8))
        if(dt>chipLife)continue
        for(const chip of stones){
          const u=dt-chip.lag
          if(u<0)continue
          const air=Math.min(u,chip.land),slide=Math.max(0,u-air)
          const bounce=Math.max(0,chip.bounce*slide-.5*gravity*slide*slide)
          const height=.082+air*(chip.velocity-.5*gravity*air)+bounce
          const size=chip.size*(1-smooth((u-1.08)/.37))
          const radius=chip.radius*pit.radius+chip.speed*(air+.15*(1-Math.exp(-slide*3.2)))
          const x=event.end.x+chip.dx*radius,z=event.end.z+chip.dz*radius
          position.set(x,floorY+height+size*.46,z)
          batch.add(position,chip.angle,chip.spin*(air+.3*slide),size,1-sat(u/.72))
        }
      }
      const damage=1-Math.exp(-.32*stress)
      const radius=pit.radius*growth*(.76+.24*damage)
      pit.root.scale.set(radius,radius*(.87+.34*damage),radius)
      cuts[index].z=(cutRadius*radius)**2
      uniforms.heat.value=heat
      uniforms.reach.value=2.93*smooth(age/.41)
      uniforms.wave.value=Math.min(4,last*7.7)
      const rise=.7+.38*damage+.29*Math.sin(Math.min(1,last/.32)*Math.PI)
      for(const stone of pit.lip){
        position.set(pit.x+stone.x*radius,floorY+stone.y*radius*rise,pit.z+stone.z*radius)
        batch.add(position,stone.angle,stone.tip,stone.size*radius*stone.bank,stone.heat*heat)
      }
    }
    batch.end()
  }
  update(0)
  return update
}
