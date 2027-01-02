import {sat,yawTo} from './plan.js'

// Real time only drives input. Every attack is still sampled from a take,
// so pausing or scrubbing never integrates the character a second time.
export function combatPlayer(plan){
  const down=new Set(),walk=['KeyW','KeyS','KeyA','KeyD']
  const position=plan.start.slice(),target=plan.enemies[plan.beats[0].main].home
  const p={position,heading:yawTo(position,target),speed:0,clock:0,stride:0,
    active:false,held:false,request:false,queued:false,heldFor:0,
    key(code,pressed){
      if(!walk.includes(code))return false
      if(pressed)down.add(code)
      else down.delete(code)
      return true
    },
    press(){
      if(p.held)return
      if(p.active)p.queued=true
      else p.request=true
      p.held=true;p.heldFor=0
    },
    release(){p.held=false},
    cancel(){p.held=p.request=p.queued=false;down.clear()},
    advance(dt,take,time){
      p.clock+=dt
      if(p.held)p.heldFor+=dt
      const beat=take.plan.beats.find(b=>time<b.end)??take.plan.beats.at(-1)
      const goal=take.plan.enemies[beat.main].home
      const yaw=yawTo(p.active?beat.stance:position,goal)
      p.heading+=Math.atan2(Math.sin(yaw-p.heading),Math.cos(yaw-p.heading))*(1-Math.exp(-7*dt))
      if(p.active)return
      const run=Number(down.has('KeyW'))-Number(down.has('KeyS'))
      const side=Number(down.has('KeyD'))-Number(down.has('KeyA'))
      const length=Math.hypot(run,side),dist=dt*4.85/Math.max(1,length)
      const x=Math.sin(p.heading),z=Math.cos(p.heading)
      p.speed+=(sat(length)-p.speed)*(1-Math.exp(-dt*15))
      p.stride+=p.speed*dt*9
      position[0]=Math.max(-plan.config.distance/2-5,Math.min(plan.config.distance/2+5,position[0]+(x*run-z*side)*dist))
      position[2]=Math.max(-8,Math.min(8,position[2]+(z*run+x*side)*dist))
      for(const {home} of take.plan.enemies){
        const dx=position[0]-home[0],dz=position[2]-home[2],d=Math.hypot(dx,dz)
        if(d>0&&d<1.6){
          position[0]=home[0]+dx*1.6/d
          position[2]=home[2]+dz*1.6/d
        }
      }
    },
    finish(take){
      const [x,,z]=take.plan.beats.at(-1).stance
      position.splice(0,3,x,0,z)
      p.active=false;p.request=p.queued;p.queued=false
    }
  }
  return p
}
