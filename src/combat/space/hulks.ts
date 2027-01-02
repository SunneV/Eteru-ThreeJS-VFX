import * as T from 'three'
import {stream} from '../math.js'
import {classes} from './classes.js'
import {isCapital,mannerOf,spineOf} from './finale.js'
import {billowMaterial,cards} from './plume.js'
import {ruinMaterial,slabGeometry} from './wreck.js'

// Ships that fell before this battle began. They drift behind the fleets,
// broken in two, still burning, and give the space a far distance.
const vertex=`
attribute vec4 origin,trait;
uniform float time;
varying vec2 disc;
varying vec4 puff;
void main(){
  float u=fract(time/trait.x+trait.y);
  float size=origin.w*(.45+1.1*u);
  vec4 view=modelViewMatrix*vec4(origin.xyz+vec3(-1.6,.9,.2)*u*u*origin.w,1.);
  view.xyz*=1.-min(.4,.7*size/max(1.,-view.z));
  view.xy+=position.xy*size;
  disc=position.xy;
  puff=vec4(u,trait.y+trait.z,trait.w,smoothstep(0.,.12,u));
  gl_Position=projectionMatrix*view;
}`

export function hulks(parent,plan,actors){
  const {config:c,rate}=plan
  const heavy=actors.filter(a=>isCapital(a.unit.key)&&classes[a.unit.key].mass>1.4)
  if(actors.length<5||heavy.length<2||c.compact)return null
  const random=stream(c.seed,6011),spread=v=>(random()-.5)*2*v
  const group=new T.Group(),origins=[],traits=[],bodies=[],point=new T.Vector3()
  group.name='Drifting hulks'
  const reach=plan.separation*.5
  for(let i=0;i<2;i++){
    const actor=heavy[(i*2+1)%heavy.length],{key}=actor.unit,manner=mannerOf(key)
    const [a,b,d]=spineOf(key),size=Math.max(...classes[key].radii),at=spread(.25)*size
    const matrices=[new T.Matrix4(),new T.Matrix4(),new T.Matrix4()]
    const gap=size*(.1+.08*random())
    matrices[0].makeRotationFromEuler(new T.Euler(.1,.12,.16)).setPosition(-a*gap,-b*gap,-d*gap)
    matrices[1].makeRotationFromEuler(new T.Euler(-.16,.05,-.1)).setPosition(a*gap,b*gap+.3,d*gap)
    const uniforms={parts:{value:matrices},spine:{value:new T.Vector3(a,b,d)},cuts:{value:new T.Vector2(at,1e4)},
      ruinTime:{value:4},chain:{value:1},clock:{value:0},ragged:{value:.08*size},reach:{value:size},sootiness:{value:1.1},
      molten:{value:new T.Color(manner.fire).multiplyScalar(1.7)},ember:{value:new T.Color(manner.hot).multiplyScalar(2.4)},
      wound:{value:new T.Vector3(a*at,b*at,d*at)}}
    const body=new T.Mesh(slabGeometry(actor.armor.geometry,2),ruinMaterial(actor.armor.material,uniforms))
    body.frustumCulled=false
    body.name='Old wreck'
    body.position.set((i?.62:-.34)*reach+spread(3),i?9.5+2*random():-4.5-2*random(),-24-9*random())
    body.rotation.set(spread(.7),random()*6.28,.35+spread(.4))
    body.scale.setScalar(1.05)
    body.updateMatrix()
    group.add(body)
    bodies.push({body,turn:body.rotation.x,uniforms,spin:.018+.02*random()})
    for(let k=0;k<9;k++){
      point.set(a*(at+spread(.24)*size)+(1-a)*spread(.9),b*(at+spread(.24)*size)+(1-b)*spread(.7),d*(at+spread(.24)*size)+(1-d)*spread(.9))
      point.applyMatrix4(body.matrix)
      origins.push(point.x,point.y,point.z,.5+.75*random())
      traits.push(1.5+1.4*random(),random(),random()*9,1.05+.35*random())
    }
  }
  const time={value:0}
  const fire=new T.Mesh(cards({origin:[origins,4],trait:[traits,4]}),billowMaterial(vertex,{time},mannerOf(heavy[0].unit.key)))
  fire.name='Hulk fires'
  fire.frustumCulled=false
  fire.renderOrder=4
  group.add(fire)
  parent.add(group)
  return t=>{
    time.value=t*rate
    for(const {body,turn,spin,uniforms} of bodies){
      body.rotation.x=turn+spin*t*rate
      uniforms.ruinTime.value=2.6+.12*t*rate
    }
  }
}
