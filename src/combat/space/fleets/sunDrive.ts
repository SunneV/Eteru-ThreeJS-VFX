import * as T from 'three'
import {fxMaterial} from '../../../core/material.js'
import {machine} from '../drydock.js'
import {hoop} from './forms.js'

// One quarter of a geared rim. The rail is continuous, the ceramic shells
// float over cutouts in the bronze web. Coordinates are relative to the axle.
function carriage(small){
  const d=machine(),n=small?9:17
  const curve=(color,x,r,long,deep,from,to,steps,sides=4)=>
    hoop(d,color,{x,r,long,deep,from,to,steps,sides,smooth:false})
  const point=(x,r,t)=>[x,r*Math.cos(t*Math.PI),r*Math.sin(t*Math.PI)]
  function tooth(color,x,depth,a,b,r,R,lean=0){
    d.plate(color,[depth,0,0],point(x,r,a),point(x,R,a+lean),point(x,R,b+lean),point(x,r,b))
  }
  curve('#443c35',-.081,5.25,.134,.069,-.25,.25,n)
  curve('#c7954c',.042,5.23,.061,.041,-.25,.25,n)
  curve('#232c38',.069,5.43,.16,.078,-.195,.089,small?5:12)
  curve('#c8bda8',.132,5.51,.21,.089,-.177,.027,small?4:9,small?4:6)
  curve('#9ca2a2',.064,5.515,.16,.067,.041,.092,small?2:4)
  curve('#f6b750',.213,5.414,.024,.021,-.131,.064,small?4:7)
  const count=small?5:8
  for(let i=0;i<count;i++){
    const a=-.243+i*.5/count,span=.43/count
    if(!small||i%2===0)tooth('#856539',-.14,.22,a,a+span*.57,5.24,5.45,.014)
    if(i%2===0)tooth('#a9a59b',.08,.12,a,a+span*.73,5.21,5.32)
    if(!small){
      tooth('#131d27',.073,.1,a+.02,a+.028,5.22,5.42,.012)
      if(i%3===0)tooth('#a0e3ff',.173,.05,a+.01,a+.016,5.27,5.35)
    }
  }
  tooth('#263547',-.07,.31,.097,.139,5.21,5.43,.017)
  tooth('#a78a57',.06,.22,.119,.182,5.32,5.46,.019)
  tooth('#ffdb85',.244,.031,.111,.117,5.24,5.42,.017)
  if(!small){
    curve('#8d6435',.34,5.46,.043,.033,-.18,.051,9)
    tooth('#c4b897',.046,.23,-.198,-.149,5.22,5.58,-.012)
    tooth('#525861',-.19,.18,-.066,.028,5.33,5.44)
  }
  return d.shape()
}

const vertex=`
attribute vec3 color;
attribute vec2 channel;
varying vec3 light;
void main(){
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vec3 v=normalize(-eye.xyz);
  vec3 l=normalize(vec3(.48,.79,.43));
  float key=max(0.,dot(n,l));
  float edge=1.-abs(dot(v,n));
  float spec=pow(max(0.,dot(n,normalize(v+l))),32.);
  float lamp=step(.79,max(color.r,color.b));
  float port=step(.72,color.b);
  vec3 rail=mix(vec3(1.,.51,.166),vec3(.31,.79,1.),port);
  light=color*(.17+.91*key)+vec3(.39,.34,.26)*spec;
  light+=rail*lamp*(.81+1.64*channel.x+channel.y*.5);
  light+=vec3(.08,.14,.21)*edge*edge;
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 light;
void main(){gl_FragColor=vec4(light,1.);}
`

export function sunDrive(parent,actors,plan){
  const ships=actors.filter(actor=>actor.unit.key==='aureole')
  if(!ships.length)return null
  const channel=new T.InstancedBufferAttribute(new Float32Array(ships.length*16),2).setUsage(T.DynamicDrawUsage)
  const geometry=carriage(plan.config.compact).setAttribute('channel',channel)
  const mesh=new T.InstancedMesh(geometry,fxMaterial({vertex,fragment}),ships.length*8)
  mesh.name='Aureole counter-rotating crowns'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4()
  return t=>{
    let count=0
    for(const {group,unit} of ships){
      if(!group.visible)continue
      const phase=t*plan.rate+.49*unit.id+plan.config.seed*.009
      world.compose(group.position,group.quaternion,group.scale)
      for(let lane=0;lane<2;lane++){
        // The small race has fewer teeth, so its highlights travel
        // farther than the outer crown during the same power stroke.
        const angle=lane?-.192*phase:.126*phase
        const pulse=phase*(lane?-1.713:1.248)
        frame.position.set(lane?-.42:-1.71,.1,0)
        frame.scale.setScalar(lane?.686:1)
        for(let i=0;i<4;i++){
          frame.rotation.x=angle+i*Math.PI*.5
          frame.updateMatrix()
          channel.setXY(count,.5+.5*Math.cos(pulse+i*Math.PI*.5),lane)
          mesh.setMatrixAt(count++,local.multiplyMatrices(world,frame.matrix))
        }
      }
    }
    mesh.count=count
    mesh.visible=count>0
    if(count)mesh.instanceMatrix.needsUpdate=channel.needsUpdate=true
  }
}
