import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {disposeTree} from '../src/core/dispose.js'
import {celestia} from '../src/shared/celestia.js'
import {scoreFlights} from '../src/shared/celestia/flights.js'
import {scoreContacts} from '../src/shared/scoreContacts.js'
import {sailFeathers} from '../src/shared/wings/sail.js'
import {COLUMNS,ROWS,bodyAt,flyWings,wingAt,wingFlight} from '../src/shared/wings/index.js'

// Rows of a flight: 14 is the right arm at the shoulder, 20 its last mass, 27
// the last feather tip, 28 the body.
const take=o=>flyWings({seconds:4.6,opens:.1,hits:[2],leaves:3.2,...o})
const at=({data,plan},row,part,t)=>{
  const x=plan.loop?(t/plan.seconds%1+1)%1*COLUMNS:Math.min(1,Math.max(0,t/plan.seconds))*(COLUMNS-1),i=Math.floor(x),u=x-i
  const cell=n=>data[(row*COLUMNS+(plan.loop?n%COLUMNS:Math.min(COLUMNS-1,n)))*4+part]
  return cell(i)*(1-u)+cell(i+1)*u
}
// The moment between a and b at which a value is lowest.
function lowest(read,a,b){
  let best=a
  for(let t=a;t<b;t+=.005)if(read(t)<read(best))best=t
  return best
}
const seeds=[1,2,3,7,3101,3167,4104,90210]

test('the tip of a wing comes after its shoulder',()=>{
  for(const seed of seeds){
    const f=take({seed}),shoulder=lowest(t=>at(f,14,0,t),1.75,2.6),tip=lowest(t=>at(f,20,0,t),1.75,2.8),late=tip-shoulder
    assert.ok(late>=.05&&late<=.22,`seed ${seed}: ${late.toFixed(3)} s`)
    assert.ok(lowest(t=>at(f,27,0,t),1.75,3)>shoulder,'feathers come last')
  }
})

test('an unfolding wing swings over and settles',()=>{
  for(const seed of seeds){
    const f=take({seed,seconds:5,hits:[3.9],leaves:null,beats:1}),way=1.3+.72
    let peak=-9
    for(let t=.3;t<1.6;t+=.01)peak=Math.max(peak,at(f,20,0,t))
    assert.ok(peak/way>=.05&&peak/way<=.3,`seed ${seed}: ${(100*peak/way).toFixed(1)} %`)
    assert.ok(Math.abs(at(f,20,0,2.3))<.13,'it settles')
    // The shoulder opens first, the hand after it.
    const half=row=>{let t=.1;while(at(f,row,0,t)<-way/2)t+=.005;return t}
    assert.ok(half(20)-half(14)>.05)
  }
})

test('the body sinks while the wings rise and climbs after the stroke',()=>{
  for(const seed of seeds){
    const f=take({seed}),[land,long]=f.plan.strokes.find(s=>s[0]===2),low=lowest(t=>at(f,28,0,t),land-.75*long,land+.4)
    assert.ok(Math.abs(low-(land-.28*long))<.22,`seed ${seed}: lowest ${(low-land).toFixed(3)} s from the stroke`)
    assert.ok(at(f,28,0,low)<-.04,'it sinks')
    assert.ok(at(f,29,2,land+.25)>.05,'it climbs')
    assert.ok(at(f,28,0,land+.35)>at(f,28,0,low)+.06)
  }
})

test('the heaviest stroke lands on the blow',()=>{
  for(const seed of seeds)for(const hit of [1.4,2,2.7]){
    const f=take({seed,hits:[hit]}),push=lowest(t=>-at(f,28,2,t),hit-.4,hit+.4),power=f.plan.strokes.map(s=>s[2])
    assert.ok(Math.abs(push-hit)<.07,`seed ${seed}: ${(push-hit).toFixed(3)} s off`)
    assert.equal(f.plan.strokes.find(s=>s[2]===Math.max(...power))[0],hit)
  }
})

test('a loop closes',()=>{
  for(const seed of seeds)for(const seconds of [3.2,6.7]){
    const f=flyWings({seed,seconds,loop:true})
    for(let row=0;row<30;row++)for(let part=0;part<4;part++){
      const cell=i=>f.data[(row*COLUMNS+(i+COLUMNS)%COLUMNS)*4+part]
      let most=.004
      for(let i=1;i<COLUMNS;i++)most=Math.max(most,Math.abs(cell(i)-cell(i-1)))
      assert.ok(Math.abs(cell(0)-cell(-1))<=most*1.05,`seed ${seed}, row ${row}, part ${part}`)
    }
  }
})

test('the seed is the rhythm, the same seed the same bytes',()=>{
  const plans=Array.from({length:24},(_,i)=>take({seed:3000+i}).plan),many=new Set(plans.map(p=>p.strokes.length))
  assert.ok(many.size>1,'the number of strokes differs')
  assert.equal(new Set(plans.map(p=>p.strokes.map(s=>s.join()).join(';'))).size,24)
  assert.ok(plans.some(p=>p.limp)&&plans.some(p=>!p.limp),'two ways to leave')
  for(const p of plans)assert.ok(p.strokes.length>=1&&p.strokes.length<=5)
  const a=take({seed:5}),b=take({seed:5}),c=take({seed:6})
  assert.deepEqual(a.data,b.data)
  assert.notDeepEqual(a.data,c.data)
  assert.ok(a.data.every(Number.isFinite))
  // Left and right are nearly, never quite the same.
  assert.notEqual(at(a,6,0,2),at(a,20,0,2))
  assert.ok(Math.abs(at(a,6,0,2)-at(a,20,0,2))<.5)
})

test('a flight is small, shared and quick to work out',()=>{
  const {map}=wingFlight({seed:9,seconds:3}),again=wingFlight({seed:9,seconds:3,name:'other'})
  assert.equal(again.map,map)
  assert.ok(again.uniforms.otherMap&&again.uniforms.otherTake)
  assert.ok(map.image.width<=128&&map.image.height<=32&&map.type===T.HalfFloatType)
  // The numbers are the same in JavaScript as on the card.
  const own={seed:9,seconds:3},flight=wingFlight(own),raw=flyWings(own)
  for(const t of [.4,1.3,2.6]){
    assert.ok(Math.abs(wingAt(flight,1,1,0,t)[0]-at(raw,20,0,t))<.05)
    assert.ok(Math.abs(bodyAt(flight,t)[0]-at(raw,28,0,t))<.02)
  }
  const times=[]
  for(let i=0;i<15;i++){
    const from=performance.now()
    flyWings({seed:i,seconds:3.5,opens:.1,hits:[1.4],leaves:2.4})
    times.push(performance.now()-from)
  }
  // About 1.5 ms on a free machine. The best of them, others may work here too.
  assert.ok(Math.min(...times)<30,Math.min(...times)+' ms')
})

test('a single feather swings while it falls and a stroke lifts it',()=>{
  const fly=gusts=>sailFeathers({seed:4,seconds:4,centres:[[1,3,0,1],[-2,2,0,1]],gusts}),data=fly([[2,1.3,0,1,0]]),calm=fly([])
  const row=(i,part,from=data)=>Array.from({length:COLUMNS},(_,n)=>from[(i*COLUMNS+n)*4+part])
  for(const i of [0,1]){
    const tilt=row(i,3),y=row(i,1),still=row(i,1,calm),n=t=>Math.round(t/4*(COLUMNS-1))
    assert.ok(tilt.filter((v,k)=>k&&v*tilt[k-1]<0).length>=3,'from side to side')
    assert.ok(y[n(1.9)]<y[n(.4)],'it falls')
    assert.ok(y[n(2.9)]-y[n(2)]>still[n(2.9)]-still[n(2)]+.2,'the draught lifts it')
  }
  assert.equal(data.length,COLUMNS*ROWS*4)
})

test('only wings, hands and loose feathers fly, the map goes with the effect',()=>{
  const base={colors:['#112233','#667788','#ddeeff'],duration:3,style:'cinematic',density:1,seed:11}
  const build=(score,extra?)=>{const group=new T.Group();celestia(group,{...base,score,...extra},(name,{lance})=>{if(name==='moth')lance([0,0,0],[1,1,0],.1,1,5);return name==='moth'});return group}
  const plain=build(['sun','wolf','moth','tree']),flown=build(['wings','flock','hands','feathers'])
  try{
    const [ribbon,dust]=plain.children,vertex=(ribbon as RenderNode).material.vertexShader
    assert.ok(!vertex.includes('airborne')&&!(dust as RenderNode).material.vertexShader.includes('airborne'))
    assert.ok((ribbon as RenderNode).geometry.attributes.modes.array.includes(5)&&(ribbon as RenderNode).geometry.attributes.modes.array.includes(8))
    const own=(flown.children[0] as RenderNode).material,maps=Object.values(own.uniforms).map(u=>u.value).filter(v=>v?.isTexture)
    assert.equal(maps.length,4)
    assert.ok(own.vertexShader.includes('airborne'))
    let freed=0
    maps.forEach(m=>m.addEventListener('dispose',()=>freed++))
    disposeTree(flown)
    assert.equal(freed,4)
    for(const lod of [0,1,2,3])for(const loop of [false,true])disposeTree(build(['void','flock','feathers','hands'],{lod,loop}))
  }finally{disposeTree(plain)}
})

test('wings wait for the blow of their score, a loop strokes near its middle',()=>{
  const fly=(score,extra?)=>{
    const r={id:11,duration:3.4,...extra},{list,uniforms}=scoreFlights(r,score,()=>[]),{plan,key}=list[0]
    return {plan,fade:uniforms.fading.value.toArray()[key],heavy:plan.strokes.reduce((a,b)=>b[2]>a[2]?b:a)[0]}
  }
  // The lightning strikes late in the window of the fan, the light waits too.
  const score=['spiral','feathers','storm','smite'],[storm]=scoreContacts({score,duration:3.4}),late=fly(score)
  assert.ok(Math.abs(late.heavy-(storm.at-.088)*3.4)<1e-6)
  assert.equal(late.plan.leaves,null)
  assert.ok(late.fade>.7&&late.fade<.85)
  // An arrow is no blow to wait for, the usual light and the usual leaving stay.
  const early=fly(['fault','feathers','arrow','embers'])
  assert.ok(early.plan.leaves>0&&early.fade===.62)
  for(const seed of seeds){
    const {heavy}=fly(['veil','harp','feathers','nest'],{seed,loop:true,duration:5.7})
    assert.ok(heavy>=.45*5.7&&heavy<=.49*5.7,`seed ${seed}: ${heavy.toFixed(2)} s`)
  }
})

test('every feather of a fan has its own place in the row',()=>{
  const group=new T.Group()
  celestia(group,{colors:['#112233','#667788','#ddeeff'],duration:3,style:'cinematic',density:1,seed:11,score:['feathers','sun','moon','rose']})
  try{
    const {modes,attrs}=(group.children[0] as RenderNode).geometry.attributes,ids=new Set<number>()
    for(let i=0;i<modes.count;i++)if(modes.getY(i)>=15&&modes.getY(i)<16)ids.add(modes.getY(i))
    assert.deepEqual([...ids].sort((a,b)=>a-b),Array.from({length:23},(_,i)=>15+i/32))
    assert.equal(attrs.count,modes.count)
  }finally{disposeTree(group)}
})
