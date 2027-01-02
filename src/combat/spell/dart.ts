import * as T from 'three'
import {projectileMesh} from '../archery.js'
import {missilePoint,missedTail} from '../flight.js'
import {flightPhase,sat,smooth} from '../plan.js'
import {createArcs} from './arcs.js'
import {arrows,twist} from './arrows.js'
import {beamLanes} from './beam/lanes.js'
import {createShaft} from './beam/shaft.js'
import {createBody} from './mass.js'
import {createPoint} from './point.js'
import {createRags} from './rags.js'
import {createSparks} from './sparks.js'
import {flightTable} from './table.js'
import {createTrace} from './trace.js'

const linger=1.1,front=new T.Vector3(0,0,1)

// An arrow stays an arrow. The element rides on it: how wide it runs, how far
// it trails and what is wound around it depends on the shot.
const shots={
  // The hunter: a tight wake that keeps out of the way of the arrow.
  'bow direct':{size:.31,far:1.15,strands:.7,arcs:0,rags:.6},
  // It climbs asleep and comes down awake.
  'bow lob':{size:.34,far:1.3,strands:.8,arcs:0,rags:1,wakes:true},
  // The seeker is wrapped in its own turns.
  'bow spiral':{size:.33,far:1.5,strands:.8,arcs:.7,rags:.6},
  'crossbow direct':{size:.26,far:.9,strands:.7,arcs:0,rags:.35},
  // A rail shot leaves the whole way burning behind it.
  'crossbow pierce':{size:.29,far:1.6,strands:.6,arcs:0,rags:.5,rail:true},
  'crossbow burst':{size:.23,far:.9,strands:.55,arcs:.35,rags:.35}
}
// The string bends the shaft before it lets it go. The arrow comes off it like a
// fish, and its feathers calm it down. Both what is seen of it and what it
// leaves in the air follow this.
const bends=(e,t)=>{
  const age=t-e.launch
  return age<=0||t>=e.contact?0:Math.exp(-age*6.5)*Math.sin(age*46)*sat((e.contact-t)/.05)
}
const flexed=(e,type,t,out)=>out.addScaledVector(e.side,bends(e,t)*(type==='bow'?.075:.03))

export function createDarts({group,c,plan,eventsByBeat,colors,tones}){
  const {skin,compact,type,variant}=c,g=shots[type+' '+variant]??shots[type+' direct'],root=new T.Group()
  root.name='Spell darts'
  group.add(root)
  const count=Math.max(...eventsByBeat.map(events=>events.length))
  const darts=Array.from({length:count},()=>{
    const dart=projectileMesh(group,type,colors)
    dart.visible=false
    return dart
  })
  const rows=plan.events.filter(e=>!e.secondary).map(e=>{
    const finish=e.contact+(e.defense==='evade'?missedTail:0)
    return {e,b:plan.beats[e.beat],launch:e.launch,contact:e.contact,finish,from:e.launch,to:finish+linger,size:g.size*e.radius,at:(t,out)=>flexed(e,type,t,missilePoint(e,type,t,out))}
  })
  const table=flightTable(rows),lanes=g.rail?beamLanes(table.slots):null
  createTrace(root,table,tones,skin,{compact:true,wide:1.5,low:.6,pool:.4})
  createBody(root,table,tones,skin,{compact,far:g.far,layers:arrows[skin]})
  // Only ice splinters and only a hole tears at what it passes. The rest wears
  // away inside its own wake.
  if(skin==='ice'||skin==='eclipse')createRags(root,table,tones,skin,{compact,share:g.rags})
  if(g.arcs)createArcs(root,table,tones,skin,{compact,share:g.arcs})
  createSparks(root,table,tones,skin,{compact,share:.6})
  // The bows of air stand around the tip. The other elements are pointed
  // themselves.
  if(skin==='wind')createPoint(root,table,tones,skin)
  if(lanes)createShaft(root,lanes,tones,skin,table.slots)
  const p=new T.Vector3(),q=new T.Vector3(),dir=new T.Vector3()
  function update(t,b,muzzle,light){
    for(const dart of darts)dart.visible=false
    if(lanes){lanes.uTime.value=t;for(const v of lanes.uBeam.value)v.x=-1}
    for(const row of table.update(t)){
      const {e,slot}=row,{uHead,uWay,uMood}=table.uniforms,age=t-e.launch,after=t-e.contact,u=flightPhase(e,t)
      row.at(t,p)
      row.at(t+.005,q)
      dir.subVectors(q,p)
      if(dir.lengthSq()<1e-8)dir.copy(e.heading)
      // Keep the fletching on the string at release, then follow the path.
      dir.normalize().lerp(e.heading,1-smooth(age/.08)).normalize()
      if((e.defense==='evade'||after<=0)&&t<=row.finish&&row.b===b){
        const dart=darts[e.index],k=1+.36*(e.radius-1)
        dart.visible=true
        dart.position.copy(p)
        dart.quaternion.setFromUnitVectors(front,dir)
        // The nock swings out while the point keeps its way, and the shaft turns
        // with the band it lays down.
        dart.rotateY(bends(e,t+.034)*(type==='bow'?.2:.09))
        dart.rotateZ(twist*e.origin.distanceTo(p)/(g.size*e.radius))
        dart.scale.set(k,k,1)
      }
      const [size,heat]=g.wakes?[.75+.6*smooth((u-.5)/.25),.45+.85*smooth((u-.5)/.2)]:[1,1.05]
      uHead.value[slot].set(p.x-dir.x*.1,p.y-dir.y*.1,p.z-dir.z*.1,age)
      uWay.value[slot].set(dir.x,dir.y,dir.z,1)
      uMood.value[slot].set(size*(1+.6*Math.exp(-age*14)),heat*(1+.6*Math.exp(-age*14)),0,skin==='lunar'?.2+.8*u:1)
      if(lanes){
        const over=sat((after-.05)/.3)
        lanes.uFrom.value[slot].set(e.origin.x,e.origin.y,e.origin.z,(.13+.12*Math.exp(-Math.max(0,after)*16)*Number(after>0))*e.radius*(1-.55*over))
        lanes.uTo.value[slot].set(p.x,p.y,p.z,e.seed%89*.113)
        lanes.uBeam.value[slot].set(over<1?age:-1,over,1-.35*over,after)
      }
      if(t<row.finish)light?.(p.addScaledVector(dir,-.3),3.4*e.radius*heat,colors[1],5)
    }
  }
  return {root,table,update}
}
