import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import '../src/runtime.js'
import {settings} from '../src/api/index.js'
import {defaultState} from '../src/api/state.js'
import {byId} from '../src/catalog/collection.js'
import {disposeTree} from '../src/core/dispose.js'
import {cameraOf,runtimeOf} from '../src/core/registry.js'
import {coloursOf,INK,nameOf,placed} from '../src/packs/flags/greeting.js'
import {LONG,MIDDLE,SHOW,TALL} from '../src/packs/flags/timing.js'
import {TITLE} from '../src/packs/wonders/midnight/timing.js'
import {pageOf} from '../src/packs/wonders/midnight/title.js'
import {countries,isBlack} from '../src/shared/flags/countries.js'
import {canWrite,greetingOf,greetings,penned,setText} from '../src/shared/writing/index.js'

const names=['Smoke behind the letters','Letters','Sparks of the letters'],copies=m=>m.geometry.instanceCount
const nameText=code=>setText(nameOf(code),{space:.12})
function built(patch,id=4966){
  const state={...defaultState(id),lod:0,...patch},root=new Group(),tick=runtimeOf(state.kind).render(root,state),meshes=[]
  tick(3,0,0)
  root.traverse((o:RenderNode)=>{if(o.isMesh)meshes.push(o)})
  return {meshes,own:meshes.filter(m=>names.includes(m.name)),free(){tick.dispose();disposeTree(root)}}
}

test('64 countries have their greeting, and every line of it has strokes',()=>{
  assert.equal(countries.length,64)
  assert.deepEqual([...greetings.keys()].sort(),[...countries].sort())
  for(const code of countries){
    const text=greetingOf(code),{pieces,spots,lows,full}=penned(text)
    assert.equal(text.lines.length,greetings.get(code).split('\n').length,code)
    assert.ok(text.lines.every(line=>line.length>3),code)
    assert.ok(text.wide>2&&text.wide<9&&text.high>.6&&text.high<3,code)
    // Every place lies on the page, and its middle is the origin.
    assert.ok(text.lines.flat(2).every(([x,y])=>Math.abs(x)<=text.wide/2+.003&&Math.abs(y)<=text.high/2+.003),code)
    assert.ok(pieces.length>100&&pieces.length<650&&spots.length>100&&lows.length>10&&full<.32,code)
    assert.ok(pieces.every(([ends,first,last,fuel])=>ends.every(Number.isFinite)&&first>=0&&last<=1.0001&&first<=last+.2&&fuel>=0&&fuel<=1),code)
  }
  assert.equal(greetingOf('xx'),null)
})

test('the words are the ones a country uses',()=>{
  const said={pl:'Szczęśliwego Nowego Roku',cs:'Šťastný nový rok',ro:'La mulți ani',tr:'Mutlu yıllar',vn:'Chúc Mừng Năm Mới',az:'Yeni iliniz mübarək',is:'Gleðilegt nýtt ár',ja:'明けまして おめでとう',in:'नए साल की शुभकामनाएँ',eg:'سنة جديدة سعيدة',pk:'نیا سال مبارک',ge:'გილოცავთ ახალ წელს'}
  for(const [code,text] of Object.entries(said))assert.equal(greetings.get(code).replaceAll('\n',' '),text)
  assert.deepEqual(countries.filter(code=>greetingOf(code).right).sort(),['eg','pk'])
  // What is read from the right is written from there.
  const {pieces}=penned(greetingOf('eg')),first=pieces.reduce((a,b)=>b[1]<a[1]?b:a)
  assert.ok(first[0][0]>.5)
})

test('the alphabet writes the name of every country, and any title',()=>{
  for(const code of countries){
    assert.ok(canWrite(nameOf(code)),nameOf(code))
    assert.ok(nameText(code).lines[0].length>=nameOf(code).replaceAll(' ','').length,code)
  }
  assert.equal(nameOf('tr'),'TÜRKİYE')
  const two=setText('Happy New Year\n2027!'),one=setText('Happy New Year')
  assert.deepEqual([two.lines.length,one.lines.length],[2,1])
  assert.ok(two.high>one.high+.7&&Math.abs(two.wide-one.wide)<1e-9)
  assert.ok(setText('AB',{space:.4}).wide>setText('AB').wide)
  // A letter with a strange accent loses it, a strange letter is a gap.
  assert.equal(setText('Ḧ').lines[0].length,setText('H').lines[0].length)
  assert.ok(!canWrite('年')&&canWrite('Åre, É!'))
  assert.deepEqual(setText(' \n ').lines,[])
})

test('a greeting fits under its flag, near the ground and high in the air',()=>{
  for(const code of countries)for(const size of [.94,1.06]){
    const text=greetingOf(code),name=nameText(code),low=placed(1,size,text,null),high=placed(2,size,text,name),top=MIDDLE-TALL*size/2
    assert.ok(low.y+text.high*low.line/2<=2.2001&&low.y-text.high*low.line/2>=.1499&&text.wide*low.line<=LONG+.001,code)
    assert.ok(high.line<=1.9&&text.wide*high.line<=LONG+.001&&name.wide*high.under<=LONG+.001,code)
    const upper=high.y+text.high*high.line/2,under=high.below-name.high*high.under/2
    assert.ok(top-upper>.34&&top-upper<.46&&upper-under<=4.2001,code)
    assert.ok(high.y-text.high*high.line/2>high.below+name.high*high.under/2+.3,code)
  }
})

test('letters wear the bright colours of the flag, in its order',()=>{
  for(const code of countries){
    const {colors,layout}=coloursOf(code)
    assert.ok(colors.length>1&&colors.length<4&&colors.every(c=>!isBlack(c)),code)
    assert.ok(layout===0||layout===1,code)
  }
  assert.deepEqual(['pl','in','eg','uk','de'].map(code=>coloursOf(code).layout),[1,1,1,1,1])
  assert.deepEqual(['fr','it','be','ie','us','ja'].map(code=>coloursOf(code).layout),[0,0,0,0,0,0])
  assert.equal(coloursOf('se',1).layout,0,'one line burns from side to side')
})

test('the greeting is whole before the second drum, which makes it flare up',()=>{
  assert.deepEqual(Object.values(INK).map(v=>+(v-SHOW.blow).toFixed(3)).slice(0,4),[-.02,.45,.55,.6])
  assert.ok(INK.free>=SHOW.rip&&INK.free<SHOW.rip+.1)
})

test('without a greeting nothing is made, with one there are three draws for each text',()=>{
  const none=built({}),low=built({greeting:1}),high=built({greeting:2}),far=built({greeting:2,lod:2})
  assert.equal(none.own.length,0)
  assert.deepEqual(low.own.map(m=>m.name),names)
  assert.deepEqual(high.own.map(m=>m.name),[...names,...names])
  assert.equal(low.meshes.length-none.meshes.length,3)
  // The flag itself is the same one.
  assert.deepEqual(low.meshes.filter(m=>!names.includes(m.name)).map(copies),none.meshes.map(copies))
  assert.equal(copies(high.own[1]),penned(greetingOf('pl')).pieces.length)
  assert.ok(high.own.reduce((n,m)=>n+copies(m),0)<4000)
  const {when,span,bar,middle,low:ground}=high.own[1].material.uniforms
  assert.deepEqual([when.value.x,span.value,when.value.y,when.value.z].map(v=>+v.toFixed(3)),[INK.pen,INK.whole-INK.pen,INK.flash-INK.pen,INK.free-INK.pen].map(v=>+v.toFixed(3)))
  assert.deepEqual(bar.value.toArray().map(v=>+v.toFixed(3)),[SHOW.blow,1.6,.6,1.2])
  assert.ok(middle.value.y<2.4&&ground.value<0)
  assert.ok(copies(far.own[2])<copies(high.own[2])*.5)
  for(const b of [none,low,high,far])b.free()
})

const words=5058,wordsOf=(patch?)=>({...defaultState(words),lod:0,...patch})
test('Words of Fire writes any text at its own moments',async()=>{
  const entry=byId.get(words),{contacts,duration}=entry
  assert.deepEqual([entry.kind,entry.short,duration],['firewords','Words of Fire',TITLE.last])
  assert.deepEqual(contacts.map(c=>+(c.at*duration).toFixed(2)),[TITLE.lit,TITLE.free])
  const doc={format:'eteru-vfx/1',level:'scene',name:'Title',description:'A title.',taxonomy:{type:'explosion',role:'ambient',element:'Light',scale:'epic',playback:'once'},palette:['#6a3a12','#e2a548','#fff0d2'],duration:10,seed:1,
    actors:[{as:'title',use:'fx:'+words,with:{text:'64 countries\nOne midnight',line:1.1,lit:.8,free:7.6,beat:1.6,duration:10},at:[0,1]}]}
  const {resolved}=await settings(doc),{render,duration:long}=resolved.actors[0].effect
  assert.deepEqual([render.params.text,render.params.line,render.params.lit,render.params.free,long],['64 countries\nOne midnight',1.1,.8,7.6,10])
  const take=built({text:'64 countries\nOne midnight',line:1.1,lit:.8,free:7.6,duration:10},words),{when,bar,sheet}=take.own[1].material.uniforms
  assert.deepEqual(take.own.map(m=>m.name),names)
  assert.ok(Math.abs(when.value.x+when.value.y-.8)<1e-6&&Math.abs(when.value.x+when.value.z-7.6)<1e-6)
  assert.deepEqual(bar.value.toArray().map(v=>+v.toFixed(3)),[.8,1.6,.6,1.2])
  assert.ok(Math.abs(sheet.value.x*2-setText('64 countries\nOne midnight',{space:.07}).wide*1.1)<1e-6)
  take.free()
  const empty=built({text:' '},words);assert.equal(empty.meshes.length,0);empty.free()
})

test('the camera of Words of Fire sees the whole page, however long it is',()=>{
  const {frame}=cameraOf(wordsOf())
  for(const text of ['Hi','Happy\nNew Year','A long title that runs on and on','1\n2\n3\n4'])for(const line of [.6,1.7,3])for(const p of [0,.3,.5,1]){
    const s=wordsOf({text,line}),{wide,high,middle}=pageOf(s),{eye,aim,lens}=frame(s,p),far=Math.hypot(...eye.map((x,i)=>x-aim[i])),half=far*Math.tan(lens*Math.PI/360)
    assert.ok(half>wide/2&&half>high/2&&eye[1]>1,text+' '+line+' at '+p)
    assert.ok(middle-high/2>=.299)
  }
})
