import {model} from '../model.js'
import {profiles} from './profiles.js'
import {socket} from './shoulder.js'
import {axilla} from './fan.js'
import {hornTip} from './lever.js'

// 0 ventrites, 1 mesothorax, 2 pronotum, 3 head, 4 compound eyes,
// 5 antennae, 6 mandibles, 7 mouthparts, 8 horn, 9 lantern, 10 rim,
// 11 thoracic sockets, 12 axillary plates and the supporting ridge.
function abdomen(m,detail,form,p){
  const {length,rise,half}=profiles[form]
  const lantern=form==='firefly'
  const bodyLength=(lantern?1.662:length-.164)*p.length
  const depth=lantern?.157:.063+.448*rise
  for(let i=0;i<8;i++){
    const section=(u,bevel)=>{
      const r=Math.sqrt(1-.911*u*u)*bevel
      const floor=lantern?-.053-.038*u:.013-.041*u
      return [.055-u*bodyLength,floor,half*.89*r,(.106+.319*rise)*r,depth*r]
    }
    const last=i===7
    m.hull(lantern&&i>=6?9:0,[
      section((i+1.02)/8,last?.164:.849),section((i+.907)/8,.964),
      section((i+.521)/8,1),section((i+.088)/8,.974),section(i/8,.901)
    ])
  }
  m.oval(1,[.278,.012,0],[.368,.071+.393*rise,.847*half],-.091,0,detail.pick(23,16,9))
  m.hull(1,[[.069,.046+rise*.947,.007,.012,.024],[.19,.052+rise*.941,.082,.021,.063],
    [.286,.05+rise*.834,.147,.027,.104]])
}

function thorax(m,detail,form){
  const profile=profiles[form]
  const {half,rise}=profile
  const mount=socket(profile,1),base=axilla(form,profile,1)
  const size=profile.half+.361,n=detail.pick(15,9,6)
  // The covers and flight wings occupy different thoracic segments.
  // Leave the saddle between them visible as the covers rotate away.
  m.hull(11,[[-.174,.107,.316*half,.253*rise,.098],
    [-.064,.132,.643*half,.347*rise,.147],[.128,.134,.747*half,.377*rise,.148],
    [.202,.122,.641*half,.418*rise,.161]])
  for(const s of [-1,1]){
    const a=mount.z*s,b=base.z*s
    m.oval(11,[mount.x,mount.y,a],[.102*size,.081*size,.057*size],.314,0,n)
    m.oval(11,[base.x,base.y-.043,b],[.128*size,.079*size,.087*size],.08,-s*.241,n)
    m.oval(12,[base.x,base.y,b],[.073*size,.046*size,.055*size],.197,s*.18,n)
    m.line(12,[[mount.x,mount.y,a],[.071,mount.y+.039,a*.847],
      [.005,base.y-.037,b*.984],[base.x,base.y,b]],u=>size*(.025+.016*Math.cos(u*6.28)),n)
    m.line(12,[[base.x,base.y,b],[.008,.109+.572*rise,b*.613],[.116,.113+.59*rise,s*.045]],
      u=>size*(.023+.015*u),n)
  }
}

function chafer(m,detail){
  m.hull(2,[[.163,.139,.461,.291,.264],[.274,.149,.56,.303,.294],
    [.47,.155,.532,.286,.274],[.638,.14,.429,.229,.226],[.737,.084,.269,.18,.146]])
  m.hull(3,[[.589,.08,.214,.15,.132],[.795,.037,.31,.169,.133],
    [.946,-.006,.243,.116,.107],[1.046,-.032,.222,.072,.076]])
  for(const s of [-1,1]){
    m.oval(4,[.823,.049,s*.281],[.105,.114,.072],-.31,-s*.287,detail.pick(23,15,9))
    m.oval(10,[.988,-.006,s*.119],[.089,.041,.14],.21,-s*.14)
    m.line(7,[[.9,-.08,.16*s],[1.028,-.137,s*.187],[1.119,-.12,s*.115]],q=>.034-.014*q)
  }
}

function stag(m,detail){
  m.hull(2,[[.151,.079,.403,.167,.227],[.267,.076,.519,.269,.242],
    [.378,.079,.548,.251,.227],[.523,.073,.486,.201,.226],[.614,.063,.409,.178,.174]])
  m.hull(3,[[.519,.03,.337,.148,.17],[.649,.037,.482,.191,.214],
    [.902,.052,.503,.163,.203],[1.042,.059,.43,.134,.167],[1.108,.04,.274,.091,.115]])
  for(const s of [-1,1]){
    m.oval(4,[.776,.073,s*.477],[.103,.114,.074],-.28,-s*.061,detail.pick(26,16,9))
    m.oval(3,[.984,.008,s*.416],[.149,.122,.113],.11,-s*.26)
    m.oval(3,[.669,.072,s*.415],[.109,.121,.113],0,-s*.26)
    const arch=[[.946,.042,.297],[1.114,.061,.377],[1.323,.124,.415],
      [1.587,.163,.388],[1.811,.214,.284],[1.936,.326,.151],[1.99,.469,.074]]
    m.line(6,arch.map(([x,y,z])=>[x,y,s*z]),u=>.132*(1-u**1.74)+.008,
      detail.pick(39,26,15),detail.pick(18,12,7))
    m.line(6,[[1.212,.09,.392*s],[1.346,.076,.281*s],[1.395,.126,.136*s],[1.398,.162,.105*s]],
      u=>.118-.111*u,detail.pick(19,13,7),detail.pick(13,9,6))
    m.line(6,[[1.776,.219,s*.27],[1.884,.198,.162*s],[1.936,.227,s*.047]],
      u=>.066-.06*u,detail.pick(15,9,6))
    for(let i=0;i<4;i++){
      const x=1.493+.079*i,y=.116+.022*i,z=(.339-.021*i)*s
      m.line(6,[[x,y,z],[x+.014,y-.013,z-s*.047],[x+.061,y,z-s*.088]],u=>.038-.035*u,5)
    }
    m.line(7,[[1.01,-.032,s*.162],[1.166,-.089,s*.136],[1.224,-.048,s*.105]],u=>.033-.019*u)
  }
}

function rhino(m,detail){
  m.hull(2,[[.147,.19,.559,.282,.32],[.304,.171,.666,.422,.419],
    [.437,.151,.669,.441,.438],[.611,.122,.586,.382,.378],
    [.741,.075,.488,.317,.302],[.868,.023,.34,.188,.206]])
  m.hull(3,[[.691,.004,.293,.177,.149],[.877,.026,.356,.184,.198],
    [1.058,-.026,.321,.155,.163],[1.166,-.058,.237,.129,.124]])
  for(const s of [-1,1]){
    m.oval(4,[.938,.032,s*.327],[.099,.113,.063],-.28,-s*.069,detail.pick(23,16,9))
    m.line(7,[[1.057,-.098,.193*s],[1.174,-.122,s*.148],[1.239,-.12,.071*s]],u=>.053-.03*u)
    m.line(10,[[.428,.333,.468*s],[.577,.404,.337*s],[.649,.457,.183*s]],u=>.09-.041*u)
  }
  m.line(8,[[1.028,.002,0],[1.138,.147,0],[1.219,.391,0],[1.288,.673,0],
    [1.345,.926,0],[1.349,1.053,0],hornTip],
    u=>.015+.189*(1-u)**1.11*(1+.028*Math.sin(52*u)),detail.pick(53,31,17),detail.pick(29,18,11))
}

function firefly(m,detail){
  m.hull(2,[[.117,.102,.291,.12,.134],[.251,.109,.382,.172,.181],
    [.424,.091,.394,.174,.159],[.624,.074,.318,.142,.118],[.753,.051,.186,.101,.091]])
  m.oval(3,[.723,-.016,0],[.203,.165,.247],-.328,0,detail.pick(26,16,9))
  for(const s of [-1,1]){
    m.oval(4,[.794,.007,s*.179],[.143,.161,.119],-.13,-s*.462,detail.pick(31,18,11))
    m.line(7,[[.846,-.059,.11*s],[.936,-.123,s*.071],[.997,-.146,s*.033]],u=>.033-.014*u)
  }
}

function feelers(m,detail,form){
  const fine=form==='firefly',long=form==='stagbeetle'
  const x=long?.916:fine?.856:form==='rhinoceros'?1.048:.92
  for(const side of [-1,1]){
    const path=fine?[[x,.067,.067],[1.051,.193,.179],[1.341,.313,.352],[1.526,.341,.532],[1.673,.286,.619]]:
      long?[[x,.021,.401],[1.127,.031,.626],[1.248,.166,.872],[1.419,.28,.872],[1.573,.323,.829]]:
        [[x,.046,.179],[x+.164,.052,.293],[x+.19,.138,.445],[x+.287,.197,.518]]
    const tip=path.at(-1)
    m.line(5,path.map(([a,b,c])=>[a,b,c*side]),u=>{
      const joint=.91+.144*Math.cos(u*(fine?68:47))
      return (fine?.022-.014*u:long?.034:.024)*joint
    },detail.pick(46,27,13),detail.pick(9,6,4))
    if(fine)continue
    for(let i=0;i<4;i++){
      const [a,b,c]=tip,dx=.043*i
      m.oval(5,[a+dx-.042,b+dx*.74,(c-.041*i)*side],[.044,.038,.127-.008*i],.102,
        side*(.941-.227*i),detail.pick(13,9,6))
    }
  }
}

const makers={rosechafer:chafer,stagbeetle:stag,rhinoceros:rhino,firefly}

export function anatomy(form,detail,p){
  const m=model(detail)
  abdomen(m,detail,form,p)
  thorax(m,detail,form)
  makers[form](m,detail)
  feelers(m,detail,form)
  return m.finish()
}
