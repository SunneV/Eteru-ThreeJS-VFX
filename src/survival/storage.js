// Persistent localStorage store for Eteru Survival meta-progression.
// Falls back cleanly to an in-memory copy when running in Node tests.
import {records as bestiaryRecords} from './bestiary.js'
import {HEROES,playableStage} from './data.js'
import {FORGE,OATHS,RELICS,achievements} from './forge.js'
import {SPELLS,SPELL_VERSION,STARTER_SPELLS,readLicences} from './spellbook.js'
export {forgeBonus} from './forge.js'

export const SAVE_KEY='eteru-survival-save-v1'

export function defaultSurvivalSave(){
  return {
    coins:0,
    bestTime:0,bestiary:{},
    bestKills:0,
    bestLevel:1,
    runsPlayed:0,
    spellVersion:SPELL_VERSION,owned:['knight'],spells:[...STARTER_SPELLS],forge:{},relics:[],relic:null,records:{},wins:0,
    selectedHero:'knight',
    sound:true,volume:.8,music:.65,shake:true,quality:'auto',fps:'on',upright:false,
    selectedStage:'graveyard'
  }
}

let memorySave=null

function storageHandle(){
  try{
    if(typeof globalThis.localStorage!=='undefined'&&globalThis.localStorage)return globalThis.localStorage
  }catch{
    return null
  }
  return null
}

function sanitizeSave(raw){
  const base=defaultSurvivalSave()
  if(!raw||typeof raw!=='object')return base
  const num=(v,fallback=0)=>{
    const n=Number(v)
    return Number.isFinite(n)&&n>=0?n:fallback
  }
  const owned=HEROES.filter(h=>h.unlocked||Array.isArray(raw.owned)&&raw.owned.includes(h.id)).map(h=>h.id)
  const forge={}
  for(const [id,def] of Object.entries(FORGE)){
    const rank=Math.min(def.prices.length,Math.floor(num(raw.forge?.[id])))
    if(rank)forge[id]=rank
  }
  const records={}
  for(const oath of OATHS)records[oath.key]=Math.floor(num(raw.records?.[oath.key]))
  const {spells,refund}=readLicences(raw)
  const relics=Object.keys(RELICS).filter(id=>Array.isArray(raw.relics)&&raw.relics.includes(id))
  return {
    spellVersion:base.spellVersion,owned,forge,records,spells,bestiary:bestiaryRecords(raw.bestiary),relics,relic:relics.includes(raw.relic)?raw.relic:null,wins:Math.floor(num(raw.wins)),
    sound:raw.sound!==false,volume:Math.min(1,num(raw.volume,base.volume)),music:Math.min(1,num(raw.music,base.music)),shake:raw.shake!==false,
    quality:['auto','high','medium','low'].includes(raw.quality)?raw.quality:'auto',
    fps:['off','on','advanced'].includes(raw.fps)?raw.fps:'on',upright:raw.upright===true,
    coins:Math.floor(num(raw.coins,0))+refund,
    bestTime:num(raw.bestTime,0),
    bestKills:Math.floor(num(raw.bestKills,0)),
    bestLevel:Math.max(1,Math.floor(num(raw.bestLevel,1))),
    runsPlayed:Math.floor(num(raw.runsPlayed,0)),
    selectedHero:owned.includes(raw.selectedHero)?raw.selectedHero:base.selectedHero,
    selectedStage:playableStage(raw.selectedStage).id
  }
}

export function loadSurvivalSave(){
  const store=storageHandle()
  if(store){
    try{
      const raw=store.getItem(SAVE_KEY)
      if(raw){
        const parsed=sanitizeSave(JSON.parse(raw))
        memorySave=parsed
        return {...parsed}
      }
    }catch{
      /* Corrupted or blocked storage falls back to a fresh default save. */
    }
  }
  if(!memorySave)memorySave=defaultSurvivalSave()
  return {...memorySave}
}

export function saveSurvivalSave(data,{requireWrite=false}={}){
  const clean=sanitizeSave(data)
  const store=storageHandle()
  if(store){
    try{store.setItem(SAVE_KEY,JSON.stringify(clean))}catch{
      if(requireWrite)return null
    }
  }
  memorySave=clean
  return {...clean}
}

export function addSurvivalCoins(delta){
  const save=loadSurvivalSave()
  const add=Math.max(0,Math.floor(Number(delta)||0))
  save.coins+=add
  return saveSurvivalSave(save)
}

export function spendSurvivalCoins(cost){
  const amount=Math.max(0,Math.floor(Number(cost)||0))
  const save=loadSurvivalSave()
  if(save.coins<amount)return {ok:false,save}
  save.coins-=amount
  return {ok:true,save:saveSurvivalSave(save)}
}

export function quote(save,id){
  const spell=Object.hasOwn(SPELLS,id)?SPELLS[id]:null
  if(spell){
    const cost=spell.price,owned=(save.spells||STARTER_SPELLS).includes(spell.skill)
    return {spell,cost,owned,canBuy:!owned&&cost>0&&save.coins>=cost}
  }
  const hero=HEROES.find(h=>h.id===id)
  const relic=Object.hasOwn(RELICS,id)?RELICS[id]:null
  const upgrade=Object.hasOwn(FORGE,id)?FORGE[id]:null
  if(!hero&&!relic&&!upgrade)return null
  const rank=save.forge[id]||0
  const cost=hero?.price??relic?.price??upgrade?.prices[rank]
  const owned=hero?save.owned.includes(id):relic?save.relics.includes(id):!cost
  return {hero,relic,upgrade,cost,rank,owned,canBuy:!owned&&cost>0&&save.coins>=cost}
}

export function purchase(id){
  const save=loadSurvivalSave()
  const item=quote(save,id)
  if(!item?.canBuy)return {ok:false,save}
  save.coins-=item.cost
  if(item.spell)save.spells.push(item.spell.skill)
  else if(item.hero){
    save.owned.push(id)
    save.selectedHero=id
  }else if(item.relic){
    save.relics.push(id)
    save.relic=id
  }else save.forge[id]=item.rank+1
  return {ok:true,save:saveSurvivalSave(save),item}
}

export function toggleRelic(id){
  const save=loadSurvivalSave()
  if(!save.relics.includes(id))return save
  save.relic=save.relic===id?null:id
  return saveSurvivalSave(save)
}

export const RETREAT_COST=90

export function payout(run){
  const balance=Math.max(0,Math.floor(run.runCoins))
  const settled=run.ended||run.hp<=0||run.bossDefeated||run.practice
  const penalty=settled?0:Math.ceil(balance*RETREAT_COST/100)
  return {balance,penalty,net:run.practice?0:balance-penalty}
}

function addRecords(save,{time=0,kills=0,level=1,runCoins=0,bossDefeated=false}){

  save.runsPlayed++
  save.coins+=Math.max(0,Math.floor(runCoins))
  if(bossDefeated)save.wins++
  save.bestTime=Math.max(save.bestTime,Number(time)||0)
  save.bestKills=Math.max(save.bestKills,Math.floor(Number(kills)||0))
  save.bestLevel=Math.max(save.bestLevel,Math.floor(Number(level)||1))
}

export function recordRunStats(data={}){
  const save=loadSurvivalSave()
  addRecords(save,data)
  return saveSurvivalSave(save)
}

// The same receipt is used by retirement, results and the store balance.
export function settleRun(run){
  if(run.receipt||run.practice)return loadSurvivalSave()
  const receipt=payout(run)
  const save=loadSurvivalSave()
  const oaths=[]
  if(run.ended||run.hp<=0||run.bossDefeated){
    const records=achievements(run)
    for(const oath of OATHS){
      const {key,value}=oath
      const prior=save.records[key]||0
      const next=Math.max(prior,records[key]||0)
      save.records[key]=next
      if(prior<value&&next>=value)oaths.push(oath)
    }
  }
  const bonus=oaths.reduce((sum,o)=>sum+o.coins,0)
  save.bestiary=bestiaryRecords(save.bestiary,run)
  run.receipt={...receipt,bonus,oaths,total:receipt.net+bonus}
  addRecords(save,{...run,time:run.elapsed,runCoins:run.receipt.total})
  return saveSurvivalSave(save)
}

export function resetSurvivalSave(){
  return saveSurvivalSave(defaultSurvivalSave(),{requireWrite:true})
}
