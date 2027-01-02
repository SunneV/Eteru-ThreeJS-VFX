import * as T from 'three'
import {crater as buildBasin} from '../combat/craterSurface.js'
import {smooth,stream} from '../combat/math.js'
import {disposeTree} from '../core/dispose.js'
import {fxMaterial} from '../core/material.js'
import {STUDIO_FLOOR_Y} from '../engine/soundstage.js'
import {MAX_HAZARDS} from './arena.js'

interface CraterShape {
  fade?:number
  size?:number
  from?:number
  width?:number
  x?:number
  z?:number
  stress?:number
  cos?:number
  sin?:number
}


const CAPACITY=16,LIFE=8.6
const CHIPS=[6,12,22]
const bindings=`uniform vec4 openings[${CAPACITY}];`

export const craterBindings=bindings+'\nuniform int openingCount;'

// Combat opens the floor through the raised sill, 90% of the basin radius.
// Keep the cut and the geometry on one list, even when the LOD changes.
export const floorCuts=`
  ${craterBindings}
  float groundDamage(vec2 p){
    float scorch=0.;
    for(int i=0;i<openingCount;i++){
      vec4 site=openings[i];
      vec2 offset=p-site.xy;
      float sq=dot(offset,offset);
      if(sq<.81*site.z)discard;
      scorch=max(scorch,site.w*(1.-smoothstep(site.z,2.1*site.z,sq)));
    }
    return scorch;
  }`

const setup=`
  ${bindings}
  uniform vec4 poses[${CAPACITY}],tones[${CAPACITY}];
  varying vec3 local,point,glow;
  varying float cooling;
  void sampleSite(int i,vec3 p){
    vec4 site=openings[i],pose=poses[i];
    mat2 rot=mat2(pose.xy,-pose.y,pose.x);
    float span=sqrt(site.z);
    local=p;
    point.xz=site.xy+rot*p.xz*span;
    point.y=(p.y-.25*(1.-site.w))*tones[i].a;
    cooling=site.w;
    glow=tones[i].rgb*pose.w;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
  }`

const basinVertex=`
  ${setup}
  void main(){sampleSite(gl_InstanceID,position);}`

const faultVertex=`
  ${setup}
  uniform float fronts[${CAPACITY}];
  varying vec2 coord;
  varying float front;
  void main(){
    coord=uv;
    front=fronts[gl_InstanceID];
    sampleSite(gl_InstanceID,position);
  }`

const faultFragment=`
  ${craterBindings}
  varying vec2 coord;
  varying float front,cooling;
  varying vec3 glow,point;
  void main(){
    float x=abs(coord.x),r=coord.y;
    float energy=max(glow.r,max(glow.g,glow.b));
    float seam=1.-smoothstep(.046,.27+min(.52,fwidth(coord.x)),x);
    float alpha=(1.-smoothstep(.41,.89,x))*(1.-smoothstep(front-.22,front,r));
    alpha*=cooling*(1.-smoothstep(1.07,2.18,r))*(.48+.52*energy);
    if(alpha<.005)discard;
    // Outside the sill, a fissure belongs to the paving. It cannot
    // continue in midair over a neighbouring depression.
    if(r>1.01)for(int i=0;i<openingCount;i++){
      vec2 d=point.xz-openings[i].xy;
      if(dot(d,d)<openings[i].z)discard;
    }
    float leading=exp(-abs(front-r)*6.);
    vec3 lava=glow*(.09+seam*(1.17+leading*1.57));
    lava+=sqrt(glow)*energy*energy*exp(-x*5.)*2.85;
    gl_FragColor=vec4(vec3(.002,.003,.006)+lava,alpha);
  }`

// Basalt plates leave the rim, tumble, then settle back onto its exact
// vertices. Reducing the instance count always keeps a complete ring.
const stoneVertex=`
  ${setup}
  uniform int chips;
  uniform vec4 anchors[${CHIPS[2]}],flights[${CHIPS[2]}];
  void main(){
    int i=gl_InstanceID/chips;
    int j=gl_InstanceID-i*chips;
    vec4 lip=anchors[j],launch=flights[j];
    float t=max(0.,poses[i].z-launch.w);
    float air=clamp(t/launch.x,0.,1.);
    float bounce=clamp((t-launch.x)/(.24*launch.x),0.,1.);
    float lift=air*(1.-air)+.075*bounce*(1.-bounce);
    float angle=launch.y+launch.z*(air+.1*bounce);
    vec3 v=position*vec3(1.,.62,.84)*lip.w;
    v.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*v.xy;
    vec3 centre=lip.xyz;
    centre.xz*=.46+.54*(1.-pow(1.-air,2.));
    centre.y+=.12*lip.w+lift*launch.x*launch.x*5.7;
    sampleSite(i,centre+v);
  }`

const stoneFragment=`
  varying vec3 point,local,glow;
  void main(){
    vec3 n=normalize(cross(dFdx(point),dFdy(point)));
    float light=max(0.,dot(n,normalize(vec3(.51,.82,.22))));
    float rim=max(0.,dot(n,normalize(vec3(-.72,.24,-.63))));
    float face=smoothstep(-.37,.11,local.y);
    float grain=noise(point.xz*18.);
    float relief=(.12+.79*light+.26*rim)*(.71+.61*grain);
    vec3 slate=mix(vec3(.004,.006,.012),vec3(.095,.13,.174),face*face);
    vec3 col=slate*relief;
    col+=vec3(.18,.22,.28)*pow(rim,4.)*face;
    float heat=.32*(1.-face)*(1.05-.41*grain)+.057*grain+.21*pow(1.-light,4.);
    col+=glow*heat;
    gl_FragColor=vec4(col,1.);
  }`

const vectors=n=>({value:Array.from({length:n},()=>new T.Vector4())})

// Combat owns the seeded topography, cracks and lip landmarks. Bake the
// template once, then submit every survival impact in three shared draws.
function batches(parent,openings,openingCount){
  const root=new T.Group()
  root.name='Impact terrain'
  root.position.y=STUDIO_FLOOR_Y
  parent.add(root)
  const template=new T.Group()
  const site=buildBasin(template,{id:0,x:0,z:0,seed:123},[])
  const anchors=vectors(CHIPS[2]),flights=vectors(CHIPS[2])
  const rng=stream(123,172)
  for(let i=0;i<CHIPS[2];i++){
    const stone=site.lip[(i*11)%site.lip.length]
    anchors.value[i].set(stone.x,stone.y,stone.z,stone.size*.92)
    flights.value[i].set(.29+.48*rng(),stone.tip,stone.angle*3.4,.051*rng())
  }
  const poses=vectors(CAPACITY),tones=vectors(CAPACITY),chips={value:0}
  const fronts=new Float32Array(CAPACITY)
  const uniforms={openings,poses,tones}
  function pool(name,base,material){
    const geometry=new T.InstancedBufferGeometry().copy(base)
    geometry.instanceCount=0
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name
    mesh.frustumCulled=false
    root.add(mesh)
    return geometry
  }
  const surface=vertex=>fxMaterial({uniforms,vertex,fragment:stoneFragment,fragmentChunks:['hash21_a','noise2d']})
  const basin=pool('Fractured basin',site.root.getObjectByName('Fractured basin').geometry,surface(basinVertex))
  const cracks=pool('Radiating fractures',site.root.getObjectByName('Radiating fractures').geometry,fxMaterial({
    uniforms:{...uniforms,openingCount,fronts:{value:fronts}},vertex:faultVertex,fragment:faultFragment,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true
  }))
  const stone=new T.IcosahedronGeometry(1,0)
  const chipsMat=surface(stoneVertex)
  Object.assign(chipsMat.uniforms,{chips,anchors,flights})
  const rubble=pool('Ejected basalt',stone,chipsMat)
  stone.dispose()
  disposeTree(template)
  function flush(count,lod){
    root.visible=count>0
    basin.instanceCount=cracks.instanceCount=count
    chips.value=CHIPS[lod]
    rubble.instanceCount=count*chips.value
  }
  flush(0,0)
  return {poses:poses.value,tones:tones.value,fronts,flush}
}

function terrainBank(){
  const sites=Array.from({length:CAPACITY},():{age:number,order:number,color:import('three').Color} & CraterShape=>({age:LIFE,order:0,color:new T.Color()}))
  const queue=Array.from({length:MAX_HAZARDS},()=>({x:0,z:0,radius:0,color:new T.Color()}))
  let clock=-1,serial=0,pending=0
  function clearSites(){
    for(const s of sites){
      s.age=LIFE
      s.order=0
    }
    clock=-1
    serial=0
  }
  function clear(){
    pending=0
    clearSites()
  }
  function stamp(x,z,radius,accent){
    if(!Number.isFinite(x+z+radius)||radius<=0)return
    const request=queue[pending++%queue.length]
    request.x=x;request.z=z;request.radius=radius
    request.color.set(accent)
  }
  function advance(time,dt){
    if(!Number.isFinite(time))time=Math.max(0,clock)+dt
    // A restart from preview and a resume both select the play bank.
    // Resolve its clock before stamping impacts from the first new frame.
    if(time<clock)clearSites()
    const delta=clock<0?dt:time-clock
    clock=time
    for(let i=Math.max(0,pending-queue.length);i<pending;i++)apply(queue[i%queue.length])
    pending=0
    for(const s of sites){
      if(s.age>=LIFE)continue
      s.age+=delta
      s.fade=smooth((LIFE-s.age)/1.84)
      const spread=smooth((s.age+.027)/.152)
      s.size=(s.from+(s.width-s.from)*spread)*s.fade
    }
  }
  function apply({x,z,radius,color}){
    const width=T.MathUtils.clamp(radius*.76,.24,5.2)
    let target=sites[0],repeat=false
    for(const site of sites){
      if(site.age<LIFE){
        const d2=(site.x-x)**2+(site.z-z)**2
        if(d2<(.64*Math.max(site.width,width))**2){
          target=site
          repeat=true
          break
        }
      }
      if(site.age>target.age||site.age===target.age&&site.order<target.order)target=site
    }
    // A second eruption reopens the existing basin without briefly
    // covering it in untouched tiles or stacking coincident surfaces.
    target.from=repeat?target.size:0
    target.width=repeat?Math.max(target.width,width):width
    target.size=target.from
    target.color.copy(color)
    target.order=++serial
    target.age=0
    target.stress=repeat?Math.min(1.42,target.stress+.14):1
    if(repeat)return
    target.x=x;target.z=z
    const angle=serial*2.399963
    target.cos=Math.cos(angle)
    target.sin=Math.sin(angle)
  }
  return {sites,clear,stamp,advance}
}

// Two nearby strikes share the available ground in proportion to their
// radii. Ease the existing rim in while a neighbour opens or closes.
function clearance(site,sites){
  let room=1
  for(const other of sites){
    if(other===site||other.age>=LIFE)continue
    const gap=(other.x-site.x)**2+(other.z-site.z)**2
    const span=site.width+other.width
    if(gap>=span*span)continue
    const contact=other.size/other.width
    room=Math.min(room,1-(1-Math.sqrt(gap)/span)*contact)
  }
  return room
}

export function createImpactTerrain(parent){
  const openings=vectors(CAPACITY),openingCount={value:0}
  const {poses,tones,fronts,flush}=batches(parent,openings,openingCount)
  const play=terrainBank(),preview=terrainBank()
  let bank=play
  function reset(mode='play'){
    const returning=mode==='play'&&bank===preview
    bank=mode==='preview'?preview:play
    if(!returning)bank.clear()
    openingCount.value=0
    flush(0,0)
  }
  function crater(x,z,radius,accent:import('three').ColorRepresentation=0xff6216){
    bank.stamp(x,z,radius,accent)
  }
  function advance(run,dt,lod){
    // Use simulated time, not the wall clock or the UI refresh delta.
    bank.advance(run.airTime??run.elapsed,dt)
    let count=0
    for(const site of bank.sites){
      const {x,z,age,fade,color}=site
      if(age>=LIFE)continue
      const radius=site.size*clearance(site,bank.sites)
      if(radius<.012||Math.abs(x-run.x)>32+radius||Math.abs(z-run.z)>32+radius)continue
      const depth=Math.min(2.26,radius*site.stress)
      const heat=(1-smooth((age-.19)/2.17))*(1+.07*Math.sin(age*12.7))
      openings.value[count].set(x,z,radius*radius,fade)
      poses[count].set(site.cos,site.sin,age,heat)
      tones[count].set(color.r,color.g,color.b,depth)
      fronts[count]=site.from>0?2.56:2.56*smooth((age+.018)/.37)
      count++
    }
    openingCount.value=count
    flush(count,lod)
  }
  return {cuts:{openings,openingCount},crater,reset,advance}
}
