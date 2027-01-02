import * as T from 'three'
import {disposeTree} from '../../core/dispose.js'
import {bindAngelStrike} from '../../combat/angelStrike.js'
import {sparks} from '../../combat/surfaces.js'
import {falcon,flightClock} from './flight.js'

// The Survival actor supplies the Combat sockets, with the current outfit
// and armour. Keep the impact in world coordinates, independent of radius.
export function createFalcon(parent,lamp){
  const root=new T.Group()
  root.name='Angelic Strike · Falcon'
  parent.add(root)
  const dust=sparks(root,256)
  const actor={hero:null}
  const baseHit={end:new T.Vector3(),defense:'hit'}
  const hit:typeof baseHit & {contact?:number}=baseHit
  const plan={beats:[{i:0}],events:[hit]}
  const colors=falcon.colors.map(c=>new T.Color(c))
  const baseOptions={wingSpan:1}
  const options:typeof baseOptions & {halos?:boolean}=baseOptions
  function light(point,amount,color,range){
    if(!lamp)return
    lamp.color.set(color)
    lamp.position.copy(point)
    lamp.intensity=amount
    lamp.distance=range
  }
  const strike=bindAngelStrike({group:root,colors,c:falcon,plan,cast:actor,emit:dust.emit,light})
  const framing={mode:'cinema',width:1,height:1}
  function camera(c,aspect){
    plan.beats[0]=c.flight
    return strike.camera(flightClock(c.age),framing,aspect)
  }
  function sync(c,hero,lod){
    if(disposed)return
    root.visible=!!(c?.flight&&hero)
    if(!root.visible)return
    const b=c.flight
    plan.beats[0]=b
    hit.end.fromArray(b.target)
    hit.contact=b.angel.contact
    actor.hero=hero
    options.wingSpan=1+.061*(c.level-1)
    options.halos=lod>0
    strike.setOptions(options)
    dust.clear()
    strike.update(flightClock(c.age),b,hit,true)
    dust.flush()
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    strike.dispose()
    disposeTree(root)
  }
  root.visible=false
  return {sync,camera,dispose}
}
