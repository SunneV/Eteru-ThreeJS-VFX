import {lcg} from '../core/rng.js'

const clamp=x=>Math.min(1,Math.max(0,x))
function ease(x){
  const u=clamp(x)
  return u*u*(3-2*u)
}

// Adjacent randomization seeds should not produce adjacent first rolls.
function channel(seed,slot){
  let x=seed^Math.imul(slot+1,0x9e3779b1)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return lcg((x^(x>>>16))>>>0)
}

// NPC intent is authored once, before the attack planner picks targets.
// A separate stream per actor prevents incidental VFX draws or seeks from
// changing equipment or the order of later responses.
export function randomizeEnemies(c,enemies){
  if(c.behavior!=='random'&&c.behavior!=='wild')return enemies
  const seed=c.brainSeed??c.seed
  const random=channel(seed,0)
  const order=['hit','ward','guard','evade']
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    const prev=order[i]
    order[i]=order[j]
    order[j]=prev
  }
  const first=random()<.5?-1:1
  const dodge=order.indexOf('evade')
  if(dodge>0&&dodge<enemies.length-1){
    const outside=first<0?0:Math.min(order.length,enemies.length)-1
    order[dodge]=order[outside]
    order[outside]='evade'
  }
  const spacing=2.28+.18*random()
  const rank=3.96+.61*random()
  const sky=c.type==='meteor'||c.variant==='thunder'||c.variant==='rain'
  for(const enemy of enemies){
    const i=enemy.i,lane=i-(enemies.length-1)/2
    const rng=channel(seed,i+1)
    const protector=c.protector===i+1
    const flank=i===0||i===enemies.length-1
    // Keep dodges on the outside of the formation. A shield is assigned
    // before rig construction and stays equipped throughout the sequence.
    let defense=order[i%order.length]
    if(protector||(sky&&defense==='guard'))defense='ward'
    if(!flank&&defense==='evade')defense='hit'
    const choices=[defense]
    const preference=rng()
    for(let beat=1;beat<c.count;beat++){
      const n=rng()
      if(protector||defense==='guard')choices.push(defense)
      else if(n<.3+.28*preference)choices.push(defense)
      else if(flank&&defense!=='evade'&&n>.76)choices.push('evade')
      else choices.push(defense==='hit'?'ward':'hit')
    }
    const stagger=(i%2?first:-first)*(.19+.26*rng())
    if(c.type==='meteor'&&enemies.length>2){
      // A radial blast needs an open exit for each defender. An inner rank
      // would be thrown directly through a stationary outer defender.
      const angle=lane*Math.PI*2/enemies.length+(rng()-.5)*.14
      const radius=1.84+.24*rng()
      enemy.home=[rank+first*radius*Math.cos(angle),0,radius*Math.sin(angle)]
    }else enemy.home=[rank+stagger+(rng()-.5)*.49,0,lane*spacing+(rng()-.5)*.24]
    enemy.phase=rng()*Math.PI*2
    enemy.defense=defense
    enemy.brain={choices,protector,evadeSide:Math.sign(lane)||first,
      tempo:1.55+1.58*rng(),phase:rng()*Math.PI*2,
      reach:.32+.24*rng(),sidestep:.25+.2*rng(),
      lead:rng()<.5?-1:1,feintAt:.18+.5*rng()}
  }
  return enemies
}

export function chooseDefense(enemy,beat){
  const index=typeof beat==='number'?beat:beat.i
  return enemy.brain?.choices[index]??enemy.defense
}

// Mix slow weight shifts with one short feint during the attacker's wind-up.
// Both the beat envelope and the contact envelope reach zero at their seams.
// Movement is bounded per lane and is sampled directly, never integrated.
export function moveEnemy(o,t,b,pos,drift,yaw){
  const {home,brain}=o.enemy
  if(!brain||drift<=0)return pos
  const guard=brain.protector||o.covered
  const mobility=guard?(brain.protector?.08:.36):1
  const phase=t*brain.tempo+brain.phase
  const u=clamp((t-b.start)/Math.max(.001,b.release-b.start))
  const peak=brain.feintAt
  const advance=ease(u/peak)*(1-ease((u-peak)/(1-peak)))
  const intent=b.main===o.enemy.i?1:.51
  const feint=advance*intent*brain.lead*(b.i%2?-1:1)
  const side=brain.sidestep*(.64*Math.sin(phase)+.36*Math.sin(phase*.47)+.86*feint)
  const reach=brain.reach*(.58*Math.cos(phase*.69)-.66*advance*intent)
  const x=Math.sin(yaw),z=Math.cos(yaw)
  const dx=.28*(pos[0]-home[0])+(x*reach+z*side)*drift
  const dz=.28*(pos[2]-home[2])+(z*reach-x*side)*drift
  const weight=mobility*Math.min(1,.57*drift/Math.max(.0001,Math.hypot(dx,dz)))
  pos[0]=home[0]+dx*weight
  pos[2]=home[2]+dz*weight
  pos[1]+=.038*Math.abs(Math.sin(phase*1.57))*drift*mobility
  return pos
}
