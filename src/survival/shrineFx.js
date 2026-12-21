import * as T from 'three'
import {flightRenderer} from '../combat/flight.js'
import {seal,sparks} from '../combat/surfaces.js'
import {smooth} from '../combat/math.js'
import {fxMaterial} from '../core/material.js'
import {disposeTree} from '../core/dispose.js'
import {createBatch,createModel} from './enemies/batch.js'
import {SHRINE_RADIUS} from './districts.js'
import {BLESSING_TIME} from './shrine.js'

const up=new T.Vector3(0,1,0)
const tones=[0x094359,0x10e4d7,0x9ffff6,0xf6ffef,0xfcdb8c,0x51f9ff].map(c=>new T.Color(c))
const vertex=`
  varying vec2 coord;
  varying float power;
  void main(){
    coord=uv;
    power=instanceColor.r;
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
  }`
const fragment=`
  varying vec2 coord;
  varying float power;
  uniform float clock;
  void main(){
    float h=coord.y;
    float x=abs(coord.x*2.-1.);
    float streak=pow(max(0.,cos(h*19.-clock*4.3+x*.35)),22.);
    float fall=(1.-smoothstep(.48,1.,h))*smoothstep(.0,.072,h);
    float core=exp(-19.*x);
    float halo=.46*exp(-4.3*x);
    vec3 cyan=mix(vec3(.015,.66,.85),vec3(.48,1.3,1.04),core);
    float light=(1.34*core+halo)*(.46+.16*streak+power);
    gl_FragColor=vec4(cyan,light*fall);
  }`

// Each visible, charged shrine marks its position even before the hero
// enters the circle. A spent site stays dark, even after it streams back in.
export function createShrineFx(parent){
  const root=new T.Group()
  root.name='Shrine beacons'
  parent.add(root)
  const clock={value:0},pose=new T.Object3D(),strength=new T.Color()
  pose.rotation.y=Math.PI/4
  const glow=createBatch(root,'Charged crystal',new T.PlaneGeometry(1,1),9,fxMaterial({
    vertex,fragment,uniforms:{clock},depthWrite:false,transparent:true,blending:T.AdditiveBlending
  }))
  const shield=createModel()
  shield.part(new T.TorusGeometry(.144,.012,4,12),tones[4],0,0,0,1,1.22,1)
  shield.part(new T.OctahedronGeometry(.081),tones[2],0,0,0,1,1.55,1)
  const charm=new T.Mesh(shield.build(),new T.MeshBasicMaterial({vertexColors:true}))
  charm.name='Sanctuary'
  root.add(charm)
  const eruption=new T.Group()
  root.add(eruption)
  const particles=sparks(eruption,126)
  const pillar=flightRenderer(eruption,{type:'beam',variant:'pillar',compact:true},tones,0,particles.emit)
  const sigil=seal(eruption,tones,1)
  const flight=.17,origin=new T.Vector3(0,.09,0)
  const shot={origin,end:new T.Vector3(0,19,0),heading:up,side:new T.Vector3(1,0,0),
    variant:'pillar',seed:188,launch:0,contact:flight,flight,hold:BLESSING_TIME-flight,
    curve:0,roll:0,radius:.52}
  const p=new T.Vector3(),v=new T.Vector3()

  function sync(run,lod){
    charm.visible=!!run.sanctuary&&!run.cast
    if(charm.visible){
      const t=run.airTime*2
      charm.rotation.set(-.42,.78+.35*Math.sin(t),.1*Math.cos(t))
      charm.position.set(run.x-.47,1.46+.085*Math.sin(t),run.z+.47)
    }
    clock.value=run.elapsed
    for(const w of run.shrines){
      if(run.spentShrines.has(w.id))continue
      const d=(run.x-w.x)**2+(run.z-w.z)**2
      if(d>31*31)continue
      const k=d<SHRINE_RADIUS**2?run.shrineTime:0
      const h=10+6*k
      strength.setRGB(k,0,0)
      pose.position.set(w.x,1.62+h*.5,w.z)
      pose.scale.set(1.37+1.6*k,h,1)
      glow.put(pose,strength)
    }
    glow.flush()
    const b=run.blessing
    eruption.visible=!!b
    if(!b)return
    eruption.position.set(b.x,0,b.z)
    const t=b.age,u=t/BLESSING_TIME,gain=1-smooth((u-.23)/.77)
    particles.clear()
    shot.radius=(.42+.18*gain)*(1+.05*Math.sin(t*23))
    pillar.update(t,shot,null,origin)
    sigil(origin,up,SHRINE_RADIUS*(.71+.46*smooth(u*3)),gain,t*2)
    const n=19+lod*22
    for(let i=0;i<n;i++){
      const s=(t*.97+i*.382)%1
      const a=i*2.39+t*2.87+s*2.4,r=(1-s)*(.55+1.39*(i*.435%1))
      p.set(Math.cos(a)*r,.18+s*s*11,Math.sin(a)*r)
      v.set(-.35*Math.sin(a),1,.35*Math.cos(a))
      particles.emit(p,v,.016+.014*(i%3),.12+.31*s,tones[i%4?2:4],gain*1.72)
    }
    particles.flush()
  }
  function reset(){
    charm.visible=eruption.visible=glow.mesh.visible=false
  }
  reset()
  return {sync,reset,dispose:()=>disposeTree(root)}
}
