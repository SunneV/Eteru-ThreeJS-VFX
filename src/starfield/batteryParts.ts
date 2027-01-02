import {barrelProfile} from './discharge.js'

const dark='#121b24',iron='#394655',steel='#627687',brass='#a67b49',ceramic='#8ba3ae'
const both=[1,-1]
const shoulders={S:.79,M:1,L:1.16,XL:1.33}

// Only the cross section changes with caliber. The shoulder stays on its
// hardpoint and the tip stays on the firing solution, including at recoil.
export function section(gun){
  const k=shoulders[gun.gauge]??1
  return gun.emitter?Math.sqrt(k):k
}

function block(d,color,x,y,z,l,h,w){
  const a=x-l/2,b=x+l/2,c=z-w/2,e=z+w/2,k=y-h/2
  d.plate(color,[0,h,0],[a,k,c],[b,k,c],[b,k,e],[a,k,e])
}

// A low octagonal race fits both upright and shoulder-mounted stations.
// The moving head overhangs its race on the two capital calibers.
export function saddle(d,gun){
  if(gun.emitter)return
  block(d,dark,0,-.165,0,.49,.198,.45)
  d.plate(iron,[0,.124,0],[-.34,-.177,-.16],[-.17,-.177,-.294],[.21,-.177,-.269],
    [.31,-.177,-.172],[.31,-.177,.172],[.21,-.177,.269],[-.17,-.177,.294],[-.34,-.177,.16])
  block(d,brass,0,-.044,0,.35,.035,.418)
}

export function hood(d,gun){
  const {gauge,grade,style}=gun
  if(gun.emitter){
    const skin=style==='living'?'#644537':style==='prism'?'#254758':iron
    d.loft(skin,[-.49,0,0,.26,.24],[-.16,0,0,.38,.35],[.36,0,0,.207,.22])
    return
  }
  const rack=gun.weapon==='torpedo',width=rack?.32:.242
  const heavy=gauge==='L'||gauge==='XL',axial=gauge==='XL'
  const back=axial?-.452:heavy?-.383:-.32
  d.loft(dark,[back,-.02,0,.099,.156],[-.17,.021,0,.161,width-.024],[.34,-.03,0,.098,.142])
  d.loft(iron,[back+.03,.128,0,.071,width-.048],[-.082,.175,0,.108,width+.009],[.241,.143,0,.051,.157])
  // A low sight visor on scouts, a recessed channel on capital turrets.
  if(!heavy)d.plate(grade?brass:steel,[0,0,.154],[-.203,.239,-.077],[-.01,.239,-.077],[-.068,.3,-.077],[-.174,.3,-.077])
  else block(d,grade?brass:dark,-.144,.272,0,.32,.045,.099)
  for(const s of both){
    const z=s*(width-.047)
    if(heavy){
      // Shingled cheeks carry the cooling fins behind the trunnion.
      const offset=s*(axial?.103:.077)
      d.plate(steel,[0,0,offset],[back,-.027,z],[.19,-.049,z],[.317,.117,z],[.084,.228,z],[back+.062,.155,z])
      d.plate(axial?ceramic:iron,[0,0,-s*.13],[back+.071,.13,z],[.193,.161,z],[.016,.303,z],[back+.104,axial?.36:.29,z])
      if(axial)block(d,grade?brass:steel,-.255,.092,s*(width+.063),.187,.083,.061)
    }else{
      d.plate(s<0?iron:steel,[0,0,s*.043],[-.145,-.038,z],[.18,-.038,z],[.131,.105,z],[-.09,.129,z])
    }
  }
}

function focusingRails(d,wide){
  for(const s of both){
    const v=s*(wide?.205:.157)
    const base=[.543,-.04,v-s*.066],ridge=[.557,-.04,v+s*.058]
    d.plate(steel,[0,.083,0],[.21,-.04,.046*s],[.213,-.04,.128*s],ridge,base)
    d.plate(steel,[0,.083,0],base,ridge,[.687,-.04,v+s*.056],[.948,-.04,.116*s],[.949,-.04,.071*s])
    if(wide)d.plate(brass,[0,0,.033*s],[.314,.018,v],[.731,.031,v],[.64,.12,v],[.461,.133,v])
  }
}

function accelerator(d,wide){
  for(const s of both){
    const y=s*.063
    d.plate(steel,[0,s*(wide?.086:.052),0],[.243,y,-.101],[.728,y,-.093],[.98,y,-.048],
      [.98,y,.048],[.728,y,.093],[.243,y,.101])
    if(wide)block(d,dark,.687,0,s*.098,.494,.119,.052)
  }
  block(d,brass,.459,0,0,.092,.321,.213)
  if(wide)block(d,steel,.77,0,0,.056,.326,.277)
}

export function barrel(d,gun){
  const {weapon,emitter,gauge,grade}=gun
  const {bore}=barrelProfile[weapon]
  const wide=gauge==='L'||gauge==='XL'
  if(emitter){
    // Leave the grown or crystalline weapons free of machined housings.
    const lip=(wide?.091:.057)+bore
    const color=gun.style==='living'?'#8f6641':grade?brass:iron
    d.loft(color,[.22,0,0,.26,.273],[wide?.79:.62,0,0,lip+.048,lip+.069],[.956,0,0,lip,lip])
    return
  }
  d.loft(iron,[.113,0,0,.131,.118],[.436,0,0,bore+.046,bore+.046],[.965,0,0,bore+.017,bore+.018])
  if(weapon==='beam')focusingRails(d,wide)
  else if(weapon==='rail')accelerator(d,wide)
  else if(weapon==='pulse'){
    for(const s of both){
      const z=s*.083
      d.plate(steel,[0,0,s*(wide?.106:.072)],[.15,-.073,z],[.83,-.031,z],[.83,.043,z],[.432,.093,z],[.19,.102,z])
      if(wide)block(d,brass,.527,0,s*.161,.066,.214,.088)
    }
    block(d,dark,.73,0,0,.095,.207,.395)
  }else if(weapon==='ion'){
    const count=wide?6:4
    for(let i=0;i<count;i++){
      const x=.358+i*.55/count,h=.154-i*.008,w=.131-i*.007
      d.plate(i%2?brass:steel,[.053,0,0],[x,-h,-w],[x,-h,w],[x,h,w*.66],[x,h,-w*.66])
    }
  }else if(weapon==='torpedo'){
    d.loft(steel,[.12,.025,0,.191,.308],[.39,.025,0,.205,.302],[.862,0,0,.148,.257])
    d.plate(dark,[.091,0,0],[.831,-.143,-.247],[.831,-.143,.247],[.831,.143,.172],[.831,.143,-.172])
    if(wide)for(const s of both)block(d,iron,.552,.101,s*.248,.63,.096,.117)
  }else{
    for(const s of both){
      block(d,iron,.531,0,s*.175,.62,.22,.11)
      if(wide)block(d,steel,.44,.121,s*.163,.493,.086,.129)
    }
    block(d,brass,.853,0,0,.098,.287,.289)
  }
}
