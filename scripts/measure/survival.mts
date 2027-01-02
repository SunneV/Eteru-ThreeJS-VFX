// Run the actual studio loop on a fresh profile. Only this diagnostic
// requests GPU timestamps or captures timing distributions.
import {parseArgs} from 'node:util'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {launch,serve} from '../cdp.mjs'

const scenes=['entry','opening','wards','march','meadow','salvo','meteors','angel','pillar','gravity','arrival']
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  frames:{type:'string',default:'900'},width:{type:'string',default:'1920'},
  height:{type:'string',default:'1080'},'no-gpu':{type:'boolean'},quality:{type:'string',default:'high'}
}})
const width=Number(values.width),height=Number(values.height),frames=Number(values.frames)
if(![width,height,frames].every(n=>Number.isSafeInteger(n)&&n>=60&&n<=20000))throw Error('Use 60 to 20000 frames or pixels')
if(!['auto','low','medium','high'].includes(values.quality))throw Error('Unknown quality')
if(positionals.some(name=>!scenes.includes(name)))throw Error('Scenes available: '+scenes.join(', '))

declare global {
  interface Window {
    __eteruSurvival:{
      getEngine():ReturnType<typeof import('../../src/survival/engine.js').createSurvivalEngine>
      getSave():ReturnType<typeof import('../../src/survival/storage.js').loadSurvivalSave>
      getScreen():string
      showScreen(name:string,at?:number):void
    }
  }
}
async function measure(name,quality,frames,gpuTimers){
  const api=window.__eteruSurvival,engine=api.getEngine()
  const {raiseWard}=await import('/src/survival/enemyWard.js')
  const {MAX_ENEMIES}=await import('/src/survival/arena.js')
  const travel=name==='march'||name==='meadow'
  const wards=name==='march'||name==='wards'
  const size=wards||name==='salvo'||name==='arrival'?MAX_ENEMIES:48
  const {ULTIMATES}=await import('/src/survival/data.js')
  const ultimate=Object.hasOwn(ULTIMATES,name)
  const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
  const entry=name==='entry'
  engine.configure({...api.getSave(),quality})
  if(entry){
    api.showScreen('home')
    for(let i=0;i<110;i++)await frame()
  }
  api.showScreen(entry?'passage':'playing',178)
  const d=engine.debug,run=d.state()
  run.invuln=run.spawnTimer=1e5
  run.xpNext=1e9
  if(ultimate){
    run.ultimateId=name
    run.ultimateLevel=1
    run.ultimaCharge=100
  }
  d.setZoom(name==='meadow'?36:undefined)
  const types=['zombie','skeleton','slime','cultist','bat','skeleton']
  if(name!=='opening'&&!entry){
    Object.assign(run.weapons,{shield_parry:6,orb:6,orbit:5,lightning:3,needles:4})
    if(name==='meadow')run.weapons.meteor=8
    // Deliberately exceed the normal weapon limit in this one stress scene.
    if(name==='salvo'){
      Object.assign(run.weapons,{moonstep:5,moon_crown:5,amber:5,furrows:5,meteor:6,beam:5,wave:5,slash:8})
      run.evolved.slash=true
      d.grantSlashUpgrade('aether_wave','epic')
    }
    for(let i=0;run.enemies.length<size;i++){
      const e=d.spawnEnemyNear(types[i%types.length])
      const r=2.2+i%8
      e.x=Math.sin(i*2.39)*r
      e.z=Math.cos(i*2.39)*r
    }
    for(const e of run.enemies){
      e.hp=e.maxHp=e.hpTrail=100000
      e.speed*=.46
      if(wards||name==='salvo'&&e.id%5===0)raiseWard(e,20000)
    }
  }
  d.rebuild()
  const gl=document.querySelector<HTMLCanvasElement>('.svCanvas').getContext('webgl2')
  const ext=gpuTimers&&gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const pending=[],gpu=[],cpu=[],elapsed=[],triangles=[],draws=[],counts=[]
  const render=engine.frame
  const flush=()=>{
    if(!ext)return
    const invalid=gl.getParameter(ext.GPU_DISJOINT_EXT)
    while(pending.length&&(invalid||gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))){
      const query=pending.shift()
      if(!invalid)gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
      gl.deleteQuery(query)
    }
  }
  const move=type=>{
    if(travel)for(const code of ['KeyW','KeyD']){
      document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,code,key:code.slice(3).toLowerCase()}))
    }
  }
  if(!entry)for(let i=0;i<110;i++)await frame()
  move('keydown')
  let previous=await frame()
  try{
    engine.frame=(...args)=>{
      flush()
      const query=ext&&pending.length<16?gl.createQuery():null
      if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
      const t=performance.now()
      render(...args)
      cpu.push(performance.now()-t)
      if(query){
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        pending.push(query)
      }
      const m=d.metrics()
      draws.push(m.calls)
      triangles.push(m.triangles)
      counts.push(run.arrival?.crowd?.length??run.enemies.length)
    }
    for(let i=0;i<frames;i++){
      if(name==='arrival'&&i===10)run.elapsed=314.9999
      if(ultimate&&i===10&&!engine.triggerUltima())throw Error('Finisher refused')
      const now=await frame()
      elapsed.push(now-previous)
      previous=now
    }
  }finally{
    engine.frame=render
    move('keyup')
    for(let i=0;pending.length&&i<16;i++){await frame();flush()}
    for(const query of pending)gl.deleteQuery(query)
  }
  if(api.getScreen()!==(run.entry?'passage':'playing')||travel&&Math.hypot(run.x,run.z)<.1)throw Error('Interrupted measurement')
  const stalls=[]
  for(let i=0;i<frames;i++)if(elapsed[i]>20){
    stalls.push({frame:i,ms:+elapsed[i].toFixed(1),cpu:+Math.max(...cpu.slice(Math.max(0,i-2),i+1)).toFixed(1)})
  }
  const stats=list=>{
    if(!list.length)return null
    list.sort((a,b)=>a-b)
    const at=q=>Number(list[Math.floor((list.length-1)*q)].toFixed(2))
    return {p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
  }
  if(name==='arrival'&&!run.boss)throw Error('Missing Count')
  return {name,fps:Math.round(10000*frames/elapsed.reduce((a,b)=>a+b))/10,
    frame:stats(elapsed),hitches:stalls.length,slowest:stalls.sort((a,b)=>b.ms-a.ms).slice(0,5),
    cpu:stats(cpu),gpu:stats(gpu),enemies:stats(counts),calls:stats(draws),triangles:stats(triangles),
    travel:Math.round(Math.hypot(run.x,run.z)),broken:run.broken.size,casts:run.casts,lod:d.metrics().lod}
}

const server=await serve()
let browser
try{
  browser=await launch({profile:path.join(tmpdir(),'eteru-survival')})
  const page=await browser.page()
  await page.call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  await page.goto(server.origin+'/?survival=1')
  await page.evaluate('document.title='+JSON.stringify('Atelier Eteru - '+(process.env.ETERU_TEST_TITLE||'Survival performance')))
  for(let n=0;!await page.evaluate('!!window.__eteruSurvival');n++){
    if(n===240||page.errors.length)throw Error(page.errors.join('\n')||'Survival could not start')
    await wait(100)
  }
  const gpu=await page.evaluate(`(()=>{
    const gl=document.querySelector('.svCanvas').getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  })()`)
  console.log(JSON.stringify({browser:browser.version.product,gpu,width,height,frames,quality:values.quality,gpuTimers:!values['no-gpu']}))
  for(const name of positionals.length?positionals:scenes){
    const args=[name,values.quality,frames,!values['no-gpu']].map(v=>JSON.stringify(v))
    const result=await page.evaluate('('+measure.toString()+')('+args.join(',')+')')
    if(page.errors.length)throw Error(page.errors.join('\n'))
    console.log(JSON.stringify(result))
  }
}finally{
  await browser?.close()
  server.close()
}
