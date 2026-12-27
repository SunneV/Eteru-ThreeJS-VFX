import {MathUtils,Quaternion,Vector3} from 'three'
import {exhaust} from '../combat/space/engines.js'

// Bow and stern ports in scaled hull space, sampled on the two outer
// plates and verified against both sides of each playing model. A matching
// pair gives a turning couple, without a net sideways thrust.
const ports={
  shrike:   [[1,.019,.115],[-1.12,.282,1.175],.111],
  kestrel:  [[.989,-.015,.396],[-.945,.324,.792],.11],
  manta:    [[.424,.024,2.43],[-1.039,.024,2.539],.156],
  caldera:  [[1.022,.041,1.321],[-1.66,-.036,1.806],.186],
  arbalest: [[3.486,.044,.441],[-3.41,.661,1.138],.208],
  vesper:   [[1.846,-.041,1.416],[-3.868,.899,1.707],.234],
  aerie:    [[2.963,.356,2.876],[-1.905,.626,4.402],.304],
  rampart:  [[2.422,.164,2.194],[-4.516,.164,2.085],.292],
  eclipse:  [[1.737,-.053,8.879],[-1.452,.061,9.026],.38],
  monolith: [[2.118,.437,1.62],[-2.515,2.883,3.069],.34],
  meridian: [[5.248,.076,2.397],[-5.667,.223,2.39],.36]
}
const up=new Vector3(0,1,0)
const port=new Quaternion().setFromAxisAngle(up,-Math.PI/2)
const starboard=new Quaternion().setFromAxisAngle(up,Math.PI/2)

// Keep both ribbons in the same ion draw as the ship's main engines.
// The strip builder expects exhaust along -X. Rotate only its nozzle
// frame and sample a short recent segment of the pilot's actual pose.
export function maneuverJets(actor,trails){
  const {unit,livePose}=actor
  if(unit.id!==0||!ports[unit.key])return null
  const [front,rear,radius]=ports[unit.key]
  const local=new Vector3()
  let sign=1,now=0
  function nozzle([x,y,z],arm){
    const thrust=exhaust('#64e9ff')
    thrust.mesh.visible=false
    const jet=[0,0,0,radius]
    trails.push({jets:[jet],thrust})
    function sample(t,p,q){
      livePose.at(now-(now-t)*.24,p,q)
      const side=sign*arm
      p.add(local.set(x,y,side*z).applyQuaternion(q))
      q.multiply(side>0?starboard:port)
    }
    return power=>{
      // The exhaust shader fades the first tenth for a turbine throat.
      // A flush side port hides that dark start just behind the armor.
      jet[0]=Math.min(z*.85,radius*power)
      thrust.mesh.visible=power>.02
      thrust(now,sample,power)
    }
  }
  const bow=nozzle(front,-1),stern=nozzle(rear,1)
  return time=>{
    const command=time>=0&&unit.hp>0&&!actor.wreck&&actor.group.visible?unit.jetTurn??0:0
    now=time
    sign=command<0?-1:1
    const load=MathUtils.smoothstep(Math.abs(command),.025,.97)
    const power=1.16*Math.sqrt(load)
    bow(power)
    stern(power)
  }
}
