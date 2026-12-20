// The same indexed sine sequence sets both animation timing and shape.
// Changing it to a sequential RNG would alter existing seeded projects.
export function classicHash(seed,n){
  const value=Math.sin(68.138*n+seed*.671)*31337.375
  return value-Math.floor(value)
}

const quake=()=>3.66
const growth=()=>1/.18
const shock=e=>e.longNova?3.1:2.13
const wind=(e,loop)=>loop?5:e.gustSnap?.84:2
const sparks=(_e,loop)=>loop?4:.92
const slashTime=(e,seed)=>e.slowSlash?1.74:1.28+classicHash(seed,22)*.39
const projectileTime=(_e,seed)=>2.32+classicHash(seed,47)*.44
const paths=new Map([['slash',slashTime],['projectile',projectileTime]])
const primary=new Map(Object.entries({
  meteor:(_e,_loop,_classic,seed)=>1.39+classicHash(seed,23),
  nova:shock,implosion:shock,quake,crack:quake,shield:()=>1/.41,
  crystals:growth,vines:growth,wall:growth,steps:()=>1/.36,
  shards:e=>e.shardDrift?1/.19:1/.64,
  splash:(e,_loop,classic)=>classic?1/.79:1/(e.highSplash?.56:.71),
  ripple:()=>1/.61,
  wave:(_e,_loop,classic)=>classic?1/.47:2*Math.PI/1.74,
  burst:(e,_loop,classic)=>classic?1/.67:e.gunshotBurst?1.7:e.chainBurst?1.48:2.86,
  dust:(e,_loop,classic)=>e.sandstorm?1/.224:classic?1/.75:1/.57,
  sparks:e=>e.strikeSparks?1/1.29:undefined,
  bolt:(e,loop,classic)=>classic?6/7:(e.boltCycles??(loop?8:4))/3.85,
  portal:(_e,_loop,classic)=>classic?3.8:1/.284,
  orb:e=>e.fastOrb?1/.43:1/.41,
  beam:e=>e.pulsingBeam?2*Math.PI/3.1:undefined
}))
const ambient=new Map(Object.entries({
  smoke:()=>1/.224,wind,leaves:wind,
  trail:(e,loop)=>loop?4:e.dashTrail?.72:2*Math.PI/3,
  stars:sparks,sparks,heal:()=>2.3,vortex:(_e,loop)=>loop?6:3.6
}))

// Seconds on the emitter clock. Trail overrides precede the primary kind,
// and a growing rune takes priority over an ambient sampling window.
export function period(e,loop){
  const {kind,seed=e.id}=e
  const classic=e.style==='stylized'||e.style==='toon'||e.style==='cartoon'
  const path=e.slashTrail?slashTime:paths.get(kind)??(e.projectileTrail?projectileTime:null)
  if(path)return path(e,seed)
  const duration=primary.get(kind)?.(e,loop,classic,seed)
  if(duration!==undefined)return duration
  if(e.runeGrow)return 3.7
  return ambient.get(kind)?.(e,loop)??(e.epicPeriod?4.5:loop?5:2.4)
}
