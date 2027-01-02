import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createTracks,TRACK_SPAN,TRACK_SIZE,RECOVERY} from '../src/survival/tracks.js'
import {createGraveyardWorld} from '../src/survival/world.js'
import {createRun} from '../src/survival/simulation.js'
import {createMistTerrain} from '../src/survival/mistTerrain.js'

const cell=TRACK_SPAN/TRACK_SIZE
function read(track,x,z){
  const at=v=>Math.floor(v/cell)&(TRACK_SIZE-1)
  const k=4*(at(z)*TRACK_SIZE+at(x))
  const [u,v,p,a]=track.texture.image.data.slice(k,k+4)
  return {x:(u-128)/127,z:(v-128)/127,force:p/255,contact:a/255}
}

test('the whole footprint points outwards, including the back and the diagonals',t=>{
  const tracks=createTracks()
  t.after(tracks.dispose)
  tracks.update({x:0,z:0})
  for(let n=0;n<16;n++){
    const dx=Math.cos(n*Math.PI/8),dz=Math.sin(n*Math.PI/8)
    const s=read(tracks,.32*dx,.32*dz)
    assert.ok(s.force>.68&&s.contact>.68)
    assert.ok(dx*s.x+dz*s.z>.93)
  }
  assert.equal(read(tracks,1.12,0).force,0)
})

test('enemy feet leave a recovering track, airborne bodies and portals do not drag it',t=>{
  const tracks=createTracks()
  t.after(tracks.dispose)
  const baseEnemy={x:2,z:5,hp:3,radius:.4,vx:4}
  const enemy:typeof baseEnemy & {lift?:number}=baseEnemy
  const run={x:0,z:0,airTime:0,enemies:[enemy]}
  for(let i=0;i<60;i++){
    enemy.x+=enemy.vx/60
    run.airTime+=1/60
    tracks.update(run)
  }
  const start=read(tracks,3,5)
  assert.ok(start.force>.51&&start.contact<.65)
  const first=tracks.texture.version
  tracks.update(run)
  assert.equal(tracks.texture.version,first)
  run.x=7
  enemy.x=-7;enemy.lift=3
  run.airTime+=.48
  tracks.update(run)
  assert.equal(read(tracks,-7,5).force,0)
  assert.equal(read(tracks,3,0).force,0)
  assert.ok(read(tracks,3,5).force<start.force)
  run.airTime+=RECOVERY
  tracks.update(run)
  assert.equal(read(tracks,3,5).force,0)
  assert.equal(read(tracks,0,0).force,0)
})

test('world wrapping does not replicate a footprint one texture-width away',t=>{
  const tracks=createTracks()
  t.after(tracks.dispose)
  tracks.update({x:-2,z:1})
  tracks.update({x:2+TRACK_SPAN,z:1,airTime:.1})
  assert.equal(read(tracks,-2+TRACK_SPAN,1).force,0)
  tracks.clear()
  assert.equal(tracks.size,0)
  assert.equal(read(tracks,2+TRACK_SPAN,1).force,0)
})

test('clipmap tiers bound draws, cull empty tiles, preserve a draft and release both maps once',()=>{
  const scene=new T.Scene()
  const run=createRun(),world=createGraveyardWorld(scene)
  const tiers=[]
  scene.traverse(m=>{if(m.name.startsWith('Meadow clipmap'))tiers.push(m)})
  assert.equal(tiers.length,3)
  const buffers=tiers.map(m=>m.geometry.attributes.tileOrigin.array)
  const frames=[]
  const map=()=>tiers[0].material.uniforms.contactField.value
  for(const lod of [0,1,2]){
    world.update(run,1/60,lod,false)
    const steps=[]
    for(const [i,m] of tiers.entries()){
      const {geometry:g}=m
      const attr=g.attributes.tileOrigin
      assert.equal(attr.array,buffers[i])
      assert.ok(g.instanceCount<=attr.count*attr.meshPerAttribute)
      steps.push(g.instanceCount)
    }
    frames.push(steps.reduce((a,b)=>a+b,0))
  }
  assert.ok(frames[0]<frames[1]&&frames[1]<frames[2])
  const play=map(),original=play.image.data.slice()
  world.reset('preview')
  const preview=map()
  assert.notEqual(play,preview)
  world.update({...run,x:3},1/60,1,false)
  world.reset('play')
  assert.equal(map(),play)
  assert.deepEqual(play.image.data,original)
  world.update(run,1/60,2,false,{visible:()=>false})
  assert.ok(tiers.every(m=>!m.visible))
  world.update(run,1/60,2,true)
  assert.ok(tiers.every(m=>!m.visible))
  let releases=0
  for(const item of [play,preview])item.addEventListener('dispose',()=>releases++)
  world.dispose();world.dispose()
  assert.equal(releases,2)
  assert.equal(scene.children.length,0)
})

test('the cached boundary texture follows the current district and the active shield',t=>{
  const f=createMistTerrain(.25,new Float32Array([.22,.66,1.1,1.68]))
  t.after(f.dispose)
  const r=createRun()
  const {boundaries,terrainFrame,mistShield}=f.uniforms
  const origin=new T.Vector2()
  f.update(r,origin)
  const {width,data}=boundaries.value.image
  const version=boundaries.value.version
  const sample=(x,z)=>{
    const col=n=>Math.floor((n*terrainFrame.value.z+.5)*width)
    const k=4*(col(x)+width*col(z))
    return data.slice(k,k+4)
  }
  const gate=sample(-4.9,3.8)
  assert.ok(gate[2]<128&&gate[3]>.4*255)
  assert.ok(sample(0,0)[2]===255)
  assert.ok(sample(-4.9,4.41)[1]>235)
  origin.set(1.25,-2)
  Object.assign(r,{x:1.28,z:-2,shieldHits:1,shieldRadius:2})
  f.update(r,origin)
  assert.equal(boundaries.value.version,version)
  assert.ok(Math.abs(mistShield.value.x-.03)<.001)
  assert.equal(mistShield.value.z,2)
  r.shieldHits=0
  r.cellX++
  f.update(r,origin)
  assert.equal(mistShield.value.z,0)
  assert.ok(boundaries.value.version>version)
})
