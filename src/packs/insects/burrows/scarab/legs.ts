import {Vector3} from 'three'
import {clamp,smooth,stepPhase,mix} from '../../../../shared/meadow/motion.js'
import {solve} from '../../armature.js'
import {footTarget,knee} from '../work.js'
import {sand} from './motion.js'

// Regrip advances one tooth at a time. Between steps a planted middle
// or rear foot travels through the same angle as the ball underneath it.
export function stepAt(walk,row,side){
  return Math.floor(walk)+stepPhase(walk,row,side)
}

export function purchase(p,f,row,side,out){
  // Fore tibiae brace on sand slightly ahead of the feet on the ball.
  const walk=row===0?f.walk+.073*Math.sin(Math.PI*f.walk)**2:f.walk
  const travel=stepAt(walk,row,side),rise=stepAt(f.climb,row,side)
  const turn=stepAt(f.turn,row,side),angle=.2617993878*rise
  const shift=stepPhase(walk,row,side)+stepPhase(f.climb,row,side)+stepPhase(f.turn,row,side)
  const swing=Math.abs(Math.sin(Math.PI*shift))
  const spin=f.spin-travel*p.pace*p.path/p.radius
  const base=(row-1)*.688+spin
  const spread=.483+.069*Math.sin(Math.PI*row*.5)
  const radius=p.radius+.082*swing
  const arc=Math.sqrt(1-spread*spread)
  const radial=radius*arc*Math.cos(base)
  const front=-radius*arc*Math.sin(base),z=side*radius*spread
  const a=6.283185*turn*p.clockwise/p.steps
  const x=front*Math.cos(a)-z*Math.sin(a)
  out.set(f.bx+radial*Math.cos(angle)+x*Math.sin(angle),
    f.by+radial*Math.sin(angle)-x*Math.cos(angle),front*Math.sin(a)+z*Math.cos(a))
  if(row!==0)return
  const weight=smooth(0,1.26,rise)
  const foot=f.origin-travel*p.pace*p.path+p.radius+1.079*p.size
  const lateral=.521*p.size*side
  out.x=mix(foot,out.x,weight)
  out.y=mix(sand(foot,lateral,f)+.098*swing,out.y,weight)
  out.z=mix(lateral,out.z,weight)
}

export function stride(p){
  const target=footTarget(),spot=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5
    purchase(p,f,row,side,spot)
    bones[k].set(.349-.342*row,-.136,side*(.205+.043*Math.sin(row*1.438)))
    target(f,back,bones[k+4],spot.x,spot.y,spot.z)
    bend.set(.81-.763*row,.423,.813*side)
    if(row===0){
      const heel=bones[k+2].copy(bones[k+4])
      solve(bones[k],bones[k+1],heel,bend,axis,.532,.594)
      bones[k+3].copy(heel)
    }else{
      const swing=clamp(f.climb-5)
      knee(bones,k,bend,axis,.522+.047*row,.581+.058*row,.068*row,swing*.17)
    }
  }
}
