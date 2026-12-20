import {ornaments} from './ornaments.js'
import {forge} from './forge.js'

const {sin:S,cos:C,PI:pi}=Math,tau=2*pi

export function props(kit){
  Object.assign(kit,forge(kit))
  Object.assign(kit,ornaments(kit))
  const {k,sub,polar,each,sides,detail,arc,flare,gem,tube,spike,tri,fits,line,plate,hoop,leaf}=kit
  const ring=(p,R,a=0)=>{
    arc(p,R,0,tau,{width:.11,brightness:.41,tilt:pi/2});arc(p,R*.88,a,5.1,{width:.035,brightness:.9,tilt:pi/2})
    if(R>.2)hoop(p,.973*R,.026*R,{start:0,length:tau,tilt:pi/2})
  }
  function sword(p,a,R=1){
    const {t}=kit
    const sign=k%3,tw=.25*S(t*1.77+k),cs=C(a),sn=S(a),ct=C(tw),st=S(tw)
    const loc=(x,y,z=0)=>{
      const dx=x*ct-z*st
      return sub(p,R*(dx*cs-y*sn),R*(dx*sn+y*cs),R*(x*st+z*ct))
    }
    const scale=sign===2?1.13:sign===1?.93:1
    // A recessed fuller, mirrored flats and ground edges. Each face has
    // independent vertices so the normal at a bevel stays perfectly sharp.
    const section=[[-1,0,.98],[-.76,.66,.63],[-.38,.86,.92],[-.27,.52,.09],[.27,.52,.78],[.38,.86,.36],[.76,.66,.99],[1,0]]
    const body=[[-.95,.148],[-.76,.242],[-.56,.216],[-.49,sign===1?.155:.196],[.97,.153],[1.44,.119],[1.78,0]]
    sides(side=>{
      let ring
      for(const [y,width] of body){
        const next=section.map(([x,z])=>loc(x*scale*width,y,z*width*.42*side))
        if(ring)for(let j=0;j<7&&fits(6);j++){
          const finish=-section[j][2]
          tri(ring[j],next[j],next[j+1],finish)
          tri(next[j+1],ring[j+1],ring[j],finish)
        }
        ring=next
      }
      const A=loc(.59*side,-.66),B=loc(.42*side,-.87),D=loc(.29*side,-.92)
      tube(loc(0,-.96),D,.137*R,.102*R,{tone:.49,edges:6})
      tube(D,B,.106*R,.071*R,{tone:.72,edges:6})
      tube(B,A,.103*R,0,{tone:.79,edges:5})
      tube(D,loc(.32*side,-.63),.081*R,.009*R,{tone:.82,edges:4})
      tube(B,loc(.51*side,-1.07),.073*R,.001*R,{tone:.62,edges:5})
      line(loc(.13*side,-.96,.14),loc(.39*side,-.89,.09),.018*R,.93)
      gem(loc(.41*side,-.86,.079),.044*R,.8)
      for(let j=0;j<4;j++){
        const d=body[j+2],e=body[j+3]
        line(loc(d[1]*scale*side,d[0]),loc(e[1]*scale*side,e[0]),.016*R,.55)
      }
      if(detail)for(let j=0;j<7;j++){
        const y=-1.57+j*.079
        line(loc(-.056,y,.049*side),loc(.056,y+.059,.05*side),R*.012,.57)
      }
    })
    tube(loc(0,-1.69),loc(0,-.96),.065*R,.086*R,{tone:-.15,edges:8})
    for(const y of [-1.63,-1.56,-1.15,-1.08])tube(loc(0,y),loc(0,y+.031),.09*R,.09*R,{tone:.61,edges:9})
    tube(loc(0,-1.89),loc(0,-1.73),.001*R,.13*R,{tone:.55,edges:6})
    tube(loc(0,-1.73),loc(0,-1.62),.13*R,.053*R,{tone:.81,edges:6})
    tube(loc(0,-1.16),loc(0,-.92),0,.211*R,{tone:.44,edges:6})
    tube(loc(0,-.92),loc(0,-.53),.211*R,.002*R,{tone:.68,edges:6})
    gem(loc(0,-1.74,.117),.054*R);gem(loc(0,-.91,.198),.108*R)
    const etched=(x,y)=>loc(x*scale,y,.047-y*.011)
    line(etched(0,.39),loc(0,1.58,.027),.021*R,.6)
    if(detail)for(let j=0;j<6;j++){
      const y=-.52+.148*j,s=j%2?1:-1
      line(etched(0,y),etched(.035*s,y+.047),.015*R,.9)
      line(etched(.035*s,y+.047),etched(0,y+.109),.014*R,.9)
      line(etched(-.033*s,y+.089),etched(.028*s,y+.037),.013*R,.9)
    }
    flare(loc(0,1.78),.32*R,.52+.34*S(t*5.))
  }
  function anchor(p,R){
    tube(sub(p,0,-.8*R),sub(p,0,.78*R),.12*R,.06*R,{tone:.68})
    plate(sub(p,0,.4*R),R*.42,.068*R)
    arc(sub(p,0,R),R*.18,0,tau,{width:.056,brightness:1})
    sides(i=>{
      const a=sub(p,0,-.76*R),b=sub(p,.64*i*R,-.4*R)
      tube(a,b,.13*R,.06*R,{tone:.75})
      spike(sub(b,-.18*R*i,-.07*R),sub(b,.057*i*R,.24*R),.135*R)
    })
  }
  function tablet(p,R,a){
    plate(p,R,.54*R,a,.34)
    for(let i=0;i<5;i++){
      const c=sub(p,-.12*S(a)*(i-2),.12*C(a)*(i-2),.41*R)
      line(polar(c,-R*.78,a),polar(c,R*(.55+.18*S(i)),a),.023)
    }
  }

  const low=[0,.41,0],up=[0,4.84,0],left=[-2.32,2.5,0],right=[2.32,2.5,0]
  const pin=(p,R)=>{gem(p,R);line(sub(p,-R*2),sub(p,R*2),R*.14,1.08)}
  const star=(p,R,a)=>each(5,z=>leaf(p,polar(p,R,z+a),R*.164,{bend:.08*R,roll:.36,tone:.91}))
  const pedestal=(R,y)=>{
    const p=[0,y,0];tube(p,sub(p,0,.19),R,R*.91,{tone:.38,edges:16})
    tube(sub(p,0,.19),sub(p,0,.2),R*.91,0,{tone:.27,edges:16});ring(sub(p,0,.21),R*.86,kit.t)
  }
  return {ring,sword,anchor,tablet,pin,star,pedestal,low,up,left,right}
}
