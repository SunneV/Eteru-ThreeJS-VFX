// A hit is written once in a scene, as a moment and a place. Its picture, the
// light on the walls, the wave in the mist, the kick of the camera, the short
// hold of time and the mark on the floor all follow from that one entry. Every
// answer is a function of the time since the hit, so any seek gives the same
// frame.
const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>{const u=unit(x);return u*u*(3-2*u)}

export const IMPACT_KINDS=['fire','frost','volt','light','wind','stone']
export const impactPalettes={
  fire:['#3a0a02','#ff7a1c','#fff0c4'],frost:['#0b2a52','#5cd4ff','#f4fdff'],volt:['#1a0a52','#7a7cff','#f6f0ff'],
  light:['#3a2206','#ffbe48','#fffbe6'],wind:['#05302a','#3df0b4','#eafff6'],stone:['#1a1c24','#8b93a6','#fff1d8']
}
// What a matter leaves in the ground: how hot it stays and whether it digs.
const traits={fire:{heat:1},volt:{heat:.55},wind:{digs:false}}
const defaults={heat:0,digs:true,power:1,radius:5,kind:'light',normal:[0,1,0],mark:0,hold:0,mist:1,kick:1,span:2.6}

export function impactPlan(doc,duration){
  return (doc.impacts??[]).filter(h=>!h.mute).map((h,i)=>{
    const hit={...defaults,...traits[h.kind],...h,as:h.as??'impact_'+i,t:h.at*duration}
    hit.palette=h.palette??impactPalettes[hit.kind]
    return hit
  }).sort((a,b)=>a.t-b.t)
}

// A hit on a moving body stays where it happened.
export function hitPlace(schedule,resolveAnchorPoint){
  const places=new Map()
  return h=>{
    if(typeof h.point!=='string')return h.point
    if(!places.has(h))places.set(h,resolveAnchorPoint(h.point,schedule.displayToSim(h.t))?.slice()??null)
    return places.get(h)
  }
}

// The house answers to the same hits as the mist, the light and the lens.
export function tellStage(schedule,stage,resolveAnchorPoint){
  if(!stage?.setHits)return
  const placeOf=hitPlace(schedule,resolveAnchorPoint)
  stage.setHits((schedule.impacts??[]).flatMap(h=>{
    const at=placeOf(h)
    return at&&h.stage!==0?[{t:schedule.displayToSim(h.t),at,radius:h.radius,power:h.power*(h.stage??1),normal:h.normal,kind:h.kind,heat:h.heat,digs:h.digs}]:[]
  }))
}

// How much of the hold is lost by a share of it. Bodies brake within a tenth
// and set off over the last third, so a fast flight does not start with a jerk.
const brake=x=>1.25*(x<.1?x*x*5:x<.7?x-.05:x-.05-(x-.7)**2/.6)
// Bodies stop for `hold` seconds of the hit and win the lost time back over
// the next three holds. The clock never runs backwards and nothing after the
// hold moves away from its key.
export function holdClock(hits){
  const holds=hits.filter(h=>h.hold>0)
  if(!holds.length)return null
  return t=>{
    let lag=0
    for(const {t:at,hold} of holds){
      const s=t-at
      if(s<=0||s>=4*hold)continue
      lag=Math.max(lag,hold*.72*(s<hold?brake(s/hold):1-ease((s-hold)/(3*hold))))
    }
    return t-lag
  }
}

// The drawn part of the plan: ordinary actors, so windows, detail levels and
// disposal need no second path.
export function impactActors(hits,duration){
  const window=(t,span)=>[unit(t/duration),unit((t+span)/duration)]
  const actor=(h,name,span,render,palette=h.palette)=>({
    as:h.as+name,at:window(h.t,span),impact:h,
    ...(typeof h.point==='string'?{anchor:h.point}:{position:h.point}),
    effect:{level:'effect',palette,duration:span,loop:false,seed:h.seed??Math.round(h.t*1000)+7,render}
  })
  return hits.flatMap(h=>[
    ...(h.art===false?[]:[actor(h,'_burst',h.span,{kind:'blk-impact-burst',params:{matter:h.kind,radius:h.radius,power:h.power,ground:h.ground??-1,
      normalX:h.normal[0],normalY:h.normal[1],normalZ:h.normal[2]}})]),
    ...(h.mark>0?[actor(h,'_mark',Math.max(1,duration-h.t),{kind:'blk-impact-mark',params:{matter:h.kind,radius:h.radius*.8,depth:h.mark}})]:[])
  ])
}

const wave=(s,f,p)=>Math.sin(6.2832*f*s+p)
// What the hits do to the lens at a moment: a throw away from the hit, a tremor
// that dies out and a breath of the field of view. Lengths are shares of the
// height of the picture at the subject, so a close-up is not torn apart and a
// wide shot still feels it.
export function cameraKick(hits,t,{eye,aim,fov},placeOf){
  let x=0,y=0,z=0,roll=0,wide=0
  for(let i=0;i<hits.length;i++){
    const h=hits[i],s=t-h.t
    if(s<0||s>1.8||!h.kick)continue
    const p=placeOf(h)
    if(!p)continue
    const far=Math.hypot(eye[0]-p[0],eye[1]-p[1],eye[2]-p[2])
    const force=h.power*h.kick/(1+(far/(h.radius*3.4))**2)
    const blow=(1-Math.exp(-70*s))*Math.exp(-8.5*s),rest=(1-Math.exp(-50*s))*Math.exp(-3.9*s),turn=i*1.7
    z+=force*(.17*blow-.045*Math.exp(-4*s)*Math.sin(9*s))
    x+=force*rest*(.034*wave(s,9.1,turn)+.018*wave(s,17.3,turn*2))
    y+=force*(.05*blow+rest*(.037*wave(s,10.7,turn+1.2)+.017*wave(s,19.1,turn)))
    roll+=force*rest*1.35*wave(s,6.3,turn)
    wide+=force*(4.6*blow-1.8*rest*Math.sin(8*s))
  }
  if(!x&&!y&&!z&&!roll&&!wide)return null
  const half=Math.hypot(eye[0]-aim[0],eye[1]-aim[1],eye[2]-aim[2])*Math.tan(fov*Math.PI/360)
  return {x:x*half,y:y*half,z:z*half,yaw:x*.35,pitch:y*.35,roll,fov:wide}
}

// Light and lens at the hit. The flash is short, what glows afterwards is weak.
export function impactAnswer(hits,t,placeOf,emit,post){
  for(const h of hits){
    const s=t-h.t
    if(s<0||s>3)continue
    const p=placeOf(h)
    if(!p)continue
    const flash=Math.exp(-10*s),glow=.2*Math.exp(-1.7*s)*(1-s/3)
    emit({color:h.palette[1],position:[p[0]+h.normal[0]*.6,p[1]+h.normal[1]*.6,p[2]+h.normal[2]*.6],
      intensity:h.power*h.radius*3.1*(flash+glow),distance:h.radius*6})
    if(s<.6&&h.kick){
      const force=h.power*h.kick
      post.impact=Math.max(post.impact,.62*force*Math.exp(-11*s))
      post.bloomSpike=Math.max(post.bloomSpike,.2*force*Math.exp(-9*s))
      const blur=Math.min(1,.8*force)*Math.exp(-15*s)
      if(blur>(post.blur??0)){post.blur=blur;post.contact=p}
    }
  }
}
