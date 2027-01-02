import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import * as api from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import * as atlas from '../src/export/atlas.js'
import {base64,attributes,rbxmx,script} from '../src/export/ports/roblox/rbxmx.js'
import {isNative,sheetsFor} from '../src/export/ports/roblox/rules.js'
import {tile,windowOf} from '../src/export/ports/roblox/framing.js'
import {lift,lifted,matte} from '../src/export/ports/roblox/matte.js'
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

// A round spot of light, 0 to 1 from the top left corner of the picture.
const spot=(width,height,spots,color=[250,120,20,255])=>{
  const data=new Uint8Array(width*height*4)
  for(const [x,y,r] of spots)for(let j=0;j<height;j++)for(let i=0;i<width;i++)if(Math.hypot(i-x*width,j-y*height)<r*height)data.set(color,(j*width+i)*4)
  return {width,height,data}
}
test('a glance finds the square that holds the whole take',()=>{
  const glance={width:426,height:240,window:{x:0,y:0,size:2.4}},look=(...lists)=>windowOf(lists.map(l=>spot(426,240,l)),glance)
  // A bolt that flies through the lower half and bursts further right.
  const flight=look([[.4,.6,.02]],[[.5,.6,.02]],[[.6,.6,.03]])
  assert.ok(!flight.round&&Math.abs(flight.x)<.05&&Math.abs(flight.y-.24)<.05,'the middle of the path')
  assert.ok(flight.size>.2*426/240*2.4&&flight.size<1.3,'both ends are inside')
  assert.equal(look([[.5,.5,.005]]).size,.4,'a spark is not blown up without end')
  // Rain is everywhere: what the editor shows is kept, and the corners fade.
  const rain=look([[.1,.5,.3],[.5,.5,.6],[.9,.5,.3]])
  assert.ok(rain.round&&rain.size<=2.1&&Math.abs(rain.x)<.01)
  assert.deepEqual(look([]),{x:0,y:0,size:1})
})
test('a tile fades at its borders, and in a circle when the light goes on',()=>{
  const side=60,whole=spot(240,240,[[.5,.5,1]]),alpha=(t,x,y)=>t.data[(y*side+x)*4+3]
  const tiles=[tile(whole,side),tile(whole,side,true)]
  for(const t of tiles){
    for(let i=0;i<side;i++)for(const [x,y] of [[i,0],[i,side-1],[0,i],[side-1,i]])assert.ok(alpha(t,x,y)<40,'a hard edge')
    assert.equal(alpha(t,30,30),255)
    assert.deepEqual([...t.data.slice((30*side+30)*4,(30*side+30)*4+3)],[250,120,20])
  }
  assert.ok(alpha(tiles[0],7,7)>200&&alpha(tiles[1],7,7)===0)
})
test('the matte shows over black what the editor shows, and lifts what Roblox darkens',()=>{
  // Glow with little alpha, dark smoke, grain of the film, nothing.
  const clear=Uint8Array.from([255,200,90,40, 20,20,20,200, 0,0,0,0, 0,0,0,0]),black=Uint8Array.from([120,90,40,255, 16,16,16,255, 4,4,4,255, 0,0,0,255])
  matte(clear,black)
  const over=(data,o)=>[0,1,2].map(k=>data[o+k]*data[o+3]/255),near=(a,b)=>a.forEach((x,k)=>assert.ok(Math.abs(x-b[k])<2,a+' '+b))
  near(over(clear,0),[120,90,40])
  assert.equal(clear[7],200,'smoke covers as much as before')
  assert.deepEqual([...clear.slice(8)],[0,0,0,0,0,0,0,0])
  // A dim tile gets more light, its colour and its cover stay.
  const dim=lift(Uint8Array.from([255,128,0,24, 20,20,20,200, 250,250,250,250, 0,0,0,0]))
  near(over(dim,0),[lifted(24),lifted(24)/2,0])
  near(over(dim,4),[1,1,1].map(()=>lifted(20*200/255)))
  assert.deepEqual([dim[7],...dim.slice(12)],[200,0,0,0,0])
  assert.ok(lifted(24)>34&&Math.abs(lifted(160)-160)<1)
})

test('a 2D export is a flipbook of 1024 px that plays where the part stands',async()=>{
  for(const columns of [2,4,8]){
    const result=await api.exportDoc('fx:1','roblox',{unpack:true,frames,columns,robloxMode:'2d'}),sheets=sheetsFor(columns)(result.spec.duration)
    const files=Object.fromEntries(result.files.slice(1).map(f=>[f.name.replace(/^[^/]+\//,''),f.data])),model=files['EteruEffect.rbxmx']
    well(model)
    const names=sheets===1?['atlas.png']:Array.from({length:sheets},(_,i)=>'atlas-'+(i+1)+'.png')
    assert.deepEqual(Object.keys(files).filter(n=>n.endsWith('.png')),names)
    for(const name of names)assert.deepEqual(api.pngSize(files[name]),{width:1024,height:1024})
    assert.equal(model.split('<token name="FlipbookLayout">'+Math.log2(columns)+'</token>').length-1,sheets)
    assert.equal(model.split('<Item class="ParticleEmitter"').length-1,sheets)
    assert.match(files['README.md'],/asset id/)
    // A particle is twice as wide as its Size, and an emitter in a part starts
    // it anywhere inside (both seen in Studio 0.751).
    const width=+model.match(/WIDTH, ACROSS, UP = ([\d.]+)/)[1],size=+model.match(/name="Size">0 ([\d.]+)/)[1]
    assert.ok(Math.abs(width-2*size)<.01,width+' '+size)
    assert.match(model,/<Item class="Attachment"[\s\S]*<Item class="ParticleEmitter"/)
  }
  await assert.rejects(api.exportDoc('fx:4767','roblox',{frames,columns:6}),/4 × 4 or 8 × 8/)
  await assert.rejects(api.exportDoc('fx:4767','roblox',{frames,size:384}),/1024 px/)
})
test('one picture hands over to the next without a gap, and a long take gets more of them',()=>{
  const s=defaultState(2),png=new Uint8Array(),lives=(spec,count)=>{
    const model=atlas.portFiles(s,spec,Array(count).fill(png),'roblox')[0].data
    return [...model.matchAll(/name="Lifetime">([\d.]+)[\s\S]*?name="Transparency">([\d. ]+)</g)].map(([,life,keys])=>[+life,keys.trim().split(/ +/).map(Number)])
  }
  const spec={...atlas.layout(s,{size:128,columns:8}),duration:6}
  const [[once,plain]]=lives({...spec,loop:false},1),[[loop,faded]]=lives({...spec,loop:true},1)
  assert.equal(once,6)
  assert.deepEqual([plain[1],plain.at(-2)],[0,0])
  assert.ok(loop>6.05&&loop<6.2,'the next turn begins before this one ends')
  assert.deepEqual([faded[1],faded.at(-2)],[1,1])
  const four=lives({...spec,loop:false},4)
  assert.deepEqual(four.map(([life])=>life>1.5),[true,true,true,false])
  assert.deepEqual([four[0][1][1],four[1][1][1],four[3][1].at(-2)],[0,1,0])
  const count=(seconds,columns)=>sheetsFor(columns)(seconds)
  assert.deepEqual([count(3,8),count(8,8),count(9,8),count(17,8),count(90,8),count(3,4)],[1,1,2,3,12,4])
  const long=atlas.layout({...s,duration:9*s.energy*s.rate},{size:128,columns:8,sheets:sheetsFor(8)})
  assert.deepEqual([long.sheets,long.frames],[2,128])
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
    ;(get(key) as HTMLInputElement).value=value
    get(key).dispatchEvent(new (document.defaultView.Event)('change',{bubbles:true}))
  }
  return {dialog,get,pick,asked,bake:()=>media.bake(s,{configure(){},invalidate(){}})}
}
test('the export form offers what Roblox can read and gives the old choice back',async t=>{
  const {dialog,get,pick}=form(t,2)
  const hint=dialog.querySelector('.hint').textContent
  pick('target','roblox')
  assert.equal((get('size') as HTMLInputElement).value,'512')
  assert.equal((get('size') as HTMLButtonElement).disabled,true)
  assert.deepEqual([...get('columns').querySelectorAll('option')].filter(o=>!o.disabled).map(o=>o.value),['2','4','8'])
  assert.match(dialog.querySelector('#outBudget').textContent,/1024² px/)
  assert.match(dialog.querySelector('.hint').textContent,/asset id/)
  pick('columns','4')
  assert.equal((get('size') as HTMLInputElement).value,'256')
  pick('target','unity')
  assert.equal((get('size') as HTMLInputElement).value,'384')
  assert.equal((get('columns') as HTMLInputElement).value,'8')
  assert.equal((get('size') as HTMLButtonElement).disabled,false)
  assert.equal(dialog.querySelector('.hint').textContent,hint)
})
for(const id of [2,419,4868,5182])test('the animated mesh keeps its loop control for #'+id,async t=>{
  const {dialog,get,pick,asked,bake}=form(t,id)
  pick('target','roblox3d')
  for(const key of ['columns','size','view','blend'])assert.equal((get(key) as HTMLButtonElement).disabled,true,key)
  assert.equal(!!(get('loop') as HTMLButtonElement).disabled,false)
  assert.match(dialog.querySelector('.hint').textContent,/moving vertices/)
  await bake()
  assert.equal(asked[0].target,'roblox')
  assert.equal(asked[0].robloxMode,'3d')
  assert.ok(!asked[0].native)
})

test('the full phoenix also offers the hand-authored Luau player',async t=>{
  const {dialog,get,pick,asked,bake}=form(t,419)
  pick('target','phoenix')
  for(const key of ['columns','size','view','loop','blend'])assert.equal((get(key) as HTMLButtonElement).disabled,true,key)
  assert.equal(!!(get('target') as HTMLButtonElement).disabled,false)
  assert.match(dialog.querySelector('.hint').textContent,/real 3D/)
  await bake()
  assert.equal(asked[0].native,true)
})
