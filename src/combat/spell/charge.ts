import * as T from 'three'
import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'
import {isBlade,isRanged,sat,smooth,stream} from '../plan.js'
import {createArcs} from './arcs.js'
import {createGather,gatherUniforms} from './gather.js'
import {createGround} from './ground.js'
import {createLaunch} from './launch.js'
import {createLevity} from './levity.js'
import {createBody} from './mass.js'
import {createPoint} from './point.js'
import {flightTable} from './table.js'

// Power comes in fast at first, then slower, and has all arrived at four
// fifths of the wind-up. After that nothing moves until the hand lets go.
const breath=.84
export const inflow=wind=>1-(1-sat(wind/breath))**1.7
// How big the heart of a spell is on the staff: it swells, is squeezed, and
// shivers while it is held.
export const swell=(t,wind)=>smooth(wind/breath)**1.4*(1-.4*smooth((wind-breath+.05)/.11))*(1+.045*Math.sin(t*43)*smooth((wind-.6)/.3))

// The calling of a spell: matter that streams to the staff or the blade, the
// mark on the floor and, where the spell has no body of its own yet, a heart.
export function createCharge({group,c,plan,eventsByBeat,colors,tones,light,player}){
  const {skin,compact,type}=c,blade=isBlade(type),ranged=isRanged(type),melee=type==='slash'
  const root=new T.Group()
  root.name='Spell charge'
  group.add(root)
  const uniforms=gatherUniforms()
  createGather(root,uniforms,tones,skin,{compact,blade,share:ranged?.6:1})
  const ground=ranged?null:createGround(root,uniforms,tones,skin,{span:type==='meteor'?.9:.5})
  // Only the strongest spells pull at the ground.
  const stones=c.power==='ultimate'&&!ranged&&!blade?createLevity(root,tones,skin,{compact}):null
  const own=type==='orb',heartless=own||blade||ranged
  // The launches: every beat of a staff or a blade wave, every arrow.
  const starts=melee?[]:plan.beats.flatMap(b=>(ranged?eventsByBeat[b.i]:eventsByBeat[b.i].slice(0,1)).map(e=>({e,b})))
  const sky=['cloud','thunder','pillar'].includes(c.variant)||type==='meteor'||type==='volley'
  const rows=starts.map(({e,b},i)=>{
    // Into the sky, not at the target, when that is where the spell goes.
    const from=ranged?e.origin:b.source
    const heading=sky?new T.Vector3(.3*Math.sin(b.yaw),1,.3*Math.cos(b.yaw)).normalize():e.heading
    // A beam feeds on its heart, so the heart stays until the beam is out.
    const last=eventsByBeat[b.i].at(-1),burns=type==='beam'&&!sky?last.contact+last.hold:0
    return {e:{...e,heading,side:e.side},b,burns,launch:e.launch,contact:e.launch+.05,finish:Math.max(e.launch+.05,burns+.12),from:ranged?(e.index?starts[i-1].e.launch:b.ready):heartless?e.launch:b.ready,
      to:Math.max(e.launch+.6,burns+.2),size:(ranged?.3:.5)*b.power,weight:b.power,at:(t,out)=>out.copy(from)}
  })
  const table=rows.length?flightTable(rows):null
  if(table){
    // The moon leaves a string without a sound: its band begins there.
    if(!ranged||skin!=='lunar')createLaunch(root,table,tones,skin,{compact,reach:ranged?.45:blade?.8:1,share:ranged?.6:1})
    // An arrow is already burning while it lies on the string.
    if(ranged)createPoint(root,table,tones,skin)
    if(!heartless){
      createBody(root,table,tones,skin,{compact})
      if(skin==='eclipse')createArcs(root,table,tones,skin,{compact})
    }
  }
  const feet=new T.Vector3(),p=new T.Vector3()
  const seeds=plan.beats.map(b=>stream(c.seed,b.i+631)()*89)
  return function update(t,b,pose,muzzle,anchor){
    const active=pose.u>=1,release=melee?eventsByBeat[b.i][0].contact:b.release
    const span=release-b.ready,wind=active?sat((t-b.ready)/span):0,after=t-release
    const {uMuzzle,uHilt,uAim,uFeet,uCharge,uSize}=uniforms
    const anim=t+(player?.sustain??0),flow=inflow(wind)
    uMuzzle.value.copy(muzzle)
    uHilt.value.copy(anchor)
    uAim.value.subVectors(muzzle,anchor).normalize()
    feet.fromArray(b.stance)
    uFeet.value.set(feet.x,floorY,feet.z)
    // As many waves as there is time for. Each needs about half a second.
    const waves=Math.max(1,Math.round(span/(blade||ranged?.34:.42)))
    uSize.value=(blade?.52:ranged?.4:.86)*b.power**.8
    uCharge.value.set(flow,after,waves,seeds[b.i])
    root.visible=active||after<1.1
    ground?.update(anim,active&&!melee?flow*(blade?.8:1):0,after,(blade?1.35:1.9)*b.power**.7,seeds[b.i])
    stones?.update(anim,uFeet.value,muzzle,active?wind:0,after,1.75*b.power**.5,seeds[b.i]*97)
    if(table)for(const row of table.update(t)){
      const {uHead,uWay,uMood}=table.uniforms,k=row.slot,age=t-row.launch
      const now=row.b===b
      uHead.value[k].set(muzzle.x,muzzle.y,muzzle.z,age)
      uWay.value[k].set(uAim.value.x,uAim.value.y,uAim.value.z,1)
      const spent=row.burns?1-smooth((t-row.burns+.05)/.14):0
      const size=ranged?(now&&age<0?swell(anim,Math.max(wind,row.e.index?sat((t-row.from)/.08)*.8:0)):0):heartless||!now?0:age<0?swell(anim,wind):row.burns?spent*(.62+.75*Math.exp(-age*7)+.05*Math.sin(anim*51)):Math.max(0,1-age/.05)*1.25
      uMood.value[k].set(size,.55+.8*wind*wind,wind,skin==='lunar'?.12+.2*wind+(row.burns&&age>0?.6*sat(age/.8):0):wind*1.05)
    }
    const glow=active?wind*wind*(1-smooth(after/.16)):0
    if(glow>.01)light?.(p.copy(muzzle),(blade?1.7:ranged?.9:3)*b.power*glow,colors[1],4+2*b.power)
    // The flash of the release lights the caster and the floor for a moment.
    if(after>0&&after<.2&&!melee)light?.(p.copy(b.source),5*b.power*(1-after/.2)**2,colors[2],6)
  }
}
