// Persistent localStorage store for Eteru Survival meta-progression.
// Falls back cleanly to an in-memory copy when running in Node tests.
export const SAVE_KEY='eteru-survival-save-v1'

export function defaultSurvivalSave(){
  return {
    coins:0,
    bestTime:0,
    bestKills:0,
    bestLevel:1,
    runsPlayed:0,
    selectedHero:'knight',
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
  return {
    coins:Math.floor(num(raw.coins,0)),
    bestTime:num(raw.bestTime,0),
    bestKills:Math.floor(num(raw.bestKills,0)),
    bestLevel:Math.max(1,Math.floor(num(raw.bestLevel,1))),
    runsPlayed:Math.floor(num(raw.runsPlayed,0)),
    selectedHero:typeof raw.selectedHero==='string'?raw.selectedHero:base.selectedHero,
    selectedStage:typeof raw.selectedStage==='string'?raw.selectedStage:base.selectedStage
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

export function saveSurvivalSave(data){
  const clean=sanitizeSave(data)
  memorySave=clean
  const store=storageHandle()
  if(store){
    try{store.setItem(SAVE_KEY,JSON.stringify(clean))}catch{ /* Ignore quota errors. */ }
  }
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

export function recordRunStats({time=0,kills=0,level=1}={}){
  const save=loadSurvivalSave()
  save.runsPlayed+=1
  save.bestTime=Math.max(save.bestTime,Number(time)||0)
  save.bestKills=Math.max(save.bestKills,Math.floor(Number(kills)||0))
  save.bestLevel=Math.max(save.bestLevel,Math.floor(Number(level)||1))
  return saveSurvivalSave(save)
}

export function resetSurvivalSave(){
  return saveSurvivalSave(defaultSurvivalSave())
}
