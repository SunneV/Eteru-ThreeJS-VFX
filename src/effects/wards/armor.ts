import {tau} from './surface.js'

const {sin,cos,PI,abs,pow}=Math

// Flat-topped hexagons follow a shallow convex cap. The gaps stay open
// through the pressure wave, so adjacent cells read at thumbnail scale.
export function honeycomb({panel,random,ring}){
  const r=.57
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
    const x=i*r*1.5,y=(j+(i%2)*.5)*1.732*r
    if(x*x+y*y>5.47||abs(x)+y*.28>2.3)continue
    const lift=.12*random(21*i+j)
    panel('glass',6,4,(u,v)=>{
      const a=tau*u,d=r*v*.954
      const px=x+d*cos(a),py=y+d*sin(a)
      return [px,2.77+py,.86+lift-.13*(px*px+py*py)+.11*(1-v)]
    },7,1.42)
    panel('rune',6,1,(u,v)=>{
      const a=tau*u,d=r*(.81+.026*v)
      return [x+d*cos(a),2.77+y+d*sin(a),.92+lift-.13*((x+d*cos(a))**2+(y+d*sin(a))**2)]
    },7,.73)
  }
  ring(1.82,.08,.08,0,0,6,'metal')
}

export function ivory({panel,jewel,ring,random},armor=false){
  const rows=armor?6:9
  for(let i=0;i<rows;i++){
    const p=(i+.5)/rows,a=tau*p
    const radius=armor?1.02+sin(PI*p):1.81+random(i)*.42
    for(const side of [-1,1])panel('bone',6,24,(u,v)=>{
      const q=PI*(.03+.93*v),tooth=sin(q)**.55
      const w=(u-.5)*(.31+.17*tooth)*pow(1-v,.57)
      if(armor){
        const edge=side*q*.93,r=radius+.08*sin(PI*u)
        return [r*sin(edge),4.4-3.54*p-.8*v+.17*sin(q*2.)+w,-r*cos(edge)]
      }
      const d=radius*tooth+.15*sin(u*PI)*tooth
      const az=a+.3*sin(q)+w*.67
      return [d*sin(az),2.53+side*(2.48*(1-v)-.62*v+.16*sin(a*3.)),d*cos(az)]
    },armor?8:7,1.26)
    if(!armor)jewel(1.56*sin(a),2.6,1.56*cos(a),.15,.42,'bone',5,4)
  }
  if(armor){
    for(let i=0;i<10;i++)jewel(0,.66+i*.43,-1.27,.23,.37,'bone',0,4)
    for(const side of [-1,1])jewel(side*1.48,4.27,0,.47,.86,'bone',8)
  }else{
    ring(1.97,.16,2.61,.14,0,5)
    ring(1.41,.09,.16,0,0,6)
  }
}

export function granite({panel,random,ring},form){
  const dome=form==='dome',skin=form==='skin',rows=dome?5:skin?7:4
  for(let i=0;i<rows;i++){
    const n=dome?14-i*2:skin?11:7
    for(let j=0;j<n;j++){
      const h=random(30*i+j),offset=(i%2)*.5
      panel(skin?'ice':'metal',4,4,(u,v)=>{
        const angle=tau*(j+offset+.94*u+.076*v)/n
        const k=(i+.04+v*(.91+.06*h)-.056*abs(2*u-1))/rows
        const bevel=sin(PI*u)*sin(PI*v)
        const r=(dome?2.36*cos(k*1.55):skin?1.22+.43*sin(PI*k):1.12+.94*k)+bevel*.19+h*.17
        const y=dome?.09+3.99*sin(k*1.55):.36+4.18*k
        return [r*sin(angle),y,-r*cos(angle)]
      },7,.91)
    }
  }
  ring(dome?2.57:1.55,.18,.12,0,0,6,'rune')
}

export function winter({panel,jewel,shell,random,ring},form){
  const mirror=form==='mirror',armor=form==='mantle',cage=form==='enclosure'
  if(mirror){
    for(let i=0;i<8;i++)panel('ice',4,10,(u,v)=>{
      const a=(u+i)*tau/8,d=.017+v*2.15
      return [d*cos(a),2.68+1.12*d*sin(a),.23*cos(a*4.)+.39*(1-v)]
    },0,1.28)
    for(let i=0;i<8;i++)jewel(2.2*sin(i*tau/8),2.64+2.35*cos(i*tau/8),.04,.16,.28,'glass',4,4)
    ring(2.15,.09,2.55,PI/2,.32,2)
    return
  }
  if(!cage)shell(armor?1.53:1.97,armor?1.66:2.13,2.5,'ice',.4)
  const n=cage?19:armor?14:11
  for(let i=0;i<n;i++){
    const a=tau*i/n,h=random(i),s=armor?1.67:2.01
    const radius=cage?s+.37*sin(a*3):s
    const top=armor?3.02+1.38*abs(sin(a)):cage?2+2.49*h:3.34+1.8*h
    const foot=armor?top-1.6-.61*h:.17
    panel('ice',5,7,(u,v)=>{
      const q=tau*u,d=(.25+h*.27)*(1.-abs(v-.31)/.7)
      const reach=radius+.43*v+.11*cos(q)-(!cage&&!armor?1.45*v*v:0)
      return [reach*sin(a)+d*cos(q),foot+(top-foot)*v,reach*cos(a)+d*sin(q)]
    },armor?8:7,armor?.55:cage?.38:.57)
    if(!armor&&(!cage||i%3===0))jewel(radius*sin(a),.66,radius*cos(a),.22,.65,'ice',7,4)
  }
  ring(armor?1.49:2.31,.124,.11,0,0,6,'ice')
}

export function bark({panel,random,ring}){
  for(let i=0;i<15;i++){
    const start=tau*i/15,h=random(i)
    for(let branch=0;branch<3;branch++)panel(branch?'silk':'bone',5,21,(u,v)=>{
      const t=branch?.39+.61*v:v
      const width=(u-.5)*(branch?.25:.63)*pow(1-v,.54)
      const twist=start+1.41*t+sin(t*12.+start)*.09+width+(branch?(branch-1.5)*v*1.74:0)
      const w=2.2-.84*sin(t*PI*1.41)-.89*t+(branch?v*.35:0)+.16*sin(u*PI)
      return [sin(twist)*w,.08+t*(3.92+h*1.31),cos(twist)*w]
    },8,branch?.7:.97)
  }
  ring(1.96,.14,.12)
}
