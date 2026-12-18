// High-speed search index for 4.8k–1M+ catalog entries.
// Combines interned integer facet arrays (Uint8Array / Uint16Array / Uint32Array),
// Int32Array 1-gram (exact for a-z) and 128-bit 2-gram Bloom prefiltering,
// and epoch-stamped family deduplication.

export const fold=value=>String(value??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'./-]/g,'')

function charBit(code){
  if(code>=97&&code<=122)return 1<<(code-97)
  if(code>=48&&code<=57)return 1<<(26+(code%5))
  return 0
}
function signature(text){
  let cMask=0,b0=0,b1=0,b2=0,b3=0,prev=0
  for(let i=0;i<text.length;i++){
    const code=text.charCodeAt(i)
    if(code<=32){prev=0;continue}
    cMask|=charBit(code)
    if(prev){
      const h=((prev*33)^code)&127
      if(h<32)b0|=(1<<h)
      else if(h<64)b1|=(1<<(h-32))
      else if(h<96)b2|=(1<<(h-64))
      else b3|=(1<<(h-96))
    }
    prev=code
  }
  return [cMask|0,b0|0,b1|0,b2|0,b3|0]
}
function queryMasks(words){
  let cMask=0,b0=0,b1=0,b2=0,b3=0,allAlphaSingle=true
  for(const w of words){
    if(w.length!==1||w.charCodeAt(0)<97||w.charCodeAt(0)>122)allAlphaSingle=false
    let prev=0
    for(let i=0;i<w.length;i++){
      const code=w.charCodeAt(i)
      cMask|=charBit(code)
      if(prev){
        const h=((prev*33)^code)&127
        if(h<32)b0|=(1<<h)
        else if(h<64)b1|=(1<<(h-32))
        else if(h<96)b2|=(1<<(h-64))
        else b3|=(1<<(h-96))
      }
      prev=code
    }
  }
  return [cMask|0,b0|0,b1|0,b2|0,b3|0,allAlphaSingle]
}

function interner(){
  const map=new Map()
  return {
    id(value){
      const key=value==null?'':String(value).toLowerCase()
      let code=map.get(key)
      if(code===undefined){code=map.size;map.set(key,code)}
      return code
    },
    lookup(value){
      if(value==null||value===''||value==='all')return -1
      const code=map.get(String(value).toLowerCase())
      return code===undefined?-2:code
    },
    get size(){return map.size}
  }
}

export function createSearchIndex(items,{getText,getTaxonomy,getGroupKey}){
  const n=items.length
  const texts=new Array(n)
  const charMasks=new Int32Array(n)
  const bi0=new Int32Array(n),bi1=new Int32Array(n),bi2=new Int32Array(n),bi3=new Int32Array(n)
  const idToIndex=new Map()

  const typeInt=interner(),roleInt=interner(),archInt=interner(),elemInt=interner()
  const scaleInt=interner(),playInt=interner(),levelInt=interner(),colInt=interner(),famInt=interner()

  const typeArr=new Uint16Array(n),roleArr=new Uint8Array(n),archArr=new Uint8Array(n)
  const elemArr=new Uint8Array(n),scaleArr=new Uint8Array(n),playArr=new Uint8Array(n)
  const levelArr=new Uint8Array(n),colArr=new Uint16Array(n),famArr=new Uint32Array(n)

  for(let i=0;i<n;i++){
    const e=items[i]
    if(e.id!=null&&!idToIndex.has(e.id))idToIndex.set(e.id,i)
    const t=getTaxonomy(e)
    const raw=getText?getText(e,t):[e.name,e.short,e.kind,t.type,t.role,t.archetype,t.element,t.scale,t.playback,t.level,t.collection,t.tags?.join(' ')].join(' ')
    const folded=fold(raw)
    texts[i]=folded
    const [cm,m0,m1,m2,m3]=signature(folded)
    charMasks[i]=cm
    bi0[i]=m0;bi1[i]=m1;bi2[i]=m2;bi3[i]=m3
    typeArr[i]=typeInt.id(t.type)
    roleArr[i]=roleInt.id(t.role)
    archArr[i]=archInt.id(t.archetype)
    elemArr[i]=elemInt.id(t.element)
    scaleArr[i]=scaleInt.id(t.scale)
    playArr[i]=playInt.id(t.playback)
    levelArr[i]=levelInt.id(t.level)
    colArr[i]=colInt.id(t.collection)
    famArr[i]=famInt.id(getGroupKey?getGroupKey(e):t.family)
  }

  const seen=new Uint32Array(famInt.size+1)
  let epoch=0

  function search({query='',filters={},deduplicate=true,indices=null,predicate=null}={}){
    const q=fold(String(query??'').trim()).replace(/^#/,'')
    if(/^\d+$/.test(q)){
      const idx=idToIndex.get(Number(q))
      if(idx===undefined)return []
      const e=items[idx]
      return predicate&&!predicate(e)?[]:[e]
    }
    const fType=typeInt.lookup(filters.type)
    const fRole=roleInt.lookup(filters.role)
    const fArch=archInt.lookup(filters.archetype)
    const fElem=elemInt.lookup(filters.element)
    const fScale=scaleInt.lookup(filters.scale??filters.size)
    const fPlay=playInt.lookup(filters.playback??filters.mode)
    const fLevel=levelInt.lookup(filters.level)
    const fCol=colInt.lookup(filters.collection)
    const fFam=famInt.lookup(filters.family)
    if(fType===-2||fRole===-2||fArch===-2||fElem===-2||fScale===-2||fPlay===-2||fLevel===-2||fCol===-2||fFam===-2)return []

    const words=q?q.split(/\s+/).filter(Boolean):[]
    const [qChar,q0,q1,q2,q3,allAlphaSingle]=words.length?queryMasks(words):[0,0,0,0,0,false]
    const needIncludes=words.length>0&&!allAlphaSingle
    const w0=words[0]??'',wCount=words.length
    const hasFacet=fType>=0||fRole>=0||fArch>=0||fElem>=0||fScale>=0||fPlay>=0||fLevel>=0||fCol>=0||fFam>=0

    if(deduplicate){
      epoch++
      if(epoch===0xffffffff){seen.fill(0);epoch=1}
    }
    const out=[]
    if(!hasFacet&&!indices&&!predicate){
      for(let i=0;i<n;i++){
        if((charMasks[i]&qChar)!==qChar)continue
        if((bi0[i]&q0)!==q0||(bi1[i]&q1)!==q1||(bi2[i]&q2)!==q2||(bi3[i]&q3)!==q3)continue
        if(deduplicate&&seen[famArr[i]]===epoch)continue
        if(needIncludes){
          const text=texts[i]
          if(!text.includes(w0))continue
          if(wCount>1){
            let ok=true
            for(let w=1;w<wCount;w++)if(!text.includes(words[w])){ok=false;break}
            if(!ok)continue
          }
        }
        if(deduplicate)seen[famArr[i]]=epoch
        out.push(items[i])
      }
      return out
    }

    const len=indices?indices.length:n
    for(let k=0;k<len;k++){
      const i=indices?indices[k]:k
      if(hasFacet){
        if(fType>=0&&typeArr[i]!==fType)continue
        if(fRole>=0&&roleArr[i]!==fRole)continue
        if(fArch>=0&&archArr[i]!==fArch)continue
        if(fElem>=0&&elemArr[i]!==fElem)continue
        if(fScale>=0&&scaleArr[i]!==fScale)continue
        if(fPlay>=0&&playArr[i]!==fPlay)continue
        if(fLevel>=0&&levelArr[i]!==fLevel)continue
        if(fCol>=0&&colArr[i]!==fCol)continue
        if(fFam>=0&&famArr[i]!==fFam)continue
      }
      if((charMasks[i]&qChar)!==qChar)continue
      if((bi0[i]&q0)!==q0||(bi1[i]&q1)!==q1||(bi2[i]&q2)!==q2||(bi3[i]&q3)!==q3)continue
      if(deduplicate&&seen[famArr[i]]===epoch)continue
      if(needIncludes){
        const text=texts[i]
        if(!text.includes(w0))continue
        if(wCount>1){
          let ok=true
          for(let w=1;w<wCount;w++)if(!text.includes(words[w])){ok=false;break}
          if(!ok)continue
        }
      }
      const e=items[i]
      if(predicate&&!predicate(e))continue
      if(deduplicate)seen[famArr[i]]=epoch
      out.push(e)
    }
    return out
  }

  return {search,size:n,familyCount:famInt.size,indexOf:id=>idToIndex.get(id)}
}
