import * as T from 'three'
import {breath} from './finale.js'
import {billowMaterial,cards} from './plume.js'

// Fire walks from the fatal plate to the stern, each blast a flash, a
// rolling fireball and soot. The core then throws a crown of gas, and the
// drifting sections keep burning along their torn edges.
const vertex=`
attribute vec4 origin,release,trait;
uniform float time,core,quiet;
uniform mat4 parts[3];
varying vec2 disc;
varying vec4 puff;
void main(){
  float age=time-release.w,life=trait.x;
  float t=max(0.,age),u=clamp(t/life,0.,1.);
  float drag=(1.-exp(-1.6*t))/1.6;
  // A wound rides on its own section and trails its smoke in space.
  vec3 p=(parts[int(trait.w)]*vec4(origin.xyz,1.)).xyz+release.xyz*drag;
  float grow=trait.z>1.5?.35+.65*(1.-exp(-7.*t)):.5+.5*sqrt(u);
  float size=origin.w*grow*(1.+.55*u)*step(0.,age)*step(age,life);
  float before=step(core,0.);
  size*=mix(1.,.45+.55*quiet,before);
  vec4 view=modelViewMatrix*vec4(p,1.);
  float far=max(.4,-view.z);
  // Lift the card towards the lens so it never cuts a line into the hull.
  float lift=min(.55,.72*size/far);
  view.xyz*=1.-lift;
  float turn=trait.y*6.28+t*(trait.y-.5)*1.4;
  vec2 corner=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;
  view.xy+=corner*size*(1.-lift);
  disc=position.xy;
  float near=smoothstep(.35*size,1.6*size+.2,far);
  puff=vec4(u,trait.y,abs(trait.z)*mix(1.,quiet,before),smoothstep(0.,.05,age)*near);
  gl_Position=projectionMatrix*view;
}`

export function reactorFire(parent,shared,jets,geometry,context){
  const {spec,manner,random,compact,impact,big,length,size,spine,cuts,pieces}=context
  const origins=[],releases=[],traits=[]
  const hull=geometry.attributes.position,[rx,ry,rz]=spec.radii
  const body=Math.min(ry,rz,rx)
  const along=(x,y,z)=>x*spine[0]+y*spine[1]+z*spine[2]
  const home=s=>s<cuts[0]?0:s<cuts[1]?1:2
  function puff([x,y,z]:readonly number[],r,delay,life,heat,[dx,dy,dz]:readonly number[]=[0,0,0]){
    origins.push(x,y,z,r)
    releases.push(dx,dy,dz,delay)
    traits.push(life,random(),heat,Math.min(pieces-1,home(along(x,y,z))))
  }
  const spread=v=>(random()-.5)*2*v
  const wound=impact?[impact.x,impact.y,impact.z]:[.3*rx,0,0]
  puff(wound,.34*body,.014,.85,1.35,[.4,.5,0])
  puff(wound,.62*body,.03,1.25,.95,[.2,.8,.3])
  // Take a real plate near each station of the walk, never a point in space.
  const from=along(...wound as Parameters<typeof along>),end=from>-.2*size?-.86*size:.86*size
  function plate(s){
    let best=0,gap=Infinity
    for(let k=0;k<26;k++){
      const i=Math.floor(random()*hull.count)
      const d=Math.abs(along(hull.getX(i),hull.getY(i),hull.getZ(i))-s)-.02*size*(hull.getZ(i)>0?1:0)
      if(d<gap){gap=d;best=i}
    }
    return [hull.getX(best),hull.getY(best),hull.getZ(best)]
  }
  const outward=(at,speed)=>[at[0]/rx*speed*.4+spread(.2),at[1]/ry*speed+spread(.3),at[2]/rz*speed+spread(.3)]
  if(big){
    const blasts=compact?6:Math.round(10+3.2*spec.mass)
    for(let i=0;i<blasts;i++){
      const u=(i+.5*random())/blasts,at=plate(from+(end-from)*u**.9)
      const when=.08+(length-breath-.16)*u**.82,r=body*(.17+.2*random())*(.8+.7*u)
      puff(at,r*.95,when,.3,1.7)
      puff(at,r*1.35,when+.02,.72+.4*random(),1.15,outward(at,.9))
      if(!compact)puff(at,r*1.7,when+.09,1.3+.5*random(),.62,outward(at,1.3))
    }
  }else{
    // A fighter drags one burning tail through its spin.
    for(let i=0;i<(compact?5:11);i++)puff([-.2*rx,0,0],body*(.24+.2*random()),length*i/11,.55,1.3,[-2.4,spread(.5),spread(.5)])
  }
  for(const [x,y,z,r] of jets)puff([x+.2,y,z],1.6*r+.2,length*(big?.62:.4)+random()*.3,.7,1.2,[-1.2*random(),0,0])
  const crown=compact?(big?12:6):big?Math.round(20+5*spec.mass):12
  for(let i=0;i<crown;i++){
    const u=i/crown,a=i*2.39996,y=1-2*(i+.5)/crown,r=Math.sqrt(1-y*y)
    const speed=size*(big?.34+.55*random():.8+.9*random())*(i%3?1:.45)
    const dir=[Math.cos(a)*r*speed,y*speed*.8,Math.sin(a)*r*speed]
    const at=[wound[0]*.4+dir[0]*.12,wound[1]*.4+dir[1]*.12,dir[2]*.12]
    puff(at,size*(big?.13+.15*random():.2+.15*random()),length+.012+.05*u,(big?1.25+1.3*random():.6+.4*random()),1.75-.6*random(),dir)
  }
  if(big){
    // The torn edges burn on until the end of the scene.
    const fires=compact?8:Math.round(22+6*spec.mass)
    for(let i=0;i<fires;i++){
      const seam=cuts[pieces===3?i%2:0],side=i%4<2?-1:1
      const at=plate(seam+side*size*(.03+.17*random()**2))
      const when=length+.3+3.9*(i/fires)
      puff([at[0]*.86,at[1]*.7,at[2]*.7],body*(.16+.2*random()),when,1.1+.8*random(),1.25-.5*random(),outward(at,.55))
    }
  }
  const mesh=new T.Mesh(cards({origin:[origins,4],release:[releases,4],trait:[traits,4]}),billowMaterial(vertex,shared,manner))
  mesh.renderOrder=9
  mesh.name='Magazine and reactor vents'
  parent.add(mesh)
  return mesh
}
