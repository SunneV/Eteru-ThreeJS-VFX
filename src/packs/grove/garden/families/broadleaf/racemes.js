import {at,circle,forked,spiral,spray,tangent,trunk,twig} from './growth.js'

const violet=['#9469cc','#b296eb','#c4a4ef','#8660be','#b882d4','#c69ae2']
const yellow=['#ffdc2f','#f6bd1c','#ffca23','#ffe361','#eda61d']

function raceme(g,from,a,length,width,palette,full=false){
  if(g.refined)length=Math.min(length,from[1]*.83)
  const reach=g.between(.03,.24),sway=g.spread(.13)
  const curl=g.refined?.21*(g.detail()-.41):0
  const shoulder=at(from,a,reach*.71+curl,-length*.25,sway*.31)
  const belly=at(from,a,reach+curl*.4,-length*.56,sway*.51)
  const tip=at(from,a,reach+g.spread(.11),-length,sway)
  const color=g.pick(palette)
  if(g.refined){
    const gold=palette===yellow
    const count=Math.floor(length*(gold?14:12)+(full?5:3))
    g.spray([from,shoulder,belly,tip],width,{
      form:'bloom',botany:gold?'gold':'violet',count,color,side:tangent(a),flex:g.between(.87,.99)
    })
    return
  }
  if(full){
    g.branch([from,shoulder,belly],.009,.004,{flex:.76,bark:'green'})
    g.cloud(shoulder,[width*.57,length*.24,width*.53],{
      form:'bloom',color,tilt:.09,turn:a,density:.84,flex:.79,shade:-.02
    })
  }
  g.spray([from,shoulder,belly,tip],width,{
    form:'bloom',count:g.count(9,15),color,side:tangent(a),flex:g.between(.87,.99)
  })
}

// Two older runners wind around the main stem, crossing in front of one
// another before the crown opens. Each one returns to the main fork.
function braid(g,stem,r,turn){
  for(const sign of [-1,1]){
    const twist=sign*Math.PI*.51+turn
    const points=stem.map((p,i)=>at(p,twist+i*1.21,r*(.96-.087*i)*(g.refined?1.17:1)))
    g.branch([[0,-.06,0],...points,stem[5]],r*.59,r*.18,{bark:'dark',flex:.28})
  }
}

function violetSkirt(g,node,a,size){
  const tendril=twig(g,node,a,size*(g.refined?.93+.24*g.detail():.77),-.21,.021,{bend:.06,flex:.71})
  const length=g.between(.89,1.57)*(.82+.14*g.stage)
  raceme(g,tendril,a,length,g.refined?g.between(.22,.31):g.between(.19,.28),violet,true)
  const mate=twig(g,tendril,a+1.26,.32,g.spread(.08),.013,{flex:.76})
  raceme(g,mate,a+1.26,length*g.between(.49,.81),g.refined?.21:.18,violet)
  spray(g,tendril,a-.78,.34,g.between(-.67,-.29),.18,{form:'vine',count:7,flex:.96})
}

export function wisteria(g){
  const r=g.between(.117,.152)*[.71,1,1.23][g.stage]
  const stem=trunk(g,[.49,.94,1.42,1.97,2.4,2.83],r,{lean:.32,bow:.19,flare:.83})
  const turn=g.between(0,circle),n=g.count(6,7)+2*g.stage
  braid(g,stem,r,turn)
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.24)
    const start=stem[3+Math.floor(t*2.88)]
    const oval=g.refined?1+.19*Math.cos(2*a):1
    const reach=(2.14-.73*t)*g.between(.89,1.1)*(.79+.19*g.stage)*oval
    const rise=g.between(.52,.98)+(g.refined?.24*Math.sin(a):0),side=g.pick([-1,1])*g.between(.19,.42)
    const first=at(start,a,reach*.34,rise*.89,-side*.29)
    const split=at(start,a,reach*.64,rise,side*.77)
    const joint=at(start,a,reach*.83,rise+.12,side)
    const tip=at(start,a,reach,rise-.09,side*.76)
    const base=r*(.51-.22*t),shade=t*.21-.1
    g.branch([start,first,split,joint,tip],base,.016,{flex:.44})
    const size=g.between(.68,.89)
    g.cloud(tip,[size*1.08,size*.51,size*.92],{turn:a,shade,tilt:-.24,flex:.72})
    violetSkirt(g,tip,a,size)
    violetSkirt(g,tip,a+1.17,size*.91)
    const b=a-Math.sign(side)*1.13
    const [outer,wing]=forked(g,split,b,.83,g.between(-.11,.26),base*.58,-Math.sign(side),{bend:.17})
    g.cloud(outer,[.81,.38,.63],{turn:b,shade:shade-.05,tilt:-.25})
    g.cloud(wing,[.54,.27,.51],{turn:b-Math.sign(side),shade:shade-.13,tilt:.09})
    violetSkirt(g,outer,b,.68)
    const [up,inner]=forked(g,first,a+.92,.68,g.between(.36,.79),base*.54,1)
    g.cloud(up,[.86,.47,.71],{turn:a,shade:shade+.13,tilt:.19})
    g.cloud(inner,[.63,.32,.54],{turn:a+1.23,shade:shade+.02,tilt:-.08})
    if(i%2===0){
      const length=g.between(.81,1.43)
      const start=g.refined?overhang(g,up,a-.23,.79):first
      raceme(g,start,a-.23,length,.24,violet)
    }
    spray(g,up,a,.74,.24,.17,{form:'vine',count:9})
    const runner=twig(g,joint,a-.64,.93,.21,.019,{bend:.13,flex:.67})
    spray(g,runner,a-.76,.39,g.between(-.82,-.48),.17,{form:'vine',flex:.97,count:10})
  }
  g.cloud(stem[5],[1.08,.61,1.07],{shade:.07})
  for(let i=0;i<4;i++){
    const a=turn+i*spiral
    const tip=twig(g,stem[5],a,g.between(.49,.92),g.between(.59,.93),.034)
    g.cloud(tip,[.74,.44,.77],{turn:a,shade:.18,tilt:.1})
    spray(g,tip,a,.71,.36,.19,{form:'vine',count:8,shade:.13})
  }
}

function goldFringe(g,from,a,size,shade,showLeaf=false){
  g.cloud(from,[size*1.14,size*.69,size*.84],{turn:a,shade,tilt:-.33,flex:.78,density:.94})
  for(const sign of [-1,1]){
    const b=a+sign*.73
    const spur=twig(g,from,b,size*(g.refined?.91+.26*g.detail():.84),-size*.26,.017,{flex:.74})
    const length=g.refined?g.between(.42,1.16):g.between(.59,1.03)
    raceme(g,spur,b,length,g.refined?g.between(.20,.29):g.between(.17,.24),yellow,sign<0)
    if(sign>0&&showLeaf){
      for(const wing of [-1,0,1])spray(g,spur,b+wing*.88,.24,-.17,.11,{form:'blade',shade,count:4})
    }
  }
}

export function laburnum(g){
  const r=g.between(.109,.139)*[.71,1,1.21][g.stage],top=g.between(4.28,4.84)
  const stem=trunk(g,[.52,1.03,1.82,2.56,3.54,top],r,{lean:.39,bow:.18,flex:.4})
  const turn=g.between(0,circle),n=g.count(5,6)+2*g.stage
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=turn+spiral*i+g.spread(.24)
    const start=stem[Math.floor(t*4.57)]
    const spread=g.refined?.84+.29*Math.sin(Math.PI*t):1
    const reach=(1.87-.61*t)*g.between(.81,1.14)*(.82+.17*g.stage)*spread
    const rise=g.between(1.59,2.23)-.66*t+(g.refined?.34*(1-t)+.19*Math.sin(a):0),side=g.spread(.44)
    const first=at(start,a,reach*.24,rise*.63,side*.39)
    const fork=at(start,a,reach*.49,rise*.97,side)
    const arc=at(start,a,reach*.83,rise+.24,side*.76)
    const tip=at(start,a,reach,rise-.06,side*.38)
    const base=r*(.57-.29*t),shade=t*.21-.12
    g.branch([start,first,fork,arc,tip],base,.016,{flex:.56})
    goldFringe(g,tip,a,g.between(.53,.69),shade,true)
    const sign=g.pick([-1,1]),b=a+sign*1.14
    const [sideTip,inner]=forked(g,fork,b,.88,g.between(.11,.54),base*.49,sign,{bend:.23})
    goldFringe(g,sideTip,b,.58,shade-.04)
    g.cloud(inner,[.61,.39,.52],{turn:b+.77,tilt:-.18,shade:shade-.11})
    const [upper,split]=forked(g,arc,a-sign*.96,.52,g.between(.31,.61)-t*.15,base*.47,-sign)
    g.cloud(arc,[.73,.46,.59],{turn:a,tilt:.26,shade:shade-.04})
    if(i%2===0)g.cloud(fork,[.64,.52,.57],{turn:a,tilt:.52,shade:shade-.09})
    goldFringe(g,upper,a-sign*.91,.59,shade+.12)
    g.cloud(split,[.57,.32,.46],{turn:a-sign*.84,tilt:.23,shade:shade+.02})
    const stalk=g.refined?overhang(g,upper,a-.49*sign,.56):arc
    raceme(g,stalk,a,g.between(.52,.92),.21,yellow)
    spray(g,first,b,.49,.35,.19,{form:'vine',count:6,shade:-.12})
  }
  for(let i=0;i<4;i++){
    const a=turn+spiral*i
    const reach=g.between(.56,.94)
    const rise=top-stem[4][1]+(g.refined?g.between(.03,.46):g.between(.23,.54))
    const [tip,spur]=forked(g,stem[4],a,reach,rise,.034,-1)
    g.cloud(spur,[.56,.54,.51],{turn:a-.99,tilt:.34,shade:.02})
    goldFringe(g,tip,a,.56,.14)
  }
  g.cloud(stem[5],[.69,.67,.71],{shade:.11})
}

// Prostrate shoots root the first blossoms above the canopy. A short
// droop at the tip lets the weight of the flowers turn the stem down.
function overhang(g,point,a,length){
  const arch=at(point,a,length*.55,.36,.06)
  const end=at(arch,a,length*.52,-.13,-.08)
  const knee=at(point,a,length*.27,.26,.039)
  g.branch([point,knee,arch,end],.019,.009,{bark:'green',flex:.71})
  g.cloud(arch,[.27,.14,.21],{shade:.08,turn:a,tilt:.34,density:.79})
  const next=at(end,a+.74,.28,-.15)
  g.spray([end,at(end,a+.76,.17,.04),next],.164,{form:'vine',count:5,side:tangent(a),flex:.92})
  return end
}
