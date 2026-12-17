// Event clock is in local emitter time. Cadence, world rate and playback
// direction are handled by the director, not by the individual emitters.
export function arcaneEvents(s){
  if(!s||s.main===false||s.shieldMode==='still'||s.loop)return []
  const {kind,id,seed=id}=s
  const is=(...ids)=>ids.includes(id)
  const event=(at,type,power,span,x=0,y=0)=>({at,type,power,span,x,y})
  const classic=s.style==='stylized'||(s.style==='toon'||s.style==='cartoon')
  if(kind==='celestia'||kind==='grimoire'||kind==='umbra'){
    if(!Array.isArray(s.score))return []
    // Restorative, ceremonial and transport casts can use lightning, cuts
    // and cracks to trace their shapes without actually delivering a blow.
    if(is(3103,3105,3142,3147,3164,3166,3168,3169,3200,3403,3404,3408,3411,3414,
      3418,3419,3420,3421,3425,3427,3429,3430,3432,3433,3440,3444,3448,3449,3450,
      3454,3459,3466,3474,3475,3477,3480,3483,3486,3490,4104,4107,4110,4119,4120,
      4122,4127,4158,4159,4161,4168,4176,4178,4186,4190))return []
    // Invert ageAt() in celestia. Falling contacts arrive near the end of
    // the 0..0.51 approach, cuts crest when the head clears the midpoint.
    const starts=[0,.088,.29,.505],lengths=[.61,.74,.62,.495]
    const hits={
      comet:[.47,'impact',.89,.36,.48,-.88],smite:[.485,'impact',.86,.34,0,-1],
      storm:[.47,'impact',.65,.26,.04,-1],fault:[.24,'quake',.53,.39,.2,-.91],
      cross:[.155,'cut',.4,.16,.78,.62],duel:[.17,'cut',.46,.17,-.76,.62],
      claw:[.17,'cut',.47,.19,.81,-.55],bite:[.485,'impact',.58,.22,0,-1],
      weight:[.49,'quake',.74,.35,0,-1],fissure:[.225,'quake',.57,.31,.2,-.89],
      spark:[.23,'blast',.4,.2,.11,.73],dart:[.32,'impact',.32,.16,.71,-.43],
      ray:[.24,'blast',.48,.21,.97,-.24],sickle:[.22,'cut',.35,.17,-.87,.42],
      rip:[.225,'cut',.36,.18,.26,.96],arrow:[.48,'impact',.32,.22,.35,-.84]
    }
    const mass=s.scaleTag==='wielki'?1.16:.91
    const candidates=[]
    s.score.forEach((key,i)=>{
      if(!hits[key]||i>=4)return
      const [f,type,power,span,x,y]=hits[key]
      candidates.push(event(starts[i]+lengths[i]*f,type,mass*power,span,x,y))
    })
    // A ground fracture and the missile which causes it share one reaction.
    const kept=[]
    for(const e of candidates.sort((a,b)=>b.power-a.power)){
      if(kept.every(p=>Math.abs(p.at-e.at)*(s.duration||3)>.32))kept.push(e)
      if(kept.length===3)break
    }
    return kept.sort((a,b)=>a.at-b.at)
  }
  if(kind==='bolt'){
    if(is(329,533))return []
    const horizontal=is(502,503,517),strong=is(526,700,958)
    const duration=s.duration||1
    const hz=classic?7:3.85*(s.style==='natural'?.81:1)
    // Each discharge rebuilds on an integer leader frame. For the classic
    // renderer the brightest impact is selected with its own seeded hash.
    const shift=classic?0:seed*.013,flashes=[]
    for(let i=Math.ceil(shift);i<shift+duration*hz;i++){
      const at=(i-shift)/(duration*hz)
      if(at<.038||at>.85)continue
      const h=Math.sin(68.138*(i+8)+seed*.671)*31337.375
      const relative=classic?.61+.39*(h-Math.floor(h)):.82+.18*Math.cos(5.7*at*duration*(s.style==='natural'?.81:1))
      flashes.push(event(at,'impact',relative*(strong?.96:horizontal?.43:.69),strong?.31:.21,horizontal?1:.05,horizontal?.04:-1))
    }
    const selected=[]
    for(const e of flashes.sort((a,b)=>b.power-a.power)){
      if(selected.every(q=>Math.abs(q.at-e.at)*duration>.4))selected.push(e)
      if(selected.length===(id===958?3:duration>1?2:1))break
    }
    return selected.sort((a,b)=>a.at-b.at)
  }
  // These finite casts have a separate, timed contact layer. Continuous
  // beams, portals, orbiting globes and other static fields have no impact.
  if(kind==='laser'&&is(608,729))return [event(.31,id===608?'splash':'impact',.48,.26,.96,.16)]
  if(kind==='orb'&&is(515,543))return [event(.48,'blast',.62,.31,.17,.89)]
  if(kind==='portal'&&id===685)return [event(.32,'cut',.43,.22,.41,.88)]
  if(kind==='beam'&&id===409)return [event(.25,'blast',.64,.33,0,1)]
  if(kind==='slash'){
    if(id===899)return []
    // wrap(t, period, .271 - stagger) sweeps the centre at t/period
    // ≈ .096. The secondary cross or sustained flurry follows it.
    const heavy=is(252,258,263,278,951,964)
    const first=event(.096,'cut',heavy?.66:.39,heavy?.24:.17,id===253?0:.89,id===253?-1:.43)
    if(is(256,267))return [first,event(.26,'cut',.43,.17,.82,-.56)]
    if(id===964)return [first,event(.424,'cut',.48,.18,-.9,.26),event(.752,'cut',.59,.23,.62,-.69)]
    return [first]
  }
  if(kind==='meteor'){
    // phase = fract(t/period + .47 + offset). The secondary blast is
    // emitted at phase .88. Staggered formations retain their own offsets.
    if(id===443)return [event(.326,'impact',.81,.38,.06,-1)]
    if(is(652,953))return [.174,.41,.792].map((at,i)=>event(at,'impact',id===953?.63:.43,.24,[.32,0,-.32][i],-1))
    return [event(.41,'impact',is(411,463,549,717,959)?1.09:.78,.41,.21,-.98)]
  }
  if(kind==='projectile'){
    // Bouncing trajectories have minima at 1/3 and 2/3 of the flight.
    if(is(378,392,484,686))return [event(2/3-.47,'impact',.41,.2,.53,-.85),event(1+1/3-.47,'impact',.27,.15,-.38,-.88)]
    if(is(361,380,401,403,511,530,554,582,601,774))return [event(.42,id===601?'splash':is(361,380,401,774)?'blast':'impact',is(380,554)?.72:.46,.28,.92,-.39)]
    return []
  }
  // The nova clock begins at +.2. The outgoing pulse resets at .80 and
  // the reversed wave converges just before this wrap.
  if(kind==='nova'&&!is(386,667,677,705))return [event(.80,'blast',is(663,952,980,1000)?1.21:.63,.37,.11,.89)]
  if(kind==='implosion'&&is(333,349,437,580,675,978))return [event(.787,'impact',.75,.31,.03,-.83)]
  // The visible fissure opens after fract(tm/3.66 + .25) wraps at .75.
  if(kind==='quake')return [event(.803,'quake',is(38,41,259,556,587)?1.03:.78,.52,.09,-.98)]
  if(kind==='crack'&&!is(196,246,756))return [event(.803,'quake',is(100,658,960)?.71:.38,.31,.38,-.72)]
  return []
}
