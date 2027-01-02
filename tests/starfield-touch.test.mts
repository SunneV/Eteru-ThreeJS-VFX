import test from 'node:test'
import assert from 'node:assert/strict'
import {controls} from '../src/starfield/controls.js'
import {battleFor,command} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'

// Use the actual input listeners, pointer router and steering step. Only
// the DOM, projected picks and camera movements are replaced here.
function surface(selector,dataset:Record<string,string>={}){
  const classes=new Set(),props=new Map()
  return {
    dataset,classes,props,captured:[],
    getBoundingClientRect:()=>({left:100,top:100,width:100,height:100}),
    matches:selectors=>selectors.split(',').includes(selector),
    hasAttribute:key=>selector==='['+key+']',
    closest(selectors){return this.matches(selectors)?this:null},
    setPointerCapture(id){this.captured.push(id)},
    classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)},
    style:{setProperty:(key,value)=>props.set(key,value),removeProperty:key=>props.delete(key)}
  }
}

function cockpit(t){
  const old=globalThis.window,win=new EventTarget()
  Object.assign(globalThis,{window:win})
  const root=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:25,top:15,width:844,height:390})})
  const space=surface('[data-space]'),stick=surface('.sf-stick'),orbit=surface('[data-orbit]')
  const battle=battleFor(campaign(),0),ship=battle.units[0]
  ship.throttle=.5
  const state={battle,elapsed:13,intro:0,dialog:'',cursor:null,waypoint:null}
  const actions=[],zooms=[],drags=[],picks=[]
  const baseStage={
    hit:null,hover:false,slot:-1,
    pick(owner,x,y,r){picks.push([x,y,r]);stage.hover=true;return stage.hit},
    unhover(){stage.hover=false},
    mount:()=>stage.slot,
    lens:{courseAt:()=>({heading:Math.PI/2,range:20}),
      scale:n=>zooms.push(n),drag:(x,y)=>drags.push([x,y])}
  }
  const stage:typeof baseStage & {lens:{orbit?:{held:boolean,hold(subject:unknown):void,drag(x:number,y:number):void,release():void},chasing?:boolean,cinema?:boolean}}=baseStage
  const action=(key,value)=>{
    actions.push([key,value])
    if(key==='speed')ship.throttle=value
  }
  const input=controls({root,state,stage,action,unlock(){}})
  t.after(()=>{
    input.dispose()
    if(old===undefined)delete globalThis.window
    else globalThis.window=old
  })
  function send(type,target=space,init={}){
    const event=Object.assign(new Event(type,{cancelable:true}),{
      pointerId:1,pointerType:'mouse',button:0,clientX:150,clientY:150,
      deltaMode:0,deltaX:0,deltaY:0,...init
    })
    Object.defineProperty(event,'target',{value:target})
    root.dispatchEvent(event)
    return event.defaultPrevented
  }
  const touch=(type,id,x=150,y=150,node=space)=>send(type,node,
    {pointerType:'touch',pointerId:id,clientX:x,clientY:y})
  return {input,state,battle,ship,stage,space,stick,orbit,actions,zooms,drags,picks,send,touch,
    blur:()=>win.dispatchEvent(new Event('blur'))}
}

test('one finger orders a course only on release, using viewport coordinates and touch tolerance',t=>{
  const {touch,state,space,actions,picks,ship}=cockpit(t)
  assert.ok(touch('pointerdown',7,182,185))
  touch('pointermove',7,184,184)
  assert.deepEqual(space.captured,[7])
  assert.deepEqual(picks,[])
  touch('pointerup',7,186,184)
  touch('lostpointercapture',7)
  assert.deepEqual(picks,[[161,169,14]])
  assert.deepEqual(actions,[['course',Math.PI/2]])
  assert.equal(state.waypoint.start,ship.heading)
  assert.equal(state.waypoint.at,13)
  assert.equal(state.waypoint.z,ship.z+20)
})

test('swipes, displaced releases, cancelled contacts and lost captures cannot become taps',t=>{
  const {touch,picks,actions}=cockpit(t)
  touch('pointerdown',1)
  touch('pointermove',1,159,157)
  touch('pointerup',1)
  for(const name of ['pointercancel','lostpointercapture']){
    touch('pointerdown',2)
    touch(name,2)
    touch('pointerup',2)
  }
  touch('pointerdown',3,45,90)
  touch('pointerup',3,231,350)
  assert.deepEqual(picks,[])
  assert.deepEqual(actions,[])
})

test('a pinch never fires a course after either finger lifts, even with a third contact',t=>{
  const {touch,zooms,picks,space}=cockpit(t)
  touch('pointerdown',1,100,100)
  touch('pointerdown',2,200,100)
  touch('pointerdown',3,180,120)
  touch('pointermove',2,220,100)
  touch('pointermove',2,390,100)
  touch('pointermove',2,132,100)
  touch('pointerup',3,180,120)
  touch('pointercancel',2)
  touch('pointerup',1,100,100)
  assert.deepEqual(space.captured,[1,2])
  assert.deepEqual(zooms,[1.2,1.35,.74])
  assert.deepEqual(picks,[])
  touch('pointerdown',1)
  touch('pointerup',1)
  assert.equal(picks.length,1)
})

test('hangar orbit ignores taps and avoids zoom jumps when two fingers cross',t=>{
  const {touch,orbit,state,drags,zooms,picks}=cockpit(t)
  state.battle=null
  touch('pointerdown',4,150,150,orbit)
  touch('pointermove',4,180,140,orbit)
  touch('pointerdown',5,182,140,orbit)
  touch('pointermove',5,190,140,orbit)
  touch('pointermove',5,192,140,orbit)
  touch('pointerup',5,192,140,orbit)
  touch('pointerup',4,180,140,orbit)
  assert.deepEqual(drags,[[30,-10]])
  assert.deepEqual(zooms,[1.2])
  assert.deepEqual(picks,[])
})

test('a pause drops both sides of a pinch before the same pointer IDs are reused',t=>{
  const {touch,input,zooms,actions}=cockpit(t)
  touch('pointerdown',2,100,150)
  touch('pointerdown',3,200,150)
  touch('pointermove',3,225,150)
  input.reset()
  touch('pointermove',2,110,150)
  touch('pointerup',3)
  touch('pointerup',2)
  assert.deepEqual(zooms,[1.25])
  assert.deepEqual(actions,[])
  touch('pointerdown',2)
  touch('pointerup',2)
  assert.deepEqual(actions,[['course',Math.PI/2]])
})

test('steering and aiming work independently, with a dead zone and bounded throttle',t=>{
  const {touch,input,stick,battle,ship,stage,actions}=cockpit(t)
  battle.cruise=battle.broadside=true
  touch('pointerdown',9,153,148,stick)
  assert.deepEqual(actions,[])
  input.step(.05)
  assert.ok(battle.cruise)
  touch('pointermove',9,210,90,stick)
  input.step(.05)
  assert.equal(battle.steer,1)
  assert.equal(ship.throttle,1)
  assert.ok(!battle.cruise&&!battle.broadside)
  const [x,y]=[...stick.props.values()].map(parseFloat)
  assert.ok(Math.abs(Math.hypot(x,y)-38)<1e-6)
  stage.hit={action:'target',value:1}
  touch('pointerdown',10)
  touch('pointerup',10)
  assert.deepEqual(actions.at(-1),['target',1])
  assert.ok(stick.classes.has('is-held'))
  touch('pointermove',9,90,215,stick)
  input.step(.05)
  assert.equal(battle.steer,-1)
  assert.equal(ship.throttle,0)
  touch('lostpointercapture',9)
  input.step(.05)
  assert.equal(battle.steer,0)
  assert.equal(stick.props.size,0)
  assert.ok(!stick.classes.has('is-held'))
})

test('a new order between steering release and the next frame survives on keys and touch',t=>{
  const {input,battle,ship,stick,touch}=cockpit(t)
  for(const hand of [false,true])for(const order of ['track','holdRange','course',null]){
    if(hand)touch('pointerdown',3,193,150,stick)
    else input.key({code:'KeyD',preventDefault(){}})
    input.step(.05)
    assert.ok(battle.steer>0)
    ship.heading+=.04
    if(hand)touch('pointerup',3,193,150,stick)
    else window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyD'}))
    if(order)assert.ok(command(battle,order,order==='course'?1.2:0))
    input.step(.05)
    const cruise=order==='track'||order==='holdRange'
    assert.equal(battle.steer,0)
    assert.equal(battle.cruise,cruise)
    assert.equal(!!battle.standoff,order==='holdRange')
    assert.equal(battle.course,cruise?null:order?1.2:ship.heading)
  }
})

test('middle drag surveys the hull without steering and releases on interruption',t=>{
  const {input,stage,space,send,actions,picks,ship,blur,state}=cockpit(t)
  const deltas=[]
  const orbit=stage.lens.orbit={
    held:false,
    hold(subject){this.held=true;assert.equal(subject,ship)},
    drag(x,y){deltas.push([x,y])},
    release(){this.held=false}
  }
  stage.lens.chasing=true
  const down=()=>send('pointerdown',space,{button:1,buttons:4})
  for(const ending of ['pointerup','pointercancel','lostpointercapture','blur','pause','buttons']){
    assert.ok(down())
    assert.ok(send('mousedown',space,{button:1,buttons:4}))
    assert.equal(space.dataset.looking,'')
    assert.ok(orbit.held)
    send('pointermove',space,{clientX:261,clientY:106,buttons:4})
    assert.deepEqual(deltas.pop(),[111,-44])
    assert.equal(state.cursor,null)
    if(ending==='blur')blur()
    else if(ending==='pause')input.reset()
    else if(ending==='buttons')send('pointermove',space,{buttons:0})
    else send(ending,space,{button:1,buttons:0})
    assert.equal(orbit.held,false)
    assert.equal(space.dataset.looking,undefined)
    assert.equal(deltas.length,0)
  }
  assert.equal(space.captured.length,6)
  stage.lens.chasing=false
  down()
  stage.lens.chasing=true
  state.intro=1
  down()
  state.intro=0
  state.dialog='pause'
  down()
  assert.equal(space.captured.length,6)
  assert.deepEqual(actions,[])
  assert.deepEqual(picks,[])
})

test('pause and blur release active helm, keyboard, power drags, hover and pending taps',t=>{
  const {input,blur,send,touch,stick,state,battle,actions,stage}=cockpit(t)
  const power=surface('[data-power]')
  for(const reason of ['pause','blur']){
    send('pointermove')
    assert.ok(state.cursor&&stage.hover)
    input.key({code:'KeyD',preventDefault(){}})
    touch('pointerdown',2,115,150,stick)
    touch('pointerdown',3)
    touch('pointerdown',4,150,150,power)
    assert.deepEqual(actions.at(-1),['route',[4,5,3]])
    input.step(.05)
    assert.ok(battle.steer<0)
    if(reason==='pause'){
      input.reset()
      state.dialog='pause'
      touch('pointerdown',5)
      state.dialog=''
    }else blur()
    assert.equal(state.cursor,null)
    assert.equal(stage.hover,false)
    const n=actions.length
    touch('pointermove',2,190,110,stick)
    touch('pointermove',4,140,175,power)
    touch('pointerup',3)
    touch('pointerup',5)
    input.step(.05)
    assert.equal(battle.steer,0)
    assert.equal(stick.props.size,0)
    assert.equal(actions.length,n)
  }
})

test('wheel zooms in flight and in port, W and S control the throttle independently',t=>{
  const {input,send,space,orbit,ship,state,actions,zooms}=cockpit(t)
  const wheel=init=>send('wheel',space,init)
  assert.ok(wheel({deltaY:100}))
  assert.ok(wheel({deltaY:-1,deltaMode:1}))
  assert.ok(wheel({deltaY:1,deltaMode:2}))
  assert.ok(wheel({deltaY:-900}))
  assert.ok(wheel({shiftKey:true,deltaY:-70}))
  assert.ok(wheel({shiftKey:true,deltaX:2,deltaMode:1}))
  assert.equal(ship.throttle,.5)
  input.key({code:'KeyW',preventDefault(){}})
  input.step(.5)
  assert.equal(ship.throttle,.77)
  input.reset()
  input.key({code:'KeyS',preventDefault(){}})
  input.step(.5)
  assert.equal(ship.throttle,.5)
  state.battle=null
  assert.ok(send('wheel',orbit,{deltaY:-1,deltaMode:2}))
  assert.deepEqual(zooms,[-100,32,-120,150,70,-64,120].map(n=>Math.exp(n*.0015)))
  assert.deepEqual(actions,[])
})

test('space plans in flight, starts the tutorial, and still undocks in port',t=>{
  const {input,state,actions}=cockpit(t)
  const tap=(code='Space',repeat=false)=>input.key({code,repeat,preventDefault(){}})
  tap();tap('Space',true);tap('KeyU')
  state.dialog='tutorial'
  tap()
  state.dialog='';state.battle=null
  tap()
  assert.deepEqual(actions.map(a=>a[0]),['planning','auto','engage','proceed'])
})

test('browser shortcuts, controls and horizontal scrolling do not consume throttle or zoom',t=>{
  const {input,send,stick,space,state,zooms,actions}=cockpit(t)
  assert.equal(send('wheel',space,{ctrlKey:true,deltaY:90}),false)
  assert.equal(send('wheel',space,{metaKey:true,shiftKey:true,deltaY:90}),false)
  assert.equal(send('wheel',space,{deltaX:60}),false)
  assert.equal(send('wheel',stick,{deltaY:80}),false)
  state.dialog='pause'
  assert.equal(send('wheel',space,{deltaY:60}),false)
  state.dialog=''
  input.dispose()
  assert.equal(send('wheel',space,{deltaY:60}),false)
  assert.deepEqual(zooms,[])
  assert.deepEqual(actions,[])
})

test('unavailable shields, missed picks, secondary buttons and blocked views never issue orders',t=>{
  const {stage,state,send,space,touch,actions,picks}=cockpit(t)
  send('pointerdown',space,{button:2})
  state.intro=.3
  send('pointerdown')
  state.intro=0
  state.battle.done='won'
  send('pointerdown')
  state.battle.done=null
  stage.lens.cinema=true
  send('pointerdown')
  assert.deepEqual(picks,[])
  stage.lens.cinema=false
  stage.hit={action:null}
  touch('pointerdown',2)
  touch('pointerup',2)
  stage.hit=null
  stage.lens.courseAt=()=>null
  send('pointerdown')
  assert.equal(picks.at(-1)[2],7)
  send('dblclick')
  send('click',surface('canvas[data-plan=deck]',{plan:'deck'}))
  assert.deepEqual(actions,[])
  assert.equal(state.waypoint,null)
})

test('only a double click on an untracked enemy orders pursuit',t=>{
  const {send,stage,actions,battle}=cockpit(t)
  stage.hit={action:'reinforce',value:1}
  send('dblclick')
  stage.hit={action:'target',value:1}
  send('pointerdown')
  send('dblclick')
  battle.cruise=true
  send('dblclick')
  assert.deepEqual(actions,[['target',1],['track',undefined]])
})
