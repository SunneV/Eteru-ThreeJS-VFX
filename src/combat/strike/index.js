import * as T from 'three'
import {accentOf,createSlots,formOf} from './slots.js'
import {createSpikes} from './spikes.js'
import {createCrown} from './crown.js'
import {createRubble} from './rubble.js'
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
  const scars=createScars(root,slots,tones,c,nature)
  const layers=[createRubble(root,slots,tones,c.compact,nature),createCrown(root,slots,tones,c.compact,nature),
    createSpikes(root,slots,tones,c.compact,nature,form),createEmbers(root,slots,tones,c.compact,nature),createFlash(root,slots,tones,nature)]
  const sweep=new T.Vector3(),marks=strikeMarks(c,slots.strikes,nature)
  function update(t,light){
    const active=slots.update(t)
    for(const s of active){
      // A cut opens along its blade, a wave along its crest.
      const wide=c.type==='slash'?.34:c.type==='wave'?.2:0,k=s.index%slots.uniforms.uSweep.value.length
      sweep.set(0,0,0)
      if(wide)sweep.copy(s.e.side).multiplyScalar(s.reach*wide).setY(s.reach*wide*.45*Math.sin(s.turn))
      slots.uniforms.uSweep.value[k].copy(sweep)
      const axis=form.line==='cut'?sweep.normalize():s.e.heading
      slots.uniforms.uLine.value[k].set(axis.x,axis.y,axis.z,form.stretch)
      const age=t-s.e.contact,glow=Math.exp(-Math.max(0,age-s.e.hold)*7.5)
      light?.(s.e.end,s.reach*1.9*glow*s.share,c.colors[1],4+s.reach*2.4)
    }
    for(const mesh of layers)mesh.visible=active.length>0
    scars.update(t)
  }
  return {update,strikes:slots.strikes,post:strikePost(marks,nature),kick:strikeKick(marks,nature.delay),recolor(){accentOf(colors,c.skin,tones.accent)}}
}
