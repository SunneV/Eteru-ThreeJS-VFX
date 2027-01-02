import type {CombatInput,CombatConfig} from './options.js'
import {spaceConfig,spacePlan} from './space/plan.js'
import {randomizeEnemies,chooseDefense} from './behavior.js'
import {sat,smooth,mix,stream} from './math.js'
import {readReactions,reactions as recipes} from '../core/reactionSettings.js'
import {fromSky,isAngelic,isPhoenix} from './kinds.js'
import {mistSettings} from './mistSettings.js'
import {BIRD} from '../core/formKit/birdPath.js'

interface AttackBeat {
  fan?:number
  strike?:number
  pace?:number
  center?:number[]
}


// The authored action is independent of the renderer, preset IDs and palette.
// Separate streams keep a new color or particle count from changing the fight.
export const attacks={slash:'Sword',wave:'Blade wave',beam:'Beam',orb:'Fireball',volley:'Sky volley',bow:'Bow',crossbow:'Crossbow',lightning:'Lightning',meteor:'Meteor',special:'Special'}
export const variants={
  slash:{chain:'Chain',rise:'Rising',plunge:'Dive',drive:'Thrust'},
  wave:{direct:'Straight',sway:'Swerve',spiral:'Corkscrew',furrows:'Crescent Furrows'},
  beam:{channel:'Channel',pulse:'Pulse',vortex:'Vortex',sweep:'Sweep',pillar:'Sky pillar'},
  meteor:{fall:'Skyfall',comet:'Comet',cataclysm:'Cataclysm'},
  lightning:{arc:'Arc',chain:'Chain',thunder:'Sky strike',cloud:'Storm cloud',urchin:'Arc Urchin',tempest:'Thunder Kiln'},
  orb:{direct:'Straight',lob:'High arc',spiral:'Spiral',detonate:'Blast',supernova:'Supernova',orchard:'Glass Orchard'},
  volley:{crown:'Crown',fan:'Fan',rain:'Rain'},
  bow:{direct:'Hunter',lob:'High arc',spiral:'Seeker'},
  crossbow:{direct:'Bolt',pierce:'Rail shot',burst:'Triple'},
  special:{angelic:'Angelic Strike',phoenix:'Summon Phoenix'}
}
export const shells={hex:'Hex',glass:'Glass',prism:'Prism',tide:'Tide'}
export const powers={quick:'Quick',normal:'Normal',heavy:'Heavy',ultimate:'Ultimate'}
export const wingMotions={falcon:'Falcon dive',flutter:'Wing beats',butterfly:'Butterfly'}
export const behaviors={scripted:'Custom',random:'Random',wild:'Every loop'}
export const explosive=v=>v==='detonate'||v==='supernova'
export const breaksGround=power=>power==='heavy'||power==='ultimate'
export {fromSky,isAngelic,isPhoenix}
export const isRanged=type=>type==='bow'||type==='crossbow'
export const breaksOnHit=d=>d==='fracture'||d==='shatter'
export const movements={step:'Step',dash:'Dash',blink:'Blink',teleport:'Teleport'}
export const reactions={hit:'Take hit',guard:'Block',ward:'Barrier',evade:'Time dodge',fracture:'Crack',shatter:'Break'}
export const impacts={recoil:'Stagger',push:'Knockback',launch:'Launch'}
export const patterns={cycle:'Rotate',focus:'Focus',scatter:'Scatter',tactical:'Tactical'}
export const waves={arc:'Crescent',cross:'Cross',rift:'Rift'}
export const elements={
  fire:{name:'Fire',colors:['#551022','#ed3214','#ff9e1d','#fff3ae','#ff6432','#ffcf80']},
  wind:{name:'Wind',colors:['#064352','#00bc96','#94ffcd','#effffa']},
  light:{name:'Light',colors:['#785127','#ffab26','#ffe59a','#fffce9','#ffc865']},
  ice:{name:'Ice',colors:['#192f82','#128eda','#60e7ff','#f4ffff','#9daaff']},
  eclipse:{name:'Eclipse',colors:['#150b23','#8a093d','#ff1746','#ffe9dc','#ca1745','#a05dff']},
  lunar:{name:'Moon',colors:['#1c126c','#594ae4','#45caff','#e9ffff','#539fff','#ba7cff']}
}
export const colorNames=['Shadow','Body','Edge','Core','Debris','Impact']
export const maxShots=24
export const maxOpponents=10
export const maxFurrows=maxOpponents
export const arenaRange={min:4,max:50,default:15}
const choose=(map,key,def)=>typeof key==='string'&&Object.hasOwn(map,key)?key:def
const clamp=(v,min,max,d)=>Number.isFinite(+v)&&v!==''?Math.max(min,Math.min(max,Math.round(+v))):d
export const isBlade=type=>type==='wave'||type==='slash'
export const defaultSkin=(type,variant?)=>variant==='phoenix'?'fire':({slash:'fire',wave:'eclipse',beam:'light',orb:'fire',volley:'ice',bow:'wind',crossbow:'light',meteor:'fire',lightning:'lunar',special:'light'})[type]
export function combatConfig(input:CombatInput={}):CombatConfig{
  if(input.type==='space')return spaceConfig(input)
  const type=choose(attacks,input.type,'wave')
  const variant=choose(variants[type],input.variant,Object.keys(variants[type])[0])
  const skin=choose(elements,input.skin,defaultSkin(type,variant))
  const colors=elements[skin].colors.map((c,i)=>typeof input.colors?.[i]==='string'&&/^#[0-9a-f]{6}$/i.test(input.colors?.[i])?input.colors[i]:c)
  const special=type==='special',angelic=isAngelic({type,variant})
  const furrows=type==='wave'&&input.variant==='furrows'
  const shots=clamp(input.shots,1,furrows?maxFurrows:maxShots,furrows?3:7)
  const enemies=clamp(input.enemies,1,maxOpponents,furrows?shots:angelic?1:special?3:type==='meteor'?4:2)
  const seed=clamp(input.seed,0,2147483647,731)
  const settings={lightning:recipes.conduct,meteor:recipes.shore,slash:recipes.cuts,
    beam:recipes.drain,volley:recipes.bloom}[type]
  const compact=input.compact??(Number(input.lod)>=2)
  return {type,variant,compact:compact===true||compact==='true'||compact==='1'||compact===1,
    ...(angelic?{wingMotion:choose(wingMotions,input.wingMotion,'falcon'),wingPitch:clamp(input.wingPitch,0,60,29)}:{}),
    ...readReactions(input,settings?.defaults??{}),
    camera:choose({cinema:1,side:1},input.camera,special||type==='meteor'?'cinema':'side'),
    shell:choose(shells,input.shell,'hex'),barrierId:clamp(input.barrierId,0,999999,0),
    fractureMs:clamp(input.fractureMs,350,3000,1600),durability:input.durability==='hp'?'hp':'hits',
    wardHp:clamp(input.wardHp,50,1500,240),
    protector:clamp(input.protector,0,enemies,0),fortitude:clamp(input.fortitude,1,40,12),
    behavior:choose(behaviors,input.behavior,'scripted'),brainSeed:clamp(input.brainSeed,0,2147483647,seed),
    power:choose(powers,input.power,special?'ultimate':type==='meteor'?'heavy':'normal'),count:clamp(input.count,1,6,isBlade(type)&&!furrows?3:1),
    wave:choose(waves,input.wave,'arc'),enemies,shots,
    distance:clamp(input.distance,arenaRange.min,arenaRange.max,arenaRange.default),
    motion:choose(movements,input.motion,'step'),aim:choose(patterns,input.aim,'cycle'),
    focus:clamp(input.focus,0,enemies-1,0),
    defenses:Array.from({length:enemies},(_,i)=>choose(reactions,input.defenses?.[i],'hit')),
    impact:choose(impacts,input.impact,'push'),force:clamp(input.force,30,180,100),
    ...mistSettings(input),seed,skin,colors}
}
export {sat,smooth,mix,stream}
export const yawTo=(a,b)=>Math.atan2(b[0]-a[0],b[2]-a[2])
export const offset=(v,yaw,forward,side=0)=>[v[0]+Math.sin(yaw)*forward+Math.cos(yaw)*side,v[1],v[2]+Math.cos(yaw)*forward-Math.sin(yaw)*side]

// How fast the summoning is told.
const birdPace={quick:2.2,normal:1.85,heavy:1.6,ultimate:1.4}
const angelTimings={
  quick:   {step:.32,open:.43,rise:.65,hang:1.92,dive:.45,brace:.14,land:.78,height:4.9,force:.74},
  normal:  {step:.36,open:.52,rise:.76,hang:2.16,dive:.51,brace:.18,land:.96,height:6.1,force:1},
  heavy:   {step:.39,open:.61,rise:.85,hang:2.38,dive:.56,brace:.21,land:1.15,height:7.2,force:1.45},
  ultimate:{step:.42,open:.70,rise:.92,hang:2.58,dive:.62,brace:.24,land:1.32,height:8.4,force:1.83}
}

// Recompute after fitting the blade to the shield or torso, including in combos.
export function alignAngelPath({angel,from,stance,yaw,bend}){
  const reach=(stance[0]-from[0])*Math.sin(yaw)+(stance[2]-from[2])*Math.cos(yaw)
  const step=Math.min(1.09,Math.max(-.55,reach*.32))
  angel.takeoff=offset(from,yaw,step,bend*.56)
  const forward=Math.min(reach-3.1,step+Math.max(0,reach-step)*.24)
  angel.apex=offset(from,yaw,forward,bend*1.72)
  angel.apex[1]+=angel.height
}

function angelBeat({power,motion}:Pick<import('./options.js').CombatInput,'power'|'motion'>,victim,{i,start,from,lane},rand){
  const timing=angelTimings[power],defense=chooseDefense(victim,i)
  const ready=start+timing.step,lift=ready+timing.open,hover=lift+timing.rise
  const release=hover+timing.hang,flight=timing.dive,slow=defense==='evade'?.23:0
  const contact=release+flight+slow,yaw=yawTo(from,victim.home)
  const angel={lift,hover,launch:release,flight,slow,contact,recover:contact+timing.brace,height:timing.height,motion}
  const beat={i,start,ready,release,angel,from,yaw,lane,main:victim.i,reverse:false,clip:'sword_overhead_cleave',
    stance:offset(victim.home,yaw,-1.62),bend:lane*(.16+rand()*.38),power:timing.force,end:contact+timing.land}
  alignAngelPath(beat)
  const event={variant:'angelic',id:i,beat:i,index:0,target:victim.i,launch:release,flight,slow,contact,defense,hold:0,
    radius:beat.power*(.91+rand()*.16),curve:(rand()-.5)*1.2,roll:(rand()-.5)*.55,seed:Math.floor(rand()*0x7fffffff)}
  return {beat,event}
}

function formation(c){
  const rand=stream(c.seed,0)
  return c.defenses.map((defense,i)=>{
    const lane=i-(c.enemies-1)*.5
    return {i,defense,phase:rand()*Math.PI*2,
      home:[3.35+rand()*2.2+(i%2)*.55,0,lane*2.03+(rand()-.5)*.51]}
  })
}
export function planCombat(input:CombatInput={},player=null){
  if(input.type==='space')return spacePlan(input)
  const {skin,colors,mist,mistDensity,mistHeight,mistGust,mistGlow,...c}=combatConfig(input)
  const enemies=randomizeEnemies(c,formation(c)),heavy=breaksGround(c.power),blade=isBlade(c.type)
  const fast=c.power==='quick',ultimate=c.power==='ultimate',blast=explosive(c.variant)
  const rand=stream(c.seed,1),order=stream(c.seed,2)
  const beats=[],events=[]
  const offsetZ=(rand()-.5)*1.8
  const spawn=[-c.distance/2,0,c.behavior==='scripted'?offsetZ:0]
  const start=player?player.slice():spawn
  const burst=c.type==='crossbow'&&c.variant==='burst'
  const meteor=fromSky(c),bird=isPhoenix(c),pace=birdPace[c.power],chain=c.type==='lightning'&&c.variant==='chain',sweep=c.variant==='sweep'
  const all=meteor||chain||sweep||c.variant==='thunder'
  const furrows=c.variant==='furrows'
  const count=all?c.enemies:furrows||c.type==='volley'?c.shots:burst?3:1
  if(meteor&&c.enemies>4){
    // Leave room for radial launches and dodges around the point of impact.
    const radius=1.8+.15*(c.enemies-4),angle=enemies[0].phase
    for(const enemy of enemies){
      const a=angle+enemy.i*Math.PI*2/c.enemies
      enemy.home=[radius*Math.cos(a),0,radius*Math.sin(a)]
    }
  }else if(c.enemies>4){
    // Spread the front in an arc so the outer lanes stay inside the arena.
    for(const enemy of enemies){
      const lane=2*enemy.i/(c.enemies-1)-1
      enemy.home=[4.9-2.95*lane*lane,0,lane*(c.enemies-1)*.84]
    }
  }
  // Distance is measured on the ground from spawn to the formation center.
  const mean=enemies.reduce((p,o)=>[p[0]+o.home[0]/c.enemies,p[1]+o.home[2]/c.enemies],[0,0])
  for(const enemy of enemies){
    enemy.home[0]+=c.distance/2-mean[0]
    enemy.home[2]+=spawn[2]-mean[1]
  }
  const epicenter=enemies.reduce((p,o)=>p.map((x,k)=>x+o.home[k]/c.enemies),[0,0,0])
  const hits=enemies.map(()=>0)
  function tactical(){
    // Commit through a guard break and exploit the opening once. Move on
    // to fresh targets rather than losing the entire combo to a dodge.
    const score=o=>{
      const n=hits[o.i]
      if(o.defense==='shatter'&&n<=(heavy?1:2))return 20+n
      if(o.defense==='fracture'&&n===0)return 13
      const value={hit:9,guard:7,ward:6,evade:5,fracture:4,shatter:9}[o.defense]
      return value-9*n
    }
    const best=enemies.reduce((a,b)=>score(a)>=score(b)?a:b)
    hits[best.i]++
    return best.i
  }
  const side=rand()<.5?1:-1
  const skyCast=c.variant==='cloud'||c.variant==='pillar'
  let time=0,from=start
  for(let i=0;i<c.count;i++){
    const select=j=>c.aim==='tactical'?tactical():c.aim==='focus'?c.focus:c.aim==='scatter'?Math.floor(order()*c.enemies):(i*count+j)%c.enemies
    const first=all?select(0):0
    const targets=Array.from({length:count},(_,j)=>all?(first+j)%c.enemies:select(j))
    const victim=enemies[targets[0]],melee=c.type==='slash'
    const lane=side*(i%2===0?1:-1)
    if(isAngelic(c)){
      const {beat,event}=angelBeat(c,victim,{i,start:time,from,lane},rand)
      beats.push(beat)
      events.push(event)
      time=beat.end
      from=beat.stance
      continue
    }
    let center=melee?victim.home:[-c.distance/2+.24+rand()*1.05,0,lane*(.9+rand()*1.7)]
    // At close range keep room for the launch socket and a raised guard.
    // Preserve the lateral step but shorten the advance toward the front rank.
    if(!melee&&!player&&c.distance<10){
      const front=Math.min(...enemies.map(o=>o.home[0]))
      center[0]=Math.min(center[0],front-3.1)
    }
    if(player&&!melee){
      const advance=({step:.2,dash:1.75,blink:2.1,teleport:2.65})[c.motion]
      const space=Math.max(0,Math.hypot(victim.home[0]-from[0],victim.home[2]-from[2])-3.5)
      center=offset(from,yawTo(from,victim.home),Math.min(advance,space),lane*(c.motion==='step'?.08:.72))
    }
    const yaw=melee?Math.PI*.5+lane*(.13+.33*rand()):yawTo(center,victim.home)
    const stance=melee?offset(center,yaw,-(1.48+(chooseDefense(victim,i)==='ward'?.83:chooseDefense(victim,i)==='guard'?.61:0))):center
    const run=Math.hypot(stance[0]-from[0],stance[2]-from[2])
    const travel=(fast?.76:1)*({step:.23+run*.083,dash:.14+run*.033,blink:.215,teleport:.43}[c.motion])
    const charge=bird?BIRD.leaves/pace:(c.variant==='cloud'?.69:c.variant==='pillar'?(ultimate?1.5:heavy?1.05:.56):0)+(fast?.62:ultimate?1.38:1)*(meteor?(heavy?2.05:1.68):(heavy?.82:.4)+(blade?0:.18)+rand()*.082+
      ({plunge:.41,drive:-.1,rise:.07,vortex:.22,lob:.14,pierce:.24,pulse:-.09}[c.variant]??0))
    const ready=time+travel,release=ready+charge
    const clip=skyCast?'water_serpent_summon':meteor?'ultimate_sun_charge':c.type==='lightning'?(c.variant==='thunder'?'water_serpent_summon':'staff_cast_beam'):isRanged(c.type)?'bow_draw_release':
      c.variant==='drive'?'sword_thrust':c.variant==='plunge'?'sword_overhead_cleave':c.variant==='rise'?'sword_rising_cut':
      c.variant==='vortex'?'ultimate_cannon_charge':c.variant==='lob'?'aerial_dive_cast':
      c.variant==='rain'?'water_serpent_summon':c.variant==='fan'?'twin_vortex_brace':
      blade?(heavy?['sword_overhead_cleave','sword_rising_cut','sword_horizontal_slash']:
      ['sword_horizontal_slash','sword_rising_cut','sword_overhead_cleave'])[i%3]:
      c.type==='beam'?'staff_cast_beam':c.type==='orb'?'staff_thrust_fire':'orbit_chant_poise'
    const baseBeat={i,clip,start:time,from,stance,yaw,ready,release,lane,reverse:i%2===1,main:victim.i,
      bend:lane*(.16+rand()*.38),power:ultimate?1.83:heavy?1.45:fast?.74:1}
    const beat:typeof baseBeat & {end?:number}=baseBeat
    const interval=furrows?.034:meteor||c.variant==='thunder'?0:sweep?.56:chain?.24:burst?.119:(heavy?.115:.078)+rand()*.024
    let finish=release
    for(const [j,target] of targets.entries()){
      const enemy=enemies[target],defense=chooseDefense(enemy,i),dodge=defense==='evade'
      const launch=chain&&j?events.at(-1).contact+.046:sweep&&j?events.at(-1).contact+.36:release+j*interval
      const path=Math.hypot(enemy.home[0]-stance[0],enemy.home[2]-stance[2])
      const travelScale=melee||c.variant==='rain'||chain&&j?1:
        1+Math.max(0,path-10)*(isRanged(c.type)?.042:c.type==='beam'||c.type==='lightning'?.014:.052)
      const flight=bird?(BIRD.hits-BIRD.leaves)/pace:c.variant==='pillar'?.52:c.variant==='cloud'?.245:meteor?2.45:c.variant==='thunder'?.21:sweep?.12:({lightning:.155,slash:0,beam:c.variant==='pulse'?.15:c.variant==='vortex'?.42:.36,wave:.54,orb:.76,volley:.67,bow:.46,crossbow:.33}[c.type])*
        travelScale*(.92+rand()*.16)*(fast?.74:ultimate?1.13:1)*({lob:1.75,spiral:1.36,rain:1.22,pierce:.6,furrows:1.65}[c.variant]??1)
      const slow=bird?0:meteor?(enemies.length===1&&dodge?.49:0):dodge?(melee?.23:.49):0
      const contact=launch+flight+slow
      const baseEvent={variant:c.variant,id:events.length,beat:i,index:j,target,launch,contact,slow,flight,
        hold:c.variant==='pillar'?(ultimate?1.35:1.09):c.variant==='cloud'?.48:chain?.215:c.type==='lightning'?.23:sweep?.32:c.type==='beam'?(c.variant==='pulse'?.94:c.variant==='vortex'?(ultimate?1.4:1.1):ultimate?1.25:heavy?.86:.5):0,defense,
        radius:beat.power*(.91+rand()*.16),curve:(rand()-.5)*1.2,
        roll:(rand()-.5)*.55,seed:Math.floor(rand()*0x7fffffff)}
  const event:typeof baseEvent & AttackBeat=baseEvent
      if(furrows){
        event.fan=count===1?0:2*j/(count-1)-1
        event.radius*=.89
      }
      if(meteor){
        event.strike=contact
        if(bird)event.pace=pace
        event.center=epicenter
      }
      events.push(event)
      finish=Math.max(finish,contact+event.hold)
    }
    if(blast){
      const primary=events.at(-1)
      primary.blastRadius=(c.variant==='supernova'?5.22:3.58)*Math.min(1.21,.7+.3*beat.power)
      const protectedShot=c.protector>0&&c.durability==='hits'&&i<c.fortitude
      if(!protectedShot&&primary.defense!=='evade'){
        const source=enemies[primary.target].home
        for(const other of enemies){
          if(other.i===primary.target)continue
          const d=Math.hypot(source[0]-other.home[0],source[2]-other.home[2])
          if(d>primary.blastRadius)continue
          const flight=d/12
          events.push({...primary,id:events.length,index:events.length-primary.id,secondary:true,
            center:source,target:other.i,launch:primary.contact,contact:primary.contact+flight,
            flight,slow:0,radius:primary.radius*(1-.64*d/primary.blastRadius),defense:chooseDefense(other,i),
            seed:Math.floor(stream(primary.seed,other.i+123)()*0x7fffffff)})
        }
      }
    }
    beat.end=finish+(bird?(BIRD.take-BIRD.hits)/pace:meteor?1.86:blast?1.24:ultimate?.72:heavy?.54:fast?.26:.38)
    beats.push(beat)
    time=beat.end
    from=stance
  }
  const tail=c.protector?Math.max(.68,c.fractureMs/1000):.68
  const plan={config:c,enemies,start,beats,events,duration:time+tail}
  // Fleet-only fields are populated by spacePlan.
  return plan as typeof plan & Partial<Omit<ReturnType<typeof spacePlan>,keyof typeof plan>>
}

// An evasion stretches the middle of flight while the defender runs at
// wall-clock speed. The final segment travels through the vacated position.
// No heavy thing flies at an even pace. Fire gathers speed, ice is thrown hard
// and coasts, wind comes in two gusts, a ray hesitates and is there, the moon
// hangs at the top and falls, and the eclipse creeps until it is pulled in.
export const gaits={
  fire:s=>s*(.45+.55*s),
  ice:s=>s*(1.3-.3*s),
  wind:s=>s+.045*Math.sin(4*Math.PI*s),
  light:s=>s*(.4+.6*s*s),
  lunar:s=>s+.075*Math.sin(2*Math.PI*s),
  // An arrow is fastest on the string. From there the air has it.
  arrow:s=>s*(1.22-.22*s),
  eclipse:s=>s*(.32+.68*s*s*s)
}

// The plan of a fight is the same in every element. How its bodies get to their
// contact is a part of the look, so it is set when the scene is built.
export function pacePlan(plan,skin){
  const {type,variant}=plan.config,heavy=type==='orb'||type==='volley'||type==='wave'
  if(heavy&&variant!=='furrows'&&variant!=='lob')for(const e of plan.events)e.gait=skin
  // It leaves the bow a little upwards and comes down on its target: the drop of
  // a real body in the time of its flight.
  if(isRanged(type))for(const e of plan.events)if(e.flight){
    e.gait='arrow'
    if(variant!=='lob')e.drop=9.81*e.flight**2/8
  }
  return plan
}

export function flightPhase(e,t){
  if(t>=e.contact)return 1
  const dt=t-e.launch
  if(!e.flight)return dt>=e.slow?1:0
  if(!e.slow)return e.gait?gaits[e.gait](sat(dt/e.flight)):sat(dt/e.flight)
  const a=e.flight*.48,b=e.flight*.62+e.slow
  if(dt<a)return sat(dt/e.flight)
  if(dt<b)return .48+.14*(dt-a)/(b-a)
  return sat(.62+(dt-b)/e.flight)
}

// Fast entry with zero endpoint velocities, including between chained dashes.
export const dashProgress=u=>1-(1-u)**3*(1+3*u)

export function approach(beat,t,mode=beat.angel?.motion){
  const u=sat((t-beat.start)/(beat.ready-beat.start))
  const warp=mode==='blink'||mode==='teleport'
  const f=warp?+(u>=.5):mode==='dash'?dashProgress(u):smooth(u)
  const p=mix(beat.from,beat.angel?.takeoff??beat.stance,f)
  const arc=Math.sin(f*Math.PI)
  p[2]+=beat.bend*arc*(beat.angel?.22:1)
  p[1]+=arc*(mode==='step'?.08:.2)
  const visibility=warp?1-smooth((u-.14)/.28)+smooth((u-.58)/.28):1
  return {p,visibility,u}
}
