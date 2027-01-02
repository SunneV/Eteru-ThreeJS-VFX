import test from 'node:test'
import assert from 'node:assert/strict'
import {director} from '../src/starfield/camera.js'
import {campaign} from '../src/starfield/campaign.js'
import {battleFor} from '../src/starfield/battle.js'
import {rulerDistance,survey} from '../src/starfield/survey.js'
import {contacts} from '../src/starfield/contacts.js'
import {labelLayout} from '../src/starfield/touchFrame.js'
import {planeLevel} from '../src/starfield/sectorRings.js'
import {yard} from '../src/starfield/catalog.js'
import {beginApproach} from '../src/starfield/approach.js'

const view=(key,index)=>beginApproach(battleFor(campaign({ship:key,ships:[key],cleared:8}),index))
const screens=[
  [1920,1080,{x:200,y:0,width:1720,height:1080,side:320}],
  [844,390,{x:165,y:36,width:679,height:248,side:165,layout:{}}],
  [390,844,{x:128,y:72,width:262,height:585,side:128,layout:{}}]
] as const

test('a captain starts near the stern with the full survey and close inspection a wheel gesture away',()=>{
  for(const {key} of yard){
    const lens=director(),battle=view(key,6),ship=battle.units[0]
    lens.resize(...screens[0] as Parameters<typeof lens.resize>)
    const distance=()=>lens.camera.position.distanceTo(ship)
    function settle(){
      for(let i=0;i<60;i++)lens.tactical(battle,1/30,0)
      const camera=lens.camera.position
      assert.ok((camera.x-ship.x)*Math.cos(ship.heading)+(camera.z-ship.z)*Math.sin(ship.heading)<0,key)
      const screen=lens.project(ship.x,ship.y,ship.z,{})
      assert.ok(screen.visible&&screen.x>320&&screen.x<1920&&screen.y>(lens.zoom===1?540:420)&&screen.y<875,[key,screen.y].join(' '))
      return distance()
    }
    const normal=settle()
    assert.ok(normal>30,key)
    if(key==='shrike')assert.ok(normal>=36&&normal<=47)
    if(key==='meridian')assert.ok(normal>=96&&normal<=116)
    lens.scale(.01)
    assert.ok(settle()>normal*2.7,key)
    for(const rock of battle.rocks){
      const p=lens.project(rock.x,rock.y,rock.z,{})
      assert.ok(p.visible&&p.x>320&&p.x<1920&&p.y>0&&p.y<1080,key)
    }
    lens.scale(100)
    assert.ok(settle()<normal*.6,key)
    lens.reset()
    assert.ok(Math.abs(settle()-normal)<.1,key)
  }
})

test('chart frames the solid belt and both formations in every sector, even on a narrow phone',()=>{
  for(const [w,h,frame] of screens){
    for(const {key} of yard)for(let sector=0;sector<8;sector++){
      const lens=director(),battle=view(key,sector)
      lens.resize(w,h,frame)
      lens.chart()
      lens.tactical(battle,1/30,0)
      for(const unit of [...battle.rocks,...battle.units]){
        const {x,y,z,radius}=unit
        for(const [dx,dz] of [[radius,0],[-radius,0],[0,radius],[0,-radius]]){
          const p=lens.project(x+dx,y,z+dz,{})
          assert.ok(p.visible&&p.x>frame.side&&p.x<w&&p.y>frame.y&&p.y<frame.height+frame.y,
            [key,sector,w,p.x,p.y].join(' '))
        }
      }
    }
  }
})

test('chart ruler measures km at the pilot and a tight enemy group stays selectable on the hull',()=>{
  for(const [w,h,frame] of screens){
    const lens=director(),battle=view('shrike',6)
    const {side,y,height}=frame
    const layout='layout' in frame&&frame.layout?labelLayout(side,y,w,y+height):undefined
    lens.resize(w,h,{...frame,layout})
    lens.chart()
    lens.tactical(battle,1/60,0)
    const text=[],rects=[]
    const ctx=new Proxy({
      measureText:s=>({width:s.length*7}),
      fillRect:(...args)=>rects.push(args),
      fillText:s=>text.push(s)
    },{get:(o,k)=>o[k]??(()=>{})})
    const chart=survey(ctx,lens),markers=contacts(ctx,lens)
    const bounds=chart(battle,w,h,0,0,0)
    const [ship]=battle.units
    const point=lens.project(ship.x,planeLevel(ship),ship.z,{})
    const km=Number.parseFloat(text[0])
    const span=lens.project(ship.x+km,planeLevel(ship),ship.z,{}).x-point.x
    assert.ok(Math.abs(rects[1][2]-span)<=.501)
    assert.equal(rulerDistance(span/km,w<780||h<480?94:153),km)
    markers.draw(battle,w,bounds)
    assert.equal(text.length,battle.units.length)
    for(const enemy of battle.units.slice(1)){
      const p=lens.project(enemy.x,enemy.y,enemy.z,{})
      const hit=markers.pick(battle,p.x,p.y)
      assert.equal(hit?.value,enemy.id)
      assert.ok(!hit.label)
    }
  }
})
