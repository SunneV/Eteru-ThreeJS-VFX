import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {readFile,readdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {effects,timeMarks,byId} from '../src/catalog/collection.js'

const root=fileURLToPath(new URL('../',import.meta.url))
async function assertWebp(url){
  assert.match(url,/^\.\/assets\/.+\.webp$/)
  const buf=await readFile(path.resolve(root,url))
  assert.equal(buf.toString('ascii',0,4),'RIFF',url)
  assert.equal(buf.toString('ascii',8,12),'WEBP',url)
  return buf
}
import {filters,queryCards} from '../src/catalog/groups.js'
import {isStudy,clipIndex,restoredIds} from '../src/catalog/restored.js'
import {contacts} from '../src/engine/events/index.js'
import {frameAt,lightAt,shotList} from '../src/engine/storyboard.js'
import {autoShot,motionAt} from '../src/engine/director.js'
import {createVFX} from '../src/engine/engine.js'

const studies=effects.filter(isStudy)
const defaults={style:'cinematic',quality:'auto',rate:1,scale:1,seed:47,height:0,main:true,
  density:1,wind:2,direction:55,turbulence:1,gusts:.2,viewMode:'cinema',shot:'auto'}

test('the four reference groups have stable IDs, phases and distinct names',()=>{
  assert.equal(studies.length,24)
  for(const key of [1,2,3,4]){
    const rows=studies.filter(e=>clipIndex(e)===key)
    assert.equal(rows.length,6)
    assert.equal(rows[0].id,4761+(key-1)*6)
    assert.equal(new Set(rows.map(r=>r.short)).size,6)
    for(const s of rows){
      for(const row of timeMarks(s))assert.ok(row[1])
    }
  }
  const browse=group=>queryCards({...filters(),group})
  for(const [kind,family,n] of [['aureole','bastion',6],['current','fluids',6],['kiln','fire',12]]){
    assert.equal(browse(family).filter(e=>e.kind===kind).length,n)
    assert.equal(browse('new').filter(e=>e.kind===kind).length,n)
  }
  assert.equal(queryCards({...filters(),group:'restored'}).length,restoredIds.length)
  assert.ok(queryCards(filters(),'water ribbons').some(s=>s.id===4767))
  assert.ok(queryCards(filters(),'golden dome').some(s=>s.id===4761))
})

test('camera paths follow the four studies without adding fake impacts to quiet shots',()=>{
  for(const ref of studies){
    const s={...defaults,...ref}
    const shots=shotList(s)
    assert.ok(shots.length>1)
    assert.ok(shots.every(([p],i)=>i?p>shots[i-1][0]&&p<1:p===0))
    assert.equal(frameAt({...s,viewMode:'normal'},1),null)
    const total=s.duration
    for(let i=0;i<80;i++){
      const t=total*i/80,path=frameAt(s,t),light=lightAt(s,t)
      assert.ok([...path.aim,...path.eye,path.bank,path.lens,path.rush,path.half,...light.point,light.power].every(Number.isFinite),'#'+s.id)
      if(!contacts(s).length)assert.equal(motionAt(s,t).hit,0)
    }
    if(s.loop)assert.deepEqual(frameAt(s,0),frameAt(s,total))
  }
  const water=byId.get(4767)
  assert.deepEqual(contacts(water).map(e=>+(water.duration*e.at).toFixed(3)),[7.29,7.85])
  assert.equal(motionAt({...defaults,...water},7.24).hit,0)
  assert.ok(motionAt({...defaults,...water},7.36).hit>0)
})

test('legacy cinematic framing moves gently without force and is reversible',()=>{
  for(const id of [1,21,24,44,81,101,168,351,1501,1771,1981,2501,2645,2901,3501,4201]){
    const s={...defaults,...effects[id-1]}
    assert.equal(autoShot(s),'stage')
    assert.ok(shotList(s).length>=2)
    const a=motionAt(s,s.duration*.35),b=motionAt(s,s.duration*.6)
    assert.notEqual(a.yaw,b.yaw)
    assert.deepEqual(a,motionAt(s,s.duration*.35))
    if(!contacts(s).length)assert.equal(a.hit+b.hit,0)
    assert.equal(motionAt({...s,viewMode:'normal'},.35).zoom,1)
  }
  const shield={...defaults,...byId.get(801)}
  assert.equal(autoShot(shield),'stage')
  assert.equal(autoShot({...shield,shieldMode:'still'}),'fixed')
})

test('all 24 studies replay exactly after random seeks in four looks and at four LODs',()=>{
  for(const e of studies)for(const style of ['natural','cinematic','stylized','toon']){
    const s={...defaults,...e,style}
    const fx=createVFX(s)
    try{
      for(let lod=0;lod<4;lod++){
        fx.setLOD(lod)
        function sample(p){
          fx.update(p*fx.duration)
          fx.group.updateMatrixWorld(true)
          const out=[]
          fx.group.traverse((o:RenderNode)=>{
            if(!o.geometry)return
            out.push(+o.visible,...o.matrixWorld.elements)
            for(const {value} of Object.values<import('three').IUniform>(o.material.uniforms||{})){
              if(typeof value==='number')out.push(value)
              else if(value?.isVector2||value?.isVector3||value?.isVector4)out.push(...value.toArray())
            }
          })
          assert.ok(out.length>0&&out.every(Number.isFinite),'#'+e.id+' '+style+' LOD'+lod)
          return out
        }
        const snap=sample(.41)
        sample(.83);sample(.01)
        assert.deepEqual(sample(.41),snap,'#'+e.id+' '+style+' LOD'+lod)
      }
    }finally{fx.dispose()}
  }
})

test('gallery references pair the same preset and timestamp; all study frames and manifests are local WebP files',async()=>{
  const {stills}=await import('../src/ui/frames.js')
  const {previous,reviewFrames}=await import('../src/ui/reviewFrames.js')
  const {featured}=await import('../src/ui/featured.js')
  const {previews}=await import('../src/ui/previews.js')
  const {plates}=await import('../src/engine/flat/plates.js')
  assert.equal(Object.keys(previous).length,58)
  assert.equal(Object.keys(stills).length,533)
  assert.equal(Object.keys(featured).length,24)
  assert.equal(Object.keys(previews).length,78)
  assert.equal(Object.keys(plates).length,19)
  for(const entry of effects.filter(e=>e.kind==='breaker')){
    const [moment,url]=stills[entry.id]
    assert.ok(moment>0&&moment<entry.duration)
    await assertWebp(url)
  }
  for(const id of [...Object.keys(previous),...studies.map(s=>s.id)]){
    const s=effects[+id-1]
    const [moment,src]=stills[id]
    assert.ok(moment>0&&moment<s.duration/s.energy,'#'+id)
    assert.equal(src,reviewFrames[id][1])
    await assertWebp(src)
    assert.notEqual(src,previous[id])
    if(previous[id])await assertWebp(previous[id])
  }
  for(const id of restoredIds)assert.ok(previous[id],'missing #'+id)
  for(const url of [...Object.values(featured),...Object.values(previews),...Object.values(plates)])await assertWebp(url)

  const stillsManifest=JSON.parse(await readFile(path.join(root,'assets/stills/manifest.json'),'utf8'))
  const platesManifest=JSON.parse(await readFile(path.join(root,'assets/plates/manifest.json'),'utf8'))
  const manifestFiles=new Set([
    ...Object.values(stillsManifest.sets).flatMap(set=>Object.values(set).map(x=>x.file)),
    ...Object.values<{file:string}>(platesManifest).map(x=>x.file)
  ])
  const walk=async dir=>{
    const out=[]
    for(const e of await readdir(dir,{withFileTypes:true})){
      const full=path.join(dir,e.name)
      if(e.isDirectory())out.push(...await walk(full))
      else if(e.name.endsWith('.webp'))out.push(path.relative(root,full).replaceAll('\\','/'))
    }
    return out
  }
  const diskFiles=new Set(await walk(path.join(root,'assets')))
  assert.deepEqual([...diskFiles].sort(),[...manifestFiles].sort())
})

test('2D flat water fallback draws every current and breaker preset without throwing',async()=>{
  const {drawWater}=await import('../src/engine/flat/studies.js')
  const grad={addColorStop(){}}
  const ctx={globalAlpha:1,globalCompositeOperation:'source-over',lineWidth:1,strokeStyle:'',fillStyle:'',
    save(){},restore(){},translate(){},scale(){},rotate(){},beginPath(){},closePath(){},
    moveTo(){},lineTo(){},bezierCurveTo(){},ellipse(){},arc(){},rect(){},clip(){},fill(){},stroke(){},fillRect(){},
    createRadialGradient(){return grad}}
  for(const e of effects.filter(x=>x.kind==='current'||x.kind==='breaker')){
    drawWater(ctx,{...defaults,...e},e.duration*.5,1,0)
  }
})

