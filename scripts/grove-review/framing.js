import {framing} from '../../src/packs/grove/garden/framing.js'

// Close views track the point where this seed actually grows. In particular
// the foot of a cliff tree is on the ledge, above the bottom of the rock.
function area(plant,detail){
  const [radius,h]=plant.extent
  const whole={target:[...plant.focus,0],fit:framing(plant)}
  if(!detail)return whole
  const [x,y,z]=plant.mount?.at??[0,0,0]
  const height=h-y
  const giant=plant.garden?.group==='ancients'
  const bush=['shrubs','flowers'].includes(plant.garden?.group)
  function close(target,w,size,depth){
    const fit=(_az,_el,camera)=>Math.max(w/camera.aspect,size)*.5/Math.tan(camera.fov*Math.PI/360)+depth
    return {fit,target}
  }
  if(detail===1){
    const width=giant?Math.max(.77*h,1.04*radius):plant.mount?.55*h:.43*h
    return close([x,y+.052*height,z],width,(giant?.44:.35)*h,.11*h)
  }
  if(detail===2){
    const offset=bush?.32:plant.mount?.12:giant?.225:.29
    return close([x,y+offset*height,z],(giant?.49:.31)*h,(giant?.46:.39)*h,.073*h)
  }
  const crown=plant.lobes.reduce((best,lobe)=>{
    const score=([a,b,c,w,n,d])=>c+.41*b+.51*Math.min(w,n,d)-.5*Math.abs(a-plant.focus[0])
    return score(lobe)>score(best)?lobe:best
  })
  return close(crown.slice(0,3),radius*.91,Math.min(radius*.98,h*.59),radius*.4)
}


// Comparing silhouettes needs one scale and pivot, including when a
// different seed puts the most distant branch behind the camera target.
export function studyArea(plant,detail,peer){
  const first=area(plant,detail)
  if(!peer)return first
  const other=area(peer,detail)
  const target=first.target.map((x,i)=>(x+other.target[i])*.5)
  function lens(model,frame){
    return detail?frame.fit:framing({...model,focus:target})
  }
  const a=lens(plant,first),b=lens(peer,other)
  return {target,fit:(...view)=>Math.max(a(...view),b(...view))}
}
