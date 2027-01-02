import {contacts} from '../../contact.js'
import {rig,walker} from '../rig.js'
import {landing,launch,mound,end} from './score.js'
import {pace,mark,ground,approach} from './motion.js'
import {hinges} from './hinges.js'
import {body} from './body.js'
import {wings} from './wings.js'
import {soilBank} from './soil.js'
import {rain} from './rain.js'

export {motion} from './motion.js'

function suspended(toe,f,row,side){
  toe.set(.236-.374*row-.139*f.leg,-.383-.078*row-.083*f.leg,side*(.136+.08*row)+.171*f.sway)
}

export function actor(p,sample){
  const stance={land:landing,lift:end+1,width:.121,height:-.084,hip:[.163,.016,-.143],
    step:pace*p.size,offset:mark,spread:[.316,.381,.349],reach:[.418,.013,-.471],leg:[.251,.246,.301]}
  const ledge=walker(p,{...stance,land:-1,lift:launch,offset:mound[0],centerZ:mound[2]},()=>mound[1],suspended)
  const walk=walker(p,stance,ground,suspended)
  const feet=(i,f,bones,back,bend,axis)=>{
    const place=f.time<2.233?ledge:walk
    place(i,f,bones,back,bend,axis)
  }
  const smaller={...p,size:p.size*.891}
  const follow=walker(smaller,{...stance,land:-1,offset:approach(p)},ground,suspended)
  const queen=rig(p,sample.queen,feet),consort=rig(smaller,sample.consort,follow)
  const stamp=contacts(queen.uniforms),track=contacts(consort.uniforms)
  const open=hinges(p,sample.queen,queen.uniforms)
  function pose(t){
    const f=queen.pose(t)
    consort.pose(t)
    stamp();track()
    return open(f,t)
  }
  return {queen:queen.uniforms,consort:consort.uniforms,pose}
}

export function build(s,sample){
  const {queen,consort,pose}=actor(s.own,sample)
  const other={...s,uniforms:{...s.uniforms,...consort}}
  Object.assign(s.uniforms,queen,{uMale:{value:consort.uChest.value},uRearPads:{value:consort.uPads.value}})
  body(s,'Female')
  body(other,'Male')
  wings(s)
  soilBank(s)
  rain(s)
  return t=>{
    pose(t)
    const p=queen.uChest.value
    s.picture.contact[0]=p.x
    s.picture.contact[1]=p.y
    s.picture.contact[2]=p.z
  }
}
