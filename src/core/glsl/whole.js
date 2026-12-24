// GLSL leaves pow(x,y) open for x below zero. A desktop compiler turns
// pow(x,2.) into x*x, a phone driver may go through log2(x) and give NaN:
// holes in the picture that no desktop shows. Whole powers are multiplied out.
const products={2:'x*x',3:'x*x*x',4:'(x*x)*(x*x)',5:'(x*x)*(x*x)*x',6:'(x*x)*(x*x)*(x*x)',7:'(x*x)*(x*x)*(x*x)*x',8:'((x*x)*(x*x))*((x*x)*(x*x))'}
const whole=/^\s*(?:vec[234]\(\s*)?([2-8])\.0*\s*\)?\s*$/
const helper=n=>['float','vec2','vec3','vec4'].map(t=>`${t} whole${n}(${t} x){return ${products[n]};}`).join('\n')+'\n'

// Where the call opened just before `from` ends, and its last comma.
function reach(source,from){
  let depth=1,comma=-1,i=from
  for(;i<source.length&&depth;i++){
    const c=source[i]
    if(c==='(')depth++
    else if(c===')')depth--
    else if(c===','&&depth===1)comma=i
  }
  return {end:depth?-1:i,comma}
}

export function wholePowers(source){
  if(!source?.includes('pow'))return source
  const used=new Set()
  const rewrite=text=>{
    let out='',at=0
    for(const m of text.matchAll(/\bpow\s*\(/g)){
      if(m.index<at)continue
      const from=m.index+m[0].length,{end,comma}=reach(text,from)
      const n=comma<0?null:whole.exec(text.slice(comma+1,end-1))?.[1]
      if(end<0||!n)continue
      used.add(n)
      out+=text.slice(at,m.index)+`whole${n}(`+rewrite(text.slice(from,comma))+')'
      at=end
    }
    return out+text.slice(at)
  }
  const body=rewrite(source)
  return [...used].filter(n=>!source.includes(`float whole${n}(`)).sort().map(helper).join('')+body
}
