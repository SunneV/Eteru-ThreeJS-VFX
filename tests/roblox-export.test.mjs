import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import * as api from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import * as atlas from '../src/export/atlas.js'
import {base64,attributes,rbxmx,script} from '../src/export/ports/roblox/rbxmx.js'
import {isNative} from '../src/export/ports/roblox/rules.js'
import {framed,squareOf,wideFrame} from '../src/export/ports/roblox/framing.js'
import {pictures,turned} from '../src/export/ports/roblox/pictures/index.js'
import {decodePng} from '../src/export/png.js'
import {delivery} from '../src/ui/delivery.js'
import {btn} from '../src/ui/editorButtons.js'
import {icon} from '../src/ui/icons.js'
import {escapeHtml} from '../src/ui/dom.js'

const text=data=>typeof data==='string'?data:new TextDecoder().decode(data)
const frames=async({times,width,height})=>times.map(()=>({width,height,data:new Uint8Array(width*height*4).fill(90)}))
const unpacked=result=>Object.fromEntries(result.files.slice(1).map(f=>[f.name.replace(/^[^/]+\//,''),text(f.data)]))
const well=xml=>{
  const open=[]
  for(const [,close,name,self] of xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g,'').matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)){
    if(close)assert.equal(open.pop(),name)
    else if(!self)open.push(name)
  }
  assert.deepEqual(open,[])
}

test('the model file names types, escapes text and keeps scripts whole',()=>{
  assert.equal(base64(new Uint8Array([1,2,3,4])),Buffer.from([1,2,3,4]).toString('base64'))
  assert.deepEqual([...attributes({On:true})],[1,0,0,0,2,0,0,0,79,110,3,1])
  const xml=rbxmx([script('Script','A & B','local a = "]]>" -- <b>')])
  well(xml)
  assert.match(xml,/<string name="Name">A &amp; B<\/string>/)
  assert.ok(xml.includes(']]]]><![CDATA[>'),'the end mark of CDATA is split')
  assert.throws(()=>script('Script','Long','x'.repeat(200001)),/200,000/)
})

test('the phoenix is a native effect with its own flight, and no frame is baked',async()=>{
  const never=()=>assert.fail('a native export draws no frames')
  const result=await api.exportDoc(await api.resolve('fx:419'),'roblox',{unpack:true,frames:never})
  assert.match(result.files[0].name,/419-roblox\.zip$/)
  assert.ok(Buffer.from(result.files[0].data).includes('EteruPhoenix.rbxmx'))
  const files=unpacked(result),model=files['EteruPhoenix.rbxmx'],look=files['src/Phoenix/Look.luau']
  well(model)
  for(const name of ['Pad','Show','Phoenix','Look','Pictures','Kit','Bird','Ground','Sky','Disc','Sparks','Camera','Flight','Body','Wings1'])assert.ok(model.includes('<string name="Name">'+name+'</string>'),name)
  assert.ok(!/rbxassetid:\/\/\d|http:\/\/(?!www\.w3|www\.roblox\.com\/roblox\.xsd)/.test(model),'no uploaded asset')
  assert.match(look,/seed = 419,/)
  assert.match(look,/deep = Color3\.fromRGB\(238, 52, 18\)/)
  for(const [name,data] of Object.entries(files))if(name.endsWith('.luau'))assert.ok(data.length<200000,name)
})

test('seed, colours, size and tempo reach the native package',async()=>{
  const base=unpacked(await api.exportDoc('fx:419','roblox',{unpack:true}))
  const doc=structuredClone(await api.resolve('fx:419'))
  const other=unpacked(await api.exportDoc({...doc,seed:3,palette:['#102030','#405060','#708090']},'roblox',{unpack:true}))
  assert.match(other['src/Phoenix/Look.luau'],/seed = 3,[\s\S]*Color3\.fromRGB\(16, 32, 48\)/)
  assert.notEqual(base['src/Phoenix/Flight/Body.luau'],other['src/Phoenix/Flight/Body.luau'])
  const attribute=(files,name)=>{
    const data=Buffer.from(files['EteruPhoenix.rbxmx'].match(/AttributesSerialize">(.*?)</)[1],'base64')
    return data.readDoubleLE(data.indexOf(name)+name.length+1)
  }
  const fast=unpacked(await api.exportDoc('fx:419','roblox',{unpack:true,settings:{rate:1.5,scale:2}}))
  assert.deepEqual(['Speed','Scale'].map(name=>attribute(base,name)),[1,1])
  assert.deepEqual(['Speed','Scale'].map(name=>attribute(fast,name)),[1.5,2])
})

test('the package brings the pictures that its scripts ask for',async()=>{
  const {files}=await api.exportDoc('fx:419','roblox',{unpack:true}),named=name=>files.find(f=>f.name.endsWith('/'+name))?.data
  const ids=text(named('src/Phoenix/Pictures.luau')),scripts=files.filter(f=>f.name.endsWith('.luau')).map(f=>text(f.data)).join('\n')
  for(const name of Object.keys(pictures)){
    const {width,height}=api.pngSize(named('pictures/Eteru'+name+'.png'))
    assert.ok(width<=1024&&height<=1024&&width%64===0&&height%64===0,name)
    assert.match(ids,new RegExp('^\\t'+name+' = 0,','m'))
    assert.match(scripts,new RegExp('"'+name+'"'),name+' is drawn')
  }
  assert.match(text(named('README.md')),/Asset Manager/)
  // Studio leaves a bloom of strength 0 in old places: it is no reason to add none.
  assert.match(scripts,/effect:IsA\("BloomEffect"\) and effect\.Enabled and effect\.Intensity > 0/)
  // A Beam starts at the top of its picture (seen in Studio 0.751): the narrow
  // burning end of a feather lies below, a flame of a particle stands upright.
  const cover=async(name,from,to)=>{
    const {width,height,data}=await decodePng(named('pictures/Eteru'+name+'.png'))
    let sum=0
    for(let y=Math.floor(from*height);y<to*height;y++)for(let x=0;x<width;x++)sum+=data[(y*width+x)*4+3]
    return sum
  }
  assert.ok(await cover('Feather',0,.15)>1.3*await cover('Feather',.85,1))
  const small={width:1,height:2,data:Uint8Array.from([1,2,3,4,5,6,7,8])}
  assert.deepEqual([...turned(small).data],[5,6,7,8,1,2,3,4])
})

test('a painted picture is not blank and keeps the colours of the record',()=>{
  const look={deep:[.8,.03,.01],body:[1,.3,.01],glow:[1,.9,.35],pattern:4},record={seed:4,storm:[1,1,1,1],signs:9,star:[7,3]}
  const blue={...look,deep:[.01,.03,.8],body:[.01,.3,1],glow:[.35,.9,1]}
  const mean=({data})=>{
    const sum=[0,0,0,0]
    for(let i=0;i<data.length;i+=4){sum[3]+=data[i+3];for(let k=0;k<3;k++)sum[k]+=data[i+k]*data[i+3]}
    return [...sum.slice(0,3).map(x=>x/sum[3]),sum[3]/(data.length/4)]
  }
  for(const name of ['Covert','Scales','Flame','Glow','Streak']){
    const warm=mean(pictures[name].paint(look,record)),cold=mean(pictures[name].paint(blue,record))
    assert.ok(warm[3]>20&&warm[0]>warm[2]&&cold[2]>cold[0],name+' '+warm+' / '+cold)
  }
})

test('a flipbook holds the whole take and its borders fade',()=>{
  const side=60,{width,height}=wideFrame(side)
  // A bolt that flies through the lower half and bursts near the right edge.
  const list=[.1,.5,.9].map(at=>{
    const data=new Uint8Array(width*height*4),cx=width*at,cy=height*.7
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(Math.hypot(x-cx,y-cy)<6)data.set([250,120,20,255],(y*width+x)*4)
    return {data}
  })
  const square=squareOf(list,{width,height}),cut=framed(list,side)
  assert.ok(square.x<=width*.1-6&&square.x+square.size>=width*.9+6,'both ends are inside')
  assert.ok(cut.frame.size>1&&cut.frame.middle>0&&cut.frame.middle<1)
  for(const {data} of cut.list){
    let seen=0
    for(let i=0;i<side;i++)for(const o of [i,(side-1)*side+i,i*side,i*side+side-1])assert.ok(data[o*4+3]<40,'a hard edge')
    for(let i=3;i<data.length;i+=4)seen=Math.max(seen,data[i])
    assert.ok(seen>200,'the bolt is there')
  }
  const empty=framed([{data:new Uint8Array(width*height*4)}],side)
  assert.ok(empty.list[0].data.every(x=>x===0))
})

test('every other effect is a flipbook of 1024 px with an emitter',async()=>{
  for(const columns of [4,8]){
    const result=await api.exportDoc('fx:4767','roblox',{unpack:true,frames,columns})
    const files=Object.fromEntries(result.files.slice(1).map(f=>[f.name.replace(/^[^/]+\//,''),f.data])),model=files['EteruEffect.rbxmx']
    well(model)
    assert.deepEqual(api.pngSize(files['atlas.png']),{width:1024,height:1024})
    assert.match(model,new RegExp('<token name="FlipbookLayout">'+(columns===8?3:2)+'</token>'))
    assert.match(model,/<Item class="ParticleEmitter"/)
    assert.match(files['README.md'],/asset id/)
  }
  await assert.rejects(api.exportDoc('fx:4767','roblox',{frames,columns:6}),/4 × 4 or 8 × 8/)
  await assert.rejects(api.exportDoc('fx:4767','roblox',{frames,size:384}),/1024 px/)
})

test('a take longer than a Roblox particle is shortened and says so',()=>{
  const s=defaultState(2),spec={...atlas.layout(s,{size:128,columns:8}),duration:31}
  const files=Object.fromEntries(atlas.portFiles(s,spec,new Uint8Array(),'roblox').map(f=>[f.name,f.data]))
  assert.match(files['EteruEffect.rbxmx'],/<NumberRange name="Lifetime">20 20 </)
  assert.match(files['README.md'],/plays faster/)
})

test('only a plain phoenix is native: a composition around it is baked',()=>{
  const s=defaultState(419)
  assert.equal(isNative(s),true)
  assert.equal(isNative(s,{level:'effect'}),true)
  assert.equal(isNative(s,{level:'composition'}),false)
  assert.equal(isNative({...s,main:false}),false)
  assert.equal(isNative(defaultState(2)),false)
})

function form(t,id,capture=null){
  const {document,HTMLSelectElement}=parseHTML('<main><section></section></main>'),dialog=document.querySelector('section'),asked=[]
  // linkedom reads the value of a select but does not set it.
  Object.defineProperty(HTMLSelectElement.prototype,'value',{configurable:true,
    get(){return this.querySelector('option[selected]')?.value},
    set(value){for(const option of this.querySelectorAll('option'))option.toggleAttribute('selected',option.value===value)}})
  const media=delivery({btn,icon,esc:escapeHtml,dialog,loadEncoder:async()=>({makePort(_s,_stage,options){asked.push(options);media.cancel()}}),
    showModal(_type,_title,_image,html){dialog.innerHTML=html}})
  t.after(()=>media.dispose())
  const s=defaultState(id),get=key=>dialog.querySelector('[data-output="'+key+'"]')
  media.setup('ports',s,null,false,capture)
  const pick=(key,value)=>{
    get(key).value=value
    get(key).dispatchEvent(new (document.defaultView.Event)('change',{bubbles:true}))
  }
  return {dialog,get,pick,asked,bake:()=>media.bake(s,{configure(){},invalidate(){}})}
}
test('the export form offers what Roblox can read and gives the old choice back',async t=>{
  const {dialog,get,pick}=form(t,2)
  const hint=dialog.querySelector('.hint').textContent
  pick('target','roblox')
  assert.equal(get('size').value,'128')
  assert.equal(get('size').disabled,true)
  assert.deepEqual([...get('columns').querySelectorAll('option')].filter(o=>!o.disabled).map(o=>o.value),['4','8'])
  assert.match(dialog.querySelector('#outBudget').textContent,/1024² px/)
  assert.match(dialog.querySelector('.hint').textContent,/asset id/)
  pick('columns','4')
  assert.equal(get('size').value,'256')
  pick('target','unity')
  assert.equal(get('size').value,'384')
  assert.equal(get('columns').value,'8')
  assert.equal(get('size').disabled,false)
  assert.equal(dialog.querySelector('.hint').textContent,hint)
})
test('the form of the phoenix leaves only the engine to choose and asks for the native package',async t=>{
  const {dialog,get,pick,asked,bake}=form(t,419)
  pick('target','roblox')
  for(const key of ['columns','size','view','loop','blend'])assert.equal(get(key).disabled,true,key)
  assert.equal(!!get('target').disabled,false)
  assert.match(dialog.querySelector('.hint').textContent,/real 3D/)
  await bake()
  assert.equal(asked[0].native,true)
})
