import {Color,Vector3} from 'three'
import {mulberry32} from '../core/rng.js'
import {arc,breachStream,cut,plume} from './breachStream.js'

// A short pulse of pressure, then an intermittent leak fed by the open
// wound. Width and reach are local dimensions before damage scaling.
const effects={
  rail:     {tint:0xff9a34,reach:1.07,width:.21,trail:.64,rate:4.7,speed:1.45,spread:.48},
  broadside:{tint:0xff6524,reach:.86,width:.36,trail:.47,rate:5.5,speed:.88,spread:1.46},
  collision:{tint:0xff4816,reach:.69,width:.25,trail:1.3,rate:3.1,speed:.79,spread:.83},
  torpedo:  {tint:0xff4711,reach:1.26,width:.51,trail:.22,rate:2.9,speed:1.12,spread:1.28},
  beam:     {tint:0x5bddff,reach:.91,width:.26,trail:.51,rate:6.1,speed:.76,spread:.62},
  pulse:    {tint:0x669aff,reach:1.16,width:.39,trail:.38,rate:8.7,speed:.95,spread:1},
  ion:      {tint:0xaa70ff,reach:1.12,width:.46,trail:.32,rate:5.9,speed:.57,spread:1.81}
}
for(const profile of Object.values<{tint:number|Color}>(effects))profile.tint=new Color(profile.tint).convertLinearToSRGB()
export const ruptureFor=weapon=>effects[weapon]??effects.rail

const maxSites=24
const tau=2*Math.PI
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))

function site(){
  return {point:new Vector3(),normal:new Vector3(),tangent:new Vector3()}
}

// No particle, light or mesh is owned by a particular ship. Slots are
// reused on a new contact, on repair, and when a ship becomes a wreck.
export function hullBreaches(parent,pool,seed,quality){
  const active=[],waiting=[]
  const spot=new Vector3(),n=new Vector3(),tangent=new Vector3(),across=new Vector3()
  const a=new Vector3(),b=new Vector3(),carry=new Vector3(),velocity=new Vector3()
  const pressure=new Vector3(),pigment=new Color(),hot=new Color(1,.83,.44)
  let stream
  function prime(){
    stream??=breachStream(parent,maxSites*4)
  }
  function breach(actor,event,record,point){
    if(!(record.damage>0)||!Number.isFinite(record.contact)||!(actor.unit.hp>0))return
    // Let the first round vent before subsequent hits claim its slot,
    // especially for a staggered salvo in Eco's two-site budget.
    if(record.contact>event.time){
      if(waiting.length>=maxSites)waiting.shift()
      waiting.push({actor,record,point,serial:event.serial,seed:record.seed,contact:record.contact})
    }else open(actor,record,point,event.serial)
  }
  function open(actor,record,point,serial){
    const {weapon,contact,normal,direction}=record
    let pick,oldest,local,count=0
    for(const row of active){
      if(row.record===record){pick=row;break}
      if(!oldest||row.contact<oldest.contact)oldest=row
      if(row.actor!==actor)continue
      count++
      if(!local||row.contact<local.contact)local=row
    }
    const cap=(quality?.density??1)<.5?2:4
    if(!pick&&count>=cap)pick=local
    if(!pick&&active.length>=maxSites)pick=oldest
    if(!pick){pick=site();active.push(pick)}
    const rand=mulberry32(seed^Math.imul(record.seed??serial,0x1b873593))
    pick.actor=actor
    pick.record=record
    pick.contact=contact
    pick.seed=record.seed
    pick.next=contact
    pick.rand=rand
    pick.phase=rand()
    pick.profile=ruptureFor(weapon)
    const hull=actor.radii?Math.min(1,.21+.101*actor.radii.x):1
    pick.size=clamp(record.extent??1,.6,2.3)*hull
    const fraction=record.damage/(actor.unit.spec?.hp??100)
    pick.severity=clamp(2*Math.sqrt(fraction)+.15*(record.power??1),.2,1.3)
    pick.point.copy(point)
    pick.normal.copy(normal)
    if(pick.normal.lengthSq()<1e-8)pick.normal.set(0,1,0)
    pick.normal.normalize()
    pick.tangent.copy(direction??pick.normal)
    pick.tangent.addScaledVector(pick.normal,-pick.tangent.dot(pick.normal))
    if(pick.tangent.lengthSq()<.012){
      // A dead-centre strike has no preferred direction on the plate.
      const angle=pick.phase*tau
      a.set(0,1,0)
      if(Math.abs(pick.normal.y)>.94)a.set(1,0,0)
      a.cross(pick.normal).normalize()
      pick.tangent.crossVectors(pick.normal,a).multiplyScalar(Math.sin(angle)).addScaledVector(a,Math.cos(angle))
    }
    pick.tangent.normalize()
  }

  function spall(row,time,strength,initial){
    const {actor,profile,rand,size}=row
    const {unit}=actor
    const density=quality?.density??1
    const amount=initial?7*size:1+3*strength
    const count=Math.ceil(amount*density)
    // Keep forward momentum and the lateral velocity of a turning prow.
    const {velocity:speed=0,heading=0,climb=0,turn=0}=unit
    carry.set(speed*Math.cos(heading),climb,speed*Math.sin(heading))
    a.subVectors(spot,actor.group.position)
    carry.x-=a.z*turn
    carry.z+=a.x*turn
    for(let i=0;i<count;i++){
      const angle=rand()*tau,spread=rand()*profile.spread
      const speed=(.83+3.4*rand())*profile.speed*size
      velocity.copy(n).multiplyScalar(.64+.6*rand())
        .addScaledVector(tangent,profile.trail+spread*Math.cos(angle))
        .addScaledVector(across,spread*Math.sin(angle)).normalize().multiplyScalar(speed)
      pressure.copy(velocity).multiplyScalar(.61+rand()*1.04)
      pigment.copy(profile.tint).lerp(hot,rand()**3)
      const width=(.036+.072*rand())*size*strength
      pool.add(spot,time,velocity,.27+rand()*.63,pressure,0,carry,0,pigment,width)
    }
    row.next=time+(.21+.74*rand())/Math.max(.35,strength)
  }

  function vent(row,time,density){
    const {actor,point,normal,profile,size,contact,phase,record,severity}=row
    const {group}=actor,{weapon}=record
    const age=time-contact,heat=record.intensity??1
    const pulse=.5+.5*Math.sin(age*profile.rate+phase*tau)
    const kick=Math.exp(-age*(weapon==='torpedo'?1.94:3.82))
    // Pressure falls sharply at first. Breached valves briefly flare
    // again until engineers seal them, most visibly after a severe hit.
    const flare=Math.max(0,Math.sin(age*2.39+phase*tau))**8
    const strength=heat*(.16+.38*pulse**3+(.67+.39*severity)*kick+(.15+.45*severity)*flare*(1-kick))
    const scale=size*(.35+.65*Math.sqrt(heat))
    spot.copy(point).applyQuaternion(group.quaternion).add(group.position)
    n.copy(normal).applyQuaternion(group.quaternion)
    tangent.copy(row.tangent).applyQuaternion(group.quaternion)
    across.crossVectors(n,tangent)
    spot.addScaledVector(n,.04*scale)
    if(time>=row.next&&heat>.035)spall(row,time,strength,row.next===contact)

    const reach=scale*profile.reach*(.44+strength)
    const width=scale*profile.width
    const {tint}=profile
    // A beam leaves a line of hot slag. A glancing scrape follows the
    // relative travel, whereas shell fragments escape in a wider fan.
    if(weapon==='beam'||weapon==='collision'||weapon==='rail'){
      const length=scale*(weapon==='beam'?1.27:weapon==='collision'?.94:.43)
      a.copy(spot).addScaledVector(tangent,-length*.49)
      b.copy(spot).addScaledVector(tangent,length*.73)
      stream.add(a,b,width*1.14,cut,phase,tint,strength*1.6)
    }
    b.copy(spot).addScaledVector(n,reach).addScaledVector(tangent,profile.trail*reach)
    stream.add(spot,b,width,weapon==='ion'?arc:plume,phase,tint,strength*1.48)
    if(weapon==='ion'||weapon==='pulse'||weapon==='beam'){
      a.copy(spot).addScaledVector(across,scale*(.29+phase*.49)).addScaledVector(n,scale*.09)
      b.lerp(spot,.38)
      stream.add(b,a,width,arc,phase*.63,tint,strength*(weapon==='ion'?1.47:.74))
      if(weapon==='ion'&&density>.5){
        a.addScaledVector(tangent,-scale*.52)
        stream.add(spot,a,width*.86,arc,.35+phase*.31,tint,strength*.96)
      }
    }else if(density>.5||weapon==='torpedo'){
      const count=weapon==='torpedo'||weapon==='broadside'?2:1
      for(let j=0;j<count;j++){
        const s=j?-1:1
        const offset=reach*(j?.51:.79)
        b.copy(spot).addScaledVector(n,offset*(.37+.41*pulse))
          .addScaledVector(across,s*offset*(.43+.4*phase)).addScaledVector(tangent,offset*.25)
        stream.add(spot,b,width*.65,plume,(.34+j*.26+phase)%1,tint,strength*.77)
      }
    }
  }

  function update(time){
    const density=quality?.density??1
    for(let i=0;i<waiting.length;){
      const {record,seed,contact,actor,point,serial}=waiting[i]
      if(contact>time){i++;continue}
      waiting.splice(i,1)
      if(record.seed===seed&&record.contact===contact&&record.intensity>0)open(actor,record,point,serial)
    }
    for(let i=active.length-1;i>=0;i--){
      const row=active[i],{record,actor}=row
      if(actor.wreck||actor.unit.hp<=0||record.intensity<=0||record.contact!==row.contact||record.seed!==row.seed){
        active.splice(i,1)
      }else if(time>=row.contact&&actor.group.visible){
        prime()
        vent(row,time,density)
      }
    }
    stream?.draw(time)
  }
  return {breach,update,prime}
}
