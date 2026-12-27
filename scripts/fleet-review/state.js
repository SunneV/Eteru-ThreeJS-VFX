import {ships,shipByKey,validKey} from './roster.js'

export const limit=180
export const verdicts={ok:'Okej',revise:'Nie okej'}
export const isVote=vote=>Object.hasOwn(verdicts,vote)
const clean=text=>typeof text==='string'?text.replace(/[\x00-\x08\x0b-\x1f]/g,'').slice(0,limit):''

export function restore(saved){
  const settings=saved?.privateContent
  const rows=saved?.modelContent?.shipReviews
  const state={key:validKey(settings?.key),pin:shipByKey.has(settings?.pin)?settings.pin:null,
    reviews:{},drafts:{},visits:{},view:settings?.view,slow:settings?.slow===true,paused:settings?.paused}
  for(const {key} of ships){
    const row=rows?.[key]
    if(isVote(row?.vote))state.reviews[key]={vote:row.vote,note:clean(row.note)}
    const draft=settings?.drafts?.[key],count=settings?.visits?.[key]
    if(typeof draft==='string')state.drafts[key]=clean(draft)
    if(Number.isInteger(count)&&count>0)state.visits[key]=Math.min(count,99999)
  }
  state.visits[state.key]||=1
  return state
}

export function snapshot(state){
  const {key,pin,visits,reviews,drafts,view,slow,paused}=state
  return {modelContent:{shipReviews:{...reviews}},
    privateContent:{key,pin,visits:{...visits},drafts:{...drafts},view,slow,paused}}
}

export function nextOpen(key,reviews){
  const index=ships.findIndex(s=>s.key===key)
  for(let i=1;i<=ships.length;i++){
    const next=ships[(index+i)%ships.length].key
    if(!reviews[next])return next
  }
  return null
}

export function results(reviews){
  return ships.filter(row=>reviews[row.key]).map(({key,name,number,role})=>({
    key,name,number,role,...reviews[key]
  }))
}

export function report(reviews){
  return results(reviews).map(({name,number,role,vote,note})=>
    '#'+number+' '+name+' ('+role+') — '+verdicts[vote]+(note?' · '+JSON.stringify(note):'')
  ).join('\n')
}
