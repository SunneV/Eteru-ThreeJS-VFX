// Named cues, where the renderer already stores event timings. Multiple
// gestures starting on the same frame share a timeline marker.
const offsets={
  gesture:[0,.14,.31,.57],mythos:[0,.155,.338,.579],pyre:[0,.126,.29,.531],
  ritual:[0,.185,.387,.627],celestia:[0,.088,.29,.505],grimoire:[0,.088,.29,.505],
  umbra:[0,.088,.29,.505],babylon:[0,.18,.526,.8]
}
export function eventMarks(s){
  if(s.loop)return
  let starts=offsets[s.kind]
  if(s.kind==='pyre'&&s.variant>=50&&s.variant<60)starts=[0,.126,.29,.7]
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
  if(!map.has(0))map.set(0,'Start')
  const rows=[...map.entries()].sort((a,b)=>a[0]-b[0])
  if(rows.length<2)return
  return rows.map(([at,text],i)=>{
    const fallback=i===0?'Omen':i===rows.length-1?'Echo':i===1?'Build-up':i===2?'Impact':'Expansion'
    return [at,text?text[0].toUpperCase()+text.slice(1):fallback]
  })
}
