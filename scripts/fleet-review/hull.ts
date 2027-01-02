import * as T from 'three'
import {disposeTree} from '../../src/core/dispose.js'
import {spacePlan} from '../../src/combat/space/plan.js'
import {buildShip} from '../../src/combat/space/ships.js'
import {hardpoints} from '../../src/combat/space/hardpoints.js'
import {fleetArtillery} from '../../src/combat/space/artillery.js'
import {turbineRings} from '../../src/combat/space/rotors.js'
import {fleetExhaust} from '../../src/combat/space/engines.js'

const world={
  sun:new T.Vector3(.55,.82,.39).normalize(),
  direction:new T.Vector3(-.2,-.55,.9).normalize(),
  uniforms:{air:{value:new T.Vector3(.26,.55,.94)}}
}

function light(scene,tint,power,x,y,z){
  const key=new T.DirectionalLight(tint,power)
  key.position.set(x,y,z)
  scene.add(key)
}

// The camera follows the ship. Sample the past poses of the exhaust in
// this same frame so the plumes follow a bank instead of sliding sideways.
function course(t,p,q){
  const a=t*Math.PI/3
  p.set(0,.29*Math.sin(a),.34*Math.sin(2*a))
  q.setFromEuler(turn.set(.48*Math.sin(a),-.19*Math.cos(2*a),.12*Math.cos(a),'YZX'))
}
const turn=new T.Euler()

export function createHull(key){
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight('#cfdeff','#778dba',1.18))
  light(scene,'#fff2dc',2.24,5,8,4)
  light(scene,'#78bcff',3.65,-4,3,-7)
  light(scene,'#a4bfed',.94,-5,-3,4)
  const plan=spacePlan({attacker:key,defender:'caldera',entry:'none',tactic:'duel',
    response:'absorb',salvos:2,distance:32,seed:313,returnFire:false})
  const unit=plan.left[0]
  const actor={...buildShip(scene,key,false),unit,guns:hardpoints(key)}
  const wear=actor.coat(world,plan,unit,[])
  const target={unit:plan.right[0],group:new T.Group(),guns:[]}
  const artillery=fleetArtillery(scene,[target,actor],[],plan)
  const rings=turbineRings(scene,[actor],plan)
  const drive=fleetExhaust(scene,[actor],false)
  function pose(t,flight=false){
    const power=flight?.87+.19*Math.sin(t*2.7):.12
    if(flight)course(t,actor.group.position,actor.group.quaternion)
    else{
      actor.group.position.setScalar(0)
      actor.group.quaternion.identity()
    }
    target.group.position.set(27,3*Math.sin(t),7*Math.cos(.82*t))
    wear(t%plan.duration)
    actor.power(t,power)
    actor.thrust(t,course,power)
    actor.thrust.mesh.visible=flight
    drive(t,1)
    artillery?.(t)
    rings?.(t)
    scene.updateMatrixWorld()
  }
  pose(0)
  const points=supportPoints(actor.armor.geometry)
  return {scene,pose,points,dispose(){disposeTree(scene)}}
}

// A small set of extreme vertices keeps thin fins, sails and vertical
// towers in frame. The cost of reframing does not grow with facet count.
function supportPoints(geometry){
  const pos=geometry.attributes.position
  geometry.computeBoundingBox()
  const box=geometry.boundingBox,center=box.getCenter(new T.Vector3()),cell=new Map()
  const step=box.getSize(new T.Vector3()).length()/22
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)-center.x,y=pos.getY(i)-center.y,z=pos.getZ(i)-center.z
    const id=Math.round(x/step)+32*Math.round(y/step)+1024*Math.round(z/step)
    const r=x*x+y*y+z*z
    if(!cell.has(id)||r>cell.get(id).r)cell.set(id,{r,p:[x+center.x,y+center.y,z+center.z]})
  }
  return new Float32Array([...cell.values()].flatMap(pt=>pt.p))
}
