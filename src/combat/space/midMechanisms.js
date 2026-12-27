import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {classes} from './classes.js'
import {scanner} from './caldera.js'
import {machine} from './drydock.js'
import {pair} from './swept.js'

// An engraved shoe shared by every actuator. Its long axis is X. All
// proportions, hinge points and travel are in unscaled ship coordinates.
function shoe(small){
  const d=machine()
  d.plate('#334453',[0,.72,0],[-.5,-.5,-.46],[.45,-.5,-.5],[.5,-.5,.42],[-.434,-.5,.5])
  if(!small)d.plate('#788e98',[0,.311,0],[-.467,.193,-.35],[-.324,.193,-.433],
    [.142,.193,-.453],[.289,.193,.128],[.199,.193,.39],[-.302,.193,.429])
  const y=small?.208:.481
  d.plate('#dc8442',[0,.079,0],[-.296,y,-.378],[-.211,y,-.372],[-.032,y,.379],[-.116,y,.36])
  return d.shape()
}

const vertex=`
attribute vec3 color;
varying vec3 light;
varying vec2 engraving;
void main(){
  vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
  mat3 basis=mat3(instanceMatrix);
  vec3 axes=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
  vec3 n=normalize(normalMatrix*basis*(normal/axes));
  vec3 key=normalize(vec3(.48,.71,.53));
  vec3 v=normalize(-eye.xyz);
  float edge=1.-abs(dot(n,v));
  float spec=pow(max(0.,dot(n,normalize(key+v))),28.);
  float lamp=step(.51,color.r);
  light=color*(.31+max(0.,dot(n,key))+1.23*lamp)+vec3(.31,.36,.44)*spec;
  light+=vec3(.077,.125,.176)*edge*edge;
  engraving=vec2(position.x-.231*position.z,position.z);
  gl_Position=projectionMatrix*eye;
}`
const fragment=`
varying vec3 light;
varying vec2 engraving;
void main(){
  float seam=min(abs(engraving.x-.096),abs(engraving.x+.273));
  float aa=max(.009,fwidth(engraving.x));
  float groove=(1.-smoothstep(.007,.018+aa,seam))*.011/aa;
  float edge=smoothstep(.33,.48,abs(engraving.y));
  gl_FragColor=vec4(light*(1.-.56*groove)+vec3(.035,.052,.066)*edge,1.);
}
`

// Two opposing rangefinder discs inside the hollow spire.
function sextant(add,t,n){
  const [x,y,r]=scanner,step=Math.PI*2/n,len=2*r*Math.tan(.5*step)
  for(const s of pair)for(let i=0;i<n;i++){
    const a=step*i+s*t*(s>0?.861:.549)
    add(x+r*Math.cos(a),y+r*Math.sin(a),s*.089,len,i%3?.064:.093,.122,a-Math.PI/2)
  }
}

// The split accelerator cycles its induction shoes along the outside
// edges. No part crosses the emitter or sweeps through a turret.
function inductor(add,t,n){
  for(const s of pair)for(let i=0;i<n;i++){
    const u=.5+.5*Math.sin(t*1.74-i*.64)
    const x=1.579+i*.416+.631*u
    const z=.544-.104*(x-1.436)
    add(x,.042,s*z,.364,.13,.142,1.161,s*Math.PI/2)
  }
}

// Radiator vanes unfold in sequence from the blade roots. Their tips
// remain below the broadside fire line, even at full extension.
function shutters(add,t,n){
  for(const s of pair)for(let i=0;i<n;i++){
    const u=i/(n-1),a=.532+.421*Math.sin(1.364*t-i*.65)
    const x=-.895+1.031*u,z=2.631-.357*u
    const rise=.208*Math.sin(a),span=.208*Math.cos(a)
    add(x+.417*span,-.12+.104*x+rise,s*(z+.909*span),.416,.052,.154,a,-s*1.141)
  }
}

// Recovery cranes unfold below the roof of the side galleries. The two
// launch catapults at |z| = 1.66 remain clear through the entire cycle.
function gantry(add,t,n){
  for(const s of pair)for(let i=0;i<n;i++){
    const x=-.411+i*1.16,z=4.279-i*.201,y=.583-i*.077
    const a=-.901+.537*Math.sin(.851*t-.739*i)
    const arm=.553-.083*i,forearm=.391-.052*i
    const dx=Math.cos(a),dy=Math.sin(a)
    add(x+.5*arm*dx,y+.5*arm*dy,s*z,arm+.053,.157,.259,a)
    add(x+(arm-.5*forearm)*dx,y+(arm+.5*forearm)*dy,s*z,forearm+.049,.108,.187,-Math.PI-a)
    add(x+(arm-forearm)*dx,y+(arm+forearm)*dy,s*z,.332,.122,.251,.047)
  }
}

const rigs={
  caldera:[sextant,10,8,2],arbalest:[inductor,4,3,2],
  vesper:[shutters,6,4,2],aerie:[gantry,3,2,6]
}

// Each rig specifies [animate, full, compact, pieces per station]. Sharing
// the same shoe lets the capital ships join this single fleet-wide batch.
export function midMechanisms(parent,actors,plan,extra={}){
  const small=plan.config.compact,ships=[]
  let capacity=0
  for(const {group,unit} of actors){
    const rig=rigs[unit.key]??extra[unit.key]
    if(!rig)continue
    const count=rig[small?2:1]
    capacity+=count*rig[3]
    ships.push({group,animate:rig[0],count,scale:classes[unit.key].scale,phase:unit.id*.73+plan.config.seed*.011})
  }
  if(!capacity)return null
  const mesh=new T.InstancedMesh(shoe(small),fxMaterial({vertex,fragment}),capacity)
  mesh.name='Fleet actuators'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  const frame=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4(),size=new T.Vector3()
  let cursor=0
  function add(x,y,z,length,depth,width,tilt,yaw=0,roll=0){
    frame.position.set(x,y,z)
    frame.rotation.set(roll,yaw,tilt,'YZX')
    frame.scale.set(length,depth,width)
    frame.updateMatrix()
    mesh.setMatrixAt(cursor++,local.multiplyMatrices(world,frame.matrix))
  }
  return t=>{
    cursor=0
    for(const {group,animate,count,scale,phase} of ships){
      if(!group.visible)continue
      size.copy(group.scale).multiplyScalar(scale)
      world.compose(group.position,group.quaternion,size)
      animate(add,t*plan.rate+phase,count)
    }
    mesh.count=cursor
    mesh.visible=cursor>0
    if(cursor)mesh.instanceMatrix.needsUpdate=true
  }
}
