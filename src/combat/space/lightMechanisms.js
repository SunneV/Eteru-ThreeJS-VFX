import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {classes} from './classes.js'
import {machine} from './drydock.js'

// One cast foil, normalized along +X from a socket at the blunt end.
// The hinge, rotation axis and blade proportions belong to each hull.
function vane(compact){
  const d=machine()
  const slab=(color,height,depth,...points)=>d.plate(color,[0,depth,0],...points.map(([x,z])=>[x,height,z]))
  slab('#415565',-.036,.072,[-.052,-.066],[.26,-.161],[1,0],[.26,.161],[-.052,.066])
  if(!compact){
    slab('#1b2b34',-.063,.038,[.002,-.033],[.279,-.094],[.661,0],[.231,.082])
    slab('#8396a1',.032,.023,[.028,-.057],[.261,-.124],[.857,-.014])
    slab('#df8048',.035,.016,[.21,.081],[.515,.037],[.316,.133])
  }
  return d.shape()
}

const vertex=`
attribute vec3 color;
varying vec3 light;
void main(){
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
  mat3 m=mat3(instanceMatrix);
  vec3 axes=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  vec3 n=normalize(normalMatrix*m*(normal/max(axes,vec3(.000001))));
  vec3 v=normalize(-eye.xyz);
  vec3 l=normalize(vec3(.39,.81,.45));
  float rim=1.-abs(dot(v,n));
  float glint=pow(max(0.,dot(n,normalize(v+l))),27.);
  light=color*(.34+1.24*max(0.,dot(n,l))+.42*step(.68,color.r));
  light+=vec3(.11,.18,.24)*rim*rim+vec3(.32,.33,.31)*glint;
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 light;
void main(){gl_FragColor=vec4(light,1.);}
`

const count={shrike:2,kestrel:6,manta:4}
const sides=[-1,1]

export function lightMechanisms(parent,actors,plan){
  const ships=actors.filter(a=>count[a.unit.key])
  if(!ships.length)return null
  const capacity=ships.reduce((n,a)=>n+count[a.unit.key],0)
  const mesh=new T.InstancedMesh(vane(plan.config.compact),fxMaterial({vertex,fragment}),capacity)
  mesh.name='Fighter vanes and bomber flaps'
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3()
  let n
  function hinge(x,y,z,spin,sweep,pitch){
    frame.position.set(x,y,z)
    frame.rotation.set(spin,Math.PI+sweep,pitch)
    frame.updateMatrix()
    mesh.setMatrixAt(n++,local.multiplyMatrices(world,frame.matrix))
  }
  return t=>{
    n=0
    for(const {group,unit} of ships){
      if(!group.visible)continue
      const {key}=unit
      world.compose(group.position,group.quaternion,group.scale).scale(scale.setScalar(classes[key].scale))
      const phase=t*plan.rate+unit.id*.73+plan.config.seed*.011
      if(key==='shrike'){
        // Scissor brakes spread behind the two talons on deceleration.
        const load=unit.spec?.speed?Math.min(1,Math.abs(unit.velocity??0)/unit.spec.speed):.5
        const trim=Math.sin(phase*1.52),reach=.868+.243*trim-.146*load
        frame.scale.set(.967,.652,.741)
        for(const s of sides)hinge(-1.559,.081,s*.526,0,s*reach,.061+.124*trim)
      }else if(key==='kestrel'){
        // Six variable-pitch turbine petals. Their roots are embedded
        // in the engine sleeve and never reach into the jet throat.
        const pitch=.254+.08*Math.sin(phase*1.61)
        frame.scale.set(.536,.541,.515)
        for(let i=0;i<count.kestrel;i++){
          const a=phase*1.83+i*Math.PI/3
          hinge(-2.558,.16*Math.cos(a)-.033,.16*Math.sin(a),a,.187,pitch)
        }
      }else{
        // Inner and outer feathers share a shoulder but not a hinge.
        // Offset their strokes so the roll propagates towards the tips.
        const trim=Math.sin(phase*1.21),outer=Math.sin(phase*1.21-.94)
        frame.scale.set(1.057,.603,.763)
        for(const s of sides)hinge(-.431,.225,s*2.091,0,s*(.064+.062*trim),.056+.237*trim)
        frame.scale.set(.894,.594,.521)
        for(const s of sides)hinge(-.661,.231,s*2.338,0,s*(.275+.121*outer),.013+.299*outer)
      }
    }
    mesh.count=n
    mesh.visible=n>0
    if(n)mesh.instanceMatrix.needsUpdate=true
  }
}
