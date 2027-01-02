import * as T from 'three'
import {accentOf,createSlots,formOf} from './slots.js'
import {createSpikes} from './spikes.js'
import {createCrown} from './crown.js'
import {createPlume} from '../../core/matter/plume.js'
import {createRubble} from '../../core/matter/rubble.js'
import {createWrap,wraps} from './wrap.js'
import {createDome,domes} from '../../core/matter/dome.js'
import {createEmbers} from './embers.js'
import {createScars} from './scar.js'
import {createFlash} from './flash.js'
import {strikeMarks,strikePost} from './post.js'
import {strikeKick} from './kick.js'
import {natureOf} from './natures/index.js'

// One strike for every contact of the plan: flash, splinters, torn air,
// rubble, sparks and the scar. All of it is a function of the time since the
// contact, so scrubbing, stills and films see the same strike.
export function createStrikes(group,c,plan,colors){
  const root=new T.Group()
  root.name='Strikes'
  group.add(root)
  const tones={shade:colors[0],body:colors[1],edge:colors[2],core:colors[3],accent:accentOf(colors,c.skin)}
  const slots=createSlots(c,plan),nature=natureOf(c.skin),form=formOf(c)
  const special=c.type==='special',melee=c.type==='slash'
  // Blades scatter hot dust at ankle height. Keep the struck silhouette
  // readable through the next backswing, even with repeated fire hits.
  const trail=melee?{...nature,plume:{...nature.plume,rise:.36,cap:.22,tall:.65,cover:.77,cool:4.7}}:nature
  const scars=special?null:createScars(root,slots,tones,c,nature),ball=!special&&domes(c,nature)
  const layers=[]
  // The bird brings its own fire. What it lacks is the soot that rolls out of
  // it and the stones that fly in front of the light.
  if(!special||slots.strikes.length)layers.push(createRubble(root,slots,tones,c.compact,nature,c.skin),createPlume(root,slots,tones,c.compact,trail,ball?.09:0))
  if(!special)layers.push(createCrown(root,slots,tones,c.compact,nature),createSpikes(root,slots,tones,c.compact,nature,form),createEmbers(root,slots,tones,c.compact,nature),createFlash(root,slots,tones,nature))
  if(ball)layers.push(createDome(root,slots,tones,c.compact,nature,c))
  // Only what flies along the ground goes around a body. What falls on it from
  // the sky meets the floor.
  const wrap=!special&&wraps(c)?createWrap(root,slots,tones,c.compact,c):null
  if(wrap)layers.push(wrap)
  const sweep=new T.Vector3()
  // The two specials have their own blow. They only share the darkness before
  // it and the light that stands in the dust after it.
  const marks=strikeMarks(c,special?plan.events.filter(e=>e.end&&!e.index&&e.defense!=='evade').map(e=>({e,mode:0})):slots.strikes,nature,ball)
  if(melee)for(const m of marks){
    m.force*=.42
    m.shake*=.23
  }
  const post=strikePost(marks,nature),still=camera=>camera
  const air=t=>{
    const {hush=0,shaft=0,contact}=post(t)??{}
    return {hush,shaft,blur:shaft*.4,...contact&&{contact}}
  }
  function update(t,light){
    const active=slots.update(t)
    for(const s of active){
      // A cut opens along its blade, a wave along its crest.
      const wide=melee?.21:c.type==='wave'?.2:0,k=s.index%slots.uniforms.uSweep.value.length
      sweep.set(0,0,0)
      const cut=plan.beats[s.e.beat]?.stroke?.direction
      if(cut)sweep.copy(cut).multiplyScalar(s.reach*wide)
      else if(wide)sweep.copy(s.e.side).multiplyScalar(s.reach*wide).setY(s.reach*wide*.45*Math.sin(s.turn))
      slots.uniforms.uSweep.value[k].copy(sweep)
      const axis=form.line==='cut'?sweep.normalize():s.e.heading
      slots.uniforms.uLine.value[k].set(axis.x,axis.y,axis.z,form.stretch)
      const age=t-s.e.contact,glow=Math.exp(-Math.max(0,age-s.e.hold)*7.5)
      if(!special)light?.(s.e.end,s.reach*(ball?3.4:1.9)*glow*s.share,c.colors[1],4+s.reach*2.4)
    }
    for(const mesh of layers)mesh.visible=active.length>0
    if(wrap)wrap.userData.clock.value=t
    scars?.update(t)
  }
  return {update,strikes:slots.strikes,post:special?air:post,kick:special?still:strikeKick(marks,nature.delay),recolor(){accentOf(colors,c.skin,tones.accent)}}
}
