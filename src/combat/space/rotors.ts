import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {machine} from './drydock.js'
import {innerRace,outerRace,raceHeight,reactorX,singularity} from './dockingRing.js'
import {capitalMechanisms} from './capitalMechanisms.js'
import {midMechanisms} from './midMechanisms.js'
import {lightMechanisms} from './lightMechanisms.js'
import {sunDrive} from './fleets/sunDrive.js'

// Shared perforated races. The dreadnought carries them on its sides,
// the titan inside matching wells on the upper and lower decks.
function raceway(compact,horizon){
  const batch=machine()
  const teeth=compact?16:28,step=2*Math.PI/teeth
  function arc(c,r,R,z,h,a,b){
    const p=(radius,t)=>[radius*Math.cos(t),radius*Math.sin(t),z]
    batch.plate(c,[0,0,h],p(r,a),p(R,a),p(R,b),p(r,b))
  }
  for(let i=0;i<teeth;i++){
    const a=step*i,b=a+step,anchor=i%(teeth/4)===0
    arc('#273543',.798,.984,-.075,.15,a,b)
    arc(anchor?'#8f5b39':i%2?'#62717a':'#44515d',.832,1,.04,.096,a+.05*step,b-.076*step)
    arc('#a4d6ff',.778,.808,.007,.13,a+.18*step,b-.06*step)
    // The pair of dissimilar counterweights makes rotation legible even
    // when the moving teeth are only a few pixels apart.
    if(i===0||i===teeth/2){
      const span=i===0?2.55:1.52
      arc('#35495f',.782,1.044,.134,.137,a,b+step*(span-1))
      arc(i===0?'#ff8141':'#a4d6ff',.91,1.015,.264,.021,a+.14*step,a+step*(span-.14))
      arc('#8c6841',.99,1.074,.042,.154,a+.04*step,a+step*span)
    }
    if(anchor){
      arc('#18202d',.38,1.027,-.085,.164,a+.17*step,b-.17*step)
      arc('#6a767b',.46,.86,.066,.094,a+.23*step,b-.23*step)
      arc('#ffa04f',.89,.965,.136,.021,a+.14*step,b-.14*step)
    }else if(!compact){
      arc('#17222f',.888,.951,.117,.037,a+.32*step,b-.087*step)
    }
  }
  const [disk,shell]=horizon?singularity(batch,compact):[0,0]
  const geometry=batch.shape()
  const part=new Uint8Array(geometry.attributes.position.count)
  if(horizon){
    part.fill(1,-shell-disk,-shell)
    part.fill(2,-shell)
  }
  return geometry.setAttribute('wellPart',new T.BufferAttribute(part,1))
}

const vertex=`
attribute vec3 color;
attribute vec2 drive;
attribute float wellPart;
varying vec3 radiance;
varying vec3 well;
void main(){
  vec3 p=position;
  well=vec3(0.);
  if(wellPart>0.){
    if(drive.x>=0.){
      gl_Position=vec4(0.,0.,2.,1.);
      return;
    }
    vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
    vec3 surface=mat3(modelViewMatrix)*mat3(instanceMatrix)*vec3(p.xy,p.z-.094);
    float facing=dot(normalize(surface),normalize(-eye.xyz));
    well=vec3(p.xy,wellPart>1.?3.+facing:1.);
    gl_Position=projectionMatrix*eye;
    return;
  }
  // Shorter spokes on the outer flywheel leave the docking lanes clear.
  float r=length(p.xy);
  if(drive.x>0.)p.xy*=.53+.47/r;
  if(drive.x<0.&&r<.6)p.xy*=.69/r;
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(p,1.);
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  float edge=1.-abs(dot(n,normalize(-eye.xyz)));
  float diffuse=.44+1.23*max(0.,dot(n,normalize(vec3(.64,.74,.28))));
  float light=step(.73,max(color.b,color.r));
  radiance=color*(diffuse+light*2.7)+vec3(.11,.18,.259)*edge*edge;
  if(drive.x!=0.){
    float core=step(drive.x,0.);
    float conduit=step(.73,color.b);
    vec3 plasma=mix(vec3(.165,.52,.953),vec3(.95,.39,.118),core);
    float edgeLight=conduit*(.38+.47*drive.y);
    vec3 metal=mix(color,vec3(1.,.51,.116),step(.7,color.r));
    radiance=metal*(diffuse*.7+light)+plasma*edgeLight+vec3(.052,.085,.13)*edge*edge;
  }
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 radiance;
varying vec3 well;
void main(){
  vec3 c=radiance;
  if(well.z>=1.5){
    float facing=abs(well.z-3.);
    float rim=1.-smoothstep(.12,.49,facing);
    float lens=1.-smoothstep(.018,.1,abs(facing-.336));
    c=vec3(.001,.002,.004)+vec3(.72,.231,.066)*rim+vec3(1.93,1.116,.426)*lens;
  }else if(well.z>.5){
    float r=length(well.xy);
    float a=atan(well.y,well.x);
    float streak=.46+.32*sin(87.*r+2.*a)+.22*cos(165.*r+3.*a);
    float stream=(.19+.81*streak)*(.69+.56*cos(a-.37));
    float halo=1.-smoothstep(.42,.738,r);
    c=vec3(2.94,1.234,.23)*stream*halo+vec3(.48,.345,.216)*halo*halo;
  }
  gl_FragColor=vec4(c,1.);
}`

function dockWheel(frame,side,inner,phase){
  const radius=inner?innerRace:outerRace
  const roll=(inner?-1.74:.72)*phase
  frame.position.set(reactorX,side*(raceHeight+(inner?.075:0)),0)
  frame.rotation.set(-side*Math.PI*.5,0,side*roll,'XYZ')
  frame.scale.set(radius,radius,inner?.64:.73)
}

function turbine(frame,side,inner,phase){
  frame.position.set(-.29,0,side*(inner?1.933:1.689))
  const size=inner?1.32:2.34
  frame.scale.set(size,size,.82)
  frame.rotation.set(0,side<0?Math.PI:0,(inner?-1.33:.615)*phase+.023*Math.sin(phase*.83),'YXZ')
}

function driveRings(parent,actors,plan,includePlasma=true){
  const rotors=actors.filter(({unit})=>unit.key==='monolith'||unit.key==='meridian')
  if(!rotors.length)return null
  const count=4*rotors.length
  const drive=new T.InstancedBufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  const horizon=includePlasma&&rotors.some(({unit})=>unit.key==='meridian')
  const geometry=raceway(plan.config.compact,horizon).setAttribute('drive',drive)
  const mesh=new T.InstancedMesh(geometry,fxMaterial({vertex,fragment}),count)
  mesh.name='Differential drive rings'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4()
  return t=>{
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


// Only closed bearing parts survive a laser cut. The accretion disk and
// other emitters lose power as the ship splits into independent halves.
export function stoppedRings(parent,actor,plan){
  return sunDrive(parent,[actor],plan)??driveRings(parent,[actor],plan,false)
}

export function turbineRings(parent,actors,plan){
  const active=[
    sunDrive(parent,actors,plan),
    lightMechanisms(parent,actors,plan),
    midMechanisms(parent,actors,plan,capitalMechanisms),
    driveRings(parent,actors,plan)
  ].filter(Boolean)
  if(!active.length)return null
  return t=>{for(const update of active)update(t)}
}
