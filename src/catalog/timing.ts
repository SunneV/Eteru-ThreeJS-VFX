import {kindOf} from '../core/registry.js'
// Named cues, where the renderer already stores event timings. Multiple
// gestures starting on the same frame share a timeline marker.
export function eventMarks(s){
  if(s.loop)return
  // Onsets of the kind's own cues (cueStarts), then the record's score.
  let starts=kindOf(s.kind).cueStarts?.(s)
  if(s.cues)starts=s.cues.split(' ').map(row=>parseFloat(row.split(':')[1])/100)
  if(s.spiritScore)starts=s.spiritScore.split(' ').map(row=>parseInt(row,10)/100)
  if(s.script)starts=s.script.split(' ').map(row=>parseInt(row.slice(1),10)/100)
  if(!starts)return
  const description=s.name||''
  const labels=description.split(' — ').at(-1).split(s.script?' · ':' → ')
  const map=new Map()
  starts.forEach((v,i)=>{
    if(v>=0&&v<1&&Number.isFinite(v)&&!map.has(v))map.set(v,labels.length===starts.length?labels[i]:null)
  })
  if(map.get(0)===undefined)map.set(0,'Start')
  const rows=[...map.entries()].sort((a,b)=>a[0]-b[0])
  if(rows.length<2)return
  return rows.map(([at,text],i)=>{
    const fallback=i===0?'Omen':i===rows.length-1?'Echo':i===1?'Build-up':i===2?'Impact':'Expansion'
    return [at,text?text[0].toUpperCase()+text.slice(1):fallback]
  })
}
