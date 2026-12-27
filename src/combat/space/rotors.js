import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {machine} from './drydock.js'
import {sunDrive} from './fleets/sunDrive.js'

// Shared perforated races. The dreadnought carries them on its sides,
// the titan has a double-sided flywheel around its aft docking collar.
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
attribute vec2 drive;
varying vec3 radiance;
void main(){
  vec3 p=position;
  // Shorter spokes on the outer flywheel leave the docking lanes clear.
  float r=length(p.xy);
  if(drive.x>0.)p.xy*=.53+.47/r;
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  float edge=1.-abs(dot(n,normalize(-eye.xyz)));
  float diffuse=.44+1.23*max(0.,dot(n,normalize(vec3(.64,.74,.28))));
  float light=step(.73,max(color.b,color.r));
  radiance=color*(diffuse+light*2.7)+vec3(.11,.18,.259)*edge*edge;
  if(drive.x!=0.){
    float core=step(drive.x,0.);
    float conduit=step(.73,color.b);
    vec3 plasma=mix(vec3(.32,.08,.51),vec3(.11,.67,1.),core);
    float edgeLight=conduit*(.45+core*(.34+2.7*drive.y));
    float glow=core*(1.-smoothstep(.48,.92,r))*(.32+drive.y*1.6);
    vec3 metal=mix(color,vec3(.055,.105,.17),step(.7,color.r));
    radiance=metal*(diffuse*.7+.4*light)+plasma*(glow+edgeLight)+vec3(.052,.085,.13)*edge*edge;
  }
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 radiance;
void main(){gl_FragColor=vec4(radiance,1.);}`

function dockWheel(frame,side,inner,phase){
  const radius=inner?2.08:3.71
  // Looking at opposite faces reverses the apparent spin of the same axle.
  const roll=(inner?-.79:.34)*phase
  frame.position.set(side>0?(inner?-1.573:-1.415):(inner?-3.357:-2.882),0,0)
  frame.rotation.set(0,side*Math.PI*.5,side*roll,'YXZ')
  frame.scale.set(radius,radius,inner?1.12:1.55)
}

function turbine(frame,side,inner,phase){
  frame.position.set(-.29,0,side*(inner?1.933:1.689))
  const size=inner?1.32:2.34
  frame.scale.set(size,size,.82)
  frame.rotation.set(0,side<0?Math.PI:0,(inner?-.7:.27)*phase+.023*Math.sin(phase*.83),'YXZ')
}

export function turbineRings(parent,actors,plan){
  const rotors=actors.filter(({unit})=>unit.key==='monolith'||unit.key==='meridian')
  const solar=sunDrive(parent,actors,plan)
  if(!rotors.length)return solar
  const count=4*rotors.length
  const drive=new T.InstancedBufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  const geometry=raceway(plan.config.compact).setAttribute('drive',drive)
  const mesh=new T.InstancedMesh(geometry,fxMaterial({vertex,fragment}),count)
  mesh.name='Differential drive rings'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4()
  return t=>{
    solar?.(t)
    let n=0
    for(const {group,unit} of rotors){
      if(!group.visible)continue
      world.compose(group.position,group.quaternion,group.scale)
      const phase=t*plan.rate+.73*unit.id+plan.config.seed*.011
      const dock=unit.key==='meridian'
      const pulse=dock?.5+.5*Math.sin(phase*3.54):0
      for(const side of [-1,1])for(const inner of [false,true]){
        if(dock)dockWheel(frame,side,inner,phase)
        else turbine(frame,side,inner,phase)
        drive.setXY(n,dock?(inner?-1:1):0,pulse)
        frame.updateMatrix()
        mesh.setMatrixAt(n++,local.multiplyMatrices(world,frame.matrix))
      }
    }
    mesh.count=n
    mesh.visible=n>0
    if(n)mesh.instanceMatrix.needsUpdate=drive.needsUpdate=true
  }
}
