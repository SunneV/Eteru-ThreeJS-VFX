import test from 'node:test'
import assert from 'node:assert/strict'
import {parseHTML} from 'linkedom'
import {createSpellReview,studies,readReview} from '../src/ui/spellReview.js'
import {keyOfId} from '../src/catalog/collection.js'
import {installSoftParticles,particlePass} from '../src/engine/particleDepth.js'
import * as T from 'three'

test('all nine studies can be reviewed, revisited and restored by stable key',t=>{
  const {document}=parseHTML('<html><body><aside hidden></aside></body></html>')
  const storage=new Map()
  const old=Object.getOwnPropertyDescriptors(globalThis)
  t.after(()=>{
    for(const k of ['document','localStorage']){
      if(old[k])Object.defineProperty(globalThis,k,old[k])
      else delete globalThis[k]
    }
  })
  Object.assign(globalThis,{document,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}})
  const root=document.querySelector('aside')
  let time,review
  const bind=()=>createSpellReview({root,choose:id=>review.open(id),seek:p=>{time=p},replay:()=>{},notify:assert.fail})
  review=bind()
  assert.equal(studies.length,9)
  review.open(4824)
  root.querySelector<HTMLElement>('[data-cue]').click()
  assert.equal(time,.26)
  assert.match(root.querySelector<HTMLAnchorElement>('[data-clip]').href,/star.webp$/)
  const notes=root.querySelector('textarea')
  notes.value='<script>no HTML</script>'
  notes.dispatchEvent(new document.defaultView.Event('input'))
  root.querySelector<HTMLElement>('[data-vote=revise]').click()
  root.querySelector<HTMLElement>('[data-next]').click()
  assert.equal(root.querySelector('h3').textContent,'Koi Ascension')
  root.querySelector<HTMLElement>('[data-vote=ok]').click()
  assert.equal(root.querySelector('output').textContent,'2 / 9')
  const file=JSON.parse([...storage.values()][0])
  file.rows.reverse()
  assert.equal(readReview(file)[7].key,keyOfId(4824))
  assert.equal(readReview(file)[7].status,'revise')
  assert.throws(()=>readReview({...file,rows:file.rows.slice(1)}))
  review.close()
  root.replaceChildren()
  review=bind()
  review.open(4824)
  assert.equal(root.querySelector('textarea').value,'<script>no HTML</script>')
  assert.equal(root.querySelectorAll('script').length,0)
  assert.equal(root.querySelector('[data-vote=revise]').getAttribute('aria-pressed'),'true')
})

test('depth is copied once, shared and released, with an unbound fallback outside film',()=>{
  const geometry=new T.BufferGeometry(),camera=new T.PerspectiveCamera()
  const points=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false}))
  installSoftParticles(points)
  const mat=points.material
  const shader={uniforms:{} as Record<string,import('three').IUniform>,fragmentShader:mat.fragmentShader}
  Reflect.apply(mat.onBeforeCompile,mat,[shader])
  const u=shader.uniforms
  assert.ok(u.uSoftDistance)
  const frame={width:4,height:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)}
  let copies=0
  const renderer={
    getRenderTarget:()=>frame,capabilities:{},initRenderTarget(){},setRenderTarget(){},
    copyTextureToTexture(source,dest){assert.notEqual(source,dest);copies++},
    render(){
      for(let i=0;i<2;i++){
        Reflect.apply(mat.onBeforeRender,mat,[this,null,camera])
        assert.equal(u.uSoftDistance.value,.12)
        assert.ok(u.uParticleDepth.value.isDepthTexture)
      }
    }
  }
  const pass=particlePass(renderer,frame)
  pass.render(null,camera)
  assert.equal(copies,1)
  assert.equal(u.uParticleDepth.value,null)
  Reflect.apply(mat.onBeforeRender,mat,[renderer,null,camera])
  assert.equal(u.uSoftDistance.value,0)
  pass.dispose();mat.dispose();geometry.dispose();frame.depthTexture.dispose()
})
