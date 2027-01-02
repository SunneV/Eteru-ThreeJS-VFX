// Slots are reserved by role. A screen full of targets can never spend a
// shield, danger or finisher voice. Times are real seconds on the audio clock.
const pool=(bus,limit,gap)=>({bus,limit,gap})
const blade=pool('blade',2,.11)
const hits=pool('world',3,.10)
const spells=pool('world',2,.12)
const bursts=pool('world',2,.17)
const glass=pool('pickup',1,.16)
const gold=pool('pickup',1,.21)
const step=pool('action',2,.04)
const guard=pool('action',2,.10)
const fracture=pool('action',1,.15)
const injury=pool('action',1,.30)
const danger=pool('action',1,.13)
const warning=pool('action',1,.30)
const button=pool('menu',1,.04)
const purchase=pool('menu',1,.08)
const progress=pool('menu',2,.12)
const results=pool('menu',1,.30)
const finale=pool('ultimate',3,0)

const effect=(group,sample,gain,interval,rate=1)=>({group,sample,gain,interval,rate})
export const events={
  click:effect(button,'select',.29,.055,.92),
  reward:effect(purchase,'incant_chime',.53,.14,.95),
  xp:effect(glass,'xp_glass',.155,.16),
  coin:effect(gold,'coin_pair',.19,.21),
  swing:effect(blade,'wind_slash',.67,.12),
  moonSplit:effect(blade,'wind_slash',.42,.2,1.39),
  waveCut:effect(blade,'staff_melee',.56,.20,.85),
  hit:effect(hits,'impact_staff',.72,.10),
  crit:effect(hits,'impact_staff',1,.15,.82),
  stone:effect(hits,'impact_seismic',.40,.19,1.10),
  block:effect(guard,'block',.93,.11),
  break:effect(fracture,'incant_break',1.08,.16,.82),
  hurt:effect(injury,'impact_seismic',1.04,.38,.76),
  restore:effect(progress,'enhance_buff',.40,.52,1.10),
  heal:effect(progress,'life_heal',.49,.62),
  dash:effect(step,'blink_teleport',.67,.15,1.11),
  blink:effect(step,'portal_cast',.66,.25),
  arrival:effect(step,'barrier_ground',.56,.19,1.14),
  undertow:effect(spells,'gravity_well',.46,.26,1.22),
  aftershock:effect(bursts,'impact_seismic',.57,.24,1.11),
  collapse:effect(bursts,'sonic_boom',.52,.23,1.23),
  sun:effect(blade,'barrier_ground',.57,.26,1.14),
  furrows:effect(blade,'wind_slash',.63,.19,.78),
  amber:effect(spells,'incant_release',.43,.32,1.21),
  amberHit:effect(hits,'impact_frost',.37,.19,1.28),
  moon_crown:effect(spells,'gravity_well',.46,.39,1.27),
  chime:effect(spells,'incant_chime',.18,.24,1.34),
  decree:effect(spells,'incant_release',.49,.18,.79),
  eclipse:effect(bursts,'impact_seismic',.57,.32,.78),
  moonstep:effect(spells,'wind_slash',.57,.23,1.33),
  shadeBlast:effect(bursts,'impact_lightning',.56,.19,.77),
  spectral:effect(spells,'frost',.46,.19,1.15),
  needle:effect(spells,'frost',.37,.26,1.13),
  bolt:effect(spells,'frost',.41,.27,.87),
  orb:effect(spells,'fire',.50,.34),
  beam:effect(spells,'lightning_arc',.49,.29,.80),
  meteor:effect(spells,'fire',.61,.38,.78),
  reap:effect(blade,'wind_slash',.73,.14,.73),
  harvest:effect(bursts,'impact_seismic',.61,.25,.81),
  lightning:effect(bursts,'thunder_strike',.68,.22),
  blast:effect(bursts,'impact_fire',.71,.19),
  hostile:effect(danger,'fire',.38,.42,1.28),
  warning:effect(warning,'gravity_well',.78,.70,.85),
  windup:effect(danger,'aether_scan',.50,.45),
  chest:effect(progress,'incant_release',.67,.42),
  level:effect(progress,'enhance_buff',.68,.40),
  wave:effect(progress,'summon_spirits',.51,.74,.92),
  ready:effect(progress,'aether_scan',.58,.85,1.12),
  magnet:effect(progress,'gravity_well',.47,.60,1.32),
  victory:effect(results,'summon_spirits',.97,.80,1.14),
  defeat:effect(results,'crater',.92,.80,.72),
  rend:effect(finale,'portal_cast',.8,.65,.76),
  cross:effect(finale,'wind_slash',.54,.56,.67),
  closeRift:effect(finale,'incant_release',.56,.86,.81),
  dismiss:effect(finale,'wind_slash',.66,1,.57),
  threshold:effect(finale,'portal_cast',.86,1.8,.65),
  roar:effect(finale,'count_roar',1.18,1.8),
  ascend:effect(finale,'time_bubble',.90,.80),
  angel:effect(finale,'summon_spirits',.86,.80),
  meteors:effect(finale,'gravity_well',.94,.80),
  gravity:effect(finale,'gravity_well',1,.84,.69),
  pillar:effect(finale,'barrier_ground',.96,.80,.76),
  nova:effect(finale,'sonic_boom',1.23,.88,.92)
}

// Reserve the forest and both sides of a music crossfade within 24 voices.
const reserved=new Set(Object.values(events).map(e=>e.group).filter(g=>g.bus!=='world'))
export const worldLimit=24-3-[...reserved].reduce((n,g)=>n+g.limit,0)

const impacts={
  slash:'impact_staff',orbit:'staff_melee',wave:'staff_melee',dash:'impact_staff',
  furrows:'impact_seismic',moon_crown:'impact_lightning',moonstep:'impact_frost',amber:'impact_staff',
  bolt:'impact_frost',needles:'impact_frost',ice:'impact_frost',
  orb:'impact_fire',fire:'impact_fire',lightning:'impact_lightning',beam:'impact_lightning',
  meteor:'impact_seismic',earth:'impact_seismic',shield_parry:'block',aura:'vampiric_drain'
}
export function eventSample(id,source){
  if(id==='blast'&&source==='meteor')return 'crater'
  if((id==='hit'||id==='crit'||id==='blast')&&Object.hasOwn(impacts,source))return impacts[source]
  return events[id].sample
}
