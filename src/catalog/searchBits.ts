// A column has one bit per row. Small catalogs need only letters and
// adjacent pairs. Larger ones can afford 128 extra columns (~15 MiB per
// million records) for common triples, e.g. "ice" vs "ic" and "ce" apart.
type Columns=(Uint32Array|undefined)[]
const firstTriple=26+26**2
const sampleRows=32768
const tripleKey=(text:string,end:number)=>firstTriple+
  ((text.charCodeAt(end-2)-97)*26+text.charCodeAt(end-1)-97)*26+text.charCodeAt(end)-97

// The product of pair frequencies estimates how many candidates would
// otherwise need substring checks. Sampling changes only the work saved.
// Each selected triple gets a complete column, including the sampled rows.
function planTriples(columns:Columns,texts:readonly string[],stride:number){
  const step=sampleRows/1024
  const counts=new Uint16Array(26**2)
  const seen=new Uint16Array(26**2),allowed=new Set<number>()
  for(let i=0;i<sampleRows;i+=step){
    const text=texts[i]
    for(let j=1;j<text.length;j++){
      const a=text.charCodeAt(j-1)-97,b=text.charCodeAt(j)-97
      if(a<0||b<0||a>=26||b>=26)continue
      const pair=a*26+b
      if(j>=2){
        const c=text.charCodeAt(j-2)-97
        if(c>=0&&c<26)allowed.add(c*26**2+pair)
      }
      if(seen[pair]!==i+1){seen[pair]=i+1;counts[pair]++}
    }
  }
  const score=(i:number)=>counts[Math.floor(i/26)]*counts[i%(26**2)]
  const ranks=Array.from(allowed)
  ranks.sort((a,b)=>score(b)-score(a))
  for(const key of ranks.slice(0,128))columns[firstTriple+key]=new Uint32Array(stride)
}

function indexText(columns:Columns,stride:number,text:string,row:number){
  const block=row>>>5,bit=1<<(row&31)
  let prev=-1,pair=-1
  for(let i=0;i<text.length;i++){
    const c=text.charCodeAt(i)-97
    if(c<0||c>=26){prev=-1;pair=-1;continue}
    const letter=columns[c]??=new Uint32Array(stride)
    letter[block]|=bit
    if(prev>=0){
      if(pair>=0&&columns.length>firstTriple){
        const triple=columns[firstTriple+pair*26+c]
        if(triple)triple[block]|=bit
      }
      pair=prev*26+c
      const bits=columns[26+pair]??=new Uint32Array(stride)
      bits[block]|=bit
    }
    prev=c
  }
}

function select(columns:Columns,words:string[]){
  const keys=new Set<number>(),verify:string[]=[]
  for(const word of words){
    if(/^[a-z]{3}$/.test(word)){
      const triple=tripleKey(word,2)
      if(columns[triple]){keys.add(triple);continue}
    }
    if(!/^[a-z]{1,2}$/.test(word))verify.push(word)
    // Keep digits and non-Latin text for exact verification. Each Latin
    // run in e.g. "beam17" can still reject unrelated rows cheaply.
    for(const run of word.match(/[a-z]+/g)??[]){
      if(run.length===1)keys.add(run.charCodeAt(0)-97)
      for(let i=1;i<run.length;i++){
        keys.add(26+(run.charCodeAt(i-1)-97)*26+run.charCodeAt(i)-97)
        if(i>1){
          const triple=tripleKey(run,i)
          if(columns[triple])keys.add(triple)
        }
      }
    }
  }
  let mask:Uint32Array|null=null
  for(const key of keys){
    const column=columns[key]
    if(!column)return false
    if(!mask)mask=keys.size===1?column:column.slice()
    else for(let j=0;j<mask.length;j++)mask[j]&=column[j]
  }
  return {mask,verify}
}

export function createTextBits(texts:readonly string[]){
  const sample=texts.length>=65536
  const columns:Columns=new Array(sample?firstTriple+26**3:firstTriple)
  const stride=Math.ceil(texts.length/32)
  function add(row:number){
    if(!sample||row>=sampleRows)indexText(columns,stride,texts[row],row)
    else if(row===sampleRows-1){
      planTriples(columns,texts,stride)
      for(let i=0;i<sampleRows;i++)indexText(columns,stride,texts[i],i)
    }
  }
  return {add,select:(words:string[])=>select(columns,words)}
}
