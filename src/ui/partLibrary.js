import {BLOCK_CATALOG} from '../blocks/catalog.js'
import {searchOf} from '../core/registry.js'
import {byId} from '../catalog/collection.js'
import {createBlockLayer,presetToCreativeDoc,uniqueLayerName} from '../catalog/creativeConvert.js'
import {createComposition} from '../core/compose.js'
import {renderParts} from '../core/renderParts.js'
import {presetParts} from './presetParts.js'
import {updateMarkup} from './dom.js'

const label=id=>id.replaceAll('-',' ').replace(/^./,x=>x.toUpperCase())

// Only keep recipes. The short-lived probes share the same draw grouping as
// the layer renderer and never retain meshes, materials or WebGL contexts.
export async function blockComponents(){
  const parts=[]
  let started=performance.now()
  for(const block of BLOCK_CATALOG){
    if(performance.now()-started>6){
      await new Promise(resolve=>setTimeout(resolve,0))
      started=performance.now()
    }
    const base=createBlockLayer(block.id,{duration:block.duration})
    const fx=createComposition(base.effect,{splitParts:true})
    let keys
    try{keys=[...renderParts(fx.group).keys()]}finally{fx.dispose()}
    for(const key of keys){
      const layer={...base,as:uniqueLayerName(key,new Set()),part:{key,keys,rest:false}}
      parts.push({id:block.id+'.'+key,blockId:block.id,name:label(key),source:block.name,duration:block.duration,layer})
    }
  }
  return parts
}

export async function presetComponents(id,settings){
  const preset=byId.get(id)
  if(!preset)return []
  const doc=presetToCreativeDoc(id)
  const layers=await presetParts(doc.layers,settings)
  return layers.map((layer,index)=>{
    delete layer.group
    if(layer.part)layer.part.rest=false
    return {id:id+'.'+index,name:label(layer.as),source:preset.short,presetId:id,duration:doc.duration,layer}
  })
}

export function instanceOfPart(part,doc,win){
  const layer=structuredClone(part.layer)
  layer.as=uniqueLayerName(layer.as,new Set(doc.layers.map(l=>l.as)))
  layer.at=win.at
  if(win.beatAnchor)layer.beatAnchor=win.beatAnchor
  if(part.blockId&&doc.palette)layer.effect.palette=doc.palette.slice()
  return layer
}

// Mini recipes contain ordinary effect documents. Materialize a fresh layer
// only when it is previewed or inserted, never while building the search list.
export function miniComponents(){
  const rows=[]
  for(const preset of byId.values()){
    const list=searchOf(preset).minis?.(preset)
    if(!list)continue
    for(const {key,label,params} of list){
      const duration=+(preset.duration*(params.miniTo-params.miniFrom)).toFixed(3)
      rows.push({id:preset.id+'.'+key,presetId:preset.id,name:label,source:preset.short,duration,
        tags:[preset.element,preset.keywords,key].join(' '),
        get layer(){
          const layer=presetToCreativeDoc(preset.id).layers[0]
          layer.as=uniqueLayerName(preset.short+' '+key,new Set())
          const fx=layer.effect
          fx.name=preset.short+' · '+label
          fx.duration=duration
          delete fx.phases
          Object.assign(fx.render.params,params,{contacts:[]})
          return layer
        }})
    }
  }
  return rows
}

export function partLibrary(settings){
  let blocks,minis,source,request=0
  const items=new Map(),searchText=new WeakMap()
  return {
    lookup:key=>items.get(key),
    async show(grid,count,sample,id,query,esc,mini=false){
      const tick=++request
      try{
        if(id&&source?.id!==id)source={id,rows:presetComponents(id,settings())}
        const rows=mini?(minis??=miniComponents()):await (id?source.rows:(blocks??=blockComponents()))
        if(tick!==request||!grid.isConnected)return
        const terms=query.split(/\s+/)
        const hits=rows.filter(item=>{
          let text=searchText.get(item)
          if(text===undefined){
            text=[item.name,item.source,item.id,item.tags].join(' ').toLowerCase()
            searchText.set(item,text)
          }
          return terms.every(q=>text.includes(q))
        })
        count.textContent=hits.length+' / '+rows.length
        items.clear()
        updateMarkup(grid,hits.map(part=>{
          items.set(part.id,part)
          return `<button type="button" class="crBlockCard crPartCard" draggable="true" data-cr="addPart:${esc(part.id)}" title="${esc(part.source+' · '+part.name)}">
            <span class="crCardGrip">⠿</span><b>${esc(part.name)}</b><small>${esc(part.source)}</small></button>`
        }).join('')||'<p class="crEmpty">No matching parts.</p>')
        grid.scrollTop=0
        sample.mount()
      }catch(error){
        if(tick!==request||!grid.isConnected)return
        items.clear()
        updateMarkup(grid,'<p class="crEmpty">Cannot load these parts.</p>')
        console.warn('Part library',error)
      }
    }
  }
}
