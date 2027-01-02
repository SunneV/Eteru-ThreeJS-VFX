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
  const yaw=.392*t,ca=Math.cos(yaw),sa=Math.sin(yaw)
  for(const s of pair)for(let i=0;i<n;i++){
    const a=step*i+s*t*(s>0?.861:.549),lateral=r*Math.cos(a),z=s*.089
    add(x+lateral*ca+z*sa,y+r*Math.sin(a),z*ca-lateral*sa,len,i%3?.064:.093,.122,a-Math.PI/2,yaw)
  }
}

// The return stroke travels from the axial rails to the four aft
// dampers. One bank includes a forward pair and its two return shoes.
function inductor(add,t,n){
  for(const s of pair){
    const count=2*n-2
    for(let i=0;i<count;i++){
      const blend=i/(count-1),u=.5+.5*Math.sin(t*1.74-blend*1.92)
      const x=1.579+blend*1.248+.631*u
      const z=.544-.104*(x-1.436)+.128*Math.max(0,x-2.56)
      add(x,.042,s*z,.364,.13,.142,1.161,s*Math.PI/2)
    }
    const compression=.5-.5*Math.sin(t*1.74-2.06)
    const z=.441+.336*compression
    for(const side of pair){
      add(-2.951-.523*(z-.79),side*(.099+.59*z),s*z,.369,.086,.165,0,0,-.523*s*side)
    }
  }
}

// Radiator vanes unfold in sequence from the blade roots. Their tips
// remain below the broadside fire line, even at full extension.
function shutters(add,t,n){
  for(const s of pair)for(let i=0;i<n;i++){
    const u=i/(n-1),a=.57+.48*Math.sin(1.219*t-u*3.48+s*.416)
    const x=-.895+1.031*u,z=2.631-.357*u
    const rise=.208*Math.sin(a),span=.208*Math.cos(a)
    add(x+.417*span,-.12+.104*x+rise,s*(z+.909*span),.416,.067,.176,a,-s*1.141)
  }
}

// Two launch cradles make staggered strokes along the axial rails. Their
// folding clamps never reach the live sortie exit (x = 3.78). In the side
// gallery the remaining three pieces form the folding recovery crane.
function gantry(add,t,n){
  for(const s of pair){
    const cycle=t*.824+s*.841
    const a=-.901+.537*Math.sin(cycle),dx=Math.cos(a),dy=Math.sin(a)
    const z=4.279*s
    add(-.411+.276*dx,.583+.276*dy,z,.606,.157,.259,a)
    add(-.411+.358*dx,.583+.358*dy,z,.44,.108,.187,-Math.PI-a)
    add(-.411+.162*dx,.583+.162*dy,z,.332,.122,.251,.047)
    for(let i=0;i<n-1;i++){
      const load=.5-.5*Math.cos(cycle*1.52-.93*i)
      const x=-1.636+1.91*i+1.487*load
      add(x,.553,1.66*s,.792,.19,.207,.013)
      for(const wing of pair){
        const lift=.118+.157*load
        add(x-.171,.555+lift*.295,1.66*s+.167*wing,.453,.093,.132,lift,.514*wing)
      }
    }
  }
}

const rigs={
  caldera:[sextant,10,8,2],arbalest:[inductor,3,2,4],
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
