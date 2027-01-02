import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {Group,Vector3,Vector4} from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {defaultState} from '../src/api/state.js'
import {growPlant} from '../src/packs/grove/plant.js'
import {plantFor} from '../src/packs/grove/variants.js'
import {createHover} from '../src/packs/grove/hover.js'
import {entries} from '../src/packs/grove/garden/list.js'
import {folds} from '../src/packs/grove/garden/mesh/folds.js'
import {samplePath,surface} from '../src/packs/grove/garden/mesh/geometry.js'
import {railFit} from '../src/packs/grove/garden/framing.js'
import {barkMap,furrow} from '../src/packs/grove/garden/paint/relief.js'
import {link} from '../src/packs/grove/garden/structure/joints.js'
import {studyArea} from '../scripts/grove-review/framing.js'
import {reviews} from '../scripts/grove-review/reviews.js'

function grow(plant,lod=0,snowLoad=1){
  const group=new Group()
  const tick=growPlant(group,plant,{colors:plant.colors,density:1,lod,snowLoad,naturalLight:.45})
  tick(3.2,2.4,0)
  return {group,tick}
}

test('the garden keeps public names, variant order, seed and stage in sync',()=>{
  assert.equal(entries.length,80)
  assert.equal(defaultState(5108).kind,'butterflystorm')
  assert.deepEqual(entries.map(s=>s.id).sort((a,b)=>a-b),Array.from({length:80},(_,i)=>5109+i))
  assert.equal(new Set(entries.map(e=>e.group)).size,10)
  assert.equal(new Set(entries.map(e=>e.key)).size,entries.length)
  for(const [i,spec] of entries.entries()){
    const s=defaultState(spec.id)
    assert.equal(s.kind,'grove')
    assert.deepEqual([s.id,s.variant,s.short,s.seed,s.growthStage,s.snowLoad],[i?5108+i:5188,3+i,spec.name,spec.id,1,0])
    const [score,good,improve]=reviews[spec.key]
    assert.ok(score>=1&&score<=10&&good.length&&improve.length)
    const regular=plantFor(spec.variant)
    assert.equal(regular.seed,s.seed)
    assert.equal(regular.stage,1)
    const signature=p=>[p.branches[0]?.path,p.clouds.at(-1)?.at,p.sprays.at(-1)?.path,p.extent]
    const seen=new Set()
    for(const seed of [0,s.seed]){
      for(const age of [0,1,2]){
        const p=plantFor(spec.variant,seed,age)
        assert.equal(p.key,spec.key)
        assert.equal(p.seed,seed)
        assert.equal(p.stage,age)
        seen.add(JSON.stringify(signature(p)))
      }
    }
    assert.equal(seen.size,6,spec.key)
  }
})

test('old oak forks and attached rock roots survive cache eviction',()=>{
  for(const spec of entries.slice(-16)){
    const p=plantFor(spec.variant,11,2)
    const roots=p.branches.filter(b=>b.bark==='root')
    assert.ok(roots.length>=12,p.key)
    if(spec.group==='cliffs'){
      assert.ok(p.mount.rocks.length>5)
      assert.ok(roots.some(b=>b.path.some(a=>a[1]<p.mount.at[1]*.8)))
    }else{
      assert.ok(p.branches.filter(b=>b.sculpt).length>=10)
      assert.ok(p.extent[0]>25&&p.height>25)
    }
    for(const item of entries.slice(0,14))plantFor(item.variant)
    const again=plantFor(spec.variant,11,2)
    assert.notEqual(p,again)
    assert.deepEqual(again.branches,p.branches)
    assert.deepEqual(again.clouds,p.clouds)
    assert.deepEqual(again.mount,p.mount)
  }
})

test('an attached twig inherits deflection, a thicker arm resists the same snow',()=>{
  function plant(r){
    const baseBase={path:[[0,0,0],[0,2,0],[2,2.2,0]],base:r,tip:r*.6}
    const base:typeof baseBase & {rig?:number[][]}=baseBase
    const baseTwig={path:[[2,2.2,0],[2.5,2.3,.52]],base:.018,tip:.005}
    const twig:typeof baseTwig & {rig?:number[][]}=baseTwig
    const baseCloud={at:twig.path.at(-1),radii:[.81,.78,.85]}
    const cloud:typeof baseCloud & {rig?:number[]}=baseCloud
    link({branches:[base,twig],sprays:[],accents:[],clouds:[cloud]},4)
    assert.deepEqual(base.rig.at(-1),twig.rig[0])
    assert.deepEqual(twig.rig.at(-1),cloud.rig)
    assert.ok(base.rig.at(-1)[1]>0)
    return base.rig.at(-1)
  }
  const thick=plant(.26),thin=plant(.09)
  assert.ok(thick[1]<thin[1]&&thick[2]<thin[2])
})

test('pointer reversal, gaps and the loop seam produce no impulse',()=>{
  const touch=new Vector4(),shove=new Vector4()
  const hover=createHover(plantFor(67),1,touch,shove)
  const contact={point:new Vector3(3,25,11),way:new Vector3(1,0,0)}
  hover.reset()
  for(let i=0;i<240;i++){
    const last=shove.clone()
    if(i===28)contact.way.x=-1
    hover.follow(((570+i)%600)/60,i<85&&i%13?contact:null)
    const distance=last.sub(shove).length()
    assert.ok(distance<.012,'pointer change at frame '+i)
    if(i===28)assert.ok(shove.x>0)
  }
  assert.equal(shove.length(),0)
  assert.equal(touch.length(),0)
})

test('the snow slider keeps geometry and phase, bark is shared and the transmission field is released once',()=>{
  const {group,tick}=grow(plantFor(19),0,0)
  const leaf:RenderNode=group.getObjectByName('Foliage'),u=leaf.material.uniforms
  const depth:RenderNode=group.getObjectByName('Foliage depth')
  assert.equal(depth.geometry,leaf.geometry)
  assert.equal(depth.material.colorWrite,false)
  assert.equal(depth.material.uniforms.gate,u.gate)
  assert.equal(group.getObjectByName('Snow'),undefined)
  const time=u.time.value
  group.userData.snowCover(1.1)
  assert.equal(u.snow.value,1)
  assert.equal(u.time.value,time)
  const snow=group.getObjectByName('Snow')
  assert.ok(snow.visible)
  group.userData.snowCover(-1)
  assert.equal(u.snow.value,0)
  assert.equal(snow.visible,false)
  group.userData.snowCover(.8)
  assert.equal(group.getObjectByName('Snow'),snow)
  assert.equal(group.getObjectByName('Foliage'),leaf)
  tick(4.6,2.4,0)
  assert.notEqual(u.time.value,time)
  const field=u.transmission.value
  assert.ok(field.isData3DTexture)
  assert.equal(field.image.width,48)
  const pixels=field.image.data
  assert.ok(pixels.some((x,i)=>!(i%4)&&x<35))
  assert.ok(pixels.some((x,i)=>!(i%4)&&x>240))
  assert.ok(pixels.some((x,i)=>i%4===3&&x<20))
  assert.ok(pixels.some((x,i)=>i%4===3&&x>240))
  const bark=barkMap()
  assert.equal(bark,u.barkRelief.value)
  assert.equal(bark.userData.shared,true)
  assert.equal(furrow(.25,.33),furrow(1.25,1.33))
  assert.notEqual(furrow(.25,.33),furrow(.25,.47))
  let freed=0,paint=0,meshes=0
  field.addEventListener('dispose',()=>freed++)
  leaf.geometry.addEventListener('dispose',()=>meshes++)
  const shared=()=>paint++
  bark.addEventListener('dispose',shared)
  disposeTree(group)
  bark.removeEventListener('dispose',shared)
  assert.deepEqual([freed,meshes,paint],[1,1,0])
})

test('carved rings follow the slope of a widening trunk across the texture seam',()=>{
  const shell=surface(),sides=12,steps=4
  const path=samplePath([[0,0,0],[0,2,0]],steps)
  for(const {at,cross,face} of path){
    for(let i=0;i<=sides;i++){
      const theta=2*Math.PI*i/sides
      const ray=cross.clone().multiplyScalar(Math.cos(theta)).addScaledVector(face,Math.sin(theta))
      const id=shell.point(at.clone().addScaledVector(ray,1+at.y*.5),ray,i/sides,at.y,0,0,0,0,[0,0,0])
      if(i&&at.y)shell.stitch(id,sides+1)
    }
  }
  const {normal}=folds(shell.build(),[[0,sides,steps]]).attributes
  for(let i=0;i<=steps;i++){
    const head=i*(sides+1)
    assert.ok(new Vector3().fromBufferAttribute(normal,head)
      .distanceTo(new Vector3().fromBufferAttribute(normal,head+sides))<1e-6)
    for(let j=0;j<=sides;j++){
      const n=new Vector3().fromBufferAttribute(normal,head+j)
      assert.ok(Math.abs(n.length()-1)<1e-6)
      assert.ok(n.y<-.2&&n.y>-.45)
    }
  }
})

// The absolute-time pose must match exactly, even after reversing wind
// and seeking backwards. Copy the uniform values before the next tick.
function checkPose({group,tick},key){
  const u=(group.getObjectByName('Foliage')??group.getObjectByName('Sprays')).material.uniforms
  const fields=['time','gust','stem','crown','droop','flutter','lag','wind','spring','heading','snow','touch','shove']
  function pose(t,x,z){
    tick(t,x,z)
    return structuredClone(fields.map(k=>u[k].value))
  }
  const first=pose(1.25,2.4,0)
  assert.notDeepEqual(first,pose(4.2,-2.4,1),key)
  assert.deepEqual(first,pose(1.25,2.4,0),key)
}

function inspect(group){
  const buffers=new Set()
  let vertices=0,bytes=0
  for(const item of group.children){
    if(!item.visible)continue
    const g=item.geometry
    vertices+=g.attributes.position.count*(g.instanceCount??1)
    if(g.index){
      const size=g.attributes.position.count
      assert.ok(g.index.array.every(v=>v<size),item.name)
    }
    for(const attribute of [...Object.values(g.attributes),g.index]){
      if(!attribute||buffers.has(attribute.array))continue
      buffers.add(attribute.array)
      bytes+=attribute.array.byteLength
      assert.ok(attribute.array.every(Number.isFinite),item.name)
    }
  }
  assert.ok(group.children.length<=12)
  assert.ok(bytes<8*1024*1024)
  return vertices
}

test('mature specimens keep finite 3D surfaces within the close and distant budgets',()=>{
  for(const spec of entries){
    const p=plantFor(spec.variant,spec.id,2)
    const close=grow(p),far=grow(p,2)
    checkPose(close,spec.key)
    const high=inspect(close.group),low=inspect(far.group)
    assert.ok(high<=110000,spec.key+' close '+high)
    assert.ok(low<high*.4,spec.key+' distant '+low+' / '+high)
    const wood=(close.group.getObjectByName('Wood') as RenderNode)?.geometry
    if(wood){
      wood.computeBoundingBox()
      const size=wood.boundingBox.getSize(new Vector3())
      assert.ok(Math.min(size.x,size.y,size.z)>p.height*.001,spec.key)
    }
    assert.ok(close.group.getObjectByName('Foliage')||close.group.getObjectByName('Sprays'))
    disposeTree(far.group)
    disposeTree(close.group)
  }
})

test('orbit, macro and side views have valid support at desktop and mobile widths',()=>{
  for(const variant of [0,1,2,...entries.map(e=>e.variant)]){
    const p=plantFor(variant)
    if(p.garden){
      const fit=railFit(p,false),high=railFit(p,true)
      assert.equal(railFit(p,false),fit)
      assert.ok(fit.half>0&&fit.fitAspect>0)
      assert.ok(high.elevation>fit.elevation)
      const reach=fit.half/Math.tan(21*Math.PI/180)*Math.max(1,fit.fitAspect)
      const whole=studyArea(p,0)
      for(const az of [-.04,.16,.36]){
        const d=whole.fit(az,Math.PI*.5-fit.elevation-.035,{fov:42,aspect:1})
        assert.ok(d<reach+.0001,'framed crown of '+p.key)
      }
    }
    for(const detail of [0,1,2,3]){
      const {fit,target}=studyArea(p,detail)
      assert.ok(target.length===3&&target.every(Number.isFinite))
      if(detail===1&&p.mount)assert.equal(target[0],p.mount.at[0])
      for(const aspect of [.44,1,1.77])for(const polar of [.012,1.4,2.52,3.10]){
        const d=fit(1.46,polar,{fov:35,aspect})
        assert.ok(Number.isFinite(d)&&d>0,'distance of '+variant)
      }
    }
  }
})

test('folded sprays retain their silhouettes in a single shared atlas',()=>{
  let atlas
  for(const [variant,brush] of [[5,2],[19,1],[27,3],[51,0],[67,1]]){
    const {group}=grow(plantFor(variant))
    try{
      const leaf:RenderNode=group.getObjectByName('Foliage')
      const {position,tintKind}=leaf.geometry.attributes
      const [a,b,c,d]=Array.from({length:4},(_,i)=>new Vector3().fromBufferAttribute(position,i))
      const volume=b.sub(a).cross(c.sub(a)).dot(d.sub(a))
      assert.ok(Math.abs(volume)>.4,'flat spray')
      assert.equal(position.count,4)
      let matching=0
      for(let i=0;i<tintKind.count;i++)if(Math.floor(tintKind.getW(i)/8)===brush)matching++
      assert.ok(matching>0,'wrong brush for '+variant)
      const u=leaf.material.uniforms
      assert.equal(u.uGrit.value.isData3DTexture,true)
      assert.equal(u.uGrit.value.userData.shared,true)
      atlas??=u.sheet.value
      assert.equal(u.sheet.value,atlas)
    }finally{disposeTree(group)}
  }
  for(const [level,{data,width}] of atlas.mipmaps.entries()){
    const n=256>>level
    for(let i=0;i<4;i++){
      let empty=0,painted=0
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=data[((y+(i>>1)*n)*width+x+(i%2)*n)*4+3]
        if(a>=112)painted++
        else if(!x||!y||x===n-1||y===n-1)empty++
      }
      assert.equal(empty,4*(n-1),'paint bled across a cell edge')
      assert.ok(painted>.19*n*n&&painted<.32*n*n,'coverage at level '+level)
    }
  }
})

// Compare premultiplied colours. A still frame rendered repeatedly on
// WebGL can round to adjacent 8-bit codes at a few samples. Unmultiplying
// in getImageData amplifies that rounding at nearly transparent edges.
function difference({data:a},{data:b}){
  assert.equal(a.length,b.length)
  let pixels=0,peak=0
  for(let i=0;i<a.length;i+=4){
    const x=a[i+3],y=b[i+3]
    let delta=Math.abs(x-y)
    for(let j=i;j<i+3;j++){
      if(a[j]===b[j]&&x===y)continue
      delta=Math.max(delta,Math.abs(Math.round(a[j]*x/255)-Math.round(b[j]*y/255)))
    }
    if(delta)pixels++
    peak=Math.max(peak,delta)
  }
  return {pixels,peak}
}

function checkFrame(a,b,label){
  const {pixels,peak}=difference(a,b)
  assert.ok(peak<=1&&pixels<=16,label+' changed '+pixels+' pixels by up to '+peak+'/255')
}

test('WebGL: garden motion replays after both a seek and a seed change', {
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:360000
},async t=>{
  const {createRenderer}=await import('../mcp/render/browser.mjs')
  const root=fileURLToPath(new URL('../',import.meta.url))
  const renderer=createRenderer({root,profiles:'build/garden/browser'})
  t.after(()=>renderer.close())
  for(const {id,key} of entries){
    const state=defaultState(id)
    const shot=(seed,times)=>renderer.render({
      settings:{...state,seed,lod:0,growthStage:2,naturalLight:.45,snowLoad:1},
      width:256,height:256,times,transparent:true
    })
    const [frame,gust,again]=await shot(id,[1.25,4.2,1.25])
    const [other]=await shot(0,[1.25])
    const [restored]=await shot(id,[1.25])
    assert.ok(difference(frame,gust).pixels>1000,key+' is still')
    assert.ok(difference(frame,other).pixels>1000,key+' ignored the seed')
    checkFrame(frame,again,key+' after a seek')
    checkFrame(frame,restored,key+' after a rebuild')
  }
})
