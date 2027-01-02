import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const rootDir=fileURLToPath(new URL('../',import.meta.url))
import {footprint,previewCache} from '../src/engine/cache.js'
import {timeWindow,loopedPosition,visibleStart} from '../src/ui/timeline.js'
import {layout,portFiles,gifSpec,timeForFrame} from '../src/export/atlas.js'
import {poseRate,sampleTime} from '../src/engine/clock.js'
import {cameraTime} from '../src/engine/cameraClock.js'
import {effects,byId} from '../src/catalog/collection.js'
import {stills} from '../src/ui/frames.js'
import {upgrades} from '../src/ui/upgradeFrames.js'

test('cache eviction disposes the oldest inactive preview, limits bytes and replaces slider variants',()=>{
  const retired=[],cache=previewCache({count:2,limit:10})
  const put=(n,size=4,id=n)=>cache.put(n,{group:{removeFromParent(){}},estimateBytes:()=>size,dispose(){retired.push(n)}},id)
  put(1);put(2);put(3)
  assert.deepEqual(retired,[1])
  assert.equal(cache.take(1),null)
  assert.ok(cache.take(2))
  put(4,4,3);put(5,7);put(6,11)
  assert.deepEqual(retired,[1,3,4,6])
  assert.deepEqual(cache.stats(),{entries:1,bytes:7,hits:1,misses:1})
  cache.clear();cache.clear()
  assert.deepEqual(retired,[1,3,4,6,5])
  const array=new Uint8Array(300),map={isTexture:true,image:{data:array}}
  const node={geometry:{attributes:{position:{array}}},material:{map,uniforms:{u:{value:map}}}}
  assert.equal(footprint({traverse(f){f(node);f(node)}}),8192+300)
})

test('A–B ranges wrap on a frame skip and a native camera runs between stepped animation poses',()=>{
  const range=timeWindow(.8,.3)
  assert.equal(timeWindow(0,.000001),null)
  assert.deepEqual(range,[.3,.8]);assert.equal(loopedPosition(.2,range),.3)
  assert.ok(Math.abs(loopedPosition(2.4,range)-.4)<1e-10)
  const s={style:'toon',cameraCadence:'native',cadence:'auto',duration:4,rate:1,energy:1}
  assert.equal(poseRate(s),15);assert.equal(sampleTime(s,.23),.2)
  assert.equal(cameraTime(s,.23),.23)
  assert.equal(cameraTime({...s,cameraCadence:'effect'},.23),.2)
  assert.equal(visibleStart(s,.21),13/60)
  assert.equal(sampleTime({...s,style:'cartoon'},.23),.23)
})

test('shader files identify the source, crop the score and keep one-shot and loop endpoints distinct',()=>{
  const s={...byId.get(4785),main:true,rate:1,energy:1,repeat:false,style:'ink',viewMode:'normal'}
  const spec=layout(s,{columns:8,range:[.25,.75]})
  assert.equal(spec.frames,64)
  assert.equal(timeForFrame(spec,0),s.duration/4)
  assert.equal(timeForFrame(spec,63),s.duration*.75)
  const loop={...spec,loop:true}
  assert.ok(timeForFrame(loop,63)<timeForFrame(spec,63))
  const files=portFiles(s,spec,new Uint8Array([0]))
  const manifest=JSON.parse(files.find(f=>f.name==='effect.json').data)
  assert.equal(manifest.author,'SunneV')
  assert.ok(manifest.phases.length>1&&manifest.phases.every(x=>x.from>=0&&x.to<=spec.duration))
  for(const suffix of ['.shader','.hlsl','.gdshader','.wesl'])assert.ok(files.some(f=>f.name.toLowerCase().endsWith(suffix)),suffix)
  assert.throws(()=>layout(s,{columns:16,size:512}))
  assert.throws(()=>portFiles(s,spec,null,'unknown'))
  const gif=gifSpec(s,{range:[.25,.75],width:640,fps:20})
  assert.equal(gif.frames,46);assert.equal(gif.height,360)
  assert.throws(()=>gifSpec(s,{range:[.8,.2]}))
  assert.ok(gifSpec({...s,duration:900},{width:960,fps:30}).frames*960*540<=142000000)
})

test('Bevy shader syntax, Rust asset path and setup instructions match each export target',()=>{
  const s={...byId.get(4792),rate:1,energy:1,duration:4,repeat:true}
  const spec=layout(s,{columns:4,interpolate:false})
  const filesFor=target=>Object.fromEntries(portFiles(s,spec,new Uint8Array(),target).map(f=>[f.name,f.data]))
  const all=filesFor('all')
  const current=filesFor('bevy')
  const legacy=filesFor('bevy018')
  assert.deepEqual(JSON.parse(all['effect.json']).targets.sort(),['bevy','godot','unity','unreal'])
  for(const [files,ext,version] of [[all,'wesl','0.20'],[current,'wesl','0.20'],[legacy,'wgsl','0.18']]){
    const path='Bevy/effect.'+ext
    const names=Object.keys(files).filter(name=>name.startsWith('Bevy/'))
    assert.deepEqual(names.sort(),['Bevy/README.md',path,'Bevy/main.rs'])
    assert.ok(files['Bevy/main.rs'].includes('"effect.'+ext+'".into()'))
    assert.ok(files['Bevy/main.rs'].includes('Vec4::new(0.0, 4.0, 1.0, 0.0)'))
    assert.ok(files['Bevy/README.md'].includes('cargo add bevy@'+version))
    assert.ok(files['Bevy/README.md'].includes('assets/effect.'+ext))
    if(files!==all){
      assert.deepEqual(JSON.parse(files['effect.json']).targets,['bevy'])
      assert.deepEqual(Object.keys(files).filter(name=>name.includes('/')).sort(),names)
    }
    if(files===current)for(const name of names)assert.equal(files[name],all[name])
  }
  const wesl=current['Bevy/effect.wesl']
  assert.match(wesl,/^import bevy_pbr::render::forward_io::VertexOutput;$/m)
  assert.equal(wesl.split('@group(constants::MATERIAL_BIND_GROUP)').length-1,3)
  assert.doesNotMatch(wesl,/#import|#\{/)
  assert.match(legacy['Bevy/effect.wgsl'],/^#import bevy_pbr::forward_io::VertexOutput$/m)
  assert.ok(legacy['Bevy/effect.wgsl'].includes('@group(#{MATERIAL_BIND_GROUP})'))
})

test('every new electric effect has a seekable local WebP still',()=>{
  for(let id=4785;id<=4804;id++){
    const [moment,url]=stills[id],s=effects[id-1]
    assert.equal(stills[id],upgrades[id])
    assert.ok(moment>0&&moment<s.duration/s.energy)
    assert.match(url,/^\.\/assets\/stills\/upgrade\/\d+\.webp$/)
    const buf=readFileSync(path.resolve(rootDir,url))
    assert.equal(buf.toString('ascii',0,4),'RIFF')
    assert.equal(buf.toString('ascii',8,12),'WEBP')
  }
})
