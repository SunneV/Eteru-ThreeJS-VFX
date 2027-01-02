// Percentage points. Crew skill also affects reload time, independently
// of whether a particular shot gets a clean firing solution.
export const accuracyLimit=99
const tracking={beam:23,ion:20,pulse:18,rail:17,torpedo:16,broadside:14}

export function accuracy(ship,gun){
  const base=70
  const weapon=(tracking[gun.family??gun.key]??16)+(gun.grade?3:0)+
    (gun.payload==='bore'?2:gun.payload==='tandem'?1:0)
  const crew=ship.training?.accuracy??0
  return {base,weapon,crew,total:Math.min(accuracyLimit,base+weapon+crew)}
}

// Accumulate error per physical weapon, not per frame. A bounded,
// seeded threshold varies the spacing without biasing the long-term
// hit rate. An adjacent mount cannot immediately roll another miss.
export function dispersion(battle,unit,target,gun,event){
  const key=gun.id??gun.model??gun.key
  const spread=unit.aimError??=Object.create(null)
  const seed=(battle.seed+unit.id*47+(gun.slot??0)*23)>>>0
  const noise=Math.imul(seed^Math.imul(event.serial,0x45d9f3b),0x27d4eb2d)>>>0
  const risk=100-accuracy(unit.spec,gun).total
  const debt=(spread[key]??seed%11)+risk
  const miss=!unit.stray&&debt>=94+noise%13
  unit.stray=miss
  spread[key]=miss?debt-100:debt
  if(!miss)return

  // Keep the muzzle and send the real round past a shoulder. The
  // resulting ray can still excavate an intervening asteroid.
  const {origin}=event
  const x=target.x-origin.x,z=target.z-origin.z
  const range=Math.max(.01,Math.hypot(x,z))
  const edge=(target.radius*1.72+.6)*(noise&128?1:-1)
  const length=1+Math.min(1,Math.max(10,Math.abs(edge))/range)
  return {x:origin.x+(x-z*edge/range)*length,y:target.y,
    z:origin.z+(z+x*edge/range)*length}
}
