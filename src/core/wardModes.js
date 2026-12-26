// Mode names are part of saved recipes, deep links and scene events.
// "active" remains readable for older projects.
export const wardModes={
  powered:'Energy flow',impact:'Hit and recover',absorb:'Absorb',
  break:'Hit and break',raise:'Build and dissolve',still:'Static'
}
export const wardShapes={lotus:'Lotus',peony:'Peony'}
export const wardBreaks={burst:'Shatter',implode:'Implode',cleave:'Cleave'}
export const wardChoices={wardShape:wardShapes,wardBreak:wardBreaks}
export function readWardChoices(s,data){
  for(const [key,allowed] of Object.entries(wardChoices)){
    if(s[key]&&Object.hasOwn(allowed,data[key]))s[key]=data[key]
  }
}
// No input default here. A direct edit of render.params stays authoritative
// unless an enclosing scene or composition explicitly supplies a value.
export function wardInputs(record){
  const options={shieldMode:wardModes,...wardChoices}
  const inputs={}
  for(const [key,allowed] of Object.entries(options)){
    if(record[key])inputs[key]={type:'enum',enum:Object.keys(allowed),bind:['render.params.'+key]}
  }
  return inputs
}
export const wardLoops=mode=>mode!=='break'&&mode!=='raise'
export function restoreWard(state,mode){
  if(!state.shieldMode||!(mode==='active'||Object.hasOwn(wardModes,mode)))return
  state.shieldMode=mode==='active'?'powered':mode
  state.loop=wardLoops(mode)
}
export const struck=mode=>mode==='impact'||mode==='absorb'||mode==='break'
export const wardContact=s=>struck(s.shieldMode)?[{at:.36,type:'impact',power:.84,span:.24,breach:s.shieldMode==='break'}]:[]
