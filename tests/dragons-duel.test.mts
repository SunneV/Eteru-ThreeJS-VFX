import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import '../src/runtime.js'
import {instantiate} from '../src/api/index.js'
import {CHARGE,COMES,birdAt,dragonAt} from '../src/packs/dragons/duel/course.js'
import {DOORS} from '../src/packs/dragons/duel/doors.js'
import {openOf,opensAt} from '../src/packs/dragons/duel/gates.js'
import {DRAGON_LIVES,MEETS,SHOTS,bakeDragon,cutsAt,goalOf,lifeAt} from '../src/packs/dragons/duel/flights.js'
import {DUEL,FEUD,HOLD,SKY,STOP,fieldAt,filmAt,stillAt,storyAt} from '../src/packs/dragons/duel/score.js'
import {cuts,shotAt} from '../src/packs/dragons/duel/shots.js'

const speed=(at,T)=>at(T+.02,new Vector3()).distanceTo(at(T-.02,new Vector3()))/.04
const scene=()=>JSON.parse(readFileSync(new URL('../scenes/duel-of-the-summons.scene.json',import.meta.url),'utf8'))

test('the story runs forward, stands still for one beat before the last blow and ends on time',()=>{
  let last=storyAt(3.2)
  for(let t=3.2;t<=DUEL.take;t+=1/60){const T=storyAt(t);assert.ok(T>=last-1e-9,`runs back at ${t.toFixed(2)}`);last=T}
  assert.equal(storyAt(STOP+.01),storyAt(STOP+HOLD-.01))
  assert.equal(stillAt(STOP-.01),-1)
  assert.ok(Math.abs(stillAt(STOP+HOLD/2)-.5)<1e-6)
  assert.ok(Math.abs(filmAt(DUEL.last)-DUEL.last-HOLD)<1e-3)
  assert.ok(Math.abs(storyAt(DUEL.take)-DUEL.take)<.05)
})

test('the doors open once, never past their ring, and are shut before both rush',()=>{
  // Two stand on the lake, two hang under the clouds.
  for(const k of [0,1,2,3]){
    assert.equal(openOf(k,opensAt(k)-.01),0)
    assert.equal(openOf(k,DUEL.rushes+.7),0)
    for(let T=opensAt(k);T<DUEL.rushes;T+=.02)assert.ok(openOf(k,T)<=1.02&&openOf(k,T)>=0,`door ${k} at ${T}`)
    assert.ok(openOf(k,k%2?DUEL.dragon:DUEL.bird)>.85)
  }
  for(const k of [2,3])assert.ok(DOORS[k].at.y>DOORS[k-2].at.y+30&&opensAt(k)>SKY.spouts,'made in the sky by the pillar')
})

test('each falls out of the depth of its door in the sky without a jump, brakes and hangs over the lake',()=>{
  for(const [at,born] of [[birdAt,DUEL.bird],[dragonAt,DUEL.dragon]] as const){
    const p=new Vector3(),h=1/60,seen=[]
    for(let T=born-COMES+.05;T<born+3;T+=h)seen.push(at(T,p).clone())
    assert.ok(seen[0].distanceTo(DOORS[at===birdAt?2:3].at)>45,'far down')
    assert.ok(at(born,p).distanceTo(DOORS[at===birdAt?2:3].at)<4,'out of its door')
    assert.ok(speed(at,born+.7)>38,'falls with force')
    for(let i=2;i<seen.length;i++){
      const pull=seen[i].clone().sub(seen[i-1]).sub(seen[i-1].clone().sub(seen[i-2])).length()/h/h
      assert.ok(pull<900,`${pull.toFixed(0)} m/s² at ${(born-COMES+.05+i*h).toFixed(2)}`)
    }
    assert.ok(at(born+2.2,new Vector3()).distanceTo(at(born+1.7,new Vector3()))<3,'hangs')
  }
})

test('both come at the same moment, out of doors that look down and do not touch, and brake a hand over the lake',()=>{
  assert.equal(DUEL.bird,DUEL.dragon)
  const [a,b]=[DOORS[2],DOORS[3]]
  assert.ok(a.at.distanceTo(b.at)>45,'two doors, no wheels that drive each other')
  for(const at of [birdAt,dragonAt]){
    const way=at(DUEL.bird+.3,new Vector3()).sub(at(DUEL.bird,new Vector3())).normalize()
    assert.ok(way.y<-.8,'straight down: '+way.y.toFixed(2))
    let low=99;for(let T=DUEL.bird;T<DUEL.bird+3;T+=1/60)low=Math.min(low,at(T,new Vector3()).y)
    assert.ok(low>5&&low<14,'over the water: '+low.toFixed(1))
  }
})

test('the fight goes on far before the mages, and they go on behind it',()=>{
  for(let T=DUEL.bird+1;T<DUEL.winds-1;T+=.25)if(T<DUEL.crash-.5||T>DUEL.crash+1.7)
    assert.ok((birdAt(T,new Vector3()).z+dragonAt(T,new Vector3()).z)/2>fieldAt(T)-75,'at '+T.toFixed(2))
  assert.ok(FEUD.length>30&&FEUD.some(f=>f.s)&&FEUD.some(f=>!f.s))
  assert.ok(FEUD.every((f,i)=>!i||f.t>FEUD[i-1].t))
})

test('both cuts run at each other over the lake and meet on the beat',()=>{
  const [a,b]=[0,1].map(s=>T=>cutsAt(s,T,new Vector3()))
  assert.ok(a(DUEL.slices+.3).distanceTo(b(DUEL.slices+.3))>30)
  for(const at of [a,b])assert.ok(at(DUEL.first).distanceTo(MEETS)<6)
  assert.equal(SHOTS.filter(q=>q.goal==='cuts').length,2)
  for(const q of SHOTS)assert.ok(goalOf(q,(q.from+q.to)/2,new Vector3()).toArray().every(Number.isFinite))
})

test('before the last blow both are as far apart as the sky is wide, and then faster than sound feels',()=>{
  const gap=T=>birdAt(T,new Vector3()).distanceTo(dragonAt(T,new Vector3()))
  assert.ok(gap(CHARGE)>300)
  for(const at of [birdAt,dragonAt])assert.ok(speed(at,DUEL.last-.1)>120)
  assert.ok(gap(DUEL.last)<14)
})

test('the dragon that hardly moves does not spin',()=>{
  const flights=DRAGON_LIVES.map(()=>null),nose=T=>{
    const i=lifeAt(DRAGON_LIVES,T),life=DRAGON_LIVES[i],f=flights[i]??=bakeDragon(life),t=T-life.from
    return f.point('chest',new Vector3(0,.05,1.45),t,new Vector3()).sub(f.point('chest',new Vector3(0,.05,.45),t,new Vector3())).normalize()
  }
  for(let T=DUEL.above+3;T<CHARGE;T+=.05){
    const turns=nose(T-1/60).angleTo(nose(T+1/60))*30*180/Math.PI
    assert.ok(turns<330,`${turns.toFixed(0)}°/s at ${T.toFixed(2)}`)
  }
})

test('every cut has a camera that stands over the lake, also while the world stands still',()=>{
  for(const t of [...cuts,STOP+.01,STOP+HOLD*.4,STOP+HOLD*.8]){
    const v=shotAt(t+.001)
    assert.ok([...v.eye,...v.aim,v.lens,v.bank].every(Number.isFinite),`at ${t}`)
    assert.ok(v.eye[1]>.3&&v.lens>20&&v.lens<100)
  }
})

test('an effect alone on a stage is heard by the picture, one among others is not',async t=>{
  const one=await instantiate(scene())
  t.after(()=>one.dispose())
  one.update(STOP+.1)
  assert.equal(one.getPostFx().impactInk,1)
  one.update(filmAt(DUEL.last)+.12)
  const post=one.getPostFx()
  assert.equal(post.impactInk,0)
  assert.ok(post.blur>.3&&post.contact.length===3&&post.ripple.radius>1)
  one.update(20)
  assert.equal(one.getPostFx().ripple,undefined)
  const doc=scene();doc.actors.push({as:'other',use:'fx:419',at:[0,1]})
  const two=await instantiate(doc)
  t.after(()=>two.dispose())
  two.update(filmAt(DUEL.last)+.12)
  assert.equal(two.getPostFx().ripple,undefined)
})

test('the side camera holds both flyers on screen across cuts, portrait and landscape',async t=>{
  const one=await instantiate(scene())
  t.after(()=>one.dispose())
  const cam=new PerspectiveCamera(),p=new Vector3()
  for(const aspect of [16/9,430/850]){
    cam.aspect=aspect
    for(let i=0;i<=Math.floor(DUEL.take*5);i++){
      const time=i/5,T=storyAt(time)
      const {eye,aim,fov,roll}=one.getSideCamera(time,aspect)
      assert.ok([...eye,...aim,fov].every(Number.isFinite)&&eye[1]>0&&fov>0&&fov<180)
      assert.equal(roll,0)
      if(T<DUEL.bird||T>DUEL.last)continue
      cam.position.fromArray(eye)
      cam.lookAt(...aim as [number,number,number])
      cam.fov=fov
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      for(const path of [birdAt,dragonAt]){
        path(T,p).project(cam)
        assert.ok(Math.abs(p.x)<.88&&Math.abs(p.y)<.88&&Math.abs(p.z)<1,`out of shot at ${time}s, aspect ${aspect}`)
      }
    }
  }
})

test('beam surfaces and the volume share the changing location and strength of the funnel',async t=>{
  const one=await instantiate(scene())
  t.after(()=>one.dispose())
  const material=name=>(one.group.getObjectByName(name) as RenderNode).material
  const light=material('Beams of both powers'),rivers=material('Rivers and the whirl')
  one.update(108.5)
  for(const key of ['uStorm','uFoot','uWhirlT'])assert.equal(light.uniforms[key],rivers.uniforms[key])
  const storm=light.uniforms.uStorm.value
  assert.ok(storm.x>.5)
  assert.match(rivers.fragmentShader,/whirlCover\(shadow,x\)/)
  assert.match(light.fragmentShader,/behindWhirl\(vEye,vPos\)/)
  one.update(8)
  assert.ok(storm.x<.03)
})
