import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {machine} from '../combat/space/drydock.js'
import {fireArcs,sockets} from './sockets.js'
import {clamp,firingMount} from './tactics.js'
import {barrelProfile as profile,recoilShare,turretAngle} from './discharge.js'

export {fireArcs}

const dark='#121b24',iron='#394655',steel='#849198',brass='#a17545'
const ends=d=>d.ends.at(-1)??0
const both=[1,-1]

// Flat armor, cast in twelve triangles instead of a rounded sleeve.
function block(d,color,x,y,z,l,h,w){
  const a=x-l/2,b=x+l/2,c=z-w/2,e=z+w/2,k=y-h/2
  d.plate(color,[0,h,0],[a,k,c],[b,k,c],[b,k,e],[a,k,e])
}

// The saddle stays attached to the deck. A separate bearing turns the
// hood, and only the accelerator, its muzzle and its light travel back.
function saddle(d,gun){
  if(gun.emitter)return
  block(d,dark,0,-.165,0,.49,.198,.45)
  d.loft(iron,[-.34,-.104,0,.046,.16],[-.17,-.113,0,.087,.294],[.21,-.117,0,.084,.269],[.31,-.13,0,.051,.172])
  block(d,brass,0,-.063,0,.35,.052,.418)
}

function hood(d,gun){
  if(gun.emitter){
    const skin=gun.style==='living'?'#644537':gun.style==='prism'?'#254758':iron
    d.loft(skin,[-.49,0,0,.26,.24],[-.16,0,0,.38,.35],[.36,0,0,.207,.22])
    return
  }
  const rack=gun.weapon==='torpedo',width=rack?.32:.242
  d.loft(dark,[-.32,0,0,.107,.166],[-.176,.059,0,.194,width],[.17,.064,0,.172,width],[.34,0,0,.114,.166])
  d.loft(iron,[-.24,.137,0,.065,.187],[-.07,.2,0,.093,width],[.224,.156,0,.068,.169])
  block(d,steel,-.128,.278,0,.149,.063,.17)
  for(const s of both)block(d,s<0?iron:steel,.017,.041,s*width,.27,.15,.043)
}

function barrel(d,gun){
  const {weapon,emitter}=gun
  const {bore}=profile[weapon]
  if(emitter){
    // A lens grown into living tissue or a recess in the glass. There is
    // no exposed carriage, rail or magazine on the large organic fins.
    const organic=gun.style==='living'
    const lip=.056+bore
    d.loft(organic?'#8f6641':brass,[.22,0,0,.298,.314],[.61,0,0,lip+.071,lip+.084],[.93,0,0,lip,lip])
    return
  }
  d.loft(iron,[.113,0,0,.131,.118],[.436,0,0,bore+.046,bore+.046],[.965,0,0,bore+.017,bore+.018])
  if(weapon==='beam'){
    for(const s of both){
      d.loft(steel,[.23,0,.115*s,.065,.062],[.53,0,.158*s,.084,.047],[.956,0,.105*s,.026,.027])
    }
  }else if(weapon==='rail'){
    for(const s of both)block(d,steel,.628,s*.086,0,.719,.068,.146)
    block(d,brass,.478,0,0,.091,.276,.175)
  }else if(weapon==='pulse'){
    for(const s of both)d.loft(steel,[.155,.017,.154*s,.078,.073],[.59,.008,.147*s,.059,.054],[.837,0,.14*s,.039,.045])
    block(d,dark,.73,0,0,.095,.207,.395)
  }else if(weapon==='ion'){
    for(let i=0;i<4;i++)block(d,i%2?brass:steel,.405+i*.141,0,0,.071,.32-.022*i,.282-.012*i)
  }else if(weapon==='torpedo'){
    d.loft(steel,[.12,.025,0,.191,.308],[.39,.025,0,.205,.302],[.862,0,0,.148,.257])
    block(d,dark,.877,0,0,.091,.286,.479)
  }else{
    for(const s of both)block(d,iron,.531,0,s*.175,.62,.22,.11)
    block(d,brass,.853,0,0,.098,.287,.289)
  }
}

function assemble(guns){
  const d=machine()
  for(const gun of guns){
    const {length,bore,tint}=profile[gun.weapon]
    gun.reach=gun.size*length
    gun.kick=gun.reach*recoilShare(gun,gun.weapon)
    saddle(d,gun)
    gun.fixed=ends(d)
    hood(d,gun)
    gun.head=ends(d)
    barrel(d,gun)
    gun.barrel=ends(d)
    const radius=gun.emitter?bore+.05:bore
    d.loft(tint,[.917,0,0,radius,radius],[1,0,0,radius*.92,radius*.92])
    gun.end=ends(d)
  }
  const geometry=d.shape()
  const {position,normal}=geometry.attributes
  const mounts=new T.BufferAttribute(new Float32Array(position.count*4),4)
  const travel=new T.BufferAttribute(new Float32Array(position.count*2),2)
  const v=new T.Vector3()
  let start=0
  for(const [slot,gun] of guns.entries()){
    const {pivot,size,reach}=gun
    const sign=Math.sign(gun.flank?pivot.z:pivot.y)||1
    function align(fixed){
      if(fixed&&gun.flank)return v.set(v.x,-sign*v.z,sign*v.y)
      if(!gun.flank&&!gun.emitter&&sign<0)return v.set(v.x,-v.y,-v.z)
      return v
    }
    for(let i=start;i<gun.end;i++){
      const fixed=i<gun.fixed
      v.fromBufferAttribute(position,i)
      v.x*=fixed?size:reach
      v.y*=size;v.z*=size
      align(fixed).add(pivot)
      position.setXYZ(i,v.x,v.y,v.z)
      v.fromBufferAttribute(normal,i)
      if(!fixed)v.x*=size/reach
      align(fixed).normalize()
      normal.setXYZ(i,v.x,v.y,v.z)
      mounts.setXYZW(i,pivot.x,pivot.y,pivot.z,fixed?0:slot+1)
      travel.setXY(i,i<gun.head?0:gun.kick,+(i>=gun.barrel))
    }
    start=gun.end
  }
  geometry.setAttribute('socket',mounts)
  geometry.setAttribute('travel',travel)
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius+=Math.max(...guns.map(g=>2*g.reach))
  return geometry
}

const vertex=`
  attribute vec3 color;
  attribute vec4 socket;
  attribute vec2 travel;
  uniform vec4 bearings[8];
  varying vec3 metal;
  void main(){
    vec4 aim=bearings[int(socket.w)];
    mat2 yaw=mat2(aim.x,aim.y,-aim.y,aim.x);
    vec3 arm=position-socket.xyz;
    arm.x-=travel.x*aim.z;
    arm.xz=yaw*arm.xz;
    vec4 eye=modelViewMatrix*vec4(socket.xyz+arm,1.);
    vec3 n=normal;
    n.xz=yaw*n.xz;
    n=normalize(normalMatrix*n);
    float edge=1.-abs(dot(n,normalize(-eye.xyz)));
    float sun=max(0.,dot(n,normalize(vec3(.64,.74,.28))));
    metal=color*(.47+1.32*sun)+vec3(.058,.093,.13)*edge*edge;
    metal+=color*travel.y*(.72+4.8*aim.z);
    metal+=vec3(.71,.24,.086)*aim.z*step(.0001,travel.x)*.6;
    gl_Position=projectionMatrix*eye;
  }`
const fragment=`
  varying vec3 metal;
  void main(){gl_FragColor=vec4(metal,1.);}`

// One draw per ship. Index zero is the fixed footing. Other indices are
// independent travel limits, including two opposite arcs for a broadside.
export function createBatteries(group,key,loadout){
  const guns=sockets(key,loadout)
  if(!guns.length)return {update(){},muzzle(){return null}}
  const bearings=Array.from({length:8},()=>new T.Vector4(1,0,0,0))
  const material=fxMaterial({vertex,fragment,uniforms:{bearings:{value:bearings}}})
  const mesh=new T.Mesh(assemble(guns),material)
  mesh.name='Starfield batteries'
  group.add(mesh)
  const banks=new Map()
  for(const [i,gun] of guns.entries()){
    gun.aim=bearings[i+1]
    if(!banks.has(gun.id))banks.set(gun.id,{mounts:[],active:null})
    banks.get(gun.id).mounts.push(gun)
  }
  function update(bearing,pulses){
    for(const [id,bank] of banks){
      const pulse=clamp(pulses?.[id]??0,0,1)
      // A hard turn must not transfer a spent barrel's recoil to its twin.
      if(!pulse)bank.active=null
      else if(!bank.active||pulse===1)bank.active=firingMount(bank,bearing,true)
      for(const gun of bank.mounts){
        const yaw=turretAngle(gun,bearing)
        gun.aim.set(Math.cos(yaw),Math.sin(yaw),bank.active===gun?pulse:0,0)
      }
    }
  }
  function muzzle(id,bearing,out,tube){
    const bank=banks.get(id)
    if(!bank)return null
    // A queued launch can be rendered one tick past the mechanical stop.
    // The trigger has already been checked in simulation space.
    const gun=bank.mounts[tube]??bank.active??firingMount(bank,bearing,true)
    const aim=gun.aim,distance=gun.reach-aim.z*gun.kick
    out.set(aim.x*distance,0,aim.y*distance).add(gun.pivot)
    return group.localToWorld(out)
  }
  update(0)
  return {update,muzzle}
}
