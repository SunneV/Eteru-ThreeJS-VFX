import {framing} from '../../src/packs/grove/garden/framing.js'

// Close views track the point where this seed actually grows. In particular
// the foot of a cliff tree is on the ledge, above the bottom of the rock.
function area(plant,detail){
  const [radius,h]=plant.extent
  const whole={target:[...plant.focus,0],fit:framing(plant)}
  const low=Math.min(1,Math.max(0,1.3-h/radius))
  const pitch=.1358+(plant.garden?.32*low:0)
  if(!detail||detail===4)return {...whole,pitch}
  const [x,y,z]=plant.mount?.at??[0,0,0]
  const height=h-y
  const giant=plant.garden?.group==='ancients'
  const bush=['shrubs','flowers'].includes(plant.garden?.group)
  function close(target,w,size,depth,pitch=.1358){
    const fit=(_az,_el,camera)=>Math.max(w/camera.aspect,size)*.5/Math.tan(camera.fov*Math.PI/360)+depth
    return {fit,target,pitch}
  }
  if(detail===1){
    // Keep the buttress and its first fork above the lower edge. The
    // extra depth leaves room for roots curving towards the camera.
    if(bush){
      // A low spreading shrub can be several times wider than tall.
      // Keep the eye outside the skirt and look just under the first fan.
      return close([x,y+.133*height,z],.48*h,.43*h,Math.max(.16*h,radius-.38*h),-.045-.126*low)
    }
    const width=giant?Math.max(.67*h,.97*radius):plant.mount?.55*h:.43*h
    const lift=giant?.147:plant.mount?.081:.126
    return close([x,y+lift*height,z],width,(giant?.48:.40)*h,(giant?.19:.115)*h)
  }
  if(detail===2){
    const offset=bush?.32:plant.mount?.12:giant?.225:.29
    const depth=bush?Math.max(.11*h,radius-.35*h):.073*h
    return close([x,y+offset*height,z],(giant?.49:.31)*h,(giant?.46:.39)*h,depth)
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
    return detail&&detail!==4?frame.fit:framing({...model,focus:target})
  }
  const a=lens(plant,first),b=lens(peer,other)
  const pitch=(first.pitch+other.pitch)*.5
  return {target,pitch,fit:(...view)=>Math.max(a(...view),b(...view))}
}
