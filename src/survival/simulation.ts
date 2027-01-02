import {spellCollection} from './spellbook.js'
import {createReap} from './scythe.js'
import {stream} from '../combat/math.js'
import {nearest,updateRuins} from './arena.js'
import {advanceAbilities} from './abilities.js'
import {restoreCharge} from './damage.js'
import {getHero,WAVES,xpForNextLevel} from './data.js'
import {advanceEnemies,director} from './encounters.js'
import {spawnChest,spawnEnemy} from './entities.js'
import {advanceLaunches} from './launch.js'
import {advanceMovement} from './movement.js'
import {gather,rebuild} from './progression.js'
import {tendShrine} from './shrine.js'
import {advanceShield} from './shield.js'
import {emptyBonusStats,emptySlashState} from './stats.js'
import {equipStart,forgeBonus} from './forge.js'
import {advanceArrival} from './count/arrival.js'
import {advanceUltimate} from './ultimate.js'

interface RunOptions {
  heroId?:string
  ultimateId?:string
  spells?:unknown
  forge?:Record<string,number>
  relic?:unknown
  seed?:number
  fx?:unknown
  mist?:unknown
  notify?:(...args:never[])=>void
  arena?:boolean
}
interface RunState {
  collisionLists?:unknown[][]
  threats?:unknown[][]
  stats?:ReturnType<typeof import('./stats.js').computeStats>
  profiles?:import('./stats.js').Profiles
  practice?:boolean
  receipt?:{bonus:number,total:number,net:number,penalty?:number,oaths:unknown[]}
  cellX?:number
  cellZ?:number
}
export function createRun({heroId='knight',ultimateId=null,spells,forge={},relic=null,seed=1,fx,mist,notify,arena=true}:RunOptions={}){
  const hero=getHero(heroId)
  const {rerolls,...bonus}=forgeBonus(forge)
  const initial={
    hero,fx,mist,notify,arena,seed,rng:stream(seed,0),draftRng:stream(seed,1),discoveryRng:stream(seed,2),spells:spellCollection(spells),
    nextId:1,elapsed:0,airTime:0,stepTime:0,revision:0,modal:null,ended:false,
    input:{x:0,z:0,tx:0,tz:0,hasPointer:false} as {x:number,z:number,tx:number,tz:number,hasPointer:boolean,stick?:boolean,swipe?:boolean,touch?:boolean},cursorTarget:{x:0,z:0},
    x:0,z:0,prevX:0,prevZ:0,vx:0,vz:0,aimAngle:Math.PI*0.25,invuln:0,hurtFlash:0,
    hp:0,maxHp:0,xp:0,xpNext:xpForNextLevel(1),level:1,
    bestiary:{} as Record<string,import('./bestiary.js').Discovery>,
    score:{} as Record<string,{damage:number,hits:number,best:number,kills:number}>,timeline:[],history:[],damage:0,kills:0,blocks:0,absorbed:0,combo:0,comboTime:0,bestCombo:0,casts:0,elites:0,wavesCleared:0,spent:0,trophyBonus:0,victoryBonus:0,
    lastHit:null,runCoins:0,coinRemainder:0,goldChestsOpened:0,banished:new Set(),rerolls:2+rerolls,banishes:1,
    dashLevel:1,dashPowers:{},dashCharges:0,dashTimer:0,dash:null,dashPreview:null,dashes:[],element:null,holdTime:0,
    pulses:[],shieldHits:0,shieldHitsMax:0,shieldCd:0,shieldFlash:0,shieldPct:0,shieldRadius:0,
    shieldLayers:0,shieldLayersMax:0,shieldIntegrity:0,
    ultimateId,ultimateLevel:ultimateId?1:0,ultimaCharge:0,cast:null,
    weapons:{[hero.startWeapon]:1} as Record<string,number>,passives:{} as Record<string,number>,evolved:{} as Record<string,boolean>,tuning:{} as Record<string,Record<string,number>>,bonusStats:{...emptyBonusStats(),...bonus},
    basic:null,cooldowns:{} as Record<string,number>,slash:emptySlashState(),swings:[],slashCycle:0,comboRemaining:0,strikeTimer:0,
    furrows:[],amber:[],crowns:[],wardBlades:[],lunar:[],shades:[],shadeSide:1,afterimage:null,
    sigils:{},beams:[],aetherWaves:[],siphonKills:0,amberKills:0,fireOrbs:[],needles:[],magicArrows:[],orbit:[],orbitAngle:0,attackCenter:{x:0,z:0},
    reap:createReap(),
    selected:new Set(),linked:new Set(),healPulses:[],walls:[],trees:[],bushes:[],sites:[],plots:new Map(),uprooted:new Map(),broken:new Map(),rubble:[],shrines:[],blessing:null,sanctuary:0,spentShrines:new Set(),shrineTime:0,shrineAt:null,district:'',tides:[],hazards:[],enemyOrbs:[],
    wave:WAVES[0],waveIndex:1,pressure:0,waveBonus:0,comboBonus:0,chargeFlow:0,spawnTimer:5.2,chestTimers:{barrier:36,gold:25},
    enemies:[],falling:[],pickups:[],chests:[],floaters:[],entry:null,arrival:null,boss:null,bossDefeated:false,victoryTime:0
  }
  const run:typeof initial & RunState=initial
  run.collisionLists=[run.enemies,run.chests]
  run.threats=[run.enemyOrbs,run.hazards,run.tides]
  equipStart(run,relic)
  rebuild(run)
  if(arena){
    updateRuins(run)
    spawnEnemy(run,'bat',4.6,-2.05)
    spawnEnemy(run,'zombie',-6.1,-5.52)
    spawnChest(run,'barrier',4.2,-4.8)
  }
  return run
}

function aim(run){
  const {input}=run
  const target=input.hasPointer?null:nearest(run,run.x,run.z,16)
  const dx=(target?.x??input.tx)-run.x,dz=(target?.z??input.tz)-run.z
  if((target||input.hasPointer)&&dx*dx+dz*dz>0.01)run.aimAngle=Math.atan2(dx,dz)
  else if(Math.hypot(run.vx,run.vz)>0.1)run.aimAngle=Math.atan2(run.vx,run.vz)
}

function decay(items,dt){
  for(let i=items.length-1;i>=0;i--){
    const e=items[i]
    e.t+=dt
    if(e.t>=e.dur)items.splice(i,1)
  }
}

const finale=WAVES.at(-1).bossAt
function advanceTimers(run,dt){
  const entering=run.arena&&!run.boss&&!run.bossDefeated&&run.elapsed<=finale
  run.elapsed=entering?Math.min(finale,run.elapsed+dt):run.elapsed+dt
  run.comboTime=Math.max(0,run.comboTime-dt)
  run.invuln=Math.max(0,run.invuln-dt)
  run.shieldFlash=Math.max(0,run.shieldFlash-dt*4.8)
  run.hurtFlash=Math.max(0,run.hurtFlash-dt*2.7)
  if(run.hp>0)run.hp=Math.min(run.maxHp,run.hp+run.stats.hpRegen*dt)
  if(run.arena){
    const fromKills=Math.min(run.chargeFlow,1.21*dt)
    run.chargeFlow-=fromKills
    restoreCharge(run,dt*.94+fromKills)
  }
  decay(run.floaters,dt)
  decay(run.healPulses,dt)
  for(const c of run.chests)c.orbitCd=(c.orbitCd||0)-dt
}

export function simulate(run,seconds){
  if(run.entry||run.modal||run.ended||seconds<=0||!Number.isFinite(seconds))return
  const frame=Math.min(0.05,seconds)
  if(run.arrival)return advanceArrival(run,frame)
  const filming=!!run.cast
  const slow=filming?advanceUltimate(run,frame):1
  const dt=frame*slow
  run.stepTime=dt
  advanceTimers(run,dt)
  advanceShield(run,dt)
  if(!filming){
    advanceMovement(run,dt)
    if(run.arena)updateRuins(run)
    aim(run)
  }
  if(run.arena&&!filming)director(run,dt)
  if(run.arrival)return advanceArrival(run,frame)
  advanceAbilities(run,dt)
  advanceEnemies(run,dt)
  if(run.arena){
    tendShrine(run,dt)
    gather(run,dt)
  }
  const airDt=filming?frame:dt
  advanceLaunches(run,airDt)
  run.airTime+=airDt
  run.fx?.illuminate?.(run,airDt)
  run.mist?.step(airDt,run.x,run.z,run.airTime)
  if(run.bossDefeated&&!filming)run.victoryTime-=dt
  if(run.hp<=0||run.bossDefeated&&run.victoryTime<=0){
    run.ended=true
    run.modal=null
  }
}
