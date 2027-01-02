import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {arsenal,massFactor} from '../src/starfield/arsenal.js'
import {battleFor,tick,command} from '../src/starfield/battle.js'
import {campaign} from '../src/starfield/campaign.js'
import {demonstration} from '../src/starfield/gunnery.js'

function start(){
  const battle=battleFor(campaign({auto:false}),0)
  const [pilot,foe]=battle.units
  foe.x=pilot.x+24
  foe.z=pilot.z
  foe.gate=10
  foe.shields=false
  foe.hp=500
  const gun=pilot.spec.loadout[0],energy=pilot.energy
  assert.ok(command(battle,'fire',0))
  assert.equal(energy-pilot.energy,gun.energy)
  return {battle,gun,pilot,foe}
}

test('the three rounds of a Rook follow the moving bow and share one reload and one damage budget',()=>{
  for(const fps of [30,60,144]){
    const {battle,gun,pilot,foe}=start()
    for(let i=0;i<fps;i++)tick(battle,1/fps)
    const shots=battle.events.filter(e=>e.type==='shot'&&e.source===0)
    const hits=battle.events.filter(e=>e.type==='hit'&&e.source===0)
    assert.equal(battle.practice.energy,gun.energy)
    assert.equal(shots.length,3)
    assert.equal(hits.length,3)
    assert.ok(pilot.wait.rail>0)
    assert.equal(battle.bursts.length,0)
    for(const [i,shot] of shots.entries()){
      assert.equal(shot.serial,hits[i].serial)
      assert.ok(Math.abs(shot.time-i*gun.gap)<=1/fps)
      assert.ok(i===0||shot.origin.x>shots[i-1].origin.x)
      assert.equal(shot.magnitude,massFactor(gun.size))
      assert.ok(hits[i].time>shot.time)
    }
    assert.equal(500-foe.hp,gun.hull)
  }
})

test('damage, bearing and minimum firing conditions interrupt a burst without refunding the trigger',()=>{
  for(const stop of ['fault','angle','range']){
    const {battle,pilot,gun,foe}=start()
    if(stop==='fault')pilot.faults[gun.id]=3
    if(stop==='angle')pilot.heading=Math.PI
    if(stop==='range')foe.x=pilot.x+gun.range+5
    for(let i=0;i<36;i++)tick(battle,1/60)
    assert.equal(battle.events.filter(e=>e.type==='shot'&&e.source===0).length,1)
    assert.equal(battle.bursts.length,0)
    assert.equal(battle.practice.energy,gun.energy)
  }
})

test('the range follows the selected mark, calibre and true burst timing and can rewind without stale shots',()=>{
  for(const gun of Object.values(arsenal).flat()){
    const demo=demonstration(gun,5017)
    const tubes=demo.scene.children[0].children.filter(part=>part.name.startsWith('Test discharge'))
    assert.equal(tubes.length,gun.burst)
    assert.equal(tubes[0].scale.x,massFactor(gun.size)*(gun.grade?1.08:1))
    for(const t of [0,.45,1.08,1.6,.02]){
      demo.animate(t)
      for(const [i,part] of tubes.entries()){
        const material=(part.getObjectByName('Muzzle and payload') as RenderNode).material
        const {uniforms,defines}=material
        assert.equal(defines.MOVING_LAUNCHER,1)
        if(part.visible)assert.ok(Math.abs(uniforms.seconds.value-(t+.3-i*gun.gap))<1e-5)
        for(const v of uniforms.releases.value)assert.ok(Math.abs(v.x*part.scale.x+8.2)<1e-5)
        assert.ok(Math.abs(uniforms.contact.value.x*part.scale.x-5.28)<1e-5)
      }
    }
    demo.dispose()
  }
})

// The renderer compiles the live launch material only when it is actually
// drawn. A Node-only check cannot detect missing GLSL launcher uniforms.
async function inspectRange(){
  const {WebGLRenderer}=await import('three')
  const {firingRange}=await import('/src/starfield/gunnery.js')
  const {arsenal}=await import('/src/starfield/arsenal.js')
  const {fieldTypes}=await import('/src/starfield/fieldTypes.js')
  const renderer=new WebGLRenderer()
  const range=firingRange(renderer),w=480,h=138
  const box={width:w,height:h,left:0,bottom:h}
  const bad=[]
  renderer.setSize(w,h)
  const gl=renderer.getContext()
  const pixels=new Uint8Array(w*h*4)
  const marks=Object.values(arsenal).flat()
  try{
    for(const [i,gun] of marks.entries()){
      const defense=fieldTypes[i%fieldTypes.length].fx??5017
      const dataset={weapon:gun.model,grade:String(gun.grade),defense:String(defense)}
      range.select({dataset,getBoundingClientRect:()=>box})
      range.size(box)
      let lit=0
      for(const step of [.17,.52,.34]){
        range.render(step,w,h)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        for(let p=0;p<pixels.length;p+=4)if(Math.max(pixels[p],pixels[p+1],pixels[p+2])>112)lit++
      }
      if(lit<25||gl.getError()!==gl.NO_ERROR)bad.push(gun.model+'/'+gun.grade)
    }
    range.dispose()
    return {checked:marks.length,bad,geometries:renderer.info.memory.geometries}
  }finally{renderer.dispose()}
}

test('browser: every catalog battery fires in the scissored yard viewport and releases its geometry',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve(process.env.VFX_FLEET_REVIEW??tmpdir(),'starfield-ordnance-preview')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  await page.evaluate('document.title='+JSON.stringify(process.env.ETERU_TEST_TITLE??'Starfield • All firing previews'))
  const proof=await page.evaluate('('+inspectRange.toString()+')()')
  assert.deepEqual(page.errors,[])
  assert.deepEqual(proof,{checked:Object.values(arsenal).flat().length,bad:[],geometries:0})
})
