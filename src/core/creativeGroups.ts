import {Euler,Quaternion,Vector3} from 'three'

const bounds=l=>l.at??[0,1]
const round=n=>+n.toFixed(7)
function unique(base,list){
  const names=new Set(list.map(l=>l.as))
  let name=base,n=1
  while(names.has(name))name=base.slice(0,40)+'-'+(++n)
  return name
}

// Copy only the selected track. Changing its seed would change the particle paths.
export function duplicateTrack(doc,index){
  if(doc.layers.length>=64||!doc.layers[index])return
  const layers=doc.layers.slice()
  const copy=structuredClone(layers[index])
  const stem=copy.as.replace(/-\d+$/,'').slice(0,40)||'layer'
  let suffix=2
  while(layers.some(l=>l.as===stem+'-'+suffix))suffix++
  copy.as=stem+'-'+suffix
  layers.splice(index+1,0,copy)
  return {...doc,layers}
}

// Preserve each child clip on a normalized timeline within the group.
export function mergeTracks(doc,names){
  const layers=doc.layers.filter(l=>names.has(l.as))
  if(layers.length<2)return null
  const rest=doc.layers.filter(l=>!names.has(l.as))
  const index=doc.layers.indexOf(layers[0])
  const a=Math.min(...layers.map(l=>bounds(l)[0])),b=Math.max(...layers.map(l=>bounds(l)[1]))
  const label=layers.every(l=>l.group===layers[0].group)?layers[0].group:null
  const as=unique(label||'group',rest)
  const baseComposition={level:'composition',name:as,duration:Math.max(.1,(b-a)*doc.duration),loop:false,
    layers:layers.map(l=>({...structuredClone(l),at:bounds(l).map(n=>round((n-a)/(b-a)))}))}
  const composition:typeof baseComposition & {palette?:string[]}=baseComposition
  if(doc.palette)composition.palette=doc.palette.slice()
  rest.splice(index,0,{as,composition,at:[a,b],speed:1,transform:{position:[0,0,0],rotation:[0,0,0],scale:1}})
  return {doc:{...doc,layers:rest},select:as}
}

export function splitTrack(doc,name){
  const index=doc.layers.findIndex(l=>l.as===name)
  const parent=doc.layers[index],children=parent?.composition?.layers
  if(!children?.length||doc.layers.length+children.length-1>64)return null
  const [a,b]=bounds(parent),rest=doc.layers.filter(l=>l!==parent)
  const scale=parent.transform?.scale??1
  const size=Array.isArray(scale)?new Vector3(...scale):new Vector3(scale,scale,scale)
  const offset=new Vector3(...(parent.transform?.position??[0,0,0]))
  const rotation=new Quaternion().setFromEuler(new Euler(...(parent.transform?.rotation??[0,0,0])))
  const place=p=>new Vector3(...p).multiply(size).applyQuaternion(rotation).add(offset).toArray().map(round)
  const hasTransform=offset.lengthSq()||rotation.w!==1||size.x!==1||size.y!==1||size.z!==1
  const parts=[]
  for(const entry of children){
    const l=structuredClone(entry)
    l.as=unique(l.as,[...rest,...parts])
    l.at=bounds(l).map(n=>round(a+n*(b-a)))
    if(parent.mute)l.mute=true
    if(parent.solo)l.solo=true
    if(parent.speed&&parent.speed!==1)l.speed=(l.speed??1)*parent.speed
    if(hasTransform){
      const tr=l.transform??={}
      tr.position=place(tr.position??[0,0,0])
      const q=rotation.clone().multiply(new Quaternion().setFromEuler(new Euler(...(tr.rotation??[0,0,0]))))
      tr.rotation=new Euler().setFromQuaternion(q).toArray().slice(0,3)
      tr.scale=size.toArray().map((n,i)=>n*(Array.isArray(tr.scale)?tr.scale[i]:tr.scale??1))
      if(l.motion){
        for(const k of ['from','to'])if(l.motion[k])l.motion[k]=place(l.motion[k])
        if(l.motion.points)l.motion.points=l.motion.points.map(place)
      }
    }
    parts.push(l)
  }
  rest.splice(index,0,...parts)
  return {doc:{...doc,layers:rest},select:parts[0].as}
}
