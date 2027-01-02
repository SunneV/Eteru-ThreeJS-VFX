import * as T from 'three'
import {createAngelHalos} from '../../combat/angelHalos.js'
import {flightRenderer,missilePoint} from '../../combat/flight.js'
import {sat,smooth} from '../../combat/math.js'
import {strip} from '../../combat/surfaces.js'
import {volume} from '../../combat/volume.js'

const up=new T.Vector3(0,1,0)
const side=new T.Vector3(1,0,0)
const origin=new T.Vector3(0,.01,0)
const ascent={contact:0,flight:.39}

function helix(stage,colors,i){
  const ribbon=strip(stage,colors,1,38)
  let time,height,radius
  function pose(f,a,b){
    const phi=2.4*i+8.37*f-time*5.8
    const width=radius*(.54+.38*f+.19*Math.sin(f*6+time*11))
    const dx=Math.cos(phi),dz=Math.sin(phi)
    const y=height*f
    a.set(dx*width,y,dz*width)
    b.set(dx*width*.91,y+.34*Math.sin(f*Math.PI),dz*width*.91)
  }
  return (t,length,size,gain)=>{
    time=t
    height=length
    radius=size
    ribbon.draw(t,gain,pose)
  }
}

export function dawnPillar(stage,colors,emit){
  const pillar=flightRenderer(stage,{type:'beam',variant:'pillar',compact:true},colors,0,emit)
  const core=volume(stage,colors,1,true)
  const halos=createAngelHalos(stage,colors,true)
  const spirals=Array.from({length:4},(_,i)=>helix(stage,colors,i))
  const e={launch:0,contact:.21,flight:.21,hold:.86,variant:'pillar',origin,end:new T.Vector3(0,17,0),
    heading:up,side,curve:0,roll:0,radius:1,seed:1}
  const p=new T.Vector3(),v=new T.Vector3()
  return (cast,lod,power,density)=>{
    const t=cast.age-cast.impact
    const charge=smooth(cast.age/cast.impact)
    const fade=1-smooth((t-.52)/.67)
    const lift=sat(t/e.flight)
    const size=1.48+.65*power
    e.radius=size*(.81+.21*Math.exp(-Math.abs(t)*4)+.04*Math.sin(t*21))
    e.seed=cast.seed
    pillar.update(t,e,null,origin)
    halos(t,ascent,origin,size,lod>0)
    // The energy that fell into the seal rides the front of the rising beam.
    // Reuse the same volume for both phases, even when seeking backwards.
    const crest=charge*(1-smooth((t-e.contact)/e.hold))
    const swell=(.46+.76*charge-.26*lift)*size
    if(t<0)p.set(0,.39+4.42*smooth(cast.age/(cast.impact*.63))*(1-smooth(1+t/.33)),0)
    else missilePoint(e,'beam',t,p).addScaledVector(up,.38*(1-lift))
    core(p,up,swell,swell,swell,cast.age,crest,0,charge,cast.seed)
    if(t>0&&crest>0){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/8
        v.set(Math.cos(a),Math.sin(a),0)
        const strength=crest*lift
        emit(p,v,.068*strength,(i%4?1.12:i?1.8:3.26)*strength,colors[3],1.7*strength)
      }
    }
    const height=5.1*smooth(cast.age/(cast.impact*.63))+lift*7.5
    for(let i=0;i<spirals.length;i++){
      const gain=i<2+lod?charge*fade:0
      spirals[i](t,height,size*(.78+lift+.34*power),gain)
    }
    const count=Math.floor((54+lod*66)*(1+.45*power)*density)
    for(let i=0;i<count;i++){
      const u=(i*.414214+cast.age*.93)%1
      const a=i*2.39996+u*1.78
      const r=size*(.59+((i*.48)%1))*(1.36-charge*.71+lift*.62)
      const dx=Math.cos(a),dz=Math.sin(a)
      p.set(dx*r,height*u,dz*r)
      v.set(-.48*dz,1,.48*dx)
      const length=(.16+.86*lift)*Math.sin(u*Math.PI)
      emit(p,v,.016+.014*(i%3),length,colors[i%4?2:4],2*length*charge*fade)
    }
  }
}
