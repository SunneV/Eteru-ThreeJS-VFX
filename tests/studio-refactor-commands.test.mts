import test from 'node:test'
import assert from 'node:assert/strict'
import {layerCommand} from '../src/ui/creativeLayerActions.js'
import {colorCommand} from '../src/ui/creativeColorActions.js'
import {cueEdit} from '../src/ui/trackEdits.js'

function freeze(value){
  if(value&&typeof value==='object'){
    for(const entry of Object.values(value))freeze(entry)
    Object.freeze(value)
  }
  return value
}
const source=freeze({
  level:'composition',name:'Frozen',duration:8,palette:['#103060','#aaddff','#eccb91'],
  colorDirector:{mode:'harmony',primaryHue:23,enabled:true},
  timeWarp:[{at:[.42,.51],rate:.8}],
  layers:Array.from({length:64},(_,i)=>({
    as:'layer-'+i,group:i<3?'same':'other',at:[.1,.85],speed:1,
    effect:{level:'effect',render:{kind:'blk-beam-tube'},seed:i},
    transform:{position:[i,1,2],rotation:[0,0,0],scale:1},
    array:{count:5,pattern:'ring',radius:1},motion:{mode:'spline',from:[0,1,2],to:[2,3,4],points:[[0,1,2],[2,3,4]]},
    envelope:{fadeIn:.05+i/100,inStyle:'snap',scalePreset:'constant'}
  }))
})

test('creative commands edit the selected branch without cloning or mutating nested effects',()=>{
  const [layer]=source.layers
  const commands=['muteLayer','soloLayer','colorRole:body','resetTransform','dropGround','quickCount:1','arrayPattern:fan',
    'motionMode:linear','motionPreset:forward','envPreset:scale:constant']
  for(const command of commands){
    const changed=layerCommand(source,layer,...command.split(':') as [string,string?])
    assert.notEqual(changed.layers[0],layer)
    assert.equal(changed.layers[0].effect,layer.effect)
    assert.equal(changed.layers[63],source.layers[63])
    assert.equal(changed.colorDirector,source.colorDirector)
  }
  assert.equal(layerCommand(source,layer,'dropGround').layers[0].motion.from[1],.02)
  assert.equal(layerCommand(source,layer,'quickCount',1).layers[0].array.pattern,'single')
  assert.equal(layerCommand(source,layer,'dupLayer'),undefined)
  assert.equal(layerCommand(source,layer,'moveOrder','up'),undefined)
  assert.equal(layerCommand(source,layer,'moveOrder','down').layers[1],layer)
  assert.equal(layerCommand(source,layer,'delLayer').layers.length,63)
  const copied=layerCommand(source,layer,'copyEdges','group')
  assert.equal(copied.layers[1].envelope.fadeIn,.05)
  assert.equal(copied.layers[3],source.layers[3])
  for(const [command,key] of [['groupMute','mute'],['groupSolo','solo']]){
    const next=layerCommand(source,layer,command)
    assert.ok(next.layers.slice(0,3).every(entry=>entry[key]))
    assert.ok(next.layers.slice(3).every(entry=>!entry[key]))
  }
})

test('cue and color edits use independent patches and preserve track references',()=>{
  const cue={key:'timeWarp',index:0}
  const muted=cueEdit(source,cue,'mute')
  assert.equal(muted.timeWarp[0].mute,true)
  assert.equal(muted.layers,source.layers)
  assert.equal(cueEdit(source,cue,'dup').timeWarp.length,2)
  assert.equal('timeWarp' in cueEdit(source,cue,'del'),false)
  for(const [name,arg] of [['directorToggle'],['directorHarmony','analog'],['variation','2'],['matchStage']]){
    const next=colorCommand(source,name,arg,'night')
    assert.notEqual(next.colorDirector,source.colorDirector)
    assert.equal(next.layers,source.layers)
    assert.equal(next.timeWarp,source.timeWarp)
  }
  assert.equal(colorCommand(source,'directorToggle').colorDirector.enabled,false)
  assert.equal(source.colorDirector.enabled,true)
})
