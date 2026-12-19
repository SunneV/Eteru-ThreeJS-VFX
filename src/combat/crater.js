import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {STUDIO_FLOOR_Y as floorY} from '../engine/soundstage.js'
import {sat,smooth,stream,breaksGround,explosive} from './plan.js'
import {waterWeight} from '../reactions/shoreMask.js'

const tau=2*Math.PI
const sections=43
const cutRadius=.9
const gravity=11.4
const chipLife=1.53

function surface(group,name,geometry,material){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.frustumCulled=false
  group.add(mesh)
  return mesh
}

// A triangulated basin with a continuous raised sill crossing the circular
// cut in the stage. Its outer course sinks back below the intact ground.
function basin(group,uniforms,rng,shore){
  const rings=[],points=[],indices=[],phase=rng()*tau
  const radii=[0,.21,.43,.61,.754,.97,1.09,1.29]
  const heights=[-.39,-.36,-.31,-.178,.033,.125,.043,-.092]
  const roughness=[0,.045,.086,.173,.051,.172,.07,.07]
  const contour=Array.from({length:sections},(_,i)=>{
    const a=phase+tau*i/sections
    return 1+.067*Math.sin(5*a)+.035*Math.cos(8*a)+(rng()-.5)*.117
  })
  for(let j=0;j<radii.length;j++){
    const ring=[]
    for(let i=0;i<sections;i++){
      const angle=phase+tau*(i+(rng()-.5)*.49)/sections
      const r=radii[j]*contour[i]
      const y=heights[j]+(rng()-.5)*roughness[j]
      const point=new T.Vector3(r*Math.cos(angle),y,r*Math.sin(angle))
      if(point.y>0&&Number.isFinite(shore))point.y*=1-waterWeight(point.x,point.z,shore)
      ring.push(point)
      point.toArray(points,points.length)
      if(j){
        const a=(j-1)*sections+i,b=(j-1)*sections+(i+1)%sections
        const c=a+sections,d=b+sections
        if(j>1)indices.push(a,b,c)
        indices.push(c,b,d)
      }
    }
    rings.push(ring)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setIndex(indices)
  surface(group,'Fractured basin',geo,fxMaterial({
    uniforms,fragmentChunks:['hash21_a','noise2d'],
    vertex:`
      varying vec3 local;
      void main(){
        local=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      varying vec3 local;
      uniform float heat;
      uniform vec3 tint,hot;
      void main(){
        vec3 n=normalize(cross(dFdx(local),dFdy(local)));
        float light=max(0.,dot(n,normalize(vec3(-.44,.86,.27))));
        float stone=noise(local.xz*17.)*.35+noise(local.xz*49.)*.24;
        float rim=smoothstep(-.36,.1,local.y);
        float pit=1.-smoothstep(.0,.85,length(local.xz));
        vec3 col=mix(vec3(.001,.002,.003),vec3(.108,.118,.138),rim*rim);
        col*=.14+light*.76+stone*.71;
        col+=heat*tint*(.15*rim+.25*stone+.34*pit);
        col+=hot*heat*heat*.17*pit;
        gl_FragColor=vec4(col,1.);
      }
    `
  }))
  return rings
}

// Trace the actual fracture edges inside the depression. Outer cracks split
// into narrow branching faults drawn just above the surrounding floor.
function faults(group,uniforms,rings,rng){
  const pos=[],uv=[],indices=[]
  function trace(path,thickness){
    for(let i=0;i<path.length;i++){
      const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
      const width=thickness*(.25+.75*(1-i/(path.length-1))**.61)*(.77+.48*rng())
      const k=width/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z))
      const dx=(b.z-a.z)*k,dz=(a.x-b.x)*k
      const r=Math.hypot(p.x,p.z)
      const y=p.y+.017
      const n=pos.length/3
      pos.push(p.x-dx,y,p.z-dz,p.x+dx,y,p.z+dz)
      uv.push(-1,r,1,r)
      if(i)indices.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  function branch(start,angle,steps,length,width){
    const path=[start]
    for(let j=0;j<steps;j++){
      const q=path.at(-1),a=angle+(rng()-.5)*1.3
      const len=length*(.6+.7*rng())/steps
      path.push(new T.Vector3(q.x+Math.cos(a)*len,0,q.z+Math.sin(a)*len))
    }
    trace(path,width)
    return path
  }
  for(let i=0;i<13;i++){
    const index=Math.floor((i+rng()*.72)*sections/13)
    const inner=rings.slice(i%3,-1).map(row=>row[(index+(rng()<.35?1:0))%sections])
    trace(inner,.033+.028*rng())
    const edge=inner.at(-1),angle=Math.atan2(edge.z,edge.x)
    const width=.034+.036*rng()
    const path=branch(edge,angle,8,.74+1.04*rng(),width)
    for(const j of [2,4])branch(path[j],angle+(rng()-.5)*2.1,4,.28+.36*rng(),width*.51)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  const mesh=surface(group,'Radiating fractures',geo,fxMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertex:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragment:`
      uniform vec3 tint,edge,hot;
      uniform float heat,reach,wave;
      varying vec2 coord;
      void main(){
        float x=abs(coord.x),r=coord.y;
        float alpha=(1.-smoothstep(.68,1.,x))*(1.-smoothstep(reach-.2,reach,r));
        if(alpha<.012)discard;
        float beam=exp(-abs(wave-r)*4.1);
        float strength=(.147+heat*.91+.56*beam)*(1.-smoothstep(1.13,2.59,r));
        float seam=1.-smoothstep(.08,.38+min(.51,fwidth(coord.x)),x);
        vec3 col=vec3(.001,.002,.003)+strength*(tint*.31+edge*seam+hot*exp(-x*5.)*heat*1.85);
        gl_FragColor=vec4(col,alpha);
      }
    `
  }))
  mesh.renderOrder=2
}

function crater(group,site,colors){
  const root=new T.Group()
  root.name='Crater '+site.id
  root.position.set(site.x,floorY,site.z)
  group.add(root)
  const uniforms={
    tint:{value:colors[1]},edge:{value:colors[2]},hot:{value:colors[3]},
    heat:{value:0},reach:{value:0},wave:{value:0}
  }
  const rng=stream(site.seed,38)
  const rings=basin(root,uniforms,rng,site.shore)
  faults(root,uniforms,rings,rng)
  const lip=rings[5].map((p,i)=>{
    const a=Math.atan2(p.z,p.x)
    return {p,a,size:.065+.152*rng()**1.5,tip:.11+rng()*1.28,heat:.05+.62*rng()**2,skip:i%3===0}
  }).filter(c=>!c.skip)
  const cut=new T.Vector3(site.x,site.z,0)
  return {...site,root,lip,cut,uniforms}
}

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

function stoneBatch(group,capacity,colors){
  const rock=new T.DodecahedronGeometry(1,0)
  const vertices=rock.attributes.position
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
    const k=.88+.16*Math.sin(x*5.7+y*13.4-z*3.7)
    vertices.setXYZ(i,k*(x+y*.22),k*y*.73,k*z*.77)
  }
  rock.computeVertexNormals()
  const heat=new T.InstancedBufferAttribute(new Float32Array(capacity),1)
  heat.setUsage(T.DynamicDrawUsage)
  rock.setAttribute('aHeat',heat)
  const material=fxMaterial({
    uniforms:{debris:{value:colors[4]??colors[2]},impact:{value:colors[5]??colors[1]}},
    vertex:`
      attribute float aHeat;
      varying float flash;
      varying vec3 face;
      void main(){
        flash=aHeat;
        face=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragment:`
      uniform vec3 debris,impact;
      varying float flash;
      varying vec3 face;
      void main(){
        float key=max(0.,dot(face,normalize(vec3(-.46,.86,.17))));
        float rim=max(0.,dot(face,normalize(vec3(.43,.11,-.81))));
        vec3 col=vec3(.15,.16,.17)*(.092+.77*key+.12*rim);
        col+=debris*flash*(.42+.47*key)+impact*pow(rim,4.)*flash*1.48;
        gl_FragColor=vec4(col,1.);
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
  function add(x,y,z,angle,tilt,size,energy){
    if(size<.002)return
    pivot.position.set(x,y,z)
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
      mesh.instanceMatrix.needsUpdate=shadow.instanceMatrix.needsUpdate=heat.needsUpdate=true
    }
  }
}

// One terrain opening per opponent. Repeated salvos deepen the old basin
// rather than stacking coplanar disks. All animation uses absolute seconds.
export function createCraters(group,plan,colors){
  const meteor=plan.config.type==='meteor'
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
      target=crater(root,{id:event.target,x:event.end.x,z:event.end.z,seed:event.seed,hits:[],shore:coast?shore:undefined},colors)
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
    pit.radius=(meteor?plan.config.variant==='cataclysm'?3.76:2.44:volley?1.12:plan.config.power==='ultimate'?2.17:1.55)*(.81+.19*force)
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
  const batch=stoneBatch(root,pits.reduce((n,p)=>n+p.lip.length,0)+peak*chipsPerHit,colors)
  function update(t){
    root.visible=t>=events[0].contact
    batch.begin()
    for(const [index,pit] of pits.entries()){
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
          batch.add(x,floorY+height+size*.46,z,chip.angle,chip.spin*(air+.3*slide),size,1-sat(u/.72))
        }
      }
      const damage=1-Math.exp(-.32*stress)
      const radius=pit.radius*growth*(.76+.24*damage)
      pit.root.scale.set(radius,radius*(.87+.34*damage),radius)
      cuts[index].z=(cutRadius*radius)**2
      uniforms.heat.value=heat
      uniforms.reach.value=2.93*smooth(age/.41)
      uniforms.wave.value=Math.min(4,last*7.7)
      for(const stone of pit.lip){
        const p=stone.p
        const rise=.7+.38*damage+.29*Math.sin(Math.min(1,last/.32)*Math.PI)
        const bank=coast?1-waterWeight(p.x,p.z,shore):1
        batch.add(pit.x+p.x*radius,floorY+p.y*radius*rise,pit.z+p.z*radius,
          -stone.a,stone.tip,stone.size*radius*bank,stone.heat*heat)
      }
    }
    batch.end()
  }
  update(0)
  return update
}
