// High-speed search index for 4.8k–1M+ catalog entries.
// Combines interned integer facet arrays (Uint8Array / Uint16Array / Uint32Array),
// exact bitsets for ASCII letters and adjacent letter pairs,
// and epoch-stamped family deduplication.

export function fold(value){
  const text=String(value??'').toLowerCase()
  const plain=/[^\x00-\x7f]/.test(text)?text.normalize('NFD').replace(/[\u0300-\u036f]/g,''):text
  return /[’'./-]/.test(plain)?plain.replace(/[’'./-]/g,''):plain
}

// Each column holds one bit per item. Allocate only observed letters and pairs.
const pairKey=(a,b)=>26+a*26+b
function indexText(columns,stride,text,row){
  const block=row>>>5,bit=1<<(row&31)
  let prev=-1
  for(let i=0;i<text.length;i++){
    const c=text.charCodeAt(i)-97
    if(c<0||c>=26){prev=-1;continue}
    const letter=columns[c]??=new Uint32Array(stride)
    letter[block]|=bit
    if(prev>=0){
      const pair=columns[pairKey(prev,c)]??=new Uint32Array(stride)
      pair[block]|=bit
    }
    prev=c
  }
}
function candidatesFor(columns,words){
  const keys=new Set()
  for(const word of words){
    if(!/^[a-z]+$/.test(word))continue
    if(word.length===1)keys.add(word.charCodeAt(0)-97)
    for(let i=1;i<word.length;i++){
      keys.add(pairKey(word.charCodeAt(i-1)-97,word.charCodeAt(i)-97))
    }
  }
  let mask=null
  for(const key of keys){
    const column=columns[key]
    if(!column)return false
    if(!mask)mask=keys.size===1?column:column.slice()
    else for(let j=0;j<mask.length;j++)mask[j]&=column[j]
  }
  return mask
}

// When the next word is typed, an earlier long word often stays unchanged.
// Cache only those substring checks, one byte per row. A new constraint may
// select a sibling that was skipped after its family had a match.
function wordMatcher(texts){
  let word,checked
  function contains(i){
    if(!checked[i])checked[i]=texts[i].includes(word)?1:2
    return checked[i]===1
  }
  return words=>{
    if(!words.length)return null
    if(word!==words[0]){
      word=words[0]
      if(checked)checked.fill(0)
      else checked=new Uint8Array(texts.length)
    }
    if(words.length===1)return contains
    return i=>{
      if(!contains(i))return false
      for(let j=1;j<words.length;j++)if(!texts[i].includes(words[j]))return false
      return true
    }
  }
}

// The unfiltered catalog is already in display order. Visit only set bits,
// from low to high, and keep the first matching item in each family.
function matchingCards(mask,matches,items,families,seen,epoch){
  const out=[]
  for(let block=0;block<mask.length;block++){
    let bits=mask[block]
    while(bits){
      const i=block*32+31-Math.clz32(bits&-bits)
      bits&=bits-1
      const family=families[i]
      if(seen[family]===epoch)continue
      if(matches&&!matches(i))continue
      seen[family]=epoch
      out.push(items[i])
    }
  }
  return out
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
  const columns=new Array(26+26*26),stride=Math.ceil(n/32)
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
    indexText(columns,stride,folded,i)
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
  const matcher=wordMatcher(texts)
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
    const mask=candidatesFor(columns,words)
    if(mask===false)return []
    // Longer words may have all their pairs at unrelated positions.
    const verify=words.filter(word=>!/^[a-z]{1,2}$/.test(word))
    const hasFacet=fType>=0||fRole>=0||fArch>=0||fElem>=0||fScale>=0||fPlay>=0||fLevel>=0||fCol>=0||fFam>=0

    if(deduplicate){
      epoch++
      if(epoch===0xffffffff){seen.fill(0);epoch=1}
      if(mask&&!hasFacet&&!indices&&!predicate){
        return matchingCards(mask,matcher(verify),items,famArr,seen,epoch)
      }
    }
    const out=[]
    const len=indices?indices.length:n
    rows: for(let k=0;k<len;k++){
      const i=indices?indices[k]:k
      if(mask&&!(mask[i>>>5]&(1<<(i&31))))continue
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
      if(deduplicate&&seen[famArr[i]]===epoch)continue
      for(let w=0;w<verify.length;w++)if(!texts[i].includes(verify[w]))continue rows
      const e=items[i]
      if(predicate&&!predicate(e))continue
      if(deduplicate)seen[famArr[i]]=epoch
      out.push(e)
    }
    return out
  }

  return {search,size:n,familyCount:famInt.size,indexOf:id=>idToIndex.get(id)}
}
