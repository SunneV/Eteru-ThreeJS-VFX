import {clipPeak} from './clips.js'
import {planPaths} from '../core/ballistics.js'

const swingByMode={
  swordsman:'sword_horizontal_slash',overhead:'sword_overhead_cleave',
  rising:'sword_rising_cut',thrust:'sword_thrust'
}

function bladeAction(profile,mode){
  if(mode==='sumi')return {weapon:'katana',clip:'sword_horizontal_slash'}
  return {
    weapon:profile.action==='melee'?profile.weapon||'sword':'sword',
    clip:swingByMode[mode]||profile.clip||'sword_horizontal_slash'
  }
}

// Continuous, non-overlapping windows leave every authored contact on the
// clip's peak, even for rapid combinations or attacks near either boundary.
function windows(clip,times,duration){
  const peak=clipPeak(clip)
  return times.map((hit,i)=>{
    const a=i?(times[i-1]+hit)/2:0
    const b=i<times.length-1?(times[i+1]+hit)/2:1
    const span=Math.min(1.64/duration,(hit-a)/peak,(b-hit)/(1-peak))
    const start=hit-peak*span
    return {clip,at:[Math.max(0,start),Math.min(1,start+span)],reverse:i%2===1}
  })
}

const combos={
  rush:['horizontal_slash','rising_cut','overhead_cleave'],
  launch:['thrust','rising_cut','horizontal_slash','overhead_cleave'],
  duel:['horizontal_slash','horizontal_slash','horizontal_slash']
}
export const isCombo=mode=>Object.hasOwn(combos,mode)

function comboPlan(mode,scale){
  const clips=combos[mode],aerial=mode==='launch'
  const beats=aerial?[0,.26,.45,.69,1]:mode==='rush'?[0,.4,.64,1]:[0,.34,.64,1]
  const points=aerial?[[-4,0,0],[-1,0,0],[-.65,.18,0],[-.55,1.08,0],[-.24,0,0]]:
    mode==='rush'?[[-4.8,0,.22],[-1,0,-.08],[-.67,0,.08],[-.29,0,0]]:
    [[-1.6,0,0],[-1,0,0],[-.81,0,0],[-.54,0,0]]
  const events=[]
  const motions=clips.map((name,i)=>{
    const clip='sword_'+name,a=beats[i],b=beats[i+1]
    // Arrive just before contact, so the blade, torso and camera settle together.
    const peak=clipPeak(clip),end=points[i+1],start=points[i]
    const path=[start,end,end,end].map(p=>p.map(v=>v*scale))
    if(aerial&&i===3)path[1]=[-.4*scale,.24*scale,0]
    const baseMotion={clip,at:[a,b],path,reverse:name==='horizontal_slash'&&i>0}
    const motion:typeof baseMotion & {zigzag?:boolean}=baseMotion
    if(mode==='duel')motion.zigzag=i
    events.push(a+peak*(b-a))
    return motion
  })
  return {events,motions}
}

export function weaponAction(s,mode,profile,contacts){
  const duration=s.duration||2
  const auto=mode==='auto'||mode==='combat'
  const scale=s.scale||1
  const yaw=Math.PI/2
  const make=(weapon,motions,bindMode,socket,x,events)=>{const value={
    rig:{style:'mannequin',type:'mannequin',weapon,cloak:false,motions},
    position:[x*scale,0,0],rotation:[0,yaw,0],scale,bindMode,socket,events
  };return value as typeof value & import('./bind.js').PreviewBinding & {ink?:boolean}}
  if((auto||mode==='bow'||mode==='mage')&&profile.delivery==='volley'){
    const bow=mode==='bow'||auto&&profile.action==='archery'
    const paths=planPaths(s)
    const times=paths.map(p=>p.launch/duration)
    const clip=bow?'bow_draw_release':'staff_thrust_fire'
    const unique=[...new Set(times)].sort((a,b)=>a-b)
    const motions=windows(clip,unique,duration)
    if(!bow)for(const motion of motions)motion.aimAt=[3*scale,1.35*scale,0]
    return make(bow?'bow':'crystal_staff',motions,'volley_release',bow?'weapon_tip':'staff_orb',bow?-3.62:-4.1,times)
  }
  if(auto&&profile.action==='throw'){
    const tool=profile.weapon??'none'
    const motions=windows('staff_thrust_fire',[.18],duration)
    motions[0].aimAt=[3*scale,1.35*scale,0]
    return make(tool,motions,'projectile_release',tool==='none'?'hand_R':'weapon_tip',-3.54,[.18])
  }
  if(auto&&profile.action==='archery'&&profile.delivery==='world'){
    return make('bow',windows('bow_draw_release',[.42],duration),'world','weapon_tip',-2,[.42])
  }
  if(mode==='bow'||(auto||mode==='mage')&&profile.delivery==='projectile'){
    const bow=mode==='bow'||auto&&profile.action==='archery'
    const clip=bow?'bow_draw_release':'staff_thrust_fire'
    const motions=windows(clip,[.18],duration)
    if(!bow)motions[0].aimAt=[3*scale,1.35*scale,0]
    return make(bow?'bow':'crystal_staff',motions,'projectile_release',bow?'weapon_tip':'staff_orb',bow?-3.64:-4.2,[.18])
  }
  if(isCombo(mode)){
    const {events,motions}=comboPlan(mode,scale)
    const result=make(profile.weapon||'sword',motions,'blade_sweep','weapon_mid',motions[0].path[0][0]/scale,events)
    return {...result,target:true,combo:mode}
  }
  if(!(swingByMode[mode]||mode==='sumi'||auto&&profile.action==='melee'))return null
  const {weapon,clip}=bladeAction(profile,mode)
  const hits=contacts.filter(c=>Number.isFinite(c.at)&&c.at>0&&c.at<1)
  const cuts=hits.filter(c=>c.type==='cut')
  let times=(cuts.length?cuts:hits).map(c=>c.at).sort((a,b)=>a-b)
  times=times.filter((t,i)=>!i||t-times[i-1]>.005).slice(0,12)
  if(!times.length)times=[.34]
  if(mode==='sumi')times=[1/3]
  const motions=windows(clip,times,duration)
  const binding=make(weapon,motions,'blade_sweep','weapon_mid',-.99,times)
  binding.target=mode!=='actor'
  binding.ink=mode==='sumi'
  return binding
}
