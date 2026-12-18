const bezierPath=(x1,y1,x2,y2)=>{
  const dx=Math.max(44,Math.abs(x2-x1)*0.48)
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1+dx).toFixed(1)} ${y1.toFixed(1)} ${(x2-dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

function docKindLabel(item){
  if(item?.rig)return `rig:${item.rig.type||'mannequin'} (${item.rig.weapon||'sword'})`
  const sub=item?.effect??item?.composition??item
  if(sub?.render?.kind)return sub.render.kind
  if(item?.from)return item.from
  if(item?.use)return item.use
  return sub?.level||'node'
}

function buildCompositionGraph(doc){
  const nodes=[],edges=[]
  const nodeMap=new Map()
  const NODE_W=186,NODE_H=78,COL0=24,COL1=258,COL2=508,ROW_GAP=20

  const inputEntries=Object.entries(doc?.inputs??{})
  const anchorEntries=Object.entries(doc?.anchors??{})
  let y0=22
  for(const [key,spec] of inputEntries){
    const id='in:'+key
    const node={
      id,nodeType:'input',title:'$'+key,subtitle:spec.type||'value',
      x:COL0,y:y0,width:NODE_W-16,height:54,at:[0,1],muted:false,solo:false,role:'input',
      ports:{in:[],out:[{id:'out',type:'input',label:key}]},
      meta:spec
    }
    nodes.push(node);nodeMap.set(id,node)
    y0+=54+14
  }
  if(anchorEntries.length){
    const id='root:anchors'
    const node={
      id,nodeType:'anchor',title:'Doc Anchors',subtitle:anchorEntries.map(([k])=>k).join(', '),
      x:COL0,y:y0,width:NODE_W-16,height:54,at:[0,1],muted:false,solo:false,role:'anchor',
      ports:{in:[],out:anchorEntries.map(([k])=>({id:k,type:'anchor',label:k}))},
      meta:doc.anchors
    }
    nodes.push(node);nodeMap.set(id,node)
    y0+=54+14
  }

  const layers=doc?.level==='composition'
    ?(doc.layers??[])
    :[{as:doc?.name||'effect',effect:doc,at:[0,1]}]
  const hasSolo=layers.some(l=>l.solo)
  let y1=22
  layers.forEach((layer,idx)=>{
    const id='layer:'+layer.as
    const at=layer.at??[0,1]
    const muted=Boolean(layer.mute)||(hasSolo&&!layer.solo)
    const node={
      id,nodeType:'layer',index:idx,title:layer.as,subtitle:docKindLabel(layer)+(layer.mod?' · mod':''),
      x:COL1,y:y1,width:NODE_W,height:NODE_H,at,muted,solo:Boolean(layer.solo),
      role:layer.mod?'mod':'layer',
      ports:{
        in:[{id:'in',type:'input',label:'with'},{id:'anchorIn',type:'anchor',label:'anchor'}],
        out:[{id:'out',type:'spawner',label:'layer'},{id:'anchorOut',type:'anchor',label:'origin'},{id:'event',type:'event',label:'events'}]
      },
      meta:layer
    }
    nodes.push(node);nodeMap.set(id,node)
    y1+=NODE_H+ROW_GAP
  })

  const outY=Math.max(48,Math.round((Math.max(y0,y1)-NODE_H)*0.5))
  const outNode={
    id:'out:master',nodeType:'output',title:doc?.name||'Composition',
    subtitle:`${layers.length} layer${layers.length===1?'':'s'} · ${(doc?.duration??2.5).toFixed(2)}s`,
    x:COL2,y:outY,width:NODE_W-10,height:74,at:[0,1],muted:false,solo:false,role:'output',
    ports:{in:[{id:'mix',type:'spawner',label:'composite'}],out:[]},
    meta:{duration:doc?.duration??2.5,palette:doc?.palette}
  }
  nodes.push(outNode);nodeMap.set(outNode.id,outNode)

  const portPos=(node,side,idx=0)=>({
    x:side==='out'?node.x+node.width:node.x,
    y:node.y+28+idx*16
  })

  // Connect $inputs via spec.bind or layer.with
  for(const [key,spec] of inputEntries){
    const fromNode=nodeMap.get('in:'+key)
    for(const b of spec.bind??[]){
      const m=String(b).match(/^layers\[(\*|\d+)\]/)
      if(!m)continue
      const targets=m[1]==='*'?layers:[layers[Number(m[1])]].filter(Boolean)
      for(const t of targets){
        const toNode=nodeMap.get('layer:'+t.as)
        if(!fromNode||!toNode)continue
        const p1=portPos(fromNode,'out',0),p2=portPos(toNode,'in',0)
        edges.push({id:`edge:bind:${key}:${t.as}`,fromNode:fromNode.id,fromPort:'out',toNode:toNode.id,toPort:'in',portType:'input',label:'$'+key,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
      }
    }
  }

  for(const layer of layers){
    const toNode=nodeMap.get('layer:'+layer.as)
    if(!toNode)continue
    for(const [wKey,wVal] of Object.entries(layer.with??{})){
      if(typeof wVal==='string'&&wVal.startsWith('$')){
        const fromNode=nodeMap.get('in:'+wVal.slice(1))
        if(fromNode){
          const eid=`edge:with:${fromNode.id}:${toNode.id}:${wKey}`
          if(!edges.some(e=>e.id===eid)){
            const p1=portPos(fromNode,'out',0),p2=portPos(toNode,'in',0)
            edges.push({id:eid,fromNode:fromNode.id,fromPort:'out',toNode:toNode.id,toPort:'in',portType:'input',label:wKey,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
          }
        }
      }
    }
    if(layer.anchor){
      const [srcName]=String(layer.anchor).split('.')
      const fromNode=nodeMap.get('layer:'+srcName)??nodeMap.get('root:anchors')
      if(fromNode&&fromNode!==toNode){
        const p1=portPos(fromNode,'out',fromNode.nodeType==='anchor'?0:1),p2=portPos(toNode,'in',1)
        edges.push({id:`edge:anchor:${fromNode.id}:${toNode.id}`,fromNode:fromNode.id,fromPort:'anchorOut',toNode:toNode.id,toPort:'anchorIn',portType:'anchor',label:layer.anchor,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
      }
    }
    const p1=portPos(toNode,'out',0),p2=portPos(outNode,'in',0)
    edges.push({id:`edge:mix:${toNode.id}`,fromNode:toNode.id,fromPort:'out',toNode:outNode.id,toPort:'mix',portType:'spawner',label:layer.at?`${layer.at[0].toFixed(2)}–${layer.at[1].toFixed(2)}`:'0–1',path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
  }

  return {
    level:doc?.level||'effect',
    tab:'composition',
    nodes,
    edges,
    inputs:inputEntries.map(([k,v])=>({key:k,...v})),
    width:720,
    height:Math.max(240,y0+20,y1+20)
  }
}

function buildSceneGraph(doc,schedule){
  const nodes=[],edges=[]
  const nodeMap=new Map()
  const NODE_W=192,NODE_H=80,COL0=24,COL1=266,COL2=516,ROW_GAP=18

  let y0=22,y1=22,y2=22
  const stageNode={
    id:'stage:main',nodeType:'stage',title:'Stage: '+(doc?.stage?.preset||'default'),
    subtitle:(doc?.fields?.length?`${doc.fields.length} field(s)`:'No fields')+' · '+(doc?.duration??4).toFixed(1)+'s',
    x:COL0,y:y0,width:NODE_W-12,height:58,at:[0,1],muted:false,solo:false,role:'stage',
    ports:{in:[],out:[{id:'stage',type:'anchor',label:'stage'}]},
    meta:doc?.stage??{}
  }
  nodes.push(stageNode);nodeMap.set(stageNode.id,stageNode)
  y0+=58+16

  const actors=doc?.actors??[]
  const hasSolo=actors.some(a=>a.solo)
  for(const [idx,actor] of actors.entries()){
    const id='actor:'+actor.as
    const muted=Boolean(actor.mute)||(hasSolo&&!actor.solo)
    const isSource=Boolean(actor.spawn||actor.rig)
    const x=isSource?COL0:COL1
    const y=isSource?y0:y1
    const node={
      id,nodeType:'actor',index:idx,title:actor.as,subtitle:docKindLabel(actor),
      x,y,width:NODE_W,height:NODE_H,at:actor.at??[0,1],muted,solo:Boolean(actor.solo),
      role:actor.rig?'rig':actor.spawn?'spawner':'actor',
      ports:{
        in:[{id:'action',type:'event',label:'action'},{id:'anchorIn',type:'anchor',label:'anchor'},{id:'with',type:'input',label:'with'}],
        out:[{id:'event',type:'event',label:'event'},{id:'spawn',type:'spawner',label:'spawn'},{id:'socket',type:'anchor',label:'socket'}]
      },
      meta:actor
    }
    nodes.push(node);nodeMap.set(id,node)
    if(isSource)y0+=NODE_H+ROW_GAP
    else y1+=NODE_H+ROW_GAP

    if(actor.spawn){
      const spId='spawn:'+actor.as
      const spNode={
        id:spId,nodeType:'spawn',title:`Spawn ×${actor.spawn.count??1}`,
        subtitle:`${actor.spawn.pattern||'fan'} · to ${Array.isArray(actor.spawn.to)?'vec3':(actor.spawn.to||'target')}`,
        x:COL1,y:y1,width:NODE_W,height:64,at:actor.at??[0,1],muted,solo:false,role:'spawner',
        ports:{in:[{id:'from',type:'spawner',label:'from'}],out:[{id:'to',type:'anchor',label:'to'}]},
        meta:actor.spawn
      }
      nodes.push(spNode);nodeMap.set(spId,spNode)
      y1+=64+ROW_GAP
    }
  }

  for(const [li,lk] of (doc?.links??[]).entries()){
    if(!lk.spawn)continue
    const lsId='linkspawn:'+li
    const lsNode={
      id:lsId,nodeType:'linkSpawn',title:'Link Burst #'+(li+1),
      subtitle:(lk.on||'')+' → '+(lk.spawn.use||lk.spawn.effect?.render?.kind||'burst'),
      x:COL1,y:y1,width:NODE_W,height:62,at:[0,1],muted:false,solo:false,role:'spawner',
      ports:{in:[{id:'on',type:'event',label:'trigger'}],out:[{id:'out',type:'spawner',label:'burst'}]},
      meta:lk
    }
    nodes.push(lsNode);nodeMap.set(lsId,lsNode)
    y1+=62+ROW_GAP
  }

  const outcomeData=schedule?.outcome??doc?.outcome
  const outRes=(outcomeData?.result||'protect').toUpperCase()
  const outcomeNode={
    id:'outcome:gate',nodeType:'outcome',title:`Outcome: ${outRes}`,
    subtitle:outcomeData?.rule==='integrity'?`Barrier: ${outcomeData.barrier||'—'}`:'Free scene',
    x:COL2,y:y2,width:NODE_W-6,height:72,at:[0,1],muted:false,solo:false,role:'outcome',
    ports:{in:[{id:'barrier',type:'event',label:'integrity'}],out:[]},
    meta:outcomeData??{}
  }
  nodes.push(outcomeNode);nodeMap.set(outcomeNode.id,outcomeNode)
  y2+=72+ROW_GAP

  const camNode={
    id:'camera:postfx',nodeType:'camera',title:'Camera & PostFX',
    subtitle:`${doc?.shots?.length??0} shot(s) · ${doc?.timeWarp?.length??0} warp · ${doc?.postFx?.length??0} fx`,
    x:COL2,y:y2,width:NODE_W-6,height:68,at:[0,1],muted:false,solo:false,role:'camera',
    ports:{in:[{id:'aim',type:'anchor',label:'aim'}],out:[]},
    meta:{shots:doc?.shots,timeWarp:doc?.timeWarp,postFx:doc?.postFx}
  }
  nodes.push(camNode);nodeMap.set(camNode.id,camNode)
  y2+=68+ROW_GAP

  const portPos=(node,side,idx=0)=>({
    x:side==='out'?node.x+node.width:node.x,
    y:node.y+28+idx*16
  })

  for(const actor of actors){
    const aNode=nodeMap.get('actor:'+actor.as)
    if(!aNode)continue
    if(actor.anchor){
      const srcName=String(actor.anchor).split('.')[0]
      const srcNode=nodeMap.get('actor:'+srcName)??stageNode
      const p1=portPos(srcNode,'out',srcNode.nodeType==='stage'?0:2),p2=portPos(aNode,'in',1)
      edges.push({id:`edge:anchor:${actor.as}`,fromNode:srcNode.id,fromPort:'socket',toNode:aNode.id,toPort:'anchorIn',portType:'anchor',label:actor.anchor,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
    }
    if(actor.spawn){
      const spNode=nodeMap.get('spawn:'+actor.as)
      if(spNode){
        const p1=portPos(aNode,'out',1),p2=portPos(spNode,'in',0)
        edges.push({id:`edge:spawn:${actor.as}`,fromNode:aNode.id,fromPort:'spawn',toNode:spNode.id,toPort:'from',portType:'spawner',label:'spawn',path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
        if(typeof actor.spawn.to==='string'){
          const targetNode=nodeMap.get('actor:'+actor.spawn.to.split('.')[0])
          if(targetNode&&targetNode!==spNode){
            const s1=portPos(spNode,'out',0),s2=portPos(targetNode,'in',1)
            edges.push({id:`edge:spawnto:${actor.as}`,fromNode:spNode.id,fromPort:'to',toNode:targetNode.id,toPort:'anchorIn',portType:'anchor',label:actor.spawn.to,path:bezierPath(s1.x,s1.y,s2.x,s2.y)})
          }
        }
      }
    }
  }

  for(const [li,lk] of (doc?.links??[]).entries()){
    const [srcActor,srcEv]=String(lk.on||'').split('.')
    const fromNode=nodeMap.get('actor:'+srcActor)
    if(!fromNode)continue
    if(lk.do){
      const [dstActor,dstAct]=String(lk.do).split('.')
      const toNode=nodeMap.get('actor:'+dstActor)
      if(toNode){
        const p1=portPos(fromNode,'out',0),p2=portPos(toNode,'in',0)
        edges.push({id:`edge:link:${li}`,fromNode:fromNode.id,fromPort:'event',toNode:toNode.id,toPort:'action',portType:'event',label:`${srcEv} → ${dstAct}`,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
      }
    }
    if(lk.spawn){
      const lsNode=nodeMap.get('linkspawn:'+li)
      if(lsNode){
        const p1=portPos(fromNode,'out',0),p2=portPos(lsNode,'in',0)
        edges.push({id:`edge:linkspawn:${li}`,fromNode:fromNode.id,fromPort:'event',toNode:lsNode.id,toPort:'on',portType:'spawner',label:srcEv,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
      }
    }
  }

  if(outcomeData?.barrier){
    const bNode=nodeMap.get('actor:'+outcomeData.barrier)
    if(bNode){
      const p1=portPos(bNode,'out',0),p2=portPos(outcomeNode,'in',0)
      edges.push({id:'edge:outcome:barrier',fromNode:bNode.id,fromPort:'event',toNode:outcomeNode.id,toPort:'barrier',portType:'event',label:outRes,path:bezierPath(p1.x,p1.y,p2.x,p2.y)})
    }
  }

  return {
    level:doc?.level||'scene',
    tab:'scene',
    nodes,
    edges,
    inputs:Object.entries(doc?.inputs??{}).map(([k,v])=>({key:k,...v})),
    width:736,
    height:Math.max(250,y0+20,y1+20,y2+20)
  }
}

export function buildGraphModel(doc,tab='auto',schedule=null){
  const resolvedTab=tab==='auto'?(doc?.level==='scene'?'scene':'composition'):tab
  if(resolvedTab==='scene')return buildSceneGraph(doc||{level:'scene',actors:[]},schedule)
  return buildCompositionGraph(doc||{level:'effect'})
}

export function createNodeGraphDrawer({stageEl,getDoc,getState,getSchedule,getTime,getDuration,onSeek,onMutateDoc,onToggleStateLayer,onClose}={}){
  const drawer=typeof document!=='undefined'?document.createElement('section'):null
  let open=false
  let tab='auto'
  let selectedId=null
  let model=null

  if(drawer&&stageEl){
    drawer.id='nodeGraphDrawer'
    drawer.className='studioDrawer paper'
    drawer.hidden=true
    drawer.setAttribute('aria-label','Node Graph Inspector')
    stageEl.appendChild(drawer)

    drawer.addEventListener('click',e=>{
      const btn=e.target.closest('[data-ng]')
      if(btn){
        const [act,arg]=btn.dataset.ng.split(':')
        if(act==='close'){setOpen(false);onClose?.();return}
        if(act==='tab'){tab=arg;render();return}
        if(act==='mute'||act==='solo'){toggleNodeFlag(arg,act);return}
        if(act==='jump'){
          const node=model?.nodes.find(n=>n.id===arg)
          if(node){
            const span=getDuration?.()||4
            onSeek?.((node.at?.[0]??0)*span+0.0001)
          }
          return
        }
      }
      const card=e.target.closest('[data-node-id]')
      if(card){
        selectedId=card.dataset.nodeId
        const node=model?.nodes.find(n=>n.id===selectedId)
        if(node&&node.at){
          const span=getDuration?.()||4
          onSeek?.(node.at[0]*span+0.0001)
        }
        render()
      }
    })
  }

  function currentDocForGraph(){
    const doc=getDoc?.()
    if(doc)return doc.resolved??doc.raw??doc
    const s=getState?.()
    if(!s)return {level:'effect',name:'Effect',duration:4,render:{kind:'classic'}}
    const layers=[{as:s.short||'main',effect:{level:'effect',render:{kind:s.kind}},at:[0,1],mute:s.main===false}]
    for(const m of s.mods??[])layers.push({as:m,mod:true,effect:{level:'effect',render:{kind:m}},at:[0,1]})
    return {level:layers.length>1?'composition':'effect',name:s.short||'Effect',duration:s.duration||4,palette:s.colors,layers,render:{kind:s.kind}}
  }

  function toggleNodeFlag(nodeId,flag){
    const docObj=getDoc?.()
    if(!docObj?.raw){
      if(nodeId.startsWith('layer:')&&flag==='mute')onToggleStateLayer?.(nodeId.slice(6))
      return
    }
    const next=structuredClone(docObj.raw)
    const name=nodeId.replace(/^(layer|actor):/,'')
    const list=next.level==='scene'?next.actors:next.layers
    const target=list?.find(x=>x.as===name)
    if(!target)return
    target[flag]=!target[flag]
    onMutateDoc?.(next)
  }

  function render(){
    if(!drawer||!open)return
    const doc=currentDocForGraph()
    const sched=getSchedule?.()??null
    const activeTab=tab==='auto'?(doc?.level==='scene'?'scene':'composition'):tab
    model=buildGraphModel(doc,activeTab,sched)
    const dur=Math.max(1e-5,getDuration?.()||doc?.duration||4)
    const p=Math.max(0,Math.min(1,(getTime?.()||0)/dur))
    const selected=model.nodes.find(n=>n.id===selectedId)??model.nodes[0]??null

    const wiresHtml=model.edges.map(e=>`<path class="ngWire ngPort-${e.portType}" d="${e.path}"><title>${esc(e.label)}</title></path>`).join('')
    const nodesHtml=model.nodes.map(n=>{
      const active=!n.muted&&p>=(n.at?.[0]??0)-1e-5&&p<=(n.at?.[1]??1)+1e-5
      const canToggle=n.nodeType==='layer'||n.nodeType==='actor'
      const badge=n.role==='outcome'?(n.title.includes('BREAK')?'break':'protect'):''
      return `<div class="ngNode ${active?'active':''} ${n.muted?'muted':''} ${selected?.id===n.id?'selected':''} ${badge}" data-node-id="${esc(n.id)}" style="left:${n.x}px;top:${n.y}px;width:${n.width}px;height:${n.height}px">
        <div class="ngNodeHead">
          <span class="ngNodeTitle" title="${esc(n.title)}">${esc(n.title)}</span>
          ${canToggle?`<span class="ngMS">
            <button type="button" class="ngTiny ${n.muted?'on':''}" data-ng="mute:${esc(n.id)}" title="Mute">M</button>
            <button type="button" class="ngTiny ${n.solo?'on':''}" data-ng="solo:${esc(n.id)}" title="Solo">S</button>
          </span>`:''}
        </div>
        <div class="ngNodeSub">${esc(n.subtitle)}</div>
        <div class="ngNodeFoot">
          <span>${n.at?`[${n.at[0].toFixed(2)}, ${n.at[1].toFixed(2)}]`:''}</span>
          <span class="ngPorts">${n.ports.in.map(pt=>`<i class="ngDot ngPort-${pt.type}" title="${esc(pt.label)}"></i>`).join('')}${n.ports.out.map(pt=>`<i class="ngDot ngPort-${pt.type}" title="${esc(pt.label)}"></i>`).join('')}</span>
        </div>
      </div>`
    }).join('')

    const detailHtml=selected?`<b>${esc(selected.title)}</b> <span>${esc(selected.subtitle)}</span>`+
      (selected.at?`<button type="button" class="action ngJump" data-ng="jump:${esc(selected.id)}">Seek ${((selected.at[0]??0)*dur).toFixed(2)}s</button>`:''):'<span>Click a node to inspect</span>'

    drawer.innerHTML=`<header class="drawerHead">
      <strong>Node Graph Inspector</strong>
      <div class="drawerTabs" role="tablist">
        <button type="button" class="seg ${activeTab==='composition'?'active':''}" data-ng="tab:composition">Composition Layers</button>
        <button type="button" class="seg ${activeTab==='scene'?'active':''}" data-ng="tab:scene">Scene Graph</button>
      </div>
      <div class="ngLegend">
        <span class="ngLeg event">Event</span>
        <span class="ngLeg anchor">Anchor</span>
        <span class="ngLeg input">Input</span>
        <span class="ngLeg spawner">Spawner</span>
      </div>
      <button type="button" class="flat" data-ng="close" aria-label="Close Node Graph">×</button>
    </header>
    <div class="ngViewport">
      <div class="ngCanvas" style="width:${model.width}px;height:${model.height}px">
        <svg class="ngSvg" width="${model.width}" height="${model.height}" viewBox="0 0 ${model.width} ${model.height}">${wiresHtml}</svg>
        ${nodesHtml}
      </div>
    </div>
    <footer class="ngFooter">${detailHtml}</footer>`
  }

  function sync(){
    if(!open||!drawer)return
    const dur=Math.max(1e-5,getDuration?.()||4)
    const p=Math.max(0,Math.min(1,(getTime?.()||0)/dur))
    for(const el of drawer.querySelectorAll('.ngNode')){
      const node=model?.nodes.find(n=>n.id===el.dataset.nodeId)
      if(!node)continue
      el.classList.toggle('active',!node.muted&&p>=(node.at?.[0]??0)-1e-5&&p<=(node.at?.[1]??1)+1e-5)
    }
  }

  function setOpen(next){
    open=Boolean(next)
    if(drawer)drawer.hidden=!open
    if(open)render()
  }

  return {
    setOpen,
    toggle(){setOpen(!open);return open},
    refresh(){if(open)render()},
    sync,
    get open(){return open},
    dispose(){drawer?.remove()}
  }
}
