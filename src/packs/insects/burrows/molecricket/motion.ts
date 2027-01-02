import {joint,smooth,bell,track,hz,stepPhase} from '../../../../shared/meadow/motion.js'
import {footTarget,knee,variation} from '../work.js'
import {molecricket,floor,hit,end} from './score.js'
import {shovels} from './spade.js'

export const plan=variation(molecricket,r=>({
  rake:r.range(.93,1.058),root:r.range(.942,1.059),offset:r.range(.014,.047)*r.sign(),
  hairs:r.range(.871,1.111),scoop:r.range(.946,1.082)
}))

export const origin=p=>-1.389-.602*p.path
export const advance=p=>.282*p.path
export function beats(p){
  const events=[2.09,2.834,3.538,4.35,hit,7.27,8.253,9.081,9.812,10.69,11.377]
  return events.map((t,i)=>t+(i===4?0:.056*Math.sin(i*1.677+p.pattern)))
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,walk:0,force:0,face:0,
  reach:0,open:0,lag:0,drive:0,feel:0,bob:0,tail:0,bow:0,load:0,fall:0,cut:0}
function strokes(p,mass){
  const events=beats(p),root=joint(),sod=joint(),brace=joint(),surge=joint(),heel=joint()
  return (t,f)=>{
    let travel=0,wall=0,thrust=0,sweep=0,lift=0,press=0
    for(const beat of events){
      const dt=(t-beat)*p.rhythm
      const force=beat===hit?1.461:1
      travel+=smooth(.079,.471,dt)
      wall+=smooth(-.04,.201,dt)
      thrust+=smooth(-.227,-.038,dt)*(1-smooth(.056,.319,dt))
      sweep+=smooth(-.033,.206,dt)*(1-smooth(.264,.461,dt))
      lift+=bell((dt-.327)*12.4)
      press+=force*(bell((dt-.052)*12.41)-.582*bell((dt+.167)*12.87))
    }
    const pause=bell((t-5.786)*3.78)
    const jam=bell((t-6.107)*6.37)
    if(Math.round(t*hz)===Math.round(hit*hz)){
      root.kick(3.96*mass)
      sod.kick(1.796*mass)
      brace.kick(-1.164*mass)
    }
    f.force=press
    f.drive=lift
    f.reach=thrust+.238*pause
    f.open=sweep
    f.walk=2*smooth(.42,1.795,t)+travel+smooth(11.98,13.314,t)
    f.face=-1.389+1.172*p.size+advance(p)*wall
    f.cut=wall
    // Both hind pairs take the preload. The chest starts back before
    // the claws clear the face and the abdomen follows through later.
    const recoil=bell((t-hit-.138)*10.7)
    f.driveX=surge.step(.108*press-.139*jam-.112*recoil,496,21,mass)
    f.weight=heel.step(.091*jam-.094*press+.132*recoil,246,14,mass)
    const strain=smooth(4.01,5.046,t)*(.359+.551*pause+.164*jam)
    const bend=strain+.472*smooth(hit-.116,hit+.246,t)*(1-smooth(8.23,10.47,t))
    f.bow=root.step(bend*p.root,148,6.31,mass)
    f.load=sod.step(.018*press+.034*jam,329,12,mass)
    f.fall=smooth(hit+.041,hit+.796,t)
    f.bob=brace.step(-.056*press-.061*jam+.054*pause+.031*lift,362,14,mass)
  }
}

export function motion(p,power){
  const mass=.532+.459*power*p.load
  const dig=strokes(p,mass),tail=joint(),head=joint(),wing=joint()
  return track(end,rest,(t,f)=>{
    dig(t,f)
    const step=Math.sin(f.walk*6.283185)
    f.scale=p.size
    f.x=origin(p)+.301*p.path*Math.min(f.walk,2)+advance(p)*Math.max(0,f.walk-2)+f.driveX
    f.z=.067*step+.019*Math.sin(6.128*t+p.pattern)
    f.y=floor(f.x,f.z)+.394*p.size+f.bob-.014*step
    f.pitch=-.068-.068*f.force+.081*f.drive+.082*bell((t-5.181)*4.12)+f.weight
    f.bank=.115*step+.049*f.force
    f.yaw=.044*step+.035*Math.sin(t*5.87)
    f.tail=tail.step(.108*step+.081*f.force-.59*f.weight,189,12,mass)
    f.lag=wing.step(f.pitch,196,12,mass)-f.pitch
    f.feel=head.step(.138*Math.cos(7.37*t*p.rhythm)-.053*f.force+.148*bell((t-5.52)*6),244,17)
  })
}

export function stride(p){
  const target=footTarget()
  return (i,f,bones,back,bend,axis)=>{
    if(i<2)return shovels(p,f,i,bones,back)
    const row=i>>1,side=i%2?1:-1,k=i*5
    const u=stepPhase(f.walk,row,side)
    const step=Math.floor(f.walk)+u
    const dx=.301*p.path*Math.min(step,2)+advance(p)*Math.max(0,step-2)
    const x=origin(p)+dx-(row===1?.146:1.021)*p.size
    const z=(row===1?.641:.604)*p.size*side
    const rise=Math.sin(Math.PI*u)
    bones[k].set(row===1?-.112:-.514,-.121,.209*side)
    target(f,back,bones[k+4],x,floor(x,z)+.132*rise,z)
    bend.set(row===1?.163:-1.17,row===1?.531:.914,.796*side)
    knee(bones,k,bend,axis,row===1?.368:.549,row===1?.438:.597,row===1?.027:.149,rise*(1-2*u))
  }
}
