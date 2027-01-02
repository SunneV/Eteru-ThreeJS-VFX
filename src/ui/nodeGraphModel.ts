// Graph data is shared by the overview, the searchable index and the local connection diagram.
function makeGraph(level,tab){
  const nodes=[],edges=[],byId=new Map(),seen=new Set()
  function node({id,title,subtitle,meta,role,column,flags}:{
    id:string,title:string,subtitle:string,role:string,column:number,flags?:object,
    meta?:object & {at?:number[],mute?:boolean,solo?:boolean,shots?:unknown,timeWarp?:unknown,postFx?:unknown}
  }){
    const nodeType=id.split(':')[0]
    const entry={id,title,subtitle,meta,role,nodeType,column,at:meta?.at??[0,1],
      muted:Boolean(meta?.mute),solo:Boolean(meta?.solo),...flags}
    nodes.push(entry)
    byId.set(id,entry)
    return entry
  }
  function link(fromNode,toNode,portType,label){
    if(!byId.has(fromNode)||!byId.has(toNode)||fromNode===toNode)return
    const id=JSON.stringify([fromNode,toNode,portType,label])
    if(seen.has(id))return
    seen.add(id)
    edges.push({id,fromNode,toNode,portType,label})
  }
  return {node,link,model:{level,tab,nodes,edges,byId}}
}

function kind(item){
  if(item?.rig)return [item.rig.type,item.rig.weapon].filter(Boolean).join(' · ')
  const sub=item?.effect??item?.composition??item
  return sub?.render?.kind??item.from??item.use??sub?.level??'Effect'
}

function flags(item,index,hasSolo){
  const result={index,muted:Boolean(item.mute)||(hasSolo&&!item.solo)}
  return result as typeof result & {motions?:unknown[]}
}

function compositionGraph(doc,binding){
  const {node,link,model}=makeGraph(doc.level||'effect','composition')
  const layers=doc.layers??[{as:doc.name||'Effect',effect:doc}]
  const hasSolo=layers.some(l=>l.solo)
  const inputs=Object.entries<import('../core/parameterTypes.js').DocumentInput>(doc.inputs??{})
  const anchors=Object.keys(doc.anchors??{})
  if(anchors.length)node({id:'root:anchors',title:'Anchors',subtitle:anchors.join(', '),meta:doc.anchors,role:'anchor',column:0})
  const blade=binding?.bindMode==='blade_sweep'
  const ambient=binding?.bindMode==='world'&&binding?.profile?.action==='world'
  if(binding?.rig&&!ambient){
    const motions=binding.rig.motions??[]
    const event=blade||binding.bindMode==='ground_slam'?'Contact':'Release'
    const marks=(binding.events??[]).map((t,index)=>({clip:event+' '+(index+1),at:[t,t]}))
    const actions=[...motions,...marks].sort((a,b)=>(a.at?.[0]??0)-(b.at?.[0]??0))
    const weapon=binding.rig.weapon
    const title=weapon&&weapon!=='none'?weapon:'Unarmed actor'
    node({id:'preview:actor',title,subtitle:motions[0]?.clip||kind(binding),meta:binding,role:'rig',column:0,flags:{motions:actions}})
  }
  const actor=model.byId.get('preview:actor')
  const first=inputs.length||anchors.length||actor?1:0
  layers.forEach((layer,index)=>{
    const id='layer:'+layer.as
    node({id,title:layer.as,subtitle:kind(layer),meta:layer,role:layer.mod?'mod':'layer',
      column:first,flags:flags(layer,index,hasSolo)})
    if(index===0&&actor){
      const socket=blade?'weapon_base → weapon_tip':binding.socket||binding.bindMode||'Actor'
      link(actor.id,id,'anchor',socket)
      if(blade&&binding.target){
        const marks=actor.motions.filter(m=>m.clip.startsWith('Contact '))
        node({id:'preview:target',title:'Opponent',subtitle:'Recoil',meta:{},role:'rig',column:2,flags:{motions:marks}})
        link(id,'preview:target','event','Contact')
      }
      if(actor.motions.length){
        model.byId.get(id).motions=actor.motions
        link(actor.id,id,'event',actor.motions[0].clip)
      }
    }
  })
  node({id:'out:master',title:'Final output',subtitle:layers.length===1?'1 layer':layers.length+' layers',
    meta:doc,role:'output',column:first+1})
  for(const layer of layers)link('layer:'+layer.as,'out:master','spawner','Mix')
  for(const [key,spec] of inputs){
    const source='in:'+key
    node({id:source,title:'$'+key,subtitle:spec.type||'value',meta:spec,role:'input',column:0})
    for(const bind of spec.bind??[]){
      const m=String(bind).match(/^layers\[(\*|\d+)\]\.(.+)/)
      if(!m)continue
      if(m[1]==='*'){
        for(const item of layers)link(source,'layer:'+item.as,'input',m[2])
      }else{
        const target=layers[Number(m[1])]
        if(target)link(source,'layer:'+target.as,'input',m[2])
      }
    }
  }
  for(const layer of layers){
    const target='layer:'+layer.as
    for(const [field,value] of Object.entries(layer.with??{})){
      if(typeof value==='string'&&value.startsWith('$'))link('in:'+value.slice(1),target,'input',field)
    }
    if(typeof layer.anchor==='string'){
      const [source,socket]=layer.anchor.split('.')
      link(socket?'layer:'+source:'root:anchors',target,'anchor',socket||source)
    }
  }
  return model
}

function socketSource(ref){
  if(typeof ref!=='string')return null
  const [name,port]=ref.split('.')
  if(!name||!port)return null
  return {id:name==='stage'?'stage:main':'actor:'+name,port}
}

function connectActors(actors,link){
  for(const actor of actors){
    const id='actor:'+actor.as
    const params=actor.effect?.render?.params??{}
    const add=(target,ref,label)=>{
      const source=socketSource(ref)
      if(source)link(source.id,target,'anchor',label+source.port)
    }
    add(id,actor.anchor,'')
    add(id,params.from??actor.with?.from,'From · ')
    const end=socketSource(params.to??actor.with?.to)
    if(end)link(id,end.id,'anchor','To · '+end.port)
    if(actor.spawn){
      const spawn='spawn:'+actor.as
      link(id,spawn,'spawner','Launch')
      add(spawn,actor.spawn.from,'From · ')
      const target=socketSource(actor.spawn.to)
      if(target)link(spawn,target.id,'anchor','To · '+target.port)
    }
  }
}

// Motion keys run on the simulation clock. Camera cuts and visibility windows use display time.
function motionTimes(rig,schedule){
  if(!schedule?.timeWarp?.length)return rig.motions??[]
  return (rig.motions??[]).map(clip=>{
    const sim=(clip.at?.[0]??0)*schedule.duration
    const span=schedule.timeWarp.find(s=>sim>=s.simA&&sim<=s.simB)
    const displayAt=span?span.a+(sim-span.simA)/(Math.max(span.rate,1e-8)*schedule.duration):null
    return {...clip,displayAt}
  })
}

function sceneGraph(doc,schedule){
  const {node,link,model}=makeGraph('scene','scene')
  const actors=doc.actors??[]
  const hasSolo=actors.some(a=>a.solo)
  node({id:'stage:main',title:doc.stage?.preset||'Stage',subtitle:(doc.fields?.length||0)+' fields',
    meta:doc.stage,role:'stage',column:0})
  actors.forEach((actor,index)=>{
    const role=actor.rig?'rig':actor.spawn?'spawner':'actor'
    const state=flags(actor,index,hasSolo)
    if(actor.rig)state.motions=motionTimes(actor.rig,schedule)
    node({id:'actor:'+actor.as,title:actor.as,subtitle:kind(actor),meta:actor,role,column:role==='actor'?1:0,flags:state})
    if(actor.spawn)node({id:'spawn:'+actor.as,title:'Spawn ×'+(actor.spawn.count??1),subtitle:actor.spawn.pattern||'fan',
      meta:actor.spawn,role:'spawner',column:1,flags:{at:actor.at??[0,1],muted:state.muted}})
  })
  connectActors(actors,link)
  for(const [index,event] of (doc.links??[]).entries()){
    const [from,trigger]=String(event.on??'').split('.')
    if(event.do){
      const [to,action]=event.do.split('.')
      link('actor:'+from,'actor:'+to,'event',trigger+' → '+action)
    }
    if(event.spawn){
      const target='linkspawn:'+index
      node({id:target,title:'Burst '+(index+1),subtitle:kind(event.spawn),meta:event,role:'spawner',column:2})
      link('actor:'+from,target,'spawner',trigger)
    }
  }
  const outcome=schedule?.outcome??doc.outcome
  const barrier=outcome?.barrier&&model.byId.get('actor:'+outcome.barrier)
  if(barrier){
    const result=String(outcome.result||'protect').toUpperCase()
    // An outcome is a consequence of this barrier, not a scene-wide effect.
    const [start,end]=barrier.at
    const contact=outcome.breakNorm
    const at=result==='BREAK'&&Number.isFinite(contact)&&contact>=start&&contact<end?[contact,end]:barrier.at
    node({id:'outcome:gate',title:'Outcome · '+result,subtitle:outcome.barrier,
      meta:outcome,role:'outcome',column:2,flags:{at,muted:barrier.muted}})
    link(barrier.id,'outcome:gate','event','Integrity')
  }
  const shots=doc.shots??[]
  node({id:'camera:postfx',title:'Camera & PostFX',subtitle:shots.length+' shots · '+(doc.postFx?.length??0)+' effects',
    meta:{shots,timeWarp:doc.timeWarp,postFx:doc.postFx},role:'camera',column:2})
  for(const shot of shots){
    if(shot.camera)link('actor:'+shot.camera,'camera:postfx','anchor','Eye · origin')
    for(const key of ['eyeAnchor','eyeToAnchor','aim','aimTo']){
      const ref=socketSource(shot[key])
      if(ref)link(ref.id,'camera:postfx','anchor',(key.startsWith('aim')?'Aim · ':'Eye · ')+ref.port)
    }
  }
  return model
}

// Keep the wire tips pinned to the cards even when the canvas width changes.
export function layoutGraph(nodes,edges){
  const columns=[[],[],[]]
  const byId=new Map()
  for(const item of nodes){
    const column=columns[item.column]
    const box={...item,x:18+item.column*246,y:18+column.length*100,width:194,height:82}
    column.push(box)
    byId.set(box.id,box)
  }
  const height=Math.max(...columns.map(c=>c.length))*100+18
  for(const column of columns){
    if(column.length===1&&height<=318)column[0].y=(height-82)/2
  }
  const paths=edges.map(edge=>{
    const a=byId.get(edge.fromNode),b=byId.get(edge.toNode)
    const forward=a.x<=b.x
    const x1=forward?a.x+a.width:a.x,x2=forward?b.x:b.x+b.width
    const y1=a.y+a.height/2,y2=b.y+b.height/2
    const dx=forward?28:-28
    let path=`M ${x1} ${y1} C ${x1+dx} ${y1} ${x2-dx} ${y2} ${x2} ${y2}`
    if(a.x===b.x)path=`M ${x1} ${y1} C ${x1+20} ${y1} ${x1+20} ${y2} ${x1} ${y2}`
    if(Math.abs(a.column-b.column)===2){
      const start=x1+dx,end=x2-dx
      path=`M ${x1} ${y1} C ${start} ${y1} ${start} ${y1} ${start} ${y1-20} V 10 H ${end} V ${y2-20} Q ${end} ${y2} ${x2} ${y2}`
    }
    return {...edge,path}
  })
  return {nodes:[...byId.values()],edges:paths,width:(columns.findLastIndex(c=>c.length)+1)*246-16,height,byId}
}

export function buildGraphModel(doc:{level?:string,inputs?:unknown[]}={},tab='auto',schedule=null,preview=null){
  const scene=tab==='auto'?doc?.level==='scene':tab==='scene'
  const model=scene?sceneGraph(doc||{},schedule):compositionGraph(doc||{},preview)
  const layout=layoutGraph(model.nodes,model.edges)
  return {...model,...layout,inputs:Object.entries<import('../core/parameterTypes.js').DocumentInput>(doc?.inputs??{}).map(([key,v])=>({key,...v}))}
}
