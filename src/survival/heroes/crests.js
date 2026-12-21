import * as T from 'three'
import {gold,half,ink,ornament,pair,porcelain,steel} from './finery.js'

const {sin,cos}=Math
const designs={
  mage(m){
    m.ring(m.fabric,0,.108,0,.218,.019,half-.16)
    m.ring(gold,0,.12,0,.214,.008,half-.16)
    for(const s of pair){
      m.gem(m.trim,s*.195,.152,.073,.03,.098,.027,-s*.63)
      m.gem(0xf0751c,s*.223,.196,.073,.016,.045,.02,-s*.42)
    }
    m.gem(gold,0,.109,.222,.063,.078,.028)
    m.gem(0xf05423,0,.111,.243,.047,.061,.023)
    m.gem(0xffec9e,0,.098,.262,.015,.029,.012)
  },
  weaver(m){
    m.ring(m.trim,0,.066,0,.226,.018,half+.12)
    m.ring(m.glow,0,.2,-.16,.256,.013,.38)
    for(let i=0;i<5;i++){
      const a=i*.68-1.36
      m.gem(i%2?m.trim:m.glow,.256*sin(a),.2+.235*cos(a),-.16+.1*cos(a),.037,.067,.028,-a)
    }
    m.gem(gold,0,.108,.226,.048,.069,.021)
    m.gem(m.glow,0,.107,.243,.029,.047,.014)
  },
  shinobi(m){
    m.cap(ink,1.28)
    m.part(new T.ConeGeometry(.372,.173,14),m.fabric,0,.216,-.025,1,1,1,-.065)
    m.ring(m.trim,0,.131,-.016,.366,.011,half-.065)
    m.gem(m.glow,0,.12,.258,.047,.061,.022)
  },
  caller(m){
    m.cap(ink,1.21)
    for(const s of pair){
      // A broken lightning fork, mirrored on the two ear guards.
      m.rod(m.trim,[s*.164,.071,0],[s*.327,.252,-.07],.053)
      m.rod(m.glow,[s*.327,.252,-.07],[s*.256,.245,-.065],.036)
      m.spike(m.glow,s*.313,.328,-.09,.042,.252,-s*.61,-.3)
      m.gem(steel,s*.215,-.029,.064,.057,.127,.097,-s*.22)
    }
    m.gem(m.glow,0,.112,.219,.053,.106,.019,-.3)
  },
  binder(m){
    m.ring(gold,0,.071,0,.226,.014,half-.07)
    m.ring(m.trim,0,.078,.231,.054,.009)
    m.gem(m.glow,0,.077,.232,.039,.078,.026)
    for(const s of pair){
      for(let j=0;j<4;j++){
        m.gem(j%2?m.fabric:m.glow,s*(.236+.014*j),.132-j*.060,-.06-j*.036,
          .065,.204-j*.021,.053,-s*(.47+.36*j),-.5)
      }
      m.part(new T.SphereGeometry(.055,10,6),porcelain,s*.221,-.059,.063)
    }
  },
  duelist(m){
    m.cap(0x743c70,1.19)
    m.moon(gold,0,.194,.215,.187,half)
    for(const s of pair){
      m.gem(ink,s*.21,-.062,.087,.044,.14,.082,-s*.14)
      m.rod(gold,[s*.242,-.053,.125],[s*.253,-.171,.119],.009)
      m.gem(m.glow,s*.254,-.193,.12,.024,.055,.022)
    }
  },
  titan(m){
    m.cap(0x282534,1.27)
    for(const s of pair){
      m.gem(steel,s*.197,.001,.057,.094,.163,.128,-s*.18)
      m.rod(ink,[s*.165,.081,.007],[s*.316,.15,.007],.095)
      m.spike(m.trim,s*.338,.224,.015,.072,.264,-s*.24)
      m.gem(m.glow,s*.135,.139,.166,.024,.11,.015,-s*.58)
    }
    m.gem(ink,0,.154,.198,.087,.134,.038)
    m.gem(m.glow,0,.14,.234,.038,.071,.011)
  },
  warden(m){
    m.ring(gold,0,.084,-.127,.356,.023)
    for(let i=0;i<11;i++){
      const a=(i-5)*.394
      m.gem(i%2?gold:m.glow,sin(a)*.398,.084+cos(a)*.398,-.127,.033,i%2?.07:.105,.014,-a)
    }
    m.ring(gold,0,.07,0,.224,.021,half)
    m.gem(m.glow,0,.099,.23,.041,.092,.032)
  },
  breaker(m){
    m.cap(0x44597e,1.21)
    for(const s of pair){
      m.gem(ink,s*.207,-.05,.072,.068,.168,.099,-s*.15)
      for(let k=0;k<3;k++){
        m.gem(k===1?m.glow:porcelain,s*(.192+k*.048),.214-k*.041,-.07,
          .058,.234-k*.035,.068,-s*(.34+k*.208),-.24)
      }
    }
    m.gem(m.glow,0,.116,.216,.04,.109,.024)
  },
  beekeeper(m){
    m.part(new T.CylinderGeometry(.143,.24,.207,8),m.fabric,0,.184,-.01)
    m.part(new T.CylinderGeometry(.341,.349,.043,12),gold,0,.098,-.01)
    m.part(new T.CylinderGeometry(.194,.218,.048,8),ink,0,.131,-.01)
    m.gem(m.glow,0,.148,.224,.044,.058,.024)
    for(const s of pair){
      m.rod(ink,[s*.064,.265,.007],[s*.139,.396,-.018],.012)
      m.part(new T.SphereGeometry(.032,8,6),m.glow,s*.139,.396,-.018)
    }
  },
  regent(m){
    m.ring(m.trim,0,.091,0,.222,.021,half)
    for(let i=-3;i<=3;i++){
      const a=i*.59,h=i%2===0?.152:.095
      m.spike(m.fabric,.215*sin(a),.085+h,.211*cos(a),.064,h*2,-sin(a)*.33,.2*cos(a))
      m.gem(m.glow,.26*sin(a),.095+h*1.94,.253*cos(a),.045,.076,.036,-sin(a)*.4)
    }
    m.moon(gold,0,.166,.252,.098,-half)
  },
  phantom(m){
    for(const s of pair){
      m.rod(m.trim,[s*.188,.021,.12],[s*.362,.192,-.12],.021)
      for(let i=0;i<3;i++){
        m.gem(i===0?m.glow:m.trim,s*(.265+i*.029),.116-i*.059,-.025-i*.026,
          .039,.197-i*.022,.043,-s*.802,-.63)
      }
    }
    m.moon(m.glow,0,.134,.216,.065,-half)
  }
}

export function crest({head,outfit,id}){
  const piece=ornament(head,id+'_crest',outfit)
  designs[id](piece)
  return piece.build()
}
