import statsText from '../i18n/en/survivalStats.js'
import gameText from '../i18n/en/survival.js'
// Keep combat history in fixed five-second bins. Render frames and pause
// duration never influence the series. No hit objects are retained.
const interval=5
const empty=()=>({damage:0,hits:0,kills:0,best:0})

function add(row,damage,amount,killed){
  row.damage+=damage
  row.hits++
  if(killed)row.kills++
  row.best=Math.max(row.best,amount)
}

export function recordHit(run,source,damage,amount,killed){
  add(run.score[source]??=empty(),damage,amount,killed)
  const bin=Math.floor(run.elapsed/interval)
  add(run.timeline[bin]??=empty(),damage,amount,killed)
  run.damage+=damage
}

export const metrics={damage:statsText.damage,hits:gameText.hits,kills:gameText.kills,best:gameText.bestHit}
const combine=(key,a,b)=>key==='best'?Math.max(a,b):a+b

export function ranking(run,key){
  const rows=Object.entries(run.score).map(([id,score])=>({id,value:score[key]}))
  rows.sort((a,b)=>b.value-a.value)
  const total=rows.reduce((n,r)=>combine(key,n,r.value),0)
  return {rows,total}
}

export function series(run,key){
  const count=Math.max(1,Math.ceil(run.elapsed/interval),run.timeline.length)
  const bins=Math.ceil(count/100)
  const points=[]
  let peak=0
  for(let i=0;i<count;i+=bins){
    let value=0
    for(let j=0;j<bins&&i+j<count;j++){
      value=combine(key,value,run.timeline[i+j]?.[key]||0)
    }
    const start=i*interval
    points.push({start,end:Math.min(run.elapsed,start+interval*bins),value})
    peak=Math.max(peak,value)
  }
  return {points,peak,step:interval*bins}
}
