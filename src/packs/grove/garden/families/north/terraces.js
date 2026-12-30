import {across,cone,curve,golden,join,offset,turn} from './bough.js'

// Fan the young shoots out from a real terminal bud. Light traces the
// upward curl of the tips while the joint below stays in the wash.
function needles(g,tip,a,rx,ry,rz,shade,tilt,style){
  const pine=style==='pine',count=pine?3:2
  const reflected=pine&&(tilt<0||shade<-.17)
  const color=reflected?'#3c7834':undefined
  const tone=reflected?shade*.43+.061:shade
  g.cloud(tip,[rx,ry,rz],{form:'needle',tilt,turn:-a,shade:tone,color,density:pine?1.03:.91,openCore:true})
  for(let i=0;i<count;i++){
    const theta=(i/(count-1)-.5)*(pine?2.16:1.56)+g.spread(.22)
    const b=a+theta
    const radius=rx*rz/Math.hypot(rx*Math.sin(theta),rz*Math.cos(theta))
    const rise=ry*g.between(-.26,.5)+radius*tilt
    const elbow=offset(tip,b+g.spread(.15),radius*.64,rise-ry*.25)
    const end=offset(tip,b,radius*g.between(.96,1.27),rise+ry*g.between(.19,.62))
    g.spray([tip,elbow,end],Math.min(rx,rz)*g.between(.48,.73),{
      form:'needle',style,count:pine?10:8,side:across(b),shade:tone+.064,
      color:reflected&&i!==1?'#588d3b':undefined,flex:g.between(.67,.92)})
  }
  if(!pine&&Math.sin(a*4.67)>.17){
    const b=a+.51,head=offset(tip,b,rx*.26,ry*.76)
    const top=offset(head,b+.17,rx*.13,ry*.56)
    g.spray([tip,head,top],rz*.41,{form:'needle',style,count:8,side:across(b),
      flex:.88,shade:.13+shade*.36,color:'#53967a'})
  }
}

// The buried flutes and the smaller side roots share an elbow. Their
// height follows the local ground plane, also on a short tilted stem.
export function rootedLeader(g,line,base,tip,bark='bark'){
  const at=curve(line)
  g.branch(line,base,tip,{ancient:true,sculpt:true,flare:.47,flex:.05,bark})
  for(let i=0;i<4;i++){
    const a=turn*i/4+g.spread(.36),reach=base*g.between(2.4,4.24)
    const swell=g.between(.94,1.22),rise=base*g.between(.48,.92),twist=g.spread(.52)
    const start=at(g.between(.085,.132))
    const knee=offset(line[0],a,base*swell,rise+.047)
    const toe=offset(line[0],a+twist*.28,reach*.64,.098)
    const end=offset(line[0],a+twist,reach,-base*.28)
    const r=base*(.76+.08*Math.cos(i))
    g.branch([start,knee,toe,end],r,r*.09,{
      bark:'root',ancient:true,profile:[r,r*.82,r*.48,r*.09],flex:0})
    const fork=a+(i%2?.87:-.91)
    const split=offset(knee,fork,base*1.31,-knee[1]+base*.26)
    const heel=offset(split,fork+.41,base*1.49,-split[1]-.077)
    g.branch([knee,split,heel],r*.66,r*.074,{bark:'root',ancient:true,flex:0})
  }
  return at
}

// A long bare elbow forks above the trunk, then successive short leaders
// climb to the dome. A broken rim leaves views down between the ribs.
export function umbrella(g,at,h,phase){
  const {stage,between,spread}=g,n=5+stage
  const spreadRadius=2.78+.38*stage
  for(let i=0;i<n;i++){
    const a=phase+turn*(i+spread(.11)+.075*Math.sin(i*3.1+phase))/n
    const sweep=i%2?1:-1
    const angle=a+(.34+.10*Math.cos(a*2.7))*sweep
    const light=Math.cos(a-.48)
    const level=.31*Math.cos(2*a+phase)+.21*light+spread(.23)
    const radius=spreadRadius*between(.91,1.12)
    const root=at(between(.49,.715))
    const drop=h-root[1]+level
    const crook=offset(root,a-.16*sweep,radius*.21,.44*drop)
    const fork=offset(root,a-.085*sweep,radius*.57,.66*drop)
    const elbow=offset(root,a+.025*sweep,radius*.81,.80*drop)
    const tip=offset(root,a,radius,drop)
    const girth=between(.106,.139)+stage*.007
    g.branch([root,crook,fork,elbow,tip],girth,.026,{
      profile:[girth,girth*.79,girth*.66,girth*.37,.026],flex:.32})
    const r=between(.95,1.18)
    const tint=.193*light+.19*level-.027
    needles(g,tip,a,.95*r,(.62+.11*Math.cos(a*3.1))*r,.99*r,tint+.097,.13,'pine')
    const second=offset(root,angle,radius*between(.81,1.03),drop+spread(.28)-.13)
    const bend=offset(join(fork,second,.52),angle+sweep,.17,-.17)
    g.branch([fork,bend,second],.068,.016,{flex:.5})
    needles(g,second,angle,.83*r,.56*r,.73*r,tint-.044,.20,'pine')
    const low=offset(elbow,a-sweep*1.12,r*1.14,-.38+spread(.23))
    g.branch([elbow,offset(elbow,a-sweep*1.36,r*.47,-.33),low],.048,.014)
    needles(g,low,a-.68*sweep,.85*r,.413*r,.66*r,tint-.124,-.12,'pine')
    const edge=offset(low,a+sweep*.21,r*.56,-.27)
    const bud=offset(edge,a+sweep*.51,r*.31,.11)
    g.spray([low,edge,bud],r*.43,{form:'needle',style:'pine',count:12,side:across(a),
      flex:.88,shade:.067,color:'#679d4e'})
    if(i%2===0){
      const under=offset(fork,a-sweep*1.47,.65,-.08)
      const tip=offset(under,a-.24*sweep,.69,.07)
      g.branch([fork,under,tip],.047,.015,{flex:.42})
      g.cloud(tip,[.77,.346,.59],{form:'needle',openCore:true,turn:-a,shade:-.067,
        tilt:.14,density:.86,color:'#4f8437'})
    }
    if(i%3!==1){
      const high=offset(fork,a+sweep*.98,r*.56,h+.53+level-fork[1])
      g.branch([fork,join(fork,high,.54),high],.052,.012)
      needles(g,high,a+.42*sweep,.83*r,.62*r,.77*r,tint+.13,.15,'pine')
    }
    // Side shoots sometimes join two lobes at a lower, cooler value. A
    // few deep notches are left open all the way down to the old wood.
    if(i!==1){
      const inwards=offset(bend,a+sweep*1.46,between(.31,.82),spread(.28))
      const bud=offset(inwards,a+sweep*.98,.28,.28)
      g.branch([bend,inwards,bud],.041,.014,{flex:.61})
      needles(g,bud,a+sweep*1.14,.83*r,.49*r,.56*r,tint-.217,.11,'pine')
    }
    const spur=offset(bend,angle+.42,r*.27,-.11)
    g.branch([bend,spur],.024,.012)
    cone(g,spur,-1,.081)
  }
  // A low tier of shadowed fans link the rim to the inner canopy
  // without sealing the little shafts between the upper boughs.
  for(let i=0;i<3;i++){
    const a=phase+.77+i*2.15,root=at(.62+.083*i)
    const knee=offset(root,a-.23,.87,(h-root[1])*.61)
    const tip=offset(knee,a+.21,between(.74,1.14),h-knee[1]-.31+spread(.28))
    g.branch([root,knee,tip],.063,.017,{flex:.4})
    needles(g,tip,a,.84,.53,.76,-.235+.056*Math.cos(a),.12,'pine')
  }
  // An off-centre cap crowns the leader. A younger stem below it catches
  // sky light through the space between the outer branches.
  for(let i=0;i<4;i++){
    const a=phase+.63+i*1.69
    const root=at(.74+.062*i)
    const tip=offset(root,a,between(.78,1.34),h-root[1]+.72+.35*Math.cos(a-phase-.91)+spread(.35))
    g.branch([root,offset(root,a-.27,.49,(tip[1]-root[1])*.51),tip],.069,.016)
    needles(g,tip,a,1.08,.79,.92,.21*Math.cos(a-.5),.18,'pine')
    if(i===0||i===2){
      const shoot=offset(tip,a+1.17,.82,i?-.48:-.19)
      g.branch([tip,join(tip,shoot,.57),shoot],.036,.013)
      needles(g,shoot,a+1.17,.91,.65,.82,.162,.09,'pine')
    }
  }
  needles(g,at(1),phase,1.14,.91,1.24,.032,.08,'pine')
}

// Short upright shoots grow from an old, almost horizontal cedar bough.
// Their plane follows the local sag, with a second branch above or below
// the parent shelf rather than a stack of concentric rings.
export function platforms(g,at,h,phase){
  const {stage,between,spread}=g,n=8+stage
  const side=g.pick([-1,1]),lean=between(.14,.28)
  for(let i=0;i<n;i++){
    const u=i/(n-1)
    const direction=phase+i*golden+spread(.21)
    // Branches that pass the second leader turn away from its shadow.
    const gap=direction-phase-side*1.26
    const angle=direction+.37*Math.sin(gap)*Math.max(0,1.3*Math.cos(gap))
    const turnOut=side*(i%3===0?1:-1)
    const root=at(.237+u*.623+spread(.041))
    const r=(3.28+.28*stage)*between(.79,1.19)*(1-.4*u*u)
    const rise=between(.03,.93)+u*.29
    // A long platform sags beyond the shoulder, then curls up again at
    // the fork. The youngest and the steepest arms carry less weight.
    const lift=between(.16,.48)
    const sag=Math.max(0,.35-Math.abs(lift-.23*rise))*(r/3.5)*(1-u*.31)
    const shoulder=offset(root,angle-.24*turnOut,r*.23,lift+sag*.46)
    const elbow=offset(root,angle+.105*turnOut,r*.55,rise*.58+.096*Math.sin(2.7*i)-sag*.84)
    const wrist=offset(root,angle+.059*turnOut,r*.79,rise*.62-.082-sag*.23)
    const tip=offset(root,angle,r,rise)
    const base=(.143+.015*stage)*(1-.50*u)
    g.branch([root,shoulder,elbow,wrist,tip],base,.024,{
      profile:[base,base*.85,base*.58,base*.37,.024],flex:.32+.064*u})
    const t=.21*Math.cos(angle-.48)+.25*u-.18
    const s=between(.78,1.13)*(.97+.063*stage)
    const w=between(.337,.496)
    needles(g,tip,angle,1.09*s,w,.67*s,t+.068,.16,'cedar')
    if(i%3===1||r>3.64){
      const dir=angle-turnOut*.89
      const p=offset(shoulder,dir,.44,.14+sag*.34)
      const q=offset(p,dir+turnOut*.52,.66,.17+sag*.45)
      g.branch([shoulder,p,q],base*.46,.011)
      g.cloud(q,[.71,w*.74,.52],{form:'needle',openCore:true,turn:-dir,shade:t-.032,tilt:.15})
      g.spray([q,offset(q,dir,.49,.08),offset(q,dir+.21,.76,.25)],.46,{
        form:'needle',style:'cedar',side:across(dir),count:11,flex:.79,shade:t+.11})
    }
    for(const dir of [-1,1]){
      const arm=angle+dir*between(.83,1.18)
      const late=dir===turnOut,origin=late?wrist:elbow
      const len=r*(late?.328:.432)
      const y=between(.12,.51)-(late?.21:.018)
      const bend=offset(origin,arm+dir*.21,len*.56,y*.32)
      const end=offset(origin,arm,len,y)
      g.branch([origin,bend,end],.064-.023*u,.013,{flex:.42})
      needles(g,end,arm,s*(late?.79:.98),w*between(.68,1.02),s*(late?.46:.59),t+spread(.068),lean*.58,'cedar')
      if(!late&&i%3!==2){
        const spur=offset(bend,angle-.42*dir,.58,.34+spread(.13))
        g.branch([bend,spur],.033,.013)
        needles(g,spur,angle,.63,w*.92,.66,t+.042,-.062,'cedar')
        if(i>n*.36){
          const stalk=offset(bend,angle,.07,.155)
          g.branch([bend,stalk],.023,.008)
          cone(g,stalk,1,.083,'#99743c')
        }
      }
    }
    const a=angle-.68*turnOut
    const bud=offset(elbow,a,r*.18,w*.92+spread(.11))
    g.branch([elbow,join(elbow,bud,.49),bud],.045,.014)
    needles(g,bud,a,.78*s,w,.58*s,t-.067,.12,'cedar')
    if(i%3!==1){
      const fork=offset(shoulder,angle+turnOut*1.21,.66,.18)
      const point=offset(fork,angle+.17,.52,.36)
      g.branch([shoulder,fork,point],base*.53,.016)
      needles(g,point,angle,.77,w,.48,t-.075,.102,'cedar')
    }
  }
  // A secondary leader grows out beside the main trunk. The outer
  // shoulder stays attached while the divided crown sways in the wind.
  const a=phase+side*1.26
  const root=at(.32+spread(.023))
  const fork=offset(root,a+.22,.78,h*.168)
  const saddle=offset(fork,a-.23,.62,h*.159)
  const cap=offset(saddle,a+.44,.51,h*.168)
  const width=.126+.016*stage
  g.branch([root,offset(root,a,.29,.63),fork,saddle,cap],width,.036,{
    profile:[width,width*.82,width*.74,.078,.036],flex:.23})
  for(const [i,p] of [fork,saddle,cap].entries()){
    const b=a+side*(i===0?-.75:i===1?.83:-.23)
    const elbow=offset(p,b-.27,.77,.31)
    const tip=offset(elbow,b,between(.64,1.04),.22)
    const bud=offset(elbow,b+.93,.69,.08)
    g.branch([p,elbow,tip],.071,.015,{flex:.4})
    g.branch([elbow,bud],.034,.015)
    const tone=.093*i-.182+.09*Math.cos(b)
    needles(g,tip,b,.93,.439,.61,tone,.11,'cedar')
    needles(g,bud,b+.93,.71,.37,.57,tone-.068,.08,'cedar')
    if(i>0)needles(g,p,b,.74,.46,.64,tone-.094,.13,'cedar')
  }
  for(let i=0;i<4;i++){
    const a=phase+1.57*i+spread(.35),p=at(.79+.065*i)
    const r=between(.61,1.24)
    const bend=offset(p,a+.25,.45*r,(h-p[1])*.68)
    const q=offset(p,a,r,h-p[1]+spread(.25))
    g.branch([p,bend,q],.057,.017)
    needles(g,q,a,.81,.403,.61,.193*Math.cos(a-.42)+.026,.08,'cedar')
  }
  needles(g,at(1),phase,.77,.62,.81,.106,.12,'cedar')
}
