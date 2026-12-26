import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {machine} from './drydock.js'

// One, perforated generator facing out on each side of the dreadnought.
// Long gearing keeps the two raceways visibly out of phase through turns.
function raceway(compact){
  const {plate,shape}=machine()
  const teeth=compact?16:32,step=2*Math.PI/teeth
  function arc(c,r,R,z,h,a,b){
    const p=(radius,t)=>[radius*Math.cos(t),radius*Math.sin(t),z]
    plate(c,[0,0,h],p(r,a),p(R,a),p(R,b),p(r,b))
  }
  for(let i=0;i<teeth;i++){
    const a=step*i,b=a+step,anchor=i%4===0
    arc('#273543',.798,.984,-.075,.15,a,b)
    arc(anchor?'#8f5b39':i%2?'#62717a':'#44515d',.832,1,.04,.096,a+.05*step,b-.076*step)
    arc('#a4d6ff',.778,.808,.007,.13,a+.18*step,b-.06*step)
    if(anchor){
      arc('#18202d',.38,1.027,-.085,.164,a+.17*step,b-.17*step)
      arc('#6a767b',.46,.86,.066,.094,a+.23*step,b-.23*step)
      arc('#ffa04f',.89,.965,.136,.021,a+.14*step,b-.14*step)
    }else if(!compact){
      arc('#17222f',.888,.951,.117,.037,a+.32*step,b-.087*step)
    }
  }
  return shape()
}

const vertex=`
attribute vec3 color;
varying vec3 radiance;
void main(){
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  float edge=1.-abs(dot(n,normalize(-eye.xyz)));
  float diffuse=.44+1.23*max(0.,dot(n,normalize(vec3(.64,.74,.28))));
  float light=step(.73,max(color.b,color.r));
  radiance=color*(diffuse+light*2.7)+vec3(.11,.18,.259)*edge*edge;
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 radiance;
void main(){gl_FragColor=vec4(radiance,1.);}`

export function turbineRings(parent,actors,plan){
  const towers=actors.filter(actor=>actor.unit.key==='monolith')
  if(!towers.length)return null
  const mesh=new T.InstancedMesh(raceway(plan.config.compact),fxMaterial({vertex,fragment}),4*towers.length)
  mesh.name='Differential drive rings'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4()
  return t=>{
    let n=0
    for(const {group,unit} of towers){
      if(!group.visible)continue
      world.compose(group.position,group.quaternion,group.scale)
      const phase=t*plan.rate+.73*unit.id+plan.config.seed*.011
      for(const side of [-1,1])for(const inner of [false,true]){
        frame.position.set(-.29,0,side*(inner?1.933:1.689))
        const size=inner?1.32:2.34
        frame.scale.set(size,size,.82)
        frame.rotation.set(0,side<0?Math.PI:0,(inner?-.7:.27)*phase+.023*Math.sin(phase*.83),'YXZ')
        frame.updateMatrix()
        mesh.setMatrixAt(n++,local.multiplyMatrices(world,frame.matrix))
      }
    }
    mesh.count=n
    mesh.visible=n>0
    if(n)mesh.instanceMatrix.needsUpdate=true
  }
}
