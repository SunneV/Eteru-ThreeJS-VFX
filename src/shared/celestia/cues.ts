const {PI,cos,sin,abs}=Math,tau=PI*2
const both=[-1,1]

function wings({flare,lance},name){
  const dark=name==='void'
  for(const s of both){
    const size=dark?7:13
    for(let i=0;i<size;i++){
      const f=i/(size-1)
      const a=[s*(.14+.92*(1-f)),2.42+.59*(1-f),.25*(f-.5)]
      const b=[s*(1.12+2.03*cos(f*1.52)+.22*sin(f*PI)),1.09+3.99*(1-f)+.31*sin(f*tau),-.22-.69*sin(f*PI)]
      // Feathers further back hang behind the front edge.
      const motion=14+.5*f
      lance(a,b,dark?.47:.19,dark?2:1,motion,{bow:s*.51,depth:.51,bias:f*.088})
      if(dark)lance(a,b,.038,0,motion,{bow:s*.51,depth:.48,bias:f*.088})
      else if(i%2===0)lance([s*.09,2.4,.37],[b[0]*.7,b[1]*.77+.38,.54],.116,1,motion,{bow:s*.25,depth:.23})
    }
    lance([s*.05,2.33,0],[s*3.13,5.08,-.24],.13,0,14,{bow:s*.91,depth:.42})
  }
  flare(0,2.4,0,.68,14)
}

// A flock is single feathers, each on its own way. A fan is one row of them, 0
// on the left to 22 on the right, that opens and closes from the middle.
function flock({lance,random},name){
  const free=name==='flock'
  for(let i=0;i<23;i++){
    const a=i/22*2.85-1.42
    const x=free?(random()-.5)*6.9:.33*sin(a),y=free?.27+random()*3.86:1.04
    const X=free?x+.56*sin(i):3.36*sin(a),Y=free?y+.91:1.17+3.67*cos(a)
    lance([x,y,.33*cos(i)],[X,Y,-.37*cos(i*.68)],free?.107:.194,1,(free?16:15)+i/32,{bow:.21*cos(i*2),depth:.34})
  }
}

function altar({line,oval,poly}){
  for(const R of [1.32,2.08,2.34])oval([0,.106,0],[R,0,R],.05,{motion:1})
  poly(7,2.03,.12,{rotation:.17,width:.047,motion:1,flat:true,skip:3})
  for(let i=0;i<24;i++){
    const a=tau*i/24
    line([1.76*cos(a),.12,1.76*sin(a)],[1.97*cos(a),.12,1.97*sin(a)],.04,5,1)
  }
}

function basin({path},name){
  const flat=name==='basin'
  for(let i=0;i<4;i++)path(106,flat?.115:.18,0,1,u=>{
    const a=i*PI/2+u*(flat?9:6.79),R=flat?.16+u*2.36:.73+sin(PI*u)*.82
    return [R*cos(a),flat?.11+.39*(1-u):.1+5.33*u,R*sin(a),sin(PI*u)]
  })
}

function tide({path}){
  for(let i=0;i<6;i++)path(90,.114+i*.022,3,7,u=>{
    const a=u*tau,R=1.84+i*.29
    return [R*cos(a),.16+.25*i+.27*cos(3*a+i*.48),R*sin(a),.6+.43*sin(8*a)]
  })
}

function lilies({path}){
  for(let i=0;i<14;i++){
    const a=tau*i/14
    path(26,.29,1,1,u=>{
      const R=1.96*sin(u*1.6)
      return [R*cos(a),.08+(1.45+.56*(i%2))*u*u,R*sin(a),sin(u*PI)]
    })
  }
}

function hands({lance},name){
  const jaws=name==='wolf'
  for(const s of both)for(let i=0;i<7;i++){
    const f=i/6
    if(jaws)lance([(f-.5)*4,2.5+s*(1.64-.6*abs(f-.5)),0],[(f-.5)*3.56,2.5+s*(.82-.7*(i%2)),0],.21,5,8,{bow:.12*s,depth:.46})
    else lance([s*(.35+.3*f),.13,-1+2*f],[s*(1.08+f),1.69+f*2.3,-1+2*f],.161,5,17+.5*f,{bow:s*(1.2-.46*f),depth:.34})
  }
}

function fault({bolt,flare,random}){
  for(let i=0;i<12;i++){
    const a=tau*i/12,R=2.2+random()*1.55
    bolt([0,.09,0],[R*cos(a),.082,R*sin(a)],.038,7,.35)
  }
  flare(0,.13,0,1.7)
}

function tree({lance}){
  for(const s of both){
    lance([0,.12,0],[s*.39,4.26,-.46],.13,0,4,{bow:.27*s,depth:.3})
    for(let i=0;i<8;i++){
      const y=.53+i*.39
      const x=s*(2.43-.16*i)
      lance([0,y,0],[x,y+1.6,cos(i)],.076,0,4,{bow:s*.4,depth:-.23})
      lance([x*.57,y+.55,cos(i)*.63],[x*.65,y+1.74,cos(i)],.17,1,4,{bow:s*.19,depth:.11})
    }
  }
}

function shrine({lance,oval}){
  for(let i=0;i<8;i++){
    const a=tau*i/8,R=2.12,X=R*cos(a),Z=R*sin(a),H=2.94+.72*cos(i*PI)
    lance([X,.11,Z],[X,H,Z],.2,5,1)
    oval([X,H,Z],[.3,0,.3],.04,{motion:1})
  }
}

function steps({line,oval}){
  for(let i=0;i<8;i++){
    const x=-2.72+i*.76,y=.13+i*.49,z=1.44-i*.4
    oval([x,y,z],[.67,0,.43],.074,{motion:4})
    line([x-.57,y,z],[x+.57,y,z],.086,2,4)
  }
}

function arch({lance,line,oval}){
  for(const s of both){
    line([s*1.83,.08,-.4],[s*1.83,3.38,-.4],.11,5)
    oval([0,3.38,-.4],[1.84,1.84,0],.09,{angle:PI})
    lance([s*2.18,.15,-.6],[0,5.73,-.6],.14,1,0,{bow:s*.97,depth:.31})
  }
}

function nest({oval,path},name){
  const glass=name==='hour'
  for(let i=0;i<12;i++)path(44,.069,glass?5:0,1,u=>{
    const a=tau*i/12+u*(glass?2.88:.84),R=glass?.11+1.84*abs(2*u-1):.28+1.69*sin(u*PI)
    return [R*cos(a),.28+4.81*u,R*sin(a)]
  })
  for(const h of [.3,5.1])oval([0,h,0],[glass?2.12:.51,0,glass?2.12:.51],.09,{skin:5})
}

function crown({lance,oval}){
  oval([0,3.12,0],[1.63,0,1.63],.105,{skin:5,motion:1})
  for(let i=0;i<15;i++){
    const a=i*tau/15
    lance([1.63*cos(a),3.12,1.63*sin(a)],[2.13*cos(a),4.09+.59*cos(a*5),2.13*sin(a)],.21,5,1)
  }
}

function spear({lance,line}){
  line([-1.63,.15,0],[1.32,4.55,-.52],.081,5,6)
  lance([1,4.19,-.49],[2.11,5.82,-.63],.267,5,6)
  for(const s of both)lance([1.27,4.49,-.5],[1.27+s*.78,4.49-s*.51,-.5],.11,1,6)
}

function bow({lance,line}){
  for(const s of both){
    lance([1.26,2.65,0],[-.65,2.65+s*2.46,0],.151,1,0,{bow:.31,depth:.16})
    line([-.65,2.65+s*2.46,0],[-2.23,2.65,.13],.033)
  }
  line([-2.23,2.65,.13],[2.35,2.65,0],.055,5,6)
  lance([1.39,2.65,0],[2.72,2.65,0],.162,5,6)
}

function blades({flare,lance,line},name){
  const metal=name==='blades'
  for(let i=0;i<(metal?12:8);i++){
    const a=tau*i/(metal?12:8),X=cos(a),Y=sin(a)
    const R=metal?2.33:2.73-.88*(i%2)
    lance([X*(metal?.88:0),2.67+Y*(metal?.88:0),0],[X*R,2.67+Y*R,0],metal?.128:.084,metal?5:0,2,{bow:metal?.29:0,depth:metal?.31:0})
    if(metal)line([X-.21*Y,2.67+Y+.21*X,0],[X+.21*Y,2.67+Y-.21*X,0],.041,5,2)
  }
  flare(0,2.67,0,.84)
}

function sun({flare,lance,oval,random},name){
  const dark=name==='eclipse'
  const R=dark?1.54:1.21
  oval([0,2.61,-.31],[R,R,0],.119,{motion:2})
  flare(0,2.61,-.42,dark?1.56:2.03,dark?9:0)
  for(let i=0;i<28;i++){
    const a=tau*i/28,r=R*(1.19+.44*random())
    lance([R*cos(a),2.61+R*sin(a),-.3],[r*cos(a+.095),2.61+r*sin(a+.095),-.34],dark?.037:.078,dark?3:0,2)
  }
}

function rose({oval,poly}){
  for(let i=0;i<9;i++){
    const a=i*tau/9
    oval([1.17*cos(a),2.56+1.17*sin(a),0],[1.013,.44,.49],.079,{motion:2,roll:a})
  }
  poly(9,1.14,2.56,{width:.043,skip:2})
}

function moon({line,oval},name){
  const cres=name==='moon'
  oval([0,2.56,.23],[2.03,2.03,0],cres?.53:.317,{skin:cres?2:5,motion:cres?0:2,start:cres?.97:.76,angle:cres?4.49:3.47})
  if(!cres)line([-1.93,2.4,.14],[2.36,.32,.11],.06,5,2)
}

function sphere({flare,oval}){
  for(let i=0;i<5;i++){
    const a=i*PI/5
    oval([0,2.58,0],[2.15,.82,1.09],.073,{motion:1,roll:a})
    flare(2.15*cos(a),2.58+2.15*sin(a),0,.41,1)
  }
}

function shield({line,poly}){
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const x=.83*i,y=(j+.5*abs(i%2))*.97
    if(x*x+y*y>4.17)continue
    const z=1.36-.19*(x*x+y*y)
    poly(6,.548,2.61+y,{width:.031,motion:0,z,x})
    line([x-.37,2.61+y,z],[x+.37,2.61+y,z],.44,2)
  }
}

function harp({lance,line}){
  for(const s of both)lance([0,.52,0],[s*1.47,4.95,0],.16,5,0,{bow:s*1.01,depth:.26})
  for(let i=-6;i<=6;i++){
    const x=i*.224
    line([x,.67+abs(x)*.73,.12],[x,4.34+.3*cos(x*3.71),.12],.021,0)
  }
  line([-1.77,4.33,0],[1.77,4.33,0],.086,5)
}

function books({line}){
  for(let i=0;i<11;i++){
    const a=i*tau/11,x=1.96*cos(a),z=1.96*sin(a),y=2.47+.96*sin(a*2.)
    line([x-.32,y,z],[x+.32,y,z],.49,2,1)
    for(let j=-2;j<=2;j++)line([x-.19,y+.132*j,z+.031],[x+.19,y+.132*j,z+.031],.018,0,1)
  }
}

function chains({oval}){
  for(const s of both)for(let i=-7;i<=7;i++){
    oval([i*.419,2.51+s*i*.291,.17*sin(i)],[.31,i%2?.129:.058,.12],.039,{skin:5,motion:2,roll:s*.62})
  }
}

function smite({flare,lance}){
  for(let i=-5;i<=5;i++){
    const x=.129*i
    lance([x,6.41,0],[x*.41,.035,0],i===0?.292:.072,i%2?3:0,3,{bow:.04*i,depth:.13*sin(i)})
  }
  flare(0,.26,0,1.71)
}

function storm({bolt}){
  for(let i=0;i<9;i++){
    const a=i*tau/9
    bolt([.62*cos(a),5.62,.62*sin(a)],[2.81*cos(a),.12,2.81*sin(a)],.04,3,.89)
  }
}

function rip({bolt}){
  for(const s of both){
    bolt([-.79,.18,0],[.73,5.36,0],.093,0,.67)
    for(let i=0;i<5;i++)bolt([0,2.66,.08],[s*(.48+i*.34),.6+i*.91,-.14],.032,7,.51)
  }
}

function comet({flare,lance}){
  for(let i=-5;i<=5;i++)lance([-3.37,5.99,i*.21],[.64,.51,0],i===0?.26:.103,i%2?0:3,3,{bow:-.74+.08*i,depth:.37})
  flare(.57,.48,0,1.4,3)
}

function cross({lance}){
  for(const s of both)lance([-s*2.48,.46,-.25],[s*2.48,4.95,.35],.146,0,6)
}

function arrow({lance,random},name){
  const shots=name==='arrow',vapour=name==='veil'
  for(let i=0;i<(vapour?37:24);i++){
    const x=vapour?(i-18)*.126:(random()-.5)*5.89,y=.11+random()*.91,z=random()*2.49-.74
    const a=shots?1.31+random():random()*.42
    lance([x-a,y+(shots?1.86:vapour?4.12:.29),z],[x,y,z],shots?.06:vapour?.119:.04,vapour?3:0,name==='embers'?4:3,{bow:vapour?.19:0,depth:.16,bias:random()*.11})
  }
}

export const cues={
  wings,void:wings,
  flock,feathers:flock,
  altar,
  basin,spiral:basin,
  tide,
  lilies,
  hands,wolf:hands,
  fault,
  tree,
  shrine,
  steps,
  arch,
  nest,hour:nest,
  crown,
  spear,
  bow,
  blades,star:blades,
  sun,eclipse:sun,
  rose,
  moon,sickle:moon,
  sphere,
  shield,
  harp,
  books,
  chains,
  smite,
  storm,
  rip,
  comet,
  cross,
  arrow,embers:arrow,veil:arrow
}
