import {shotPlan,hasTarget} from './plan.js'
import {drawImpactField} from './impactField.js'
import {combatBrush} from './flatBrush.js'
import {formation} from './flatVolley.js'
import {cuts} from './flatBlade.js'

// Orthographic combat preview. The shield and every projectile consume the
// same plan, including during reverse playback and out-of-order seeks.
export function drawCombat(ctx,s,t,wx=0,wz=0,form){
  const clock=t/Math.max(.16,s.duration||3)
  const active=clock>0&&clock<1
  const guarded=form==='volley'&&hasTarget(s)
  ctx.save()
  try{
    ctx.lineJoin='round';ctx.lineCap='round'
    const paths=form==='volley'&&(guarded||active)?shotPlan(s):null
    if(guarded)drawImpactField(ctx,s,t,paths)
    if(!active)return
    const frame=combatBrush(ctx,s,t,wx,wz,clock)
    if(form==='volley')formation(frame,paths)
    else if(form==='blade')cuts(frame)
  }finally{ctx.restore()}
}

export const drawVolley=(ctx,s,t,wx,wz)=>drawCombat(ctx,s,t,wx,wz,'volley')
export const drawBlade=(ctx,s,t,wx,wz)=>drawCombat(ctx,s,t,wx,wz,'blade')
