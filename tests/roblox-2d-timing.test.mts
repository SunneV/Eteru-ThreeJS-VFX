import test from 'node:test'
import assert from 'node:assert/strict'
import {effects} from '../src/catalog/collection.js'
import {defaultState} from '../src/api/state.js'
import {defaultGrid,grids,sheetsFor,tileFor,SHEET} from '../src/export/ports/roblox/rules.js'
import {flipbookFiles} from '../src/export/ports/roblox/flipbook.js'

function pack(seconds,columns,loop=false){
  const count=sheetsFor(columns)(seconds)
  const spec={columns,size:tileFor(columns),duration:seconds,loop,interpolate:false,frames:columns**2*count}
  return Object.fromEntries(flipbookFiles(spec,Array(count).fill(new Uint8Array()),'Test').map(f=>[f.name,f.data]))
}

test('the 2D budgets cover every published take at its original speed',()=>{
  const counts=new Map()
  for(const {id} of effects){
    const s=defaultState(id),seconds=s.duration/(s.energy*s.rate),selected=defaultGrid(seconds)
    counts.set(selected,1+(counts.get(selected)??0))
    assert.ok(grids.includes(selected))
    for(const columns of grids){
      const count=sheetsFor(columns)(seconds)
      assert.ok(Number.isInteger(count)&&count>=1&&count<=24,'sheet budget for '+id)
      assert.ok(seconds/count+.08<=20,'particle lifetime for '+id)
      assert.equal(tileFor(columns)*columns,SHEET)
      if(columns===selected){
        assert.ok(count*columns**2/seconds>=8,'motion budget for '+id)
        if(seconds<=24)assert.ok(tileFor(columns)>=256,'detail budget for '+id)
      }
    }
  }
  assert.equal(counts.size,grids.length)
  assert.throws(()=>sheetsFor(6)(1),/grid/)
})

test('short, medium and long flipbooks use real Studio layouts and complete sheets',()=>{
  for(const [seconds,layout,grid] of [[1.75,1,2],[8,2,4],[166.4,3,8]]){
    assert.equal(defaultGrid(seconds),grid)
    const files=pack(seconds,grid),xml=files['EteruEffect.rbxmx']
    const count=Object.keys(files).filter(name=>name.endsWith('.png')).length
    assert.equal(count,sheetsFor(grid)(seconds))
    assert.equal(xml.split('<token name="FlipbookLayout">'+layout+'</token>').length-1,count)
    for(const property of ['FlipbookStartRandom','FlipbookBlendFrames']){
      assert.equal(xml.split('<bool name="'+property+'">false</bool>').length-1,count)
    }
    assert.ok(files['README.md'].includes(seconds.toFixed(2)+' seconds'))
    assert.doesNotMatch(files['README.md'],/plays faster/)
  }
})

// Evaluate the NumberSequence as a particle does, using its age in seconds.
function opacity([life,keys],time){
  if(time<0||time>=life)return 0
  for(let i=3;i<keys.length;i+=3){
    const t=time/life
    if(t>keys[i])continue
    const u=(t-keys[i-3])/(keys[i]-keys[i-3])
    return 1-((1-u)*keys[i-2]+u*keys[i+1])
  }
  throw Error('Incomplete lifetime')
}

test('an opaque frame never flashes black between sheets or across the loop',()=>{
  for(const [duration,columns] of [[.377804,2],[1.6,2],[7.3,4],[166.4,8]]){
    const xml=pack(duration,columns,true)['EteruEffect.rbxmx']
    const sheets=[...xml.matchAll(/name="Lifetime">([\d.]+)[\s\S]*?name="Transparency">([\d. ]+)</g)]
      .map(([,life,points]):[number,number[]]=>[+life,points.trim().split(/ +/).map(Number)])
    const step=duration/sheets.length
    assert.ok(sheets.length>1)
    for(const [i,sheet] of sheets.entries()){
      const overlap=sheet[0]-step
      assert.ok(overlap>0&&overlap<step&&overlap<=.08001)
      const next=sheets[(i+1)%sheets.length]
      // PreRender is discrete. A sheet can start one tick after its
      // nominal time, while the previous image is already fading out.
      for(const lag of [0,1/60])for(let j=0;j<=32;j++){
        const t=overlap*j/32
        const dark=(1-opacity(sheet,step+t))*(1-opacity(next,t-lag))
        assert.ok(dark<.09,'handoff '+i+' at '+t+' s lost '+dark)
      }
    }
  }
})

test('a particle at the lifetime ceiling has no room for a crossfade',()=>{
  const spec={columns:8,size:128,duration:20,loop:true,interpolate:false,frames:64}
  const [model]=flipbookFiles(spec,[new Uint8Array()],'Test')
  assert.match(model.data,/<NumberSequence name="Transparency">0 0 0 1 0 0 /)
  for(const size of [0,-1,NaN,128.5,256]){
    assert.throws(()=>flipbookFiles({...spec,size},[new Uint8Array()],'Test'),/1024 px/)
  }
})
