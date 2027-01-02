import {clockOf,detailOf,dice,paletteOf} from '../formKit/recipe.js'

// The clock runs in authored seconds even when the editor retimes a take.
export const time=`
uniform float uT,uHit,uDuration,uPower,uSeed;
uniform vec3 uDeep,uBody,uGlow;
uniform vec2 breeze;
`

const smooth=(a,b,t)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

export function play(group,recipe,record,build){
  const {duration,point,hit}=record,power=recipe.hitPower??1,reach=recipe.spellReach??1
  const clock=clockOf({...recipe,duration}),{deep,body,glow}=paletteOf(recipe)
  const uniforms={...clock.uniforms,uDeep:deep,uBody:body,uGlow:glow,
    uT:{value:0},uHit:{value:hit},uDuration:{value:duration},uPower:{value:power},
    uSeed:{value:dice(recipe.seed,49).range(0,100)}}
  const light={position:[...point],intensity:0,distance:0}
  const picture={contact:[...point],hush:0,shaft:0,blur:0}
  group.scale.setScalar(reach)
  group.userData.light=light
  group.userData.picture=picture
  const update=build({group,recipe,record,uniforms,detail:detailOf(recipe),roll:dice(recipe.seed,87),
    duration,hit,point,power,light,picture})
  const pace=duration/(recipe.duration||duration)
  function tick(seconds,wx=0,wz=0){
    const t=Math.max(0,Math.min(duration,seconds*pace)),age=t-hit
    clock.tick(t,wx,wz)
    uniforms.uT.value=t
    // Rebuild every frame, including a seek back through the contact.
    const strike=age<0?0:Math.exp(-age*5)
    const charge=smooth(0,hit*.9,t)*(1-smooth(hit,duration,t))
    light.intensity=(charge*7+strike*42)*power
    light.distance=14
    picture.hush=.46*smooth(-.46,-.08,age)*(1-smooth(-.04,.04,age))
    picture.shaft=.19*strike
    picture.blur=.24*strike*strike
    for(let i=0;i<3;i++)light.position[i]=picture.contact[i]=point[i]
    update?.(t,wx,wz)
    for(let i=0;i<3;i++){
      light.position[i]*=reach
      picture.contact[i]*=reach
    }
    light.distance*=reach
  }
  tick.dispose=()=>update?.dispose?.()
  return tick
}
