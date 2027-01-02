import {byId,durationFor} from './collection.js'
import {accents,redraws} from './authored.js'

// Every preset opens as it was published: that is version 1. A redraw is a
// further version of the same ID, chosen with `v` in a link or in the editor.
const formsById=new Map()
redraws.forEach((forms,i)=>{
  for(const [form,ids] of Object.entries(forms))for(const id of ids){
    if(!formsById.has(id))formsById.set(id,[])
    formsById.get(id)[i]=form
  }
})
export const redrawnIds=[...formsById.keys()].sort((a,b)=>a-b)
export const versionsOf=id=>[1,...(formsById.get(id)??[]).flatMap((form,i)=>form?[i+2]:[])]
export const formOfVersion=(id,version)=>formsById.get(id)?.[version-2]
export const versionOf=s=>{
  const at=s.form?(formsById.get(s.id)??[]).indexOf(s.form):-1
  return at<0?1:at+2
}
// The same settings in another version. A redraw brings its own layers, an
// accent keeps the original and adds to it. The static field of a barrier is
// a choice of the editor, a redraw plays its loop.
export function withVersion(s,version){
  const {form:_,...rest}=s,record=byId.get(s.id),form=formOfVersion(s.id,version)??record.form
  const without=accents[form],whole=form&&!without
  const next={...rest,...(form?{form}:{}),mods:whole?[]:record.mods.filter(m=>!without?.includes(m)),
    ...(record.shieldMode?{shieldMode:whole&&record.shieldMode==='still'?'active':record.shieldMode}:{})}
  // A version may gain time. A duration set by hand stays.
  if(Math.abs(s.duration-durationFor(s))<1e-6)next.duration=durationFor(next)
  return next
}
