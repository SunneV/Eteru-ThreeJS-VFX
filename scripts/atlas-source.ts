import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'

// Each licensed module runs on an isolated renderer. In particular its
// postprocessing and depth passes never change Eteru's editor renderer.
export async function createSource(canvas,entry){
  const {slug,category,methods,continuous,duration}=entry
  const url='./effects/'+slug+'.js'
  const {default:create}=await import(url)
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,1600)
  const controls=new OrbitControls(camera,canvas)
  scene.background=new T.Color('#101921')
  const grid=new T.GridHelper(180,120,0x40545b,0x20323a)
  scene.add(grid,new T.HemisphereLight(0xfffaff,0x536889,2.1))
  const sun=new T.DirectionalLight(0xffebdc,2)
  sun.position.set(6,9,5)
  scene.add(sun)
  const [radius,height,angle=.42,yaw=.4,z=0]=entry.camera
  controls.target.set(0,height,z)
  camera.position.set(radius*Math.sin(yaw)*Math.cos(angle),height+radius*Math.sin(angle),z+radius*Math.cos(yaw)*Math.cos(angle))
  controls.update()
  controls.saveState()
  let manual=false,disposed=false
  const startOrbit=()=>{manual=true}
  controls.addEventListener('start',startOrbit)
  function followSword(t){
    const ease=(a,b)=>{
      const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
      return u*u*(3-2*u)
    }
    const lift=ease(.31,2.4),focus=ease(4.1,6.9),shot=ease(11.45,13.15),sweep=ease(13.45,17.7)
    const d=5.8+23*lift-11*focus+8*shot+7*sweep
    controls.target.set(10*sweep,1.55+10.45*ease(.41,3.8)-6*shot,0)
    camera.position.set(d*(.28+.5*focus-.7*shot),d*(.13+.48*lift-.84*focus+.51*shot),d*.9)
    camera.position.add(controls.target)
    controls.update()
  }
  const actor=new T.Mesh(new T.IcosahedronGeometry(.85,1),new T.MeshStandardMaterial({color:'#989da9'}))
  actor.position.y=1
  const blade=new T.Group()
  blade.position.y=1.2
  const sword=new T.Mesh(new T.BoxGeometry(.09,2.1,.14),actor.material)
  sword.position.y=1.05
  blade.add(sword)
  if(category==='screen'||slug==='anime-flame-shield')scene.add(actor)
  if(methods.includes('attachWeapon'))scene.add(blade)
  let effect,composer,elapsed=0
  const values={...entry.defaults}
  function resize(){
    if(disposed)return
    const w=Math.max(2,canvas.clientWidth),h=Math.max(2,canvas.clientHeight)
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    composer?.setSize(w,h)
  }
  function releaseEffect(){
    const previous=effect,chain=composer
    composer=effect=null
    // The effect is also a pass in the impact composer, but is owned here.
    for(const pass of chain?.passes??[])if(pass!==previous)pass.dispose?.()
    chain?.dispose()
    previous?.group?.removeFromParent()
    previous?.dispose?.()
  }
  function load(){
    releaseEffect()
    effect=create(values)
    elapsed=0
    if(slug==='impact-frame'){
      composer=new EffectComposer(renderer)
      composer.addPass(new RenderPass(scene,camera))
      composer.addPass(effect)
      composer.addPass(new OutputPass())
      effect.setSubjects(scene,camera,[actor])
      effect.trigger({x:.5,y:.5})
    }else{
      if(effect.group)scene.add(effect.group)
      if(methods.includes('prepare'))effect.prepare(renderer)
      if(slug==='impact-frame-2')effect.setTarget(actor)
      if(methods.includes('attachWeapon'))effect.attachWeapon(blade,{base:[0,0,0],tip:[0,2.1,0]})
      if(category==='beam'&&methods.includes('setEndpoints')&&continuous){
        effect.setEndpoints(new T.Vector3(-3.2,1.35,0),new T.Vector3(3.2,1.35,0))
      }
      if(category==='projectile'&&methods.includes('setDirection')){
        effect.group.position.set(-2.2,1.3,0)
        effect.setDirection(new T.Vector3(1,0,0),1.75)
      }
    }
    resize()
  }
  const observer=new ResizeObserver(resize)
  function dispose(){
    if(disposed)return
    disposed=true
    observer.disconnect()
    controls.removeEventListener('start',startOrbit)
    controls.dispose()
    try{releaseEffect()}finally{
      grid.dispose()
      actor.geometry.dispose()
      sword.geometry.dispose()
      actor.material.dispose()
      scene.clear()
      renderer.dispose()
    }
  }
  try{
    load()
    observer.observe(canvas)
  }catch(error){dispose();throw error}
  function restart(){
    if(slug==='impact-frame'||!effect.reset||category==='projectile')load()
    else{effect.reset();elapsed=0}
  }
  return {
    dispose,
    reset(){if(!disposed){manual=false;controls.reset();restart()}},
    set(changes){
      if(disposed)return
      Object.assign(values,changes)
      if(effect.setOptions)effect.setOptions(changes)
      else load()
    },
    tick(dt){
      if(disposed)return
      if(dt>0&&((effect.finished&&slug!=='impact-frame-2')||elapsed>=duration))restart()
      const before=elapsed
      elapsed+=dt*(values.speed??1)
      if(!manual&&slug==='starblade-cataclysm')followSword(elapsed)
      if(methods.includes('attachWeapon')){
        blade.rotation.set(.56*Math.cos(elapsed*3),elapsed*2.7,1.17)
        blade.updateMatrixWorld(true)
      }
      if(category==='projectile'&&before<2.6&&elapsed>=2.6)effect.hit?.()
      if(methods.includes('setCameraPosition'))effect.setCameraPosition(camera.position)
      if(methods.includes('setCamera'))effect.setCamera(camera)
      if(slug==='interactive-ground-fog'&&dt>0){
        const x=elapsed*3.2-8
        effect.setObstacle(new T.Vector3(x,0,1.3*Math.sin(x)),new T.Vector3(3.2,0,4.16*Math.cos(x)))
        if(before<2.5&&elapsed>=2.5)effect.blast(new T.Vector3(),new T.Vector3(1,0,0))
      }
      if(dt>0)effect.update(dt,camera)
      if(composer)composer.render(dt)
      else if(effect.render)effect.render(renderer,scene,camera)
      else renderer.render(scene,camera)
    }
  }
}
