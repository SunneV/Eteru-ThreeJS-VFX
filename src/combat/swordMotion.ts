import {Vector3} from 'three'
import {clipPeak} from '../actors/clips.js'
import {getWeaponSocketOffsets} from '../actors/weapons.js'
import {angular,sat,smooth} from './math.js'

interface StrokeChannels {
  p?:number[]
  twist?:number
  pitch?:number
  roll?:number
  wind?:number
  draw?:number
  body?:number
  send?:number
  hand?:number
  follow?:number
  reset?:number
  brace?:number
}


// The angles describe the blade in the cutting plane. Mirroring a cut
// moves it to the other shoulder, never to the other end of the blade.
const profiles={
  sword_horizontal_slash:{wind:2.23,pass:1.88,slope:.26,lead:.158,tail:.146,draw:.34,pitch:-.17,turn:.89},
  sword_rising_cut:{wind:1.67,pass:1.98,slope:1.27,lead:.164,tail:.174,draw:.29,pitch:.42,turn:.45},
  sword_overhead_cleave:{wind:2.47,pass:.88,slope:-1.35,lead:.184,tail:.139,draw:.32,pitch:-.41,turn:.27},
  sword_thrust:{wind:.49,pass:.13,slope:.16,lead:.126,tail:.121,draw:.89,pitch:.16,turn:.61}
}
const blade=getWeaponSocketOffsets('katana')
export const edgeFraction=.85
const edgeHeight=blade.base[1]+(blade.tip[1]-blade.base[1])*edgeFraction
export const cutSteps=48

// Keep the plan's contact and end unchanged. A hold spends part of the
// recovery. Landing on a sample of the baked path prevents the trail
// interpolating through the stop on a fast cut.
function planStroke(b,e){
  const profile=profiles[b.clip],span=e.contact-b.ready
  const miss=e.defense==='evade',block=e.defense!=='hit'&&!miss
  const broken=e.barrier?.breaks||e.groupWard?.breaks
  const weight=.69+.31*b.power
  const stop=miss?0:(block&&!broken?.052:.036)*weight
  const lead=Math.min(span*.64,profile.lead*weight*(1+.07*e.curve))
  const tail=Math.min((b.end-e.contact-stop)*.61,profile.tail*weight)
  const dt=(lead+stop+tail)/cutSteps
  const index=Math.round(lead/dt)
  b.cutStart=e.contact-index*dt
  b.cutEnd=b.cutStart+cutSteps*dt
  b.stroke={profile,stop,index,miss,braced:block&&!broken,weight}
}

function wrist(s,b){
  const {stroke:{profile,braced,miss}}=b
  const {draw,send,hand,follow,reset,brace}=s
  const thrust=b.clip==='sword_thrust',rise=b.clip==='sword_rising_cut'
  const chop=b.clip==='sword_overhead_cleave',side=b.reverse?-1:1
  const wind=profile.wind*(1+.06*b.bend)
  const arc=braced?-wind*.23:profile.pass*(miss?1.19:1)
  const point=thrust?smooth(send*1.58):send
  const grip=thrust?smooth(hand*1.25):hand
  const turn=-.67*(1-draw)-wind*draw*(1-point)+arc*follow
  const snap=(thrust?.05:.19)*Math.sin(Math.PI*hand)*(1-send)
  const angle=turn-snap
  // The hand starts forward first. The wrist unwinds only after the
  // centre of mass has moved. The off hand counters the turning shoulder.
  const phi=-.77*(1-draw)-wind*.69*draw*(1-grip)+arc*.69*follow
  const slope=profile.slope+(rise?-.77*(1-send)-.29*follow:chop?.72*follow:0)
  const reach=thrust?.45+.61*hand-.36*brace:chop?.83+.21*hand-.13*brace:.61+.13*hand-.22*brace
  const {axis,palm,free}=s
  axis.set(side*Math.sin(angle)*Math.cos(slope),Math.sin(angle)*Math.sin(slope),Math.cos(angle))
  const up=chop?.69*draw*(1-hand):rise?-.21*draw*(1-hand):0
  palm.set(side*reach*Math.sin(phi)*Math.cos(slope),1.08+up+.37*Math.sin(phi)*Math.sin(slope),reach*Math.cos(phi))
  if(chop)palm.x-=side*.51*draw*(1-smooth((hand-.69)/.31))
  if(rise)palm.x-=side*.11*draw*(1-grip)
  if(thrust){
    palm.x-=side*.45*draw*(1-smooth((hand-.55)/.38))
    palm.z-=.64*draw*(1-hand)
    palm.y-=.052*draw*(1-grip)
    palm.z+=.13*draw*Math.sin(Math.PI*hand)
  }
  palm.x+=side*(thrust?.037:.125)*hand*(1-follow)
  palm.y+=(b.target[1]-edgeHeight-1.08)*grip
  // Finish on the side where the next beat starts. The free hand arcs
  // around the back of the torso while the blade recovers in front.
  const home=1-draw+reset,across=side*(reset>0?1:-1)
  axis.lerp(s.restBlade.set(.57*across,.19,.8),home).normalize()
  palm.lerp(s.restHand.set(.43*across,1.08,.42),home)
  const back=1+1.24*hand+1.2*follow+(2*Math.PI-4.44)*reset
  const span=.55+.19*brace
  free.set(side*span*Math.sin(back),1.21-.26*hand*(1-reset),span*Math.cos(back))
  if(chop){
    const support=draw*(1-reset)
    free.set(-across*.55*Math.sin(1),1.21,.55*Math.cos(1)).lerp(palm,support)
    free.x+=side*(.26-.52*hand)*support
    free.y-=.28*support
    free.z+=.43*Math.sin(Math.PI*support)+.06*support
  }
  // The lower edge may skim the floor, but the rigid weapon never bends.
  palm.y=Math.max(palm.y,.12-s.p[1]-blade.tip[2]*Math.min(0,axis.y))
}

function weightShift(s,b,heading,config){
  const {profile,braced,miss,weight}=b.stroke
  const {draw,body,follow,reset,brace,p}=s
  const rise=b.clip==='sword_rising_cut',chop=b.clip==='sword_overhead_cleave',thrust=b.clip==='sword_thrust'
  const gather=draw*(1-body),pass=follow*(1-reset)
  const side=b.reverse?-1:1
  const over=braced?-.26:miss?.39:thrust?.22:.13
  const forward=(-profile.draw*gather+over*pass-.13*brace)*weight
  const twist=side*(profile.turn*(-gather+.41*body+.48*pass)-.23*brace)*(1-reset)
  const sway=-side*.13*gather+side*.093*pass
  const x=Math.sin(heading),z=Math.cos(heading)
  p[0]+=x*forward+z*sway
  p[2]+=z*forward-x*sway
  p[1]+=(chop?.13:rise?-.17:-.095)*gather+(rise?.21:chop?-.145:-.062)*pass
  if(config.variant==='plunge'){
    const lift=smooth(s.wind/.61)*(1-smooth((s.wind-.64)/.36))
    p[1]+=lift*1.94*b.power
    p[0]-=x*.83*lift
    p[2]-=z*.83*lift
  }
  s.pitch=profile.pitch*gather+((chop?.51:rise?-.27:thrust?.52:.25)*body+.17*follow-.34*brace)*(1-reset)
  s.roll=side*(.17*gather-.15*pass)
  s.twist=twist
}

// One scratch pose belongs to one cast. Both the trail bake and a seek
// place the same visual hands on the same socket transforms.
export function swordplay(plan,moves){
  const config=plan.config
  const baseS={palm:new Vector3(),free:new Vector3(),axis:new Vector3(),restBlade:new Vector3(),restHand:new Vector3()}
  const s:typeof baseS & StrokeChannels=baseS
  for(const b of plan.beats)planStroke(b,moves[b.i][0])
  function adjust(pose){
    pose.stroke=s
    const {spine,chest,neck,head}=pose.bones
    pose.rootPosition=s.p
    pose.rootRotation[1]=pose.heading+s.twist
    pose.velocity.fill(0)
    spine[0]=s.pitch*.54
    chest[0]=s.pitch*.83
    chest[2]=s.roll
    neck[0]=-s.pitch*.51
    head[0]=-s.pitch*.39
    head[1]=-s.twist*.81
  }
  return (hero,b,t,approach)=>{
    const {p,u,visibility}=approach,{stop,braced}=b.stroke
    const at=moves[b.i][0].contact,age=t-at,after=Math.max(0,age-stop)
    const wind=sat((t-b.ready)/(at-b.ready))
    const z=sat((t-b.cutStart)/(at-b.cutStart))
    const end=b.cutEnd-at-stop,q=sat(after/end)
    const reset=smooth((after-end)/(b.end-b.cutEnd))
    const draw=smooth((t-b.ready)/(b.cutStart-b.ready))
    const body=smooth((t-b.cutStart+.045)/(at-b.cutStart+.045))
    s.p=p
    s.wind=wind
    s.draw=draw
    s.body=body
    s.send=z*z
    s.hand=z*z*(2-z)
    s.follow=braced?smooth(q):q*(2-q)
    s.reset=reset
    s.brace=braced?Math.sin(Math.PI*q):0
    const heading=angular(b.i?plan.beats[b.i-1].yaw:b.yaw,b.yaw,smooth(u))
    weightShift(s,b,heading,config)
    wrist(s,b)
    const peak=clipPeak(b.clip),finish=.59*s.follow+.41*reset
    const phase=peak*(.51*draw+.49*body)+(1-peak)*finish
    hero.pose(b.clip,phase,p,heading,{adjust,deferWorld:true})
    hero.rig.group.visible=visibility>0
    hero.rig.group.updateMatrixWorld(true)
    return {p,u,visibility,phase,wind,finish}
  }
}
