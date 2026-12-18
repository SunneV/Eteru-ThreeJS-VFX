import {SCENES} from './scenes.js'
import {byId,idOfKey} from './collection.js'
import {BLOCK_BY_ID} from '../blocks/catalog.js'

// Scene variants retain their local identity and timeline. A second copy of
// the parameter set or a new numerical preset ID would drift after edits.
const readable=s=>String(s).replace(/[_-]+/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())
export function sceneEffects(scene,doc){
  return doc.actors.filter(a=>!a.rig&&(a.use||a.effect||a.composition)).map(a=>{
    const ref=a.use??''
    const preset=byId.get(ref.startsWith('key:')?idOfKey(ref.slice(4)):Number(ref.replace(/^fx:/,'')))
    const kind=a.effect?.render?.kind??preset?.kind??'composition'
    const meta=BLOCK_BY_ID[kind],params=a.effect?.render?.params??{}
    const [start,end]=(a.at??[0,1]).map(u=>u*doc.duration)
    const source=params.from||a.anchor||'',target=params.to||''
    const name=readable(a.as)
    return {
      ref:'scene-fx:'+scene.id+'/'+a.as,scene:scene.id,sceneName:scene.name,actor:a.as,name,kind,
      family:params.aura?'Flight aura':meta?.name??preset?.short??readable(kind),
      type:meta?.type??kind,element:meta?.element??preset?.element??'Mixed',
      presetId:preset?.id,palette:a.with?.palette??a.effect?.palette??preset?.colors??doc.palette,
      source,target,start,end,seconds:+(end-start).toFixed(3),playback:'scene',
      sceneUrl:'?scene='+scene.id+'&t='+start.toFixed(4),
      previewUrl:'?scene='+scene.id+'&solo='+encodeURIComponent(a.as)
    }
  }).sort((a,b)=>a.start-b.start)
}
export async function sceneLibrary(readScene){
  return (await Promise.all(SCENES.map(async scene=>sceneEffects(scene,await readScene(scene))))).flat()
}
export function findSceneEffects(items,query='',filters={}){
  const words=query.toLowerCase().split(/[.\s_-]+/).filter(Boolean)
  const matches=(a,b)=>b==null||String(a).toLowerCase()===String(b).toLowerCase()
  return items.filter(e=>{
    if(!['scene','type','kind','element','family','playback'].every(k=>matches(e[k],filters[k])))return false
    const index=[e.name,e.kind,e.family,e.sceneName,e.source,e.target,e.element,e.type,e.presetId?'#'+e.presetId:''].join(' ').toLowerCase()
    return words.every(w=>index.includes(w))
  })
}
