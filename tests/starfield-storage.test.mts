import test from 'node:test'
import assert from 'node:assert/strict'
import {campaign,isStale,load,persist,resetCareer,storageKey} from '../src/starfield/campaign.js'
import {battleFor} from '../src/starfield/battle.js'
import {createMission,initial} from '../src/starfield/mission.js'
import {message} from '../src/starfield/instruments.js'
import {result} from '../src/starfield/debrief.js'

const veteran=()=>campaign({ship:'meridian',ships:['meridian'],wins:512,cleared:8,patrol:504,credits:500000})

function storage(t,raw=null){
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const baseDisk={
    raw,writes:0,
    getItem(this:{unreadable?:boolean,raw:string},key){
      assert.equal(key,storageKey)
      if(this.unreadable)throw Error('Storage disabled')
      return this.raw
    },
    setItem(this:{full?:boolean,raw:string,writes:number},key,value){
      assert.equal(key,storageKey)
      if(this.full)throw Error('Quota exceeded')
      this.raw=value
      this.writes++
    }
  }
  const disk:typeof baseDisk & {unreadable?:boolean,full?:boolean}=baseDisk
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:disk})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior)
    else delete globalThis.localStorage
  })
  return disk
}

test('a denied initial read allows play without overwriting an unseen fleet once access returns',t=>{
  const disk=storage(t,JSON.stringify(veteran()))
  disk.unreadable=true
  const guest=load()
  assert.deepEqual(guest,campaign())
  guest.sound=false
  disk.unreadable=false
  assert.equal(persist(guest),false)
  assert.equal(resetCareer(guest),false)
  assert.equal(isStale(guest),false)
  assert.equal(disk.writes,0)
  assert.deepEqual(load(),veteran())
})

test('damaged or unrecognized data requires an explicit reset of the exact slot seen',t=>{
  const disk=storage(t)
  for(const raw of ['{','null','[]','"bad"','{}','{"other":1}']){
    disk.raw=raw
    const guest=load()
    guest.graphics='eco'
    assert.equal(persist(guest),false)
    assert.equal(isStale(guest),false)
    assert.equal(persist(campaign()),false)
    assert.equal(disk.raw,raw)
    assert.ok(resetCareer(guest))
    assert.deepEqual(load(),campaign({graphics:'eco'}))
    guest.sound=false
    assert.ok(persist(guest))
    assert.deepEqual(load(),guest)
  }
  disk.raw='damaged'
  const guest=load()
  disk.raw=JSON.stringify(veteran())
  assert.equal(resetCareer(guest),false)
  assert.ok(isStale(guest))
  assert.deepEqual(load(),veteran())
})

test('a stale tab cannot overwrite another victory, reset the newer career or resurrect a deleted slot',t=>{
  const disk=storage(t,JSON.stringify(veteran()))
  const active=load(),other=load(),third=load()
  active.wins++
  active.patrol++
  assert.ok(persist(active))
  other.sound=false
  assert.equal(persist(other),false)
  assert.ok(isStale(other))
  assert.equal(resetCareer(third),false)
  assert.ok(isStale(third))
  assert.deepEqual(load(),active)
  assert.ok(resetCareer(active))
  assert.equal(persist(other),false)
  assert.deepEqual(load(),campaign())
  disk.raw=null
  assert.equal(persist(active),false)
  assert.ok(isStale(active))
  assert.equal(disk.raw,null)
})

test('a reset invalidates older sessions even when the new career has identical starting values',t=>{
  storage(t)
  const first=load(),second=load()
  assert.ok(persist(first))
  assert.equal(persist(second),false)
  assert.ok(isStale(second))
  const stale=load()
  assert.ok(resetCareer(first))
  assert.deepEqual(first,stale)
  stale.credits+=440
  assert.equal(persist(stale),false)
  assert.ok(isStale(stale))
  assert.deepEqual(load(),first)
})

test('transient storage failures preserve the last good baseline for an explicit retry',t=>{
  const disk=storage(t)
  const save=veteran()
  assert.ok(persist(save))
  save.credits+=100
  disk.unreadable=true
  assert.equal(persist(save),false)
  assert.equal(isStale(save),false)
  disk.unreadable=false
  disk.full=true
  assert.equal(persist(save),false)
  assert.equal(resetCareer(save),false)
  assert.deepEqual(load(),veteran())
  assert.equal(save.credits,500100)
  assert.equal(isStale(save),false)
  disk.full=false
  assert.ok(persist(save))
  assert.deepEqual(load(),save)
  assert.equal(disk.writes,2)
})

test('valid legacy data migrates in memory and revisions stay outside the campaign model',t=>{
  const disk=storage(t,JSON.stringify({ship:'aerie',ships:['aerie'],cleared:8,credits:440}))
  const save=load()
  assert.equal(save.ship,'aerie')
  assert.equal(save.cleared,8)
  assert.equal(disk.writes,0)
  assert.ok(persist(save))
  assert.deepEqual(load(),save)
  assert.deepEqual(campaign(JSON.parse(disk.raw)),save)
  assert.equal(persist(structuredClone(save)),false)
  assert.ok(persist(Object.assign(load(),veteran())))
  assert.deepEqual(load(),veteran())
})

test('mission feedback distinguishes failed storage from a newer save without replacing live progress',t=>{
  const disk=storage(t,JSON.stringify(veteran()))
  const state=initial(load()),messages=[]
  const mission=createMission({state,notify:text=>messages.push(text)})
  disk.full=true
  mission.commit()
  assert.equal(messages.at(-1),message('noSave'))
  disk.full=false
  mission.commit()
  assert.equal(state.saveIssue,'')
  assert.ok(resetCareer(load()))
  mission.commit()
  assert.equal(messages.at(-1),message('staleSave'))
  assert.equal(state.save.wins,512)
  state.battle=battleFor(state.save,0,64)
  state.battle.done='won'
  mission.commit()
  assert.equal(messages.length,2)
  assert.ok(result(state).includes(message('staleSave')))
  assert.deepEqual(load(),campaign())
})

test('a late conflict reaches an open report after the mission has already settled',t=>{
  storage(t,JSON.stringify(veteran()))
  const state=initial(load()),messages=[],queue=[]
  const mission=createMission({state,serialize:change=>queue.push(change),notify:(text,storage)=>messages.push([text,storage])})
  state.battle=battleFor(state.save,0,64)
  state.battle.done='won'
  mission.commit()
  state.dialog='result'
  assert.deepEqual(messages,[])
  assert.ok(resetCareer(load()))
  queue.shift()()
  assert.deepEqual(messages,[[message('staleSave'),true]])
  assert.equal(state.save.wins,512)
  assert.deepEqual(load(),campaign())
})

test('reset ignores repeated input and a cancellation while the cross-tab slot is busy',t=>{
  const disk=storage(t,JSON.stringify(veteran()))
  const state=initial(load()),queue=[]
  let draws=0
  const mission=createMission({state,serialize:change=>queue.push(change),modal:key=>{state.dialog=key},
    stage:{lens:{reset(){}}},draw:()=>draws++})
  mission.action('restart')
  mission.action('erase')
  mission.action('erase')
  assert.equal(queue.length,1)
  mission.action('dismiss')
  mission.action('restart')
  queue.shift()()
  assert.equal(state.save.wins,512)
  assert.equal(disk.writes,0)
  assert.equal(state.dialog,'resetCareer')
  mission.action('erase')
  mission.action('dismiss')
  mission.action('restart')
  mission.action('erase')
  queue.shift()()
  assert.equal(state.save.wins,512)
  assert.equal(disk.writes,0)
  queue.shift()()
  assert.equal(state.save.wins,0)
  assert.equal(state.view,'dock')
  assert.equal(state.dialog,'')
  assert.equal(disk.writes,1)
  assert.equal(draws,1)
})
