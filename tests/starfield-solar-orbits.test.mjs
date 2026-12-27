import test from 'node:test'
import assert from 'node:assert/strict'
import {solarOrbits} from '../src/starfield/solarOrbits.js'
import {systems} from '../src/starfield/catalog.js'

const panels=[[1312,685],[957,502],[644,518],[451,223],[320,224],[248,179],
  [250,150],[370,364],[340,261],[300,176],[418,780],[893,459],[320,220],[248,150]]

function checkClearance(w,h,time){
  const {sun,bodies,touch}=solarOrbits(w,h,time)
  const boxes=[]
  const fail=(a,b)=>assert.fail(`${w}×${h}, t=${time}s: ${a} intersects ${b}`)
  function box(i,name,x,y,rx,ry){
    if(!(x>=rx&&y>=ry&&x+rx<=w&&y+ry<=h))fail(name,'edge')
    const dx=Math.max(0,Math.abs(sun.x-x)-rx),dy=Math.max(0,Math.abs(sun.y-y)-ry)
    if(Math.hypot(dx,dy)<sun.r*1.45)fail(name,'sun')
    for(const b of boxes){
      if(i!==b.i&&Math.abs(x-b.x)<rx+b.rx&&Math.abs(y-b.y)<ry+b.ry)fail(name,b.name)
    }
    boxes.push({i,name,x,y,rx,ry})
  }
  for(const [i,b] of bodies.entries()){
    const name=systems[i].name
    const radius=b.r*(['Talos','Cinder','Helion'].includes(name)?1.72:1.15)
    box(i,name,b.x,b.y,Math.max(touch/2,radius),Math.max(touch/2,b.r*1.15))
    box(i,name+' caption',b.labelX,b.labelY,b.labelWidth/2,b.labelHeight/2)
    if(b.labelY-b.labelHeight/2<b.y+1.15*b.r)fail(name,'own caption')
  }
}

test('discs, rings, hit boxes and captions remain separate for twenty minutes',()=>{
  for(const [w,h] of panels)for(let t=0;t<=1200;t++)checkClearance(w,h,t)
})

test('orbit parameters project onto the same Canvas ellipses across resize and rotation',()=>{
  for(const [w,h] of panels){
    const map=solarOrbits(w,h,37)
    assert.equal(map.bodies.length,systems.length)
    assert.equal(map.compact,w<320||h<220)
    assert.equal(map.touch,map.compact?36:44)
    assert.ok(map.font>=10&&map.font<=16)
    let previous=0
    for(const {x,y,rx,ry,angle,tilt,labelWidth,labelHeight} of map.bodies){
      assert.ok(rx>previous&&rx>ry&&ry>0&&tilt<0)
      const a=rx*Math.cos(angle),b=ry*Math.sin(angle)
      assert.ok(Math.abs(x-map.sun.x-a*Math.cos(tilt)+b*Math.sin(tilt))<1e-8)
      assert.ok(Math.abs(y-map.sun.y-a*Math.sin(tilt)-b*Math.cos(tilt))<1e-8)
      assert.ok(labelHeight>=map.font&&labelWidth>=2.6*map.font)
      previous=rx
    }
  }
})

test('map time advances smoothly through the six-minute cycle, including all captions',()=>{
  const at=t=>solarOrbits(1312,685,t)
  const before=at(359.99),after=at(360)
  assert.deepEqual(after,at(0))
  for(const [i,b] of before.bodies.entries()){
    const next=after.bodies[i]
    const move=Math.hypot(next.x-b.x,next.y-b.y)
    assert.ok(move>.01&&move<.2)
    assert.ok(Math.hypot(next.labelX-b.labelX,next.labelY-b.labelY)<.2)
  }
})
