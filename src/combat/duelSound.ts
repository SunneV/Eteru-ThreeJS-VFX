import {stream} from './math.js'
import {breaksGround,explosive,isAngelic,isPhoenix,isRanged} from './plan.js'
import {BIRD,strokes} from '../core/formKit/birdPath.js'
import {castTakes,clear,nearest,thin} from './mixer.js'

// How many recordings each voice has, and how close two of them may follow.
export const takes={angel_dive:1,angel_hit:1,angel_wings:1,arrow_hit:3,beam:2,blast:2,blink:2,bolt:4,bow:3,bow_draw:1,chain:3,
  charge_eclipse:1,charge_fire:1,charge_ice:1,charge_light:1,charge_lunar:1,charge_wind:1,clash:3,crater:2,crossbow:3,cut:3,
  dash:3,dodge:2,field:1,furrow:2,gather:1,guard:3,hit_eclipse:2,hit_fire:3,hit_ice:3,hit_light:2,hit_lunar:2,hit_wind:2,
  kiln:1,knock:2,land:2,meteor_fall:2,meteor_hit:2,nova:1,orchard:1,phoenix_birth:1,phoenix_cry:2,phoenix_dive:1,phoenix_hit:1,
  pillar:1,shard:4,shot_eclipse:2,shot_fire:2,shot_ice:2,shot_light:2,shot_lunar:2,shot_wind:2,storm:1,swing:4,teleport:2,
  thunder:2,urchin:1,volley:1,vortex:1,ward_break:2,ward_crack:2,ward_hit:4,ward_up:2,wave:3,wingbeat:3}
const gap={field:5,crater:.5,ward_break:.3,ward_crack:.09,ward_hit:.07,ward_up:.5,guard:.09,knock:.16,land:.2,dodge:.35,furrow:.16,
  thunder:.6,beam:.3,vortex:.5,volley:.6,shard:.045,meteor_hit:1,blast:.3,orchard:.5,urchin:.3,kiln:.5}

// A blow is told in four parts: the power gathers, it leaves the hand, it
// arrives, and what it did to the ground and the body follows a moment later.
// The times are those of the plan, so sound and picture share every contact.
export function duelCues(plan,el){
  const {config:c,enemies,beats,events,duration}=plan
  const random=stream(c.seed,515),list=[]
  const wide=c.camera==='cinema'?.45:.8
  const heavy=breaksGround(c.power),force=c.force/100
  const loud={quick:.82,normal:1,heavy:1.14,ultimate:1.26}[c.power]
  const deep={quick:1.08,normal:1,heavy:.93,ultimate:.87}[c.power]
  function cue(id,at,place,gain,pitch=1,more?){
    const pan=nearest(place[0]/(c.distance*.62),-1,1)*wide
    list.push({id,at:more?.swell?at:Math.max(0,at),pan,gain,pitch:pitch*(.96+random()*.08),...more})
  }

  for(let t=0;t<duration;t+=5.6)cue('field',t,[0],.8,1,{bed:true})

  // What the ground, the body and the shield answer.
  function arrive(e,at,body){
    const place=enemies[e.target].home,shield=e.groupWard??e.barrier
    const bare=e.defense==='hit'
    if(e.defense==='evade'){
      cue('dodge',at-.42,place,.6,1.04)
      return
    }
    if(shield?.breaks){
      cue('ward_break',at+(c.type==='beam'?e.hold:0),place,1.05,deep,{lead:.5})
      cue('ward_hit',at,place,.6,deep)
    }else if(shield&&shield.damage>.3)cue('ward_crack',at,place,.62+.2*shield.damage,1.06-.1*shield.damage)
    if(e.defense==='ward'&&!shield?.breaks)cue('ward_hit',at,place,.66*loud,deep*1.03)
    if(e.defense==='guard'){
      cue('guard',at,place,.8*loud,deep)
      if(c.type==='slash')cue('clash',at,place,.6)
    }
    for(const [id,gain,pitch=1] of body)cue(id,at,place,gain*(bare?1:.45)*loud*(e.secondary?.55:1),pitch*deep)
    if(!bare)return
    if(c.impact!=='recoil')cue('knock',at+.03,place,.42*force)
    if(c.impact==='launch'||heavy)cue('land',at+(c.impact==='launch'?.72:.5),place,.4*force)
    if(heavy)cue('crater',at+.05,place,.5*loud,deep)
  }

  function move(b){
    const far=Math.hypot(b.stance[0]-b.from[0],b.stance[2]-b.from[2])
    if(far<.25)return
    const mode=b.angel?.motion??c.motion,half=(b.start+b.ready)*.5
    if(mode==='blink'){cue('blink',half-.05,b.from,.26,.74);cue('dash',half+.03,b.stance,.44,1.3)}
    else if(mode==='teleport'){cue('teleport',b.start+.03,b.from,.56,.94);cue('dash',half+.08,b.stance,.4,1.24)}
    else cue('dash',b.start,b.from,mode==='dash'?.66:.24,mode==='dash'?1:.84)
  }

  function gather(b){
    const spell=!isRanged(c.type)&&c.type!=='slash'
    if(c.type==='bow')cue('bow_draw',b.release-.03,b.stance,.5,1,{swell:true})
    if(spell||c.type==='slash'&&heavy)cue('charge_'+el,b.release,b.stance,(c.type==='wave'||c.type==='slash'?.22:.34)*loud,1.02,{swell:true})
  }

  const release={
    slash:(e,b)=>cue('swing',e.launch-.17,b.stance,.5*loud,deep),
    wave(e,b){
      cue('wave',e.launch,b.stance,.7*loud,deep)
      if(!e.index)cue('swing',e.launch-.08,b.stance,.55,deep)
      if(c.variant==='furrows')cue('furrow',e.launch+.12,[(b.stance[0]+enemies[e.target].home[0])*.5],.6*loud,deep)
    },
    beam(e,b){
      if(c.variant==='pillar')return
      const id=c.variant==='vortex'?'vortex':'beam'
      if(!e.index)cue('shot_'+el,e.launch,b.stance,.62*loud,deep)
      cue(id,e.launch,b.stance,.62*loud,deep*(c.variant==='pulse'?1.12:1),{hold:e.contact-e.launch+e.hold})
    },
    orb:(e,b)=>cue('shot_'+el,e.launch,b.stance,.8*loud,deep),
    volley(e,b){
      if(!e.index)cue('volley',e.launch-.05,b.stance,.55)
      cue('shot_'+el,e.launch,b.stance,.34,1.26)
    },
    bow(e,b){cue('bow',e.launch,b.stance,.8,deep);cue('shot_'+el,e.launch+.01,b.stance,.26,1.3)},
    crossbow(e,b){cue('crossbow',e.launch,b.stance,.85,deep);cue('shot_'+el,e.launch+.01,b.stance,c.variant==='pierce'?.5:.24,1.22)},
    lightning(e,b){
      if(c.variant==='chain'&&e.index)cue('chain',e.launch,enemies[e.target].home,.62)
      else if(c.variant!=='thunder'&&c.variant!=='cloud')cue('bolt',e.launch,b.stance,.78*loud,deep)
    },
    meteor:()=>{},special:()=>{}
  }

  const strikes={
    slash:[['cut',1],['hit_'+el,.42,1.12]],
    wave:[['hit_'+el,.72,1.06],['cut',.36]],
    beam:[['hit_'+el,.62]],
    orb:[['hit_'+el,.95]],
    volley:[['hit_'+el,.42,1.2],['shard',.4]],
    bow:[['arrow_hit',.85],['hit_'+el,.34,1.2]],
    crossbow:[['arrow_hit',.8,.94],['hit_'+el,.4,1.14]],
    lightning:[['hit_lunar',.44,1.1]],meteor:[],special:[]
  }[c.type]
  const extra={
    detonate:[['blast',1]],supernova:[['nova',1.05],['blast',.7,1.1]],orchard:[['orchard',.75]],
    pillar:[['pillar',.95]],thunder:[['thunder',1]],cloud:[['thunder',.6,1.08],['bolt',.7]],
    urchin:[['urchin',.8]],tempest:[['kiln',.85]],rain:[['shard',.36]]
  }[c.variant]??[]

  for(const b of beats){
    if(isAngelic(c))angel(b)
    else{
      move(b)
      if(isPhoenix(c))phoenix(b)
      else gather(b)
      if(explosive(c.variant))for(const e of events)if(e.beat===b.i&&!e.secondary&&e.defense!=='evade')
        cue('gather',e.contact,enemies[e.target].home,.3,1,{swell:true})
      if(c.variant==='cloud')cue('storm',b.release+.2,enemies[b.main].home,.45,1,{swell:true})
      if(enemies.some(o=>o.defense==='ward')&&!b.i)cue('ward_up',Math.max(0,b.release-.5),enemies[b.main].home,.42)
    }
  }
  // Out of the sky one body falls on all of them.
  function sky(e,b){
    const place=e.center??enemies[e.target].home
    const [fall,hit]=isPhoenix(c)?['phoenix_dive','phoenix_hit']:['meteor_fall','meteor_hit']
    cue(fall,e.contact,place,.62*loud,isPhoenix(c)?1:deep,{swell:true})
    cue(hit,e.contact,place,1.15*loud,deep,{lead:.7})
    cue('blast',e.contact,place,1,1.08,{lead:.01})
    cue('crater',e.contact+.1,place,.6,.86,{lead:.01})
    if(c.variant==='cataclysm')cue('nova',e.contact,place,.8,.9,{lead:.01})
  }
  function angel(b){
    const a=b.angel,place=b.from,up=b.stance
    move(b)
    cue('angel_wings',b.ready+.08,place,.7)
    for(let t=a.lift;t<a.launch-.5;t+=.94)cue('wingbeat',t,up,.55,.95,{send:1.6})
    cue('charge_light',a.launch,up,.32,1,{swell:true})
    if(el!=='light')cue('charge_'+el,a.launch,up,.26,1,{swell:true})
    cue('angel_dive',a.contact,up,.55,1,{swell:true})
    cue('swing',a.contact-.22,up,.4,.8)
    cue('angel_hit',a.contact,up,1.15*loud,deep,{lead:.7})
    cue('blast',a.contact,up,.9,1.1,{lead:.01})
    cue('crater',a.contact+.08,up,.55,.9,{lead:.01})
  }
  // The bird keeps its own clock, from the first embers to the dive.
  function phoenix(b){
    const pace=(BIRD.leaves)/(b.release-b.ready),at=T=>b.ready+T/pace
    const place=[b.stance[0]*.5]
    cue('charge_fire',at(BIRD.opens),place,.32,.9,{swell:true})
    cue('phoenix_birth',at(BIRD.opens),place,.9)
    for(const [T,,power] of strokes)cue('wingbeat',at(T),place,.5+.2*power,.86,{send:1.8})
    cue('phoenix_cry',at(BIRD.cries),place,.62,.9,{send:2.4})
  }

  for(const e of events){
    const b=beats[e.beat]
    if(!e.secondary)release[c.type](e,b)
    if(e.strike!==undefined&&!e.index)sky(e,b)
    // The body of the bird or the stone is already heard. Only the answer is left.
    arrive(e,e.contact,e.secondary?[['hit_'+el,.5]]:strikes)
    if(!e.secondary&&e.defense!=='evade')for(const [id,gain,pitch=1] of extra)cue(id,e.contact,enemies[e.target].home,gain*(e.defense==='hit'?1:.72),pitch*deep,explosive(c.variant)||c.variant==='thunder'?{lead:.6}:null)
  }
  return castTakes(clear(thin(list.filter(q=>q.at<duration),gap)),takes,c.seed)
}
