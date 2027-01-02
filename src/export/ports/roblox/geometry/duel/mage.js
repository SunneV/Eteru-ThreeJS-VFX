import {tau,tint,smooth,mix,clamp} from './surface.js'
import {hood} from './hood.js'
import {arms} from './arms.js'

const {sin,cos,sqrt,exp,max,min,abs}=Math
const black=[.014,.011,.021]
export function mage(m,u,tier,grit){
  const violet=u.uKind>.5,cloth=violet?[.049,.021,.092]:[.30,.32,.38]
  const line=violet?[.70,.22,1.75]:[1.35,1.36,1.42]
  const ash=violet?[.040,.006,.095]:[.060,.064,.078],mid=violet?[.36,.055,.98]:[.50,.53,.62]
  const hot=violet?[1.25,.78,1.95]:[1.55,1.56,1.62]
  const t=u.uT
  function dress(x,y,z,c,l,a=1,wind=true){
    const k=wind?max(0,min(1.2,(1.95-y)/1.95)):0
    m.put(x+u.uSway*max(0,y-1.2)+u.uWind.x*k*sqrt(k),y,
      z+u.uLean*max(0,y-1.5)+u.uWind.z*k*sqrt(k),c,l,a)
  }
  hood(m,u,tier,{violet,cloth,line})
  arms(m,u,tier,{violet,cloth,line})
  m.mark('mantle')
  const n=[8,10,14,20][tier]
  m.band(2,n)
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){
    const a=tau*i/n,r=j?.265:.18
    dress(r*sin(a),j?2.36:1.83,r*cos(a)/1.18-.01,i===0?black:cloth,.79-.47*sin(a))
  }
  m.band(3,n)
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){
    const a=tau*i/n,drop=.34+.10*cos(a*2)+.055*abs((a*1.2732+.5)%1-.5)*2
    const radius=[.55,.47,.13][j],y=[2.48-drop,2.39-drop*.32,2.60][j]
    dress(radius*sin(a),y,radius*cos(a)/1.42-.01,
      j===0?line:cloth,j===0?.34+.15*u.uPower:.82-.42*sin(a)+.21*cos(a*3))
  }
  for(const s of [-1,1]){
    const at=m.count
    m.fan(at,at+1,3)
    dress(s*.7,violet?2.78:2.60,-.14,line,.73)
    dress(s*.29,2.28,-.02,cloth,.6)
    dress(s*.41,2.33,.08,cloth,.94)
    dress(s*.42,2.34,-.13,cloth,1.1)
  }

  m.mark('tail')
  const rows=[6,8,11,16][tier],run=t*3.1
  m.band(rows,n)
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=tau*i/n,k0=j/(rows-1)
    const lobes=k=>.55*sin(a*3+u.uKind*2+.8*sin(run*.31))+.45*sin(a*5-run*.4+k*3)
    const y=mix(1.9,-.08+.39*lobes(1),k0)
    const k=min(1.4,(1.9-y)/1.9),lobe=lobes(k),end=-.12+.42*lobe
    const r=(.17+.53*min(k*1.35,1)**1.15)*(1+.30*k*lobe+.10*k*sin(a*9+y*7+run*2))*sqrt(smooth(end-.12,end+1.05,y))
    const x=r*sin(a),z=r*cos(a)/1.10,along=-.94*y-.34*z
    const g=grit(x*2.5+.30*sin(along*2.6-t*4)+u.uKind*7,(.34*y-.94*z)*2.5+u.uKind*7,along*.82-t*1.9+u.uKind*7)
    const h=(.13+.84*g+.20*sin(5*a+3*k+t*1.3))*(.50+.62*u.uFire)
    const flame=h<.55?tint(ash,mid,smooth(.26,.58,h)):tint(mid,hot,smooth(.55,1.05,h))
    const alpha=j===rows-1?.015:.72+.25*g
    const edge=smooth(.41,1,k0)*(.28+.52*lobe+.30*g)
    dress(x*(1+edge*.17),y-.14*edge,z*(1+edge*.17),j?flame:black,.78+.22*g,alpha)
  }
  m.mark('cape')
  const width=[5,7,9,13][tier],length=[4,5,7,10][tier]
  m.band(length,width,false)
  for(let j=0;j<length;j++)for(let i=0;i<width;i++){
    const k=2*i/(width-1)-1,s=j/(length-1)*(1.55+.25*sin(k*7+t*2))
    const x=k*(.40+.36*s),y=2.42-s
    const back=-.21-.16*s-u.uStream*s*sqrt(s)*.52+.55*x*x*exp(-s*1.3)*.9
    const wave=(.020+.085*s)*sin(x*3.1+s*2.6-t*5.2)+.045*s*sin(x*8.3-s*4.1-t*7.7)+.03*sin(x*19)*min(1,s)
    const burn=smooth(1.46,.65,s),edge=abs(k)>.99
    dress(x,y,back+wave,edge?line:s>1?mid:cloth,
      edge?.35*burn:.78+.20*cos(x*8+t),clamp(1.08-j/(length-1))**.45,false)
  }
}