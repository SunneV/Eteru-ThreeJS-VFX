import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {classes} from '../src/combat/space/classes.js'

// Compile the composed material on the GPU. A legal local variable in a
// hull finish can otherwise mask a uniform of the appended fracture pass.
async function renderWrecks(){
  const T=await import('three')
  const {formation}=await import('/src/starfield/formation.js')
  const {pilot}=await import('/src/starfield/flight.js')
  const {outfit,systems,yard}=await import('/src/starfield/catalog.js')
  const {campaign}=await import('/src/starfield/campaign.js')
  const {collapse,girth}=await import('/src/combat/space/finale.js')
  const width=224,height=168
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,width/height,.05,160)
  scene.add(new T.HemisphereLight('#e4efff','#787b9a',1.8))
  const renderer=new T.WebGLRenderer()
  renderer.setSize(width,height)
  const gl=renderer.getContext(),pixels=new Uint8Array(width*height*4)
  const seen=new Map(),save=campaign()
  for(const entry of yard)seen.set(entry.key,outfit(save,entry.key))
  for(const {foes} of systems)for(const spec of foes)seen.set(spec.key,spec)
  const frames=[]
  function sample(){
    renderer.render(scene,camera)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let lit=0,light=0
    for(let i=0;i<pixels.length;i+=4){
      const value=pixels[i]+pixels[i+1]+pixels[i+2]
      if(value>30)lit++
      light+=value
    }
    return {lit,light,error:gl.getError()}
  }
  try{
    for(const [key,spec] of seen){
      const unit=pilot(spec,0,0)
      unit.x=unit.z=unit.velocity=0
      const group=formation(scene,[unit],0,null)
      try{
        camera.position.set(1.48,.93,2.77).multiplyScalar(girth(key))
        camera.lookAt(0,0,0)
        group.update(0,1/60,[])
        const flying=sample()
        unit.deadAt=.1
        unit.hp=0
        group.update(.1,1/60,[{type:'destroy',target:0}])
        const tearing=sample()
        group.update(.1+collapse(key)+.54,1/60,[])
        const debris=sample()
        frames.push({key,images:[flying,tearing,debris]})
      }finally{group.dispose()}
    }
  }finally{renderer.dispose()}
  return frames
}

test('WebGL: every finish survives the first fracture and the subsequent reactor flash',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-fractures')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/?games=1')
  const rows=await page.evaluate('('+renderWrecks.toString()+')()',105000)
  assert.deepEqual(page.errors,[])
  assert.deepEqual(rows.map(row=>row.key).sort(),Object.keys(classes).sort())
  for(const {key,images} of rows){
    for(const {lit,error} of images){
      assert.equal(error,0,key)
      assert.ok(lit>40,key+' disappeared during breakup')
    }
    assert.notEqual(images[1].light,images[2].light,key+' stayed frozen at the fatal impact')
  }
})
