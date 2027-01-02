// Maximum depth in km of intact basalt, then bit width, fracture force
// and crater depth when the round comes to rest. A charge is spent once,
// even when one round punches through several separate stones.
const profiles={
  rail:     {reach:[1.62,2.95,4.76,6.85],radius:.26,strength:2,depth:.17},
  beam:     {reach:[.85,1.76,3.35,5.36],radius:.29,strength:1,depth:.14},
  broadside:{reach:[.64,1.24,2.01,3.38],radius:.41,strength:1,depth:.35},
  pulse:    {reach:[.24,.52,1.08,1.82],radius:.45,strength:1,depth:.38},
  ion:      {reach:[.06,.15,.37,.75],radius:.34,strength:1,depth:.16},
  torpedo:  {reach:[0,0,0,0],radius:.76,strength:2,depth:.88}
}
const grades={S:0,M:1,L:2,XL:3}
const shaped=new Set(['pike','katran','siren'])
const shapedReach=[.53,1.22,2.17,3.55]
const margin=.015

// Concentrate the same work in a narrow bore, or expend it on a wider
// fracture at the entrance. A demolition round never traverses the body.
const bits={
  bore:{reach:[2.24,3.98,5.92,8.52],radius:.19,strength:1,depth:.11},
  crusher:{reach:[0,0,0,0],radius:.91,strength:3,depth:1.04},
  jet:{reach:[1.15,2.45,3.96,5.74],radius:.39,strength:2,depth:.45}
}
const bit=(gun,weapon)=>bits[gun?.payload]??profiles[weapon]??profiles.pulse
const reach=(gun,profile,tier)=>(shaped.has(gun?.model)?shapedReach:profile.reach)[tier]
const chargeFor=gun=>Math.pow(gun?.burst??1,-.28)*(gun?.grade?1.14:1)

// Shipyard rating in km of solid basalt for a single full-power round.
export function piercing(gun){
  const tier=grades[gun.size]??0
  const depth=reach(gun,bit(gun,gun.key),tier)*chargeFor(gun)
  return Math.max(0,depth-margin)
}

export function rockImpact(event,gun,thickness,retained,count){
  const profile=bit(gun,event.weapon)
  const tier=event.wing?0:grades[gun?.size]??0
  const energy=retained*Math.min(1.2,event.power??1)
  const charge=event.wing?.51:chargeFor(gun)
  const depth=reach(gun,profile,tier)*charge*energy
  const through=count<4&&depth>thickness+margin
  const scale=[1,1.32,1.78,2.31][tier]*Math.sqrt(charge*energy)
  const strength=Math.max(1,Math.round((profile.strength+tier*.75)*charge*energy))
  const loss=through?.12+.67*thickness/depth:1
  return {through,strength,retained:retained*(1-loss),radius:profile.radius*scale,
    depth:through?thickness:Math.max(depth,profile.depth*scale)}
}
