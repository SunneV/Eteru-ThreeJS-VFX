import * as T from 'three'
import {explosive,isAngelic,isPhoenix,smooth} from './plan.js'
import {flightRenderer,missilePoint} from './flight.js'
import {createMeteor,meteorPoint} from './meteor.js'
import {createPhoenix} from './phoenix.js'
import {createSky} from './sky.js'
import {createExplosion} from './explosion.js'
import {createLightning} from './lightning.js'
import {createResponses} from './responses.js'
import {bindAngelStrike} from './angelStrike.js'
import {createBlast} from './spell/blast.js'

// Construct in draw order. Even attacks with no projectile mesh can have
// surface reactions, and beam sweeps still report separate victim events.
export function createAttacks(context){
  const {group,c,cast,plan,eventsByBeat,colors,flavor,emit,light,equipment,spell}=context
  const special=c.type==='special',melee=c.type==='slash',volley=c.type==='volley'
  const sky=!spell?.flight&&['cloud','pillar'].includes(c.variant)?createSky(group,c,colors,emit):null
  const meteor=c.type==='meteor'&&!spell?.flight?createMeteor(group,plan,cast,colors,emit):null
  const lightning=c.type==='lightning'&&!spell?.flight?createLightning(group,colors,emit,c.compact):null
  const phoenix=isPhoenix(c)?createPhoenix(group,c,light,eventsByBeat):null
  const responses=createResponses(group,c,plan,cast,colors,equipment)
  const sweep=c.variant==='sweep'
  const explosion=explosive(c.variant)?createExplosion(group,colors,emit):null
  const blast=explosion&&spell?createBlast(group,plan.events.filter(e=>!e.secondary&&e.blastRadius>0&&e.defense!=='evade'&&!e.groupWard)
    .map(e=>({e,at:e.contact,point:e.end,limit:e.blastRadius,jets:e.variant==='supernova'})),spell.tones,c.skin,c):null
  const flights=Array.from({length:spell?.flight||melee||meteor||lightning||special?0:sweep||explosion?1:plan.events.length/c.count},()=>flightRenderer(group,c,colors,flavor,emit))
  const angel=isAngelic(c)?bindAngelStrike(context):null
  const source=new T.Vector3()
  const sweeps=sweep?eventsByBeat.map(shots=>{
    const first=shots[0],last=shots.at(-1)
    return {...first,defense:'hit',hold:last.contact+last.hold-first.contact,
      end:new T.Vector3(),heading:new T.Vector3()}
  }):null
  function attack(t,b,muzzle,anchor){
    const shots=eventsByBeat[b.i]
    sky?.(t,b,shots)
    lightning?.(t,b,muzzle,shots)
    spell?.flight?.(t,b,muzzle,light,anchor)
    phoenix?.update(t,b)
    if(explosion){
      explosion(t,b,shots)
      blast?.(t)
      const main=shots[0],age=t-main.contact
      if(!main.groupWard&&main.defense!=='evade'&&age>=0&&age<.56){
        light(main.end,16*(1-smooth(age/.56)),c.colors[1],9)
      }
    }
    if(meteor){
      meteor(t,b,muzzle,shots)
      const event=shots[0]
      if(t>=event.launch&&t<event.strike)light(meteorPoint(event,t,source),32,c.colors[1],11)
    }
    for(let i=0;i<flights.length;i++){
      const e=sweep?sweeps[b.i]:shots[i]
      if(sweep){
        e.heading.subVectors(muzzle,anchor).normalize()
        e.end.copy(muzzle).addScaledVector(e.heading,cast.sweepAim.distanceTo(muzzle))
      }
      flights[i].update(t,e,b,muzzle)
      if(t>=e.launch&&t<e.contact&&(!volley||i%4===0)){
        missilePoint(e,c.type,t,source)
        light(source,volley?1.4:3.2,c.colors[2])
      }
    }
  }
  return {angel,responses,attack,dispose:()=>phoenix?.dispose()}
}
