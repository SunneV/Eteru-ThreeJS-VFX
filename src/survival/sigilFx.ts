import * as T from 'three'
import {disposeTree} from '../core/dispose.js'
import {seal} from '../combat/surfaces.js'
import {WEAPONS} from './data.js'

const up=new T.Vector3(0,1,0),core=new T.Color(1.7,1.55,1.38)
const origin=new T.Vector3(),normal=new T.Vector3()

function sigil(root,id){
  const edge=new T.Color(WEAPONS[id].accent)
  const palette=[edge.clone().multiplyScalar(.22),edge.clone().multiplyScalar(.75),edge.multiplyScalar(2.1),core]
  const outer=seal(root,palette,0)
  const inner=seal(root,palette,1)
  const rune=seal(root,palette,2)
  function draw(s,time,level,evolved,lod){
    if(!s||s.strength<.001){
      outer(null,null,0,0)
      inner(null,null,0,0)
      rune(null,null,0,0)
      return
    }
    const a=s.angle
    const scale=s.release>0?1+.54*(1-s.strength):.27+.73*s.strength
    const radius=s.radius*scale
    const spin=time*(.92+level*.07)+s.charge*2.35
    const gain=s.strength*(s.ground?.59:.92)
    normal.set(Math.sin(a),s.above?2.45:.22,Math.cos(a)).normalize()
    if(s.ground||s.id==='needles')normal.copy(up)
    origin.set(s.x,s.y,s.z)
    outer(origin,normal,radius,gain,spin)
    origin.addScaledVector(normal,-radius*.135)
    inner(origin,normal,radius*(.42+.27*s.charge),lod?gain*.86:0,-spin*1.7)
    origin.addScaledVector(normal,-radius*.22)
    rune(origin,normal,radius*.81,lod===2&&(level>2||evolved)?gain*.49:0,spin*.54)
  }
  return draw
}

export function createSigilFx(parent){
  const root=new T.Group()
  root.name='Incantations'
  parent.add(root)
  const slots=new Map()
  function sync(run,lod){
    for(const id in run.sigils){
      if(!slots.has(id))slots.set(id,sigil(root,id))
    }
    for(const [id,draw] of slots){
      draw(run.sigils[id],run.elapsed,run.weapons[id],run.evolved[id],lod)
    }
  }
  return {sync,dispose:()=>disposeTree(root)}
}
