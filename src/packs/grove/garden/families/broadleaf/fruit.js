import {at,circle,forked,spiral,spray,stalk,trunk,twig} from './growth.js'

function appleSpur(g,from,a,radius){
  const bearing=a+g.spread(.39)
  const tip=twig(g,from,bearing,radius*.67,-radius*.39,.018,{bend:.03,flex:.66})
  spray(g,tip,bearing+.93,.23,-.04,.13,{count:4,shade:-.08})
  const count=g.count(1,2)
  for(let i=0;i<count;i++){
    const side=count===1?0:(i-.5)*.184
    const apple=stalk(g,tip,bearing,g.between(.13,.21),side)
    const color=g.pick(['#ca2f32','#cf2830','#e1492e','#a52236','#ea653a'])
    g.accent(apple,g.between(.061,.086),{form:'fruit',color,axis:[g.spread(.23),-1,g.spread(.25)],aspect:.94,flex:.77})
  }
}

export function apple(g){
  const radius=g.between(.141,.188)*[.68,1,1.26][g.stage]
  const stem=trunk(g,[.78,1.14,1.52,1.99,2.43,2.91],radius,{lean:.36,bow:.26,flare:.73})
  const turn=g.between(0,circle),n=g.count(5,6)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+i*spiral+g.spread(.33),start=stem[Math.floor(t*4.25)]
    const reach=(1.92-.58*t)*g.between(.89,1.13)*(.82+.18*g.stage)
    const lift=g.between(1.02,1.36),side=g.pick([-1,1])*g.between(.19,.42)
    const elbow=at(start,a,reach*.34,lift*.47,-side*.28)
    const fork=at(start,a,reach*.57,lift*.92,side*.44)
    const joint=at(start,a,reach*.79,lift,side)
    const tip=at(start,a,reach,lift-.2*g.stage+g.spread(.15),side*.68)
    const base=radius*(.54-.25*t),shade=t*.19-.12
    g.branch([start,elbow,fork,joint,tip],base,.02,{flex:.37,flare:.19})
    const size=g.between(.64,.89)
    g.cloud(tip,[size*1.04,size*.65,size*.83],{form:'round',turn:a,shade,tilt:-.27})
    const b=a-Math.sign(side)*1.09
    const [low,edge]=forked(g,joint,b,size*1.04,g.between(-.19,.28),base*.43,-Math.sign(side),{bend:.18})
    g.cloud(low,[.61,.39,.51],{turn:b,tilt:-.26,form:'round',shade:shade-.05})
    g.cloud(edge,[.44,.32,.54],{turn:b+.76,tilt:.13,form:'round',shade:shade-.08})
    const [up,inner]=forked(g,fork,a+Math.sign(side)*.97,.77,g.between(.57,1.04),base*.59,Math.sign(side),{bend:-.14})
    g.cloud(up,[.77,.52,.67],{turn:a,shade:shade+.13,tilt:.31})
    g.cloud(inner,[.68,.46,.56],{turn:b,shade:shade+.04,tilt:-.17})
    spray(g,up,a+.38,.24,g.between(.41,.6),.17,{count:6,shade:.04})
    spray(g,low,b,.59,-.09,.16,{count:7,shade})
    if(i<=g.stage*5){
      appleSpur(g,tip,a+.41,size)
      appleSpur(g,tip,a-.47,size)
      appleSpur(g,low,b,.59)
      if(i%2===0)appleSpur(g,up,a,.74)
    }
  }
  g.cloud(stem[5],[.86,.68,.91],{shade:.08,form:'round'})
  const [cap,side]=forked(g,stem[4],turn+1.6,.47,1.51,radius*.31,1,{bend:-.09})
  g.cloud(cap,[.84,.61,.8],{turn,tilt:.16,shade:.13})
  g.cloud(side,[.77,.49,.61],{turn:turn+.96,tilt:-.27,shade:.02})
  for(let i=0;i<3;i++){
    const a=turn+i*spiral
    const tip=twig(g,stem[4],a,g.between(.63,1.02),g.between(.72,1.13),.04)
    g.cloud(tip,[.69,.43,.58],{turn:a,shade:.16,tilt:.19})
    spray(g,tip,a,.42,.41,.19,{count:6})
  }
}

function pearSpur(g,node,a,radius){
  const spur=twig(g,node,a,radius*.73,-radius*.44,.018,{flex:.61})
  const drop=g.between(.19,.28)
  const end=at(spur,a,.27*drop,-drop)
  const size=g.between(.068,.091),color=g.pick(['#ddad31','#d19533','#bbac38','#e4c04b'])
  const neck=at(end,a,-size*.08,size*.76)
  g.branch([spur,at(spur,a,.14*drop,-drop*.31),neck,end],.009,.005,{bark:'green',flex:.77})
  g.accent(end,size,{form:'fruit',color,aspect:1.04,axis:[0,-1,0],flex:.77})
  g.accent(neck,size*.66,{form:'fruit',color,aspect:1.34,axis:[0,-1,0],flex:.77})
  spray(g,spur,a+.95,.22,-.04,.12,{count:5})
}

// Short fruiting branches fill in the space between several upright leaders.
export function pear(g){
  const r=g.between(.129,.166)*[.73,1,1.26][g.stage],top=g.between(5.25,5.78)
  const stem=trunk(g,[1.12,1.75,2.54,3.41,4.33,top],r,{lean:.26,bow:.16,flare:.67})
  const turn=g.between(0,circle),n=g.count(7,8)+g.stage*2
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.18)
    const start=stem[Math.floor(t*4.95)]
    const reach=(1.51-.69*t)*g.between(.87,1.14)*(.79+.17*g.stage)
    const rise=g.between(1.27,1.89),side=g.spread(.21)
    const fork=at(start,a,reach*.51,rise*.28,side*.57)
    const elbow=at(start,a,reach*.88,rise*.59,side)
    const tip=at(start,a,reach,rise,side*.69)
    const base=r*(.48-.24*t),shade=t*.21-.11
    g.branch([start,fork,elbow,tip],base,.018,{flex:.45})
    const size=g.between(.58,.8)*(1-.24*t)
    g.cloud(tip,[size*.82,size*1.21,size*.89],{turn:a,tilt:-.36,shade:shade+.08})
    if(i%2===0)g.cloud(elbow,[.59,.78,.62],{turn:a,tilt:-.31,shade:shade-.1})
    const sign=g.pick([-1,1]),b=a+sign*g.between(.67,1.17)
    const [low,inner]=forked(g,fork,b,.79,g.between(.52,.98),base*.56,sign,{bend:-.12})
    g.cloud(low,[.74,.51,.61],{turn:b,shade,tilt:.36})
    g.cloud(inner,[.54,.58,.47],{turn:b+sign,shade:shade-.09,tilt:-.44})
    const [edge,sideTip]=forked(g,elbow,a,size*.59,g.between(.14,.49),base*.45,-sign)
    g.cloud(edge,[size,size*.73,size*.82],{turn:a,tilt:.17,shade:shade-.05})
    g.cloud(sideTip,[.49,.46,.42],{turn:a-sign,tilt:-.23,shade:shade-.1})
    spray(g,tip,a,.19,size*1.31,.16,{count:7,shade:.11})
    spray(g,low,b,.58,.27,.15,{shade})
    if(i<=g.stage*6){
      pearSpur(g,edge,a+.51,size)
      pearSpur(g,edge,a-.52,size)
      pearSpur(g,low,b,.64)
    }
  }
  g.cloud(stem[5],[.68,.91,.7],{shade:.14})
  // Young fruiting wood rises in the gaps left by the main leaders.
  for(let i=0;i<5;i++){
    const a=turn+i*spiral-.92,shade=i*.04-.14
    const [high,low]=forked(g,stem[1+Math.floor(i*.57)],a,.83,1.28,r*.26,1,{bend:-.09})
    g.cloud(high,[.66,.86,.61],{turn:a,tilt:-.25,shade:shade+.07})
    g.cloud(low,[.6,.66,.54],{turn:a+.94,tilt:-.37,shade})
  }
  for(let i=0;i<4;i++){
    const a=turn+i*spiral
    const [tip,spur]=forked(g,stem[4],a,g.between(.43,.72),top-stem[4][1]+g.spread(.19),.037,1)
    g.cloud(tip,[.46,.63,.42],{turn:a,tilt:-.32,shade:.13})
    g.cloud(spur,[.51,.64,.53],{turn:a+.94,tilt:-.22,shade:.05})
    spray(g,tip,a,.24,g.between(.49,.81),.17,{count:7,shade:.15})
  }
}
