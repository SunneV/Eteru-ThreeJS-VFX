import type {RenderNode} from '../src/core/renderNode.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {
  ACTOR_SOCKETS,
  ACTOR_STYLES,
  ACTOR_WEAPONS,
  MOTION_CLIPS,
  actorSolver,
  clipPeak,
  createActor,
  sampleSocket,
  solvePose
} from '../src/actors/index.js'
import {check} from '../src/core/document/validate.js'
import {documentSchema} from '../src/core/document/schema.js'

const root=fileURLToPath(new URL('../',import.meta.url))

const EXPECTED_SOCKETS=[
  'origin','chest','head','hand_L','hand_R','foot_L','foot_R','front_guard',
  'advance_guard','gravity_focus','vortex_guard',
  'weapon_hilt','weapon_base','weapon_mid','weapon_tip','staff_orb'
]
const EXPECTED_STYLES=['silhouette','mannequin','knight','mage','archmage_ivory','archmage_witch','archmage_dusk']
const EXPECTED_WEAPONS=['sword','katana','greatsword','axe','spear','staff','crescent_staff','crystal_staff','dagger','shield','none','bow','scythe','hammer','wand']
const EXPECTED_CLIPS=[
  'idle_ready','sword_horizontal_slash','sword_overhead_cleave','sword_rising_cut',
  'sword_combo_3hit','sword_thrust','dash_forward','boot_slide_brake','guard_raise',
  'staff_cast_beam','staff_slam_ground','aerial_dive_cast','dual_beam_clash_hold',
  'stagger_knockback',
  'mage_standoff_breath','staff_thrust_fire','hex_shield_sprint','beam_duck_evade',
  'vault_leap_ascend','aerial_inferno_dive','water_serpent_summon','hover_aura_burst',
  'orbit_chant_poise','aerial_glide_chase','singularity_palm_cast','twin_vortex_brace',
  'ultimate_sun_charge','ultimate_cannon_charge',
  'sky_evade_leap','ambush_staff_point','dodge_roll_counter','unarmed_punch','spinning_kick','bow_draw_release'
]

function assertFiniteVec(v,label){
  assert.equal(v.length,3,label+' must have 3 components')
  for(const n of v)assert.ok(Number.isFinite(n),label+' must be finite, got '+n)
}

test('actors exports exact sockets, styles, weapons, and motion clips',()=>{
  assert.deepEqual([...ACTOR_SOCKETS],EXPECTED_SOCKETS)
  assert.deepEqual([...ACTOR_STYLES],EXPECTED_STYLES)
  assert.deepEqual([...ACTOR_WEAPONS],EXPECTED_WEAPONS)
  assert.deepEqual([...MOTION_CLIPS],EXPECTED_CLIPS)
  for(const clip of MOTION_CLIPS){
    const p=clipPeak(clip)
    assert.ok(Number.isFinite(p)&&p>0&&p<1,'clipPeak '+clip+' in (0,1)')
  }
  assert.equal(typeof actorSolver.clipPeak,'function')
  assert.equal(typeof actorSolver.solvePose,'function')
})

test('solvePose is pure, finite, and deterministic for all clips',()=>{
  for(const clip of MOTION_CLIPS){
    const motions=[{clip,at:[0,1],from:[0,0,-1],to:[0,0,1],yaw:0.5}]
    const a=solvePose(motions,0.45,[0,0,0],[0,0,0],1,'sword')
    const b=solvePose(motions,0.45,[0,0,0],[0,0,0],1,'sword')
    assert.deepEqual(a,b,'solvePose deterministic for '+clip)
    assertFiniteVec(a.rootPosition,clip+'.rootPosition')
    assertFiniteVec(a.rootRotation,clip+'.rootRotation')
    assert.equal(a.cloak.length,6)
    for(const seg of a.cloak)assertFiniteVec(seg,clip+'.cloak')
  }
})

test('all 7 styles, cloak toggle, and all weapons instantiate with zero ShaderMaterial and full dispose',()=>{
  for(const style of ACTOR_STYLES){
    for(const cloak of [true,false]){
      const actor=createActor({as:'test_'+style,rig:{type:style,weapon:'sword',cloak,motions:[{clip:'sword_horizontal_slash',at:[0,1]}]}})
      assert.equal(actor.style,style)
      assert.equal(actor.cloak,cloak)
      actor.update(0.4,2)
      actor.group.updateMatrixWorld(true)
      let meshCount=0
      actor.group.traverse((obj:RenderNode)=>{
        if(obj.isMesh){
          meshCount++
          for(const m of [].concat(obj.material)){
            assert.equal(Boolean(m.isShaderMaterial),false,'must not use ShaderMaterial')
          }
        }
        assert.ok(obj.matrixWorld.elements.every(Number.isFinite),'finite world matrix')
      })
      assert.ok(meshCount>10,style+' has articulated meshes')
      for(const sock of ACTOR_SOCKETS)assertFiniteVec(actor.getSocket(sock),style+'.'+sock)
      const parent=new T.Group()
      parent.add(actor.group)
      actor.dispose()
      assert.equal(actor.group.parent,null)
    }
  }

  for(const weapon of ACTOR_WEAPONS){
    const actor=createActor({as:'w_'+weapon,rig:{type:'knight',weapon,motions:[{clip:'staff_cast_beam',at:[0,1]}]}})
    actor.update(0.5,2)
    for(const sock of ACTOR_SOCKETS)assertFiniteVec(actor.getSocket(sock),weapon+'.'+sock)
    if(weapon==='staff'){
      assert.ok(actor.group.getObjectByName('staff_orb_mesh'),'staff includes crystal orb mesh')
      const hilt=actor.getSocket('weapon_hilt')
      const orb=actor.getSocket('staff_orb')
      assert.ok(Math.hypot(orb[0]-hilt[0],orb[1]-hilt[1],orb[2]-hilt[2])>0.8,'staff_orb offset from hilt')
    }
    actor.dispose()
  }
})

test('sampleSocket is invariant under forward/backward seeks and does not mutate visible pose',()=>{
  const spec={
    as:'swordsman',
    position:[0,0,-2],
    rotation:[0,0,0],
    scale:1,
    rig:{
      type:'knight',
      weapon:'sword',
      cloak:true,
      motions:[
        {clip:'dash_forward',at:[0,0.35],from:[0,0,-2],to:[0,0,0],yaw:0},
        {clip:'sword_horizontal_slash',at:[0.35,0.75],from:[0,0,0],to:[0,0,0.4],yaw:0.2},
        {clip:'sword_overhead_cleave',at:[0.75,1],from:[0,0,0.4],to:[0,0,0.6],yaw:0}
      ]
    }
  }
  const duration=4.0
  const actor=createActor(spec,{duration})
  actor.update(1.9,duration)
  const tipBefore=actor.getSocket('weapon_tip')
  const baseBefore=actor.getSocket('weapon_base')

  // Sample past/future timestamps on actor without mutating current pose at t=1.9
  const sPast=actor.sampleSocket('weapon_tip',0.8,duration)
  const sFuture=actor.sampleSocket('weapon_tip',3.3,duration)
  assert.notDeepEqual(sPast,tipBefore)
  assert.notDeepEqual(sFuture,tipBefore)
  assert.deepEqual(actor.getSocket('weapon_tip'),tipBefore)
  assert.deepEqual(actor.getSocket('weapon_base'),baseBefore)

  // Seeking forward then back to 1.9 produces exact match with standalone sampleSocket
  actor.update(3.6,duration)
  actor.update(1.9,duration)
  for(const sock of ACTOR_SOCKETS){
    const viaInst=actor.getSocket(sock)
    const viaSample=actor.sampleSocket(sock,1.9,duration)
    const viaPure=sampleSocket(spec,sock,1.9,duration)
    for(let k=0;k<3;k++){
      assert.ok(Math.abs(viaInst[k]-viaSample[k])<1e-5,sock+' inst vs sample')
      assert.ok(Math.abs(viaInst[k]-viaPure[k])<1e-5,sock+' inst vs pure')
    }
  }
  actor.dispose()
})

test('showcase scene JSONs conform to scene structure and instantiate actors cleanly',()=>{
  const files=[['scenes','archmage-gothic-duel.scene.json'],['scenes','meadow-aqueduct-duel.scene.json']]
  for(const [dir,file] of files){
    const doc=JSON.parse(readFileSync(path.join(root,dir,file),'utf8'))
    assert.equal(doc.format,'eteru-vfx/1')
    assert.equal(doc.level,'scene')
    assert.ok(doc.duration>0)
    assert.ok(Array.isArray(doc.actors)&&doc.actors.length>0)
    assert.ok(Array.isArray(doc.shots)&&doc.shots.length>=3)
    assert.ok(Array.isArray(doc.timeWarp)&&doc.timeWarp.length>=2)
    assert.ok(Array.isArray(doc.postFx)&&doc.postFx.length>=1)

    // Schema check: only pre-integ enums (knight/mage on rig.type and blk-* on render.kind) may differ before Step 8 integ
    const errs=check(doc,documentSchema,documentSchema,'',[])
    const unexpected=errs.filter(e=>{
      if(e.path.endsWith('/rig/type')&&e.message.startsWith('must be one of'))return false
      if(e.path.endsWith('/render/kind')&&e.message.startsWith('must be one of'))return false
      return true
    })
    assert.deepEqual(unexpected,[],'unexpected schema errors in '+file)

    // Instantiate every rig actor from the showcase scene and scrub across full duration
    for(const a of doc.actors){
      if(!a.rig)continue
      const inst=createActor(a,{duration:doc.duration})
      for(const f of [0,0.25,0.5,0.75,1.0,0.35]){
        inst.update(f*doc.duration,doc.duration)
        assertFiniteVec(inst.getSocket('weapon_tip'),file+':'+a.as+'@'+f)
      }
      inst.dispose()
    }
  }
})
