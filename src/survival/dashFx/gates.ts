import * as T from 'three'
import {smooth} from '../../combat/math.js'
import {brush} from '../../packs/atlas/brush.js'
import {usesGate} from '../movement.js'
import {door} from '../../packs/atlas/fieldsIce.js'

// Keep the gate centre fixed while the aperture opens. The Atlas doorway
// is authored about local Y=1.65 with a 1.41 m rim.
const pivotY=1.65
const rim=1.41
const arrivals=['#093a77','#258cff','#91faff']
const departures=['#260455','#893cff','#ffd5ff']

function createGate(parent,exit){
  const frame=new T.Group(),gate=new T.Group()
  frame.name=exit?'Rift exit':'Rift entrance'
  gate.position.y=-pivotY
  frame.add(gate)
  parent.add(frame)
  const f=brush(gate,{
    seed:exit?751:153,colors:exit?arrivals:departures,lod:2,density:.84
  },'ring crystal box')

  function draw(dash,elapsed,lod,preview=false){
    const phase=preview?.5:(dash.age/dash.duration-(exit?.13:0))/1.28
    frame.visible=phase>0&&phase<1
    if(!frame.visible)return
    const dx=dash.bx-dash.ax,dz=dash.bz-dash.az
    // Bank a portal slightly towards the overhead camera so its open
    // throat remains readable even when moving across the screen.
    const side=(dx-dz)/(Math.SQRT2*Math.hypot(dx,dz))
    const facing=Math.PI/4+(exit?-1:1)*side*.97
    frame.rotation.set(-.17-.22*Math.abs(side),facing,0,'YXZ')
    frame.position.set(exit?dash.bx:dash.ax,1.08,exit?dash.bz:dash.az)
    const width=Math.max(.92,dash.radius)+.058*(dash.extension||0)
    const open=preview?1:smooth(phase*6)*(1-smooth((phase-.69)/.31))
    frame.scale.set(width/rim*open,.89*(.65+.35*open),.75*open)
    f.begin(phase,0,0,preview?.5:1,elapsed)
    if(preview||!lod){
      f.ring(0,pivotY,0,rim,.018,2,1,Math.PI/2)
      f.ring(0,pivotY,-.21,rim*.79,.036,1,.98,Math.PI/2,0,0,elapsed*6,4.6)
      if(!preview)f.fog(0,pivotY,0,1.5,1.5,.8,1,.73,3)
    }else{
      door(f,phase)
      f.ring(0,pivotY,0,rim,.016,2,1,Math.PI/2)
    }
    f.end()
  }
  function hide(){frame.visible=false}
  return {draw,hide}
}

export function createGates(parent){
  const entry=createGate(parent,false),exit=createGate(parent,true)
  function sync(dash,t?,lod?,preview?){
    if(usesGate(dash)){
      entry.draw(dash,t,lod,preview)
      exit.draw(dash,t,lod,preview)
    }else{
      entry.hide()
      exit.hide()
    }
  }
  return {sync}
}
