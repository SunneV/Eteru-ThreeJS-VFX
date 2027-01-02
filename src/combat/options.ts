// Forms, share links and MCP all enter through the same normalization functions.
// Numeric controls can arrive as strings. Consumers see numbers after normalization.
interface ReactionControls {
  subject:string
  wetPath:string
  guardSurface:string
  soil:string
  shore:number
  freezeAt:number
  freezeX:number
  transferSpeed:number
}
interface DuelControls extends ReactionControls {
  variant:string
  skin:string
  shots:number
  enemies:number
  wingMotion:string
  wingPitch:number
  shell:string
  barrierId:number
  fractureMs:number
  durability:string
  wardHp:number
  protector:number
  fortitude:number
  behavior:string
  brainSeed:number
  power:string
  count:number
  wave:string
  motion:string
  aim:string
  focus:number
  defenses:string[]
  impact:string
  mist:boolean
  mistDensity:number
  mistHeight:number
  mistGust:number
  mistGlow:number
}
interface FleetControls {
  attacker:string
  defender:string
  attackers:number
  defenders:number
  leftWing:string[]
  rightWing:string[]
  leftArms:number[]
  rightArms:number[]
  weaponId:number
  fieldId:number
  counterWeaponId:number
  counterFieldId:number
  tactic:string
  response:string
  returnFire:boolean
  entry:string
  salvos:number
  tempo:number
  screen:number
  cameraRange:number
  spread:number
  veil:number
}

export interface CombatConfig extends Partial<DuelControls>, Partial<FleetControls> {
  type:string
  camera:string
  colors:string[]
  compact:boolean
  seed:number
  distance:number
  force:number
}

type RawValue<T>=T extends number?number|string:T extends boolean?boolean|number|string:
  T extends unknown[]?T|string:T
export type CombatInput={
  [K in keyof CombatConfig]?:RawValue<CombatConfig[K]>
} & {lod?:number|string}
