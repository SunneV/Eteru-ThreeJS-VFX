// Pixel harness: renders a fixed sample of presets in headless Edge/Chrome
// through tests/pixels.html (the editor stage and film pass, fixed camera).
//   node scripts/pixels.mjs --baseline <dir> [--sample <dir>] [--view cinema] [--ids 1,2]
//   node scripts/pixels.mjs --compare <baseDir> <newDir> [--out <dir>]
// --baseline writes <name>.png per shot and index.json. --sample reuses the
// shot list of another run. --compare writes compare.json and
// contact-sheet.png (worst shots: reference | new | difference x4).
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {performance} from 'node:perf_hooks'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {launch,serve} from './cdp.mjs'
import {decodePNG,encodePNG} from './png.mjs'

const root=fileURLToPath(new URL('../',import.meta.url))
const args=process.argv.slice(2)
const option=name=>{const i=args.indexOf(name);return i<0?null:args[i+1]}
export const sampleLooks=['cinematic','toon'],sampleTimes=[.41,.66]
// Pass when every shot stays inside these limits (channel levels 0-255).
// Noise floor of two runs of one tree (RTX 4070, ANGLE D3D11, 992 shots):
// at most one channel of one pixel differs by one level. A pure refactor
// stays at or near zero; anything above two levels is a visible change.
export const limits={mean:.01,share8:0,max:2}

// Featured cards, the first and last preset of every kind and 40 fixed
// pseudo-random IDs.
export async function sampleIds(){
  const url=file=>pathToFileURL(path.join(root,file)).href
  const [{effects},{featuredIds}]=await Promise.all([import(url('src/catalog/collection.js')),import(url('src/catalog/groups.js'))])
  const known=new Set(effects.map(e=>e.id)),ids=new Set(featuredIds.filter(id=>known.has(id)))
  const ends=new Map()
  for(const e of effects){const v=ends.get(e.kind)||[e.id,e.id];v[1]=e.id;ends.set(e.kind,v)}
  for(const [a,b] of ends.values()){ids.add(a);ids.add(b)}
  let seed=20261218
  const next=()=>{seed=(seed+0x6d2b79f5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296}
  const all=effects.map(e=>e.id)
  for(let added=0;added<40;){const id=all[Math.floor(next()*all.length)];if(!ids.has(id)){ids.add(id);added++}}
  const kinds=new Map(effects.map(e=>[e.id,e.kind]))
  return [...ids].sort((a,b)=>a-b).map(id=>({id,kind:kinds.get(id)}))
}
const shotName=s=>String(s.id).padStart(5,'0')+'-'+s.look+'-'+String(s.time).replace('0.','')

async function baseline(dir){
  const t0=performance.now()
  await mkdir(dir,{recursive:true})
  const view=option('--view')||'normal'
  let shots
  if(option('--sample'))shots=JSON.parse(await readFile(path.join(option('--sample'),'index.json'),'utf8')).shots.map(({id,kind,look,time})=>({id,kind,look,time}))
  else{
    const only=option('--ids')?.split(',').map(Number)
    const ids=(await sampleIds()).filter(x=>!only||only.includes(x.id))
    shots=ids.flatMap(({id,kind})=>sampleLooks.flatMap(look=>sampleTimes.map(time=>({id,kind,look,time}))))
  }
  const server=await serve()
  const browser=await launch({profile:path.join(dir,'.browser')})
  try{
    const page=await browser.page()
    await page.goto(server.origin+'/tests/pixels.html')
    for(let i=0;i<200&&!await page.evaluate('!!window.pixels?.ready');i++)await new Promise(r=>setTimeout(r,50))
    const gpu=await page.evaluate('pixels.info()')
    console.log(browser.version.product+' · '+gpu.renderer)
    // The first frame after page load can round one level differently.
    if(shots.length)await page.evaluate('pixels.shoot('+shots[0].id+','+JSON.stringify(shots[0].look)+','+shots[0].time+','+JSON.stringify({view})+')')
    for(const [i,s] of shots.entries()){
      const r=await page.evaluate('pixels.shoot('+s.id+','+JSON.stringify(s.look)+','+s.time+','+JSON.stringify({view})+')')
      s.file=shotName(s)+'.png'
      await writeFile(path.join(dir,s.file),encodePNG(r.width,r.height,Buffer.from(r.rgba,'base64')))
      if(process.stdout.isTTY&&i%20===0)process.stdout.write('\r'+i+' / '+shots.length)
    }
    if(page.errors.length)console.log('Page errors:\n'+page.errors.slice(0,10).join('\n'))
    const index={created:new Date().toISOString(),browser:browser.version.product,gpu,view,size:[192,128],
      seconds:+((performance.now()-t0)/1000).toFixed(1),errors:page.errors.slice(0,50),shots}
    await writeFile(path.join(dir,'index.json'),JSON.stringify(index,null,1)+'\n')
    console.log('\r'+shots.length+' shots in '+index.seconds+' s → '+dir)
  }finally{
    await browser.close();server.close()
  }
}

function difference(a,b){
  let sum=0,max=0,over=0
  const n=a.width*a.height
  for(let p=0;p<n;p++){
    let worst=0
    for(let c=0;c<3;c++){
      const d=Math.abs(a.rgba[p*4+c]-b.rgba[p*4+c])
      sum+=d;if(d>worst)worst=d
    }
    if(worst>max)max=worst
    if(worst>8)over++
  }
  return {mean:sum/(n*3),max,share8:over/n}
}
function sheet(rows){
  const w=192,h=128,gap=2,cols=3
  const W=cols*w+(cols+1)*gap,H=rows.length*(h+gap)+gap
  const out=new Uint8Array(W*H*4).fill(255)
  const blit=(img,x0,y0,f=v=>v)=>{
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<4;c++)
      out[((y0+y)*W+x0+x)*4+c]=c===3?255:f(img[(y*w+x)*4+c],y*w+x,c)
  }
  rows.forEach(({a,b},r)=>{
    const y=gap+r*(h+gap)
    blit(a.rgba,gap,y);blit(b.rgba,2*gap+w,y)
    // Dimmed reference with changed pixels in red, brighter for larger changes.
    blit(a.rgba,3*gap+2*w,y,(v,p,c)=>{
      const d=Math.max(...[0,1,2].map(k=>Math.abs(a.rgba[p*4+k]-b.rgba[p*4+k])))
      return d?[Math.min(255,96+8*d),0,Math.min(255,2*d)][c]:v>>2
    })
  })
  return encodePNG(W,H,out)
}
async function compare(baseDir,newDir){
  const [base,next]=await Promise.all([baseDir,newDir].map(async d=>JSON.parse(await readFile(path.join(d,'index.json'),'utf8'))))
  const found=new Map(next.shots.map(s=>[shotName(s),s]))
  const rows=[],missing=[]
  for(const s of base.shots){
    const t=found.get(shotName(s))
    if(!t){missing.push(shotName(s));continue}
    const [a,b]=await Promise.all([path.join(baseDir,s.file),path.join(newDir,t.file)].map(async f=>decodePNG(await readFile(f))))
    rows.push({name:shotName(s),id:s.id,kind:s.kind,look:s.look,time:s.time,...difference(a,b),a,b})
  }
  rows.sort((x,y)=>y.mean-x.mean||y.share8-x.share8)
  const worst=k=>rows.reduce((m,r)=>Math.max(m,r[k]),0)
  const failing=rows.filter(r=>r.mean>limits.mean||r.share8>limits.share8||r.max>limits.max)
  const summary={shots:rows.length,missing:missing.length,changed:rows.filter(r=>r.max>0).length,
    worstMean:+worst('mean').toFixed(4),worstShare8:+worst('share8').toFixed(5),worstMax:worst('max'),
    limits,failing:failing.length,pass:!failing.length&&!missing.length,
    gpu:[base.gpu?.renderer,next.gpu?.renderer],sameGpu:base.gpu?.renderer===next.gpu?.renderer,
    browser:[base.browser,next.browser],sameBrowser:base.browser===next.browser}
  const out=option('--out')||newDir
  await mkdir(out,{recursive:true})
  await writeFile(path.join(out,'compare.json'),JSON.stringify({base:baseDir,next:newDir,summary,missing,
    shots:rows.map(({a,b,...r})=>({...r,mean:+r.mean.toFixed(4),share8:+r.share8.toFixed(5)}))},null,1)+'\n')
  const top=rows.filter(r=>r.max>0).slice(0,16)
  if(top.length)await writeFile(path.join(out,'contact-sheet.png'),sheet(top))
  console.log(JSON.stringify(summary))
  for(const r of top.slice(0,12))console.log('  '+r.name+' '+r.kind+' mean '+r.mean.toFixed(3)+' max '+r.max+' >8: '+(100*r.share8).toFixed(2)+'%')
  if(!summary.sameGpu||!summary.sameBrowser)console.log('Warning: the runs used different GPUs or browser versions; differences are not comparable.')
  // Two runs of one tree are bit-identical here, so a pure refactor shows 0.
  console.log(summary.changed+' of '+summary.shots+' shots differ at all; '+summary.failing+' exceed the limits')
  console.log('pixels:compare '+(summary.pass?'passed':'FAILED')+' → '+path.join(out,'compare.json'))
  process.exitCode=summary.pass?0:1
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  if(option('--baseline'))await baseline(path.resolve(option('--baseline')))
  else if(option('--compare'))await compare(path.resolve(option('--compare')),path.resolve(args[args.indexOf('--compare')+2]))
  else{console.error('Usage: node scripts/pixels.mjs --baseline <dir> | --compare <baseDir> <newDir>');process.exitCode=1}
}
