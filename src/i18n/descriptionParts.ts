// Parts between visual sequence markers are shared by thousands of variants.
// Keep the punctuation of the authored animation and translate whole clauses.
const separator=/( · | — | → | \+ |, then |(?<=[.!?]) |\s×\d+|\s\(x\d+\))/
export function descriptionParts(text){
  return text.split(separator)
}

export function descriptionKeys(effects){
  const words=new Map()
  for(const entry of effects){
    const parts=descriptionParts(entry.name)
    for(let i=0;i<parts.length;i+=2){
      const text=parts[i]
      if(!text||text===entry.short||!/[A-Za-z]/.test(text)||words.has(text))continue
      words.set(text,'fx'+entry.id+(i?'Part'+(i/2+1):''))
    }
  }
  return Object.fromEntries([...words].map(([value,key])=>[key,value]))
}
