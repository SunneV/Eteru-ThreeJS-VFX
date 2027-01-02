import {createSource} from './atlas-source.js'
import {createLocal} from './atlas-local.js'
import atlas from '../src/packs/atlas/pack.js'

const get=id=>document.getElementById(id)
const node=(tag,text='')=>{
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
const labelOf=key=>key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase())
const localParams=Object.fromEntries(Object.entries<[string,number,number,number,string,number,string]>(atlas.kinds[0].controls.dynamics).map(
  ([key,[label,min,max,step,unit,value,meaning]])=>[key,{label,min,max,step,unit,default:value,meaning}]
))

function field(key,spec,value,send){
  const label=node('label')
  label.append(node('span',spec.label??labelOf(key)))
  label.title=spec.meaning??''
  if(spec.enum||spec.labels){
    const select=node('select')
    const choices=spec.enum??spec.labels.map((_,i)=>i+spec.min)
    choices.forEach((v,i)=>select.append(node('option',spec.labels?.[i]??v)))
    select.selectedIndex=choices.indexOf(value)
    select.onchange=()=>send(choices[select.selectedIndex])
    label.append(select)
    return label
  }
  const input=node('input')
  label.append(input)
  if(spec.type==='boolean'){
    input.type='checkbox'
    input.checked=value
    input.onchange=()=>send(input.checked)
  }else if(spec.type==='color'){
    input.type='color'
    input.value=value
    input.oninput=()=>send(input.value)
  }else if(spec.exclusiveMinimum!=null){
    input.type='number'
    input.step='any'
    input.value=value
    input.onchange=()=>{
      if(input.valueAsNumber>spec.exclusiveMinimum){
        value=input.valueAsNumber
        send(value)
      }else input.value=value
    }
  }else{
    const whole=spec.type==='integer'||key==='quantity'||key.endsWith('Count')
    const step=spec.step??(whole?1:Number.isInteger(spec.min*100)?.01:.001)
    Object.assign(input,{type:'range',min:spec.min,max:spec.max,step,value})
    const output=node('output')
    const unit=spec.unit??spec.units??''
    const suffix=({seconds:' s',degrees:'°','local-scene-units':' u'})[unit]??unit
    const update=()=>{output.value=input.value+suffix}
    input.oninput=()=>{update();send(input.valueAsNumber)}
    update()
    label.append(output)
  }
  return label
}

// Impact Frame exposes an ordered sequence of individual poses.
function sequence(spec,values,send){
  const group=node('details')
  group.append(node('summary','Frame sequence'))
  values.forEach((item,index)=>{
    const row=node('details')
    row.append(node('summary','Frame '+(index+1)))
    for(const [key,descriptor] of Object.entries(spec.items)){
      row.append(field(key,descriptor,item[key],value=>{
        item[key]=value
        send(structuredClone(values))
      }))
    }
    group.append(row)
  })
  return group
}

function controls(side,params,defaults,player){
  const host=get(side+'Fields'),reset=get(side+'Reset') as HTMLButtonElement
  const initial=Object.fromEntries(Object.entries<import('../src/core/parameterTypes.js').ParameterSpec>(params).map(([k,p])=>[k,defaults?.[k]??p.default]))
  let pending=null
  function build(){
    host.replaceChildren()
    for(const [key,spec] of Object.entries<import('../src/core/parameterTypes.js').ParameterSpec>(params)){
      const send=v=>{pending??={};pending[key]=v}
      const value=structuredClone(initial[key])
      host.append(spec.type==='array'?sequence(spec,value,send):field(key,spec,value,send))
    }
  }
  reset.onclick=()=>{pending=structuredClone(initial);build()}
  reset.disabled=false
  build()
  return dt=>{
    if(pending){player.set(pending);pending=null}
    player.tick(dt)
  }
}

async function start(){
  const response=await fetch('./manifest.json')
  if(!response.ok)throw Error('Effect list unavailable ('+response.status+').')
  const entries=await response.json()
  const url=new URL(location.href)
  const entry=entries.find(item=>item.id===Number(url.searchParams.get('fx')))??entries[0]
  if(!entry)throw Error('No matching effects.')
  const select=get('effect') as HTMLInputElement
  for(const item of entries){
    const option=node('option','#'+item.id+' · '+item.title+' / '+item.name)
    option.value=item.id
    select.append(option)
  }
  select.value=entry.id
  select.disabled=false
  select.onchange=()=>{url.searchParams.set('fx',select.value);location.assign(url.href)}
  get('reference').textContent=entry.name
  get('title').textContent=entry.title
  get('number').textContent='Eteru · #'+entry.id
  ;(get('origin') as HTMLAnchorElement).href='https://00gamedevs.com/en/effects/'+encodeURIComponent(entry.slug)+'/'
  ;(get('editor') as HTMLAnchorElement).href='../?fx='+entry.id+'&view=cinema&repeat=1'
  document.title=entry.title+' / '+entry.name+' · Volume Atlas'

  let source,local,animation,closed=false
  const events=new AbortController()
  function dispose(){
    if(closed)return
    closed=true
    events.abort()
    cancelAnimationFrame(animation)
    select.onchange=null
    for(const key of ['play','restart','localReset','sourceReset'])get(key).onclick=null
    get('localFields').replaceChildren()
    get('sourceFields').replaceChildren()
    try{source?.dispose()}finally{local?.dispose()}
  }
  window.addEventListener('pagehide',event=>{if(!event.persisted)dispose()},{signal:events.signal})
  try{
    local=createLocal(get('local'),entry)
    source=await createSource(get('source'),entry)
    if(closed){source.dispose();return}
    run()
  }catch(error){dispose();throw error}

  function run(){
    const left=controls('source',entry.parameters,entry.defaults,source)
    const right=controls('local',localParams,null,local)
    const play=get('play') as HTMLButtonElement,restart=get('restart') as HTMLButtonElement
    let running=true,previous=performance.now()
    play.disabled=restart.disabled=false
    play.onclick=()=>{
      running=!running
      play.textContent=running?'Pause':'Play'
      previous=performance.now()
    }
    restart.onclick=()=>{
      source.reset()
      local.reset()
      previous=performance.now()
    }
    get('status').textContent=''
    function frame(now){
      const dt=running?Math.max(0,Math.min(.05,(now-previous)/1000)):0
      previous=now
      try{left(dt);right(dt)}catch(error){dispose();report(error);return}
      animation=requestAnimationFrame(frame)
    }
    animation=requestAnimationFrame(frame)
  }
}

function report(error){
  get('status').className='error'
  get('status').textContent='Preview unavailable. '+error.message
  console.error(error)
}
start().catch(report)
