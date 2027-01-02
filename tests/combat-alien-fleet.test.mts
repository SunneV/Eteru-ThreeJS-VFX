import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {classes} from '../src/combat/space/classes.js'
import {buildShip} from '../src/combat/space/ships.js'
import {disposeTree} from '../src/core/dispose.js'
import {stations} from '../src/starfield/sockets.js'

const prism=['splinter','prisma','cathedra']
const living=['lamprey','thresher','leviathan']

test('alien armor and exposed cores follow the live trigger and a rewind in both LODs',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const world={sun:new T.Vector3(1,0,0),direction:new T.Vector3(0,0,1),uniforms:{air:{value:new T.Vector3(1,1,1)}}}
  const colors=new Set()
  for(const key of [...living,...prism])for(const compact of [false,true]){
    const ship=buildShip(root,key,compact)
    const shader={...T.ShaderLib.standard,uniforms:{} as Record<string,import('three').IUniform>}
    ship.armor.material.onBeforeCompile(shader)
    const {bite,open,time,lumen}=shader.uniforms
    colors.add(lumen.value.getHex())
    const livePose={release:2,at(t,p,q){p.set(t,0,0);q.identity()}}
    const unit={livePose,capacity:100,damage:[],destroyed:Infinity}
    const animate=ship.coat(world,{rate:1,config:{force:100}},unit,[])
    for(const [clock,peak] of [[1,0],[2,1],[4,0],[2,1],[1,0]]){
      ship.power(clock,.24)
      animate(clock)
      assert.equal(time.value,clock,key)
      assert.equal((bite??open).value,peak,key)
    }
    const {limb,motion}=ship.armor.geometry.attributes
    if(living.includes(key)){
      assert.ok(limb.array.some((v,i)=>i%4===1&&v>2),key+' missing conducting tissue')
      continue
    }
    const lamps=ship.group.children[1]
    assert.equal(lamps.material.uniforms.open,open,key+' detached reactor')
    const {nozzle}=lamps.geometry.attributes
    const speeds=new Set<number>()
    for(let i=0;i<nozzle.count;i++){
      if(nozzle.getW(i)===0)speeds.add(nozzle.getX(i))
    }
    assert.ok(Math.max(...speeds)>0&&Math.min(...speeds)<0,key+' missing counter-motion')
    assert.ok(motion.array.some((v,i)=>i%4===3&&v>=1),key+' missing live tracery')
  }
  assert.equal(colors.size,6)
})

test('fixed Prism hardpoints and outboard vents stay seated as surrounding crystals open',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const tri=new T.Triangle(),p=new T.Vector3(),v=new T.Vector3()
  for(const key of prism)for(const compact of [false,true]){
    const ship=buildShip(root,key,compact)
    const {position,slack,motion}=ship.armor.geometry.attributes
    function distance(point){
      let nearest=Infinity
      for(let i=0;i<position.count;i+=3){
        if(slack.getW(i)||slack.getZ(i)||v.fromBufferAttribute(motion,i).lengthSq())continue
        tri.a.fromBufferAttribute(position,i)
        tri.b.fromBufferAttribute(position,i+1)
        tri.c.fromBufferAttribute(position,i+2)
        nearest=Math.min(nearest,tri.closestPointToPoint(point,v).distanceTo(point))
      }
      return nearest
    }
    // Splinter's rotating axial collimator is exercised through a full turn
    // in the enemy motion suite. All other guns have fixed stone seats.
    if(key!=='splinter')for(const {mounts} of stations(key))for(const {pivot,size} of mounts){
      assert.ok(distance(p.copy(pivot))<size*.43,key+' gun')
    }
    // The final jet feeds directly from the core, off-axis on Splinter.
    for(const [x,y,z,r] of ship.jets.slice(0,-1))assert.ok(distance(p.set(x,y,z))<r,key+' vent')
    const {nozzle}=ship.group.children[1].geometry.attributes
    assert.ok(nozzle.array.some((v,i)=>i%4===3&&v===2),key+' main drive')
  }
})

// Check a complete opening stroke including the hover and spring overshoot.
// Phase bounds are checked independently of a particular firing schedule.
test('Prism blade tips remain inside the six-sector field at full deflection',t=>{
  const root=new T.Group()
  t.after(()=>disposeTree(root))
  const p=new T.Vector3(),axis=new T.Vector3(),pivot=new T.Vector3(),offset=new T.Vector3()
  for(const key of prism)for(const compact of [false,true]){
    const ship=buildShip(root,key,compact)
    const radii=new T.Vector3(...classes[key].radii)
    const {position,slack,motion,seat}=ship.armor.geometry.attributes
    let start=0
    for(const end of ship.ends){
      const linked=slack.getX(start)!==0,limit=slack.getW(start),phase=motion.getW(start)%1
      if(linked)axis.fromBufferAttribute(motion,start)
      else axis.set(1,.31*Math.sin(phase*11),.31*Math.cos(phase*7)).normalize()
      pivot.fromBufferAttribute(seat,start)
      offset.fromBufferAttribute(motion,start)
      // Loose dust orbits the core far inside the field.
      if(!slack.getZ(start))for(let k=0;k<=8;k++){
        const angle=linked?(limit?limit*1.68*(k/4-1):Math.PI*k/4):limit*1.02*(k/4-1)
        for(let i=start;i<end;i++){
          p.fromBufferAttribute(position,i)
          if(!linked)p.sub(pivot)
          p.applyAxisAngle(axis,angle)
          if(!linked)p.add(pivot).addScaledVector(offset,1.055)
          assert.ok(p.divide(radii).lengthSq()<1,key+' tip '+i)
        }
      }
      start=end
    }
  }
})
