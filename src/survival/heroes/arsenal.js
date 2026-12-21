import * as T from 'three'
import {shuriken} from '../shuriken.js'
import {gold,half,ink,ornament,pair,porcelain,steel} from './finery.js'
import {crest} from './crests.js'

const {sin,cos,PI}=Math

function collar({torso,id,outfit}){
  const m=ornament(torso,id+'_mantle',outfit)
  m.ring(m.fabric,0,.902,0,.193,.056,half+.15)
  m.ring(m.trim,0,.884,0,.22,.012,half+.15)
  m.gem(m.glow,0,.835,.227,.046,.069,.021)
  if(id==='titan'||id==='breaker'||id==='warden'){
    const heavy=id==='titan'
    for(const s of pair){
      m.gem(heavy?ink:steel,s*.25,.829,0,.201,.137,.236,-s*.32)
      m.gem(m.trim,s*.248,.85,0,.186,.126,.213,-s*.32)
      if(heavy)m.spike(m.glow,s*.322,.932,-.04,.049,.18,-s*.46)
    }
  }
  if(id==='beekeeper'||id==='binder'||id==='regent'){
    for(const s of pair){
      for(let j=0;j<3;j++){
        m.gem(j%2?m.trim:m.fabric,s*(.168+.064*j),.852+j*.022,-.102,.074,.148,.054,-s*(.47+j*.24))
      }
    }
  }
  if(id==='regent'||id==='duelist'){
    for(const s of pair){
      m.rod(m.trim,[s*.172,.858,.089],[s*.09,.542,.169],.012)
      m.rod(m.trim,[s*.09,.542,.169],[0,.49,.204],.013)
    }
    m.gem(m.glow,0,.43,.207,.039,.081,.013)
  }
  m.build()
}

const smith={
  weaver(m){
    for(let i=0;i<5;i++){
      const a=i*PI*.4
      m.gem(i%2?gold:m.glow,.105*sin(a),.105*cos(a),.578,.026,.097,.022,-a)
    }
    m.ring(gold,0,0,.57,.091,.012)
    m.gem(porcelain,0,0,.573,.063,.063,.104)
  },
  shinobi(m){
    m.part(shuriken(),0xffffff,0,0,0)
  },
  caller(m){
    for(const s of pair){
      m.rod(m.trim,[0,.02,1.21],[s*.134,.02,1.322],.039)
      m.rod(m.glow,[s*.134,.02,1.322],[s*.081,.02,1.358],.031)
      m.rod(m.glow,[s*.081,.02,1.358],[s*.144,.02,1.535],.019)
    }
    m.gem(m.glow,0,.02,1.343,.062,.047,.212)
  },
  binder(m,weapon){
    const orb=weapon.getObjectByName('staff_orb_mesh')
    orb.material.color.set(0xa6ffe8)
    orb.material.emissive?.set(m.glow)
    m.ring(m.trim,0,.02,1.48,.142,.014,half)
    for(const s of pair){
      m.rod(gold,[0,.02,1.1],[s*.185,.02,1.28],.036)
      m.gem(m.glow,s*.185,.02,1.413,.052,.044,.225)
    }
  },
  duelist(m){
    m.ring(gold,0,.05,.148,.091,.016)
    m.gem(m.glow,0,.05,-.187,.042,.032,.104)
    for(let k=0;k<4;k++)m.ring(m.trim,0,.047,-.134+.052*k,.021,.011)
    m.rod(m.glow,[-.021,.067,.21],[-.016,.098,1.18],.013)
  },
  titan(m){
    for(const s of pair){
      m.box(ink,.329*s,0,1.01,.131,.354,.416)
      m.box(m.glow,.312*s,0,1.01,.028,.366,.426)
      m.gem(m.glow,0,.144*s,1.01,.142,.022,.107)
      m.box(steel,.396*s,0,1.01,.033,.29,.357)
      m.box(m.glow,.418*s,0,1.01,.021,.069,.234)
    }
    m.rod(m.trim,[0,0,.37],[0,0,.817],.05)
  },
  warden(m){
    m.ring(gold,0,.042,.141,.182,.021)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      m.gem(i%2?gold:m.glow,sin(a)*.151,.042+cos(a)*.151,.166,.027,.077,.022,-a)
    }
    m.gem(m.glow,0,.042,.17,.07,.07,.036)
    m.rod(gold,[0,-.309,.119],[0,-.162,.125],.021)
  },
  breaker(m){
    for(const s of pair){
      m.gem(m.trim,s*.163,.071,.232,.053,.041,.164,0,0,s*.32)
      m.gem(m.glow,s*.081,.07,.49,.038,.024,.299,0,0,-s*.13)
    }
    m.rod(m.glow,[0,.09,.24],[0,.09,1.537],.021)
    for(let k=0;k<4;k++)m.gem(porcelain,0,.089,.57+k*.19,.043,.018,.062)
  },
  beekeeper(m,weapon){
    const gem=weapon.getObjectByName('staff_orb_mesh')
    gem.material.color.set(m.trim)
    gem.material.emissive?.set(m.glow)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      m.gem(m.trim,.164*sin(a),.02+.164*cos(a),1.42,.041,.069,.058,-a)
    }
    m.ring(gold,0,.02,1.42,.166,.013)
  },
  regent(m){
    m.moon(m.glow,0,0,.574,.199,-half,half)
    m.ring(m.trim,0,0,.579,.133,.01,.77)
    m.gem(porcelain,0,0,.635,.066,.062,.114)
  },
  phantom(m){
    for(const s of pair){
      m.gem(m.glow,0,s*.66,-.153,.047,.152,.025,0,-s*.46)
      m.gem(m.trim,0,s*.35,.063,.031,.18,.022)
    }
    m.ring(m.glow,0,0,.032,.078,.01)
  }
}

export function forgeOutfit(nodes){
  const {rig,id,outfit}=nodes
  crest(nodes)
  if(id!=='phantom')collar(nodes)
  const weapon=rig.group.getObjectByName('weapon_'+outfit.weapon)
  const m=ornament(weapon,id+'_inlay',outfit)
  smith[id](m,weapon)
  m.build()
  if(id==='warden')rig.sockets.weapon_hilt.scale.setScalar(1.37)
}
