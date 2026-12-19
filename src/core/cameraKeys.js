const clamp=t=>Math.max(0,Math.min(1,t))
const round=t=>+clamp(t).toFixed(6)
const mix=(a,b,t)=>a+(b-a)*t
export const keyIndex=(keys,p)=>(keys??[]).findIndex(k=>Math.abs(k.at-p)<.0001)

// Keys use a normalized project clock so changing the duration keeps the path.
export function cameraPose(track,p){
  const keys=track?.keys
  if(!keys?.length)return track?.eye&&track.aim?track:null
  const i=keys.findLastIndex(k=>k.at<=p)
  if(i<0)return keys[0]
  const a=keys[i],b=keys[i+1]
  if(!b||a.ease==='hold'||a.at===p)return a
  let t=clamp((p-a.at)/(b.at-a.at))
  if(a.ease!=='linear')t=t*t*(3-2*t)
  const vec=key=>a[key].map((n,j)=>mix(n,b[key][j],t))
  const roll=(a.roll??0)+(((b.roll??0)-(a.roll??0)+540)%360-180)*t
  return {eye:vec('eye'),aim:vec('aim'),fov:mix(a.fov,b.fov,t),roll:((roll+540)%360)-180}
}

export function storeFrame(shot,p,frame,add=false){
  const pose={eye:frame.eye.slice(),aim:frame.aim.slice(),fov:frame.fov,roll:frame.roll??0}
  if(!add&&!shot.keys?.length)return {...shot,...pose}
  const keys=shot.keys?.slice()??[]
  const at=round(p),index=keyIndex(keys,at)
  if(index<0&&keys.length>=64)return shot
  const key={...pose,at,ease:frame.ease??keys[index]?.ease??'smooth'}
  if(index<0)keys.push(key)
  else keys[index]=key
  keys.sort((a,b)=>a.at-b.at)
  return {...shot,keys}
}

export function moveKey(keys,index,p){
  const at=round(p)
  if(keys.some((k,i)=>i!==index&&Math.abs(k.at-at)<.0001))return keys
  return keys.map((k,i)=>i===index?{...k,at}:k).sort((a,b)=>a.at-b.at)
}
