import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Group} from 'three'
const rootDir=fileURLToPath(new URL('../',import.meta.url))
import {effects} from '../src/catalog/collection.js'
import {vault} from '../src/packs/vault/index.js'
import {vaultFrames} from '../src/ui/vaultFrames.js'
import {vaultPhases} from '../src/packs/vault/score.js'
import {phaseScore} from '../src/catalog/score.js'
import {contacts} from '../src/engine/events/index.js'
import {frameAt,lightAt,shotList} from '../src/engine/storyboard.js'
import {disposeTree,windAt} from '../src/engine/engine.js'
import {sourceSeconds} from '../src/engine/retime.js'

const catalog=effects.filter(e=>e.kind==='vault')
const configure=(e,lod=0)=>({...e,seed:e.id,style:'cinematic',quality:'high',lod,viewMode:'cinema',
  shot:'auto',travel:.74,height:0,scale:1,rate:1,wind:2.4,gusts:.28,direction:72,main:true,
  density:1,turbulence:1,repeat:true})

test('all 100 relics have a seekable still, action cues and contacts on their own score',()=>{
  assert.equal(catalog.length,100)
  assert.equal(Object.keys(vaultFrames).length,100)
  const scores=new Set()
  for(const entry of catalog){
    const s=configure(entry),id=s.id
    const [moment,url]=vaultFrames[id]
    assert.ok(moment>0&&moment<s.duration)
    assert.match(url,/^\.\/assets\/stills\/vault\/\d+\.webp$/)
    const buf=readFileSync(path.resolve(rootDir,url))
    assert.equal(buf.toString('ascii',0,4),'RIFF')
    assert.equal(buf.toString('ascii',8,12),'WEBP')
    const phases=phaseScore(s)
    scores.add(phases.map(p=>p.title).join('|'))
    const hits=contacts(s)
    for(const cue of hits){
      assert.ok(phases.some(p=>p.start===cue.at),'contact '+id)
      assert.ok(shotList(s).some(([p])=>p===cue.at),'camera '+id)
    }
    const edited={...s,phaseTiming:phases.slice(1).map(p=>[p.start,p.start*.88])}
    for(const p of phases){
      const seconds=sourceSeconds(edited,p.start*.88*s.duration)
      assert.ok(Math.abs(seconds-p.start*s.duration)<1e-7)
    }
    if(id!==2733)assert.deepEqual(entry.phases,vaultPhases(entry.variant,entry.loop))
    if(s.loop)assert.equal(hits.length,0)
  }
  assert.equal(scores.size,100)
})

test('vault cameras track without cuts and return to the same loop pose and lighting',()=>{
  for(const entry of catalog){
    const s=configure(entry)
    const pose=t=>{
      const frame=frameAt(s,t)
      return [...frame.eye,...frame.aim,frame.bank,frame.rush,frame.lens]
    }
    const d=s.duration,epsilon=.00001
    for(const [p] of shotList(s)){
      if(!p&&!s.loop)continue
      const a=pose((p||1)*d-epsilon),b=pose(p*d+epsilon)
      assert.ok(a.every((x,i)=>Math.abs(x-b[i])<.003),'camera '+s.id)
    }
    if(s.loop){
      const f=lightAt(s,0),g=lightAt(s,d-epsilon)
      assert.ok(Math.abs(f.power-g.power)<.003,'light '+s.id)
      assert.ok(windAt(s,0).every((x,i)=>Math.abs(x-windAt(s,d-epsilon)[i])<.003))
    }
  }
})

test('vault relief, trails and impact state survive random access at both geometry extremes',()=>{
  for(const entry of catalog)for(const lod of [0,3]){
    const s=configure(entry,lod)
    if(lod===3)s.seed=0xffffffff
    const root=new Group()
    const draw=vault(root,s)
    const mesh=(root.getObjectByName('Vault · relief') as RenderNode).geometry
    const lines=(root.getObjectByName('Vault · filigree') as RenderNode).geometry
    const shape=p=>{
      draw(p*s.duration,.1,-.28)
      const n=mesh.drawRange.count,l=lines.drawRange.count
      assert.ok(n<=mesh.attributes.position.count&&l<=lines.index.count)
      const sample=[n,l]
      // The cups, scales and prism also have independent lathed or cut parts.
      root.updateMatrixWorld(true)
      root.traverse((obj:RenderNode)=>{
        if(obj.isMesh&&!obj.name.startsWith('Vault · ')&&!obj.isInstancedMesh)
          sample.push(...obj.matrixWorld.elements)
      })
      assert.ok(n+l>0||sample.length>2,'empty relic '+s.id)
      for(const [g,size] of [[mesh,n*3],[lines,l]] as const){
        const a=g.attributes.position.array
        for(let i=0;i<size;i+=Math.max(1,Math.floor(size/73))){
          assert.ok(Number.isFinite(a[i]),'invalid position '+s.id)
          sample.push(a[i])
        }
      }
      return sample
    }
    try{
      const before=shape(.47)
      for(const p of [.82,.28,.76,.55,.44,.625,.19,.91])shape(p)
      for(const event of contacts(s))shape(event.at+.01)
      assert.deepEqual(shape(.47),before,'seek '+s.id)
      if(s.loop)assert.deepEqual(shape(0),shape(1),'loop '+s.id)
    }finally{disposeTree(root)}
  }
})
