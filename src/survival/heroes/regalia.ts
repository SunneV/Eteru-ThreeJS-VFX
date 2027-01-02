import * as T from 'three'
import {gold,half,ink,ornament,pair,porcelain,steel} from './finery.js'

const {sin,cos,PI}=Math

function band(m,c,y,r,h,tilt=0){
  m.part(new T.CylinderGeometry(r*.995,r,h,20,1,true),c,0,y,0,1,1,1,0,0,tilt)
}

function buckle(m,c,y,w){
  m.gem(gold,0,y,.225,w,w*1.14,.033)
  m.gem(c,0,y,.249,w*.68,w*.72,.024)
}

function sash(m,y,color,tilt=0){
  band(m,color,y,.227,.098,tilt)
  for(const s of pair)band(m,m.trim,y+s*.049,.231,.011,tilt)
}

function tabard(m){
  sash(m,.408,ink)
  buckle(m,m.fabric,.408,.062)
  for(const s of pair){
    const x=s*.175
    m.gem(m.fabric,x,.739,.088,.054,.21,.122,-s*.18)
    m.rod(gold,[s*.163,.81,.165],[s*.076,.711,.207],.011)
    m.rod(steel,[s*.076,.711,.207],[s*.041,.536,.223],.013)
    m.gem(gold,s*.158,.405,.165,.027,.049,.027)
    m.gem(steel,s*.215,.779,.022,.066,.094,.155,s*.32)
  }
}

function mage(m){
  m.ring(m.fabric,0,.91,0,.198,.067,half+.15)
  m.ring(gold,0,.94,0,.236,.014,half+.15)
  sash(m,.41,m.fabric,-.21)
  m.ring(gold,0,.679,.23,.09,.013)
  m.gem(0xff6319,0,.677,.229,.056,.117,.037)
  m.gem(0xffd484,0,.666,.252,.029,.056,.017)
  for(const s of pair){
    m.gem(m.fabric,s*.161,.756,.143,.112,.206,.064,-s*.42)
    m.gem(m.trim,s*.18,.812,.189,.054,.116,.026,-s*.42)
    m.rod(gold,[s*.19,.883,.151],[s*.042,.73,.218],.012)
    m.rod(gold,[s*.145,.383,.169],[s*.043,.212,.216],.009)
    m.gem(m.glow,s*.068,.432,.222,.019,.036,.031)
  }
  m.gem(m.glow,0,.205,.211,.028,.066,.021)
}

function quiver(m){
  sash(m,.476,0x68422b,.32)
  const leather=0x663c28
  m.rod(leather,[-.149,.845,.169],[.153,.53,.174],.045)
  m.rod(gold,[-.149,.882,.206],[.153,.555,.203],.007)
  m.gem(m.trim,-.047,.745,.234,.051,.064,.023,.55)
  m.rod(leather,[.182,.313,-.19],[.328,.895,-.224],.093)
  m.ring(gold,.329,.89,-.223,.092,.012,half,0,-.22)
  for(let i=0;i<3;i++){
    const x=.352+i*.061
    const h=1.062+.128*sin(i*1.8)
    m.rod(0xe4cdb0,[.299+i*.034,.846,-.218],[x,h,-.252],.012)
    m.gem(i===1?m.trim:porcelain,x,h,-.252,.035,.092,.042,-.13-i*.19)
  }
}

function witch(m){
  m.ring(m.fabric,0,.896,0,.221,.042,half+.197)
  m.ring(m.trim,0,.907,0,.258,.009,half+.197)
  m.moon(0xffcb74,0,.761,.218,.088,half)
  m.gem(m.glow,0,.785,.225,.027,.043,.027)
  sash(m,.424,0x542a77)
  for(let i=0;i<3;i++){
    for(const s of pair){
      m.rod(m.trim,[s*.118,.624-.06*i,.196],[-s*.075,.564-.06*i,.222],.008)
      if(!i)m.gem(m.fabric,s*.192,.739,.094,.098,.247,.119,-s*.36)
    }
  }
  buckle(m,m.glow,.414,.051)
}

function scales(m,c){
  for(const s of pair){
    for(let i=0;i<3;i++){
      const x=s*(.166-i*.055)
      m.gem(c,x,.72-.049*i,.174+.026*i,.061,.118,.036,-s*.66)
    }
  }
}

const patterns={
  knight:tabard,mage,ranger:quiver,witch,
  caller(m){
    scales(m,steel)
    sash(m,.442,m.fabric,.1)
    for(const s of pair){
      m.rod(m.glow,[s*.033,.788,.223],[-s*.026,.678,.246],.012)
      m.rod(m.trim,[-s*.023,.682,.227],[s*.027,.528,.235],.009)
    }
  },
  weaver(m){
    for(const s of pair)for(let k=0;k<4;k++){
      const x=s*(.16-.038*k),y=.785-k*.081,z=.166+k*.022
      m.gem(k%2===0?m.fabric:m.glow,x,y,z,.027,.046,.023,s*.31)
      if(k<3)m.rod(gold,[x,y,z],[x-s*.038,y-.081,z+.022],.008)
    }
    band(m,m.fabric,.461,.226,.083)
    buckle(m,m.glow,.462,.056)
  },
  shinobi(m){
    sash(m,.512,ink,-.22)
    band(m,m.fabric,.428,.228,.045,.36)
    for(let i=0;i<3;i++){
      m.gem(m.trim,.1-i*.045,.514+i*.007,.218+i*.009,.012,.033,.014,-.33)
    }
  },
  binder(m){
    for(let i=0;i<3;i++)band(m,i===1?m.trim:m.fabric,.43+i*.048,.226,.04,.32-i*.21)
    for(const s of pair)for(let i=0;i<4;i++){
      const a=i/4*half
      m.part(new T.SphereGeometry(.021+i*.004,8,6),porcelain,.193*cos(a)*s,.777-.095*sin(a),.118+.096*sin(a))
    }
    m.gem(m.glow,0,.637,.225,.042,.098,.031)
  },
  duelist(m){
    sash(m,.414,0xc96a91,-.085)
    m.moon(gold,0,.409,.221,.063,.43)
    for(const s of pair){
      m.gem(m.fabric,s*.194,.749,.123,.078,.143,.089,-s*.45)
      m.gem(m.glow,s*.212,.781,.193,.026,.067,.017,-s*.7)
    }
  },
  titan(m){
    scales(m,ink)
    band(m,m.trim,.483,.232,.057)
    band(m,0x372a30,.481,.234,.039)
    buckle(m,m.glow,.48,.073)
    for(const s of pair){
      m.rod(m.glow,[s*.118,.783,.217],[s*.062,.691,.256],.016)
      m.rod(m.glow,[s*.065,.692,.256],[s*.125,.637,.213],.014)
    }
  },
  warden(m){
    scales(m,m.trim)
    m.ring(gold,0,.682,.25,.085,.014)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      m.gem(m.glow,.102*sin(a),.683+.102*cos(a),.256,.015,.045,.017,-a)
    }
    band(m,m.fabric,.441,.229,.063)
    buckle(m,m.trim,.441,.061)
  },
  breaker(m){
    scales(m,m.fabric)
    m.gem(m.glow,0,.681,.248,.041,.163,.023)
    for(const s of pair)m.rod(0x9caeca,[s*.172,.58,.151],[0,.422,.229],.031)
    buckle(m,m.trim,.425,.061)
  },
  beekeeper(m){
    sash(m,.469,0x432d24,.025)
    band(m,ink,.338,.222,.047,-.034)
    for(let i=0;i<3;i++){
      const x=(i-1)*.08
      const y=i===1?.637:.743
      m.part(new T.CylinderGeometry(.071,.071,.037,6),gold,x,y,.215,1,1,1,half)
      m.part(new T.CylinderGeometry(.048,.048,.042,6),m.fabric,x,y,.22,1,1,1,half)
    }
  },
  regent(m){
    for(const s of pair){
      m.gem(0x6a2b86,s*.19,.72,.125,.11,.203,.083,-s*.28)
      m.moon(gold,s*.152,.65,.209,.066,s===1?PI:0)
      for(let i=0;i<3;i++)m.gem(m.trim,s*(.092+.036*i),.4+i*.042,.201,.015,.035,.023)
    }
  }
}

export function regalia({id,torso,outfit}){
  if(!patterns[id])return
  const m=ornament(torso,id+'_regalia',outfit)
  patterns[id](m)
  m.build()
}
