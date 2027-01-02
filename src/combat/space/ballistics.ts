import * as T from 'three'
import {smooth} from '../math.js'
import {weaponOf} from './command.js'
import {weaponProfile} from '../../packs/space/catalog.js'
import {gunPulse,muzzleAt} from './hardpoints.js'

const beams=new Set(['laser','twin','arc','prism','drill'])

// Solve both ends of a shot in mission time. A rocket released on a
// banked turn leaves its old wake behind, while the next one leaves from
// the new muzzle. Beams remain linked to the tracking gun until cutoff.
export function solveSalvo(salvo,targets,sample,a,b,gun,from,rate){
  const continuous=beams.has(weaponProfile(weaponOf(salvo.weaponId).variant))
  if(continuous)return null
  const intercepts=salvo.shots.map(({index,contact})=>{
    sample(contact)
    targets.update()
    return targets.points[index].clone().applyQuaternion(b.group.quaternion).add(b.group.position)
  })
  const releases=salvo.shots.map(({index,launch})=>{
    sample(launch)
    return gun?muzzleAt(gun,a.group,intercepts[index],0,new T.Vector3()):from.clone()
  })
  const sight=new T.Vector3()
  function track(t,body,to,muzzle){
    if(!gun)return
    const shots=salvo.shots
    const shot=shots.find(shot=>t<=shot.launch+.001/rate)??shots.at(-1)
    const previous=shots[shot.index-1]
    const age=(t-shot.launch)*rate
    const weight=smooth((age+.46)/.37)*(1-smooth((age-.05)/.21))
    const offset=previous?smooth((t-previous.launch)/(shot.launch-previous.launch)):1
    sight.copy(previous?intercepts[previous.index]:to)
      .lerp(intercepts[shot.index],offset).lerp(to,1-weight)
    muzzleAt(gun,body,sight,gunPulse(salvo,t,rate),muzzle)
  }
  return {intercepts,releases,sight,track}
}
