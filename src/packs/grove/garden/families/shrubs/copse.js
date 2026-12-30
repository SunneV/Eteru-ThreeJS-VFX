import {berries,circle,offsetStock,spiral,sprig,step,stock,twig} from './habit.js'

function nutBough(g,node,a,reach,rise,girth){
  const {between,spread}=g
  const shoulder=step(node,a,reach*.381,rise*.358,spread(.129))
  const fork=step(shoulder,a,reach*.397,rise*.334,spread(.093))
  const tip=step(fork,a,reach*.222,rise*.308,spread(.109))
  g.branch([node,shoulder,fork,tip],girth,.0051,{flex:between(.424,.566)})
  const tilt=Math.atan2(rise,reach)*.748
  g.cloud(fork,[.417,.237,.304],{form:'round',turn:-a,tilt,shade:-.138,flex:.517})
  g.cloud(tip,[.382,.231,.269],{form:'round',turn:-a,tilt:tilt-.311,shade:.034,flex:.607})
  for(const [j,base] of [shoulder,fork,tip].entries()){
    const b=a+(j===1?-1:1)*between(.546,1.346)
    const length=between(.19,.317)
    const end=twig(g,base,b,length,between(.057,.274),girth*(.463-.094*j),.65)
    const shade=.097*j-.066
    g.cloud(end,[.244,.161,.218],{form:'round',tilt:between(.113,.733),turn:-b,shade,flex:.69})
    sprig(g,end,b,between(.139,.21),between(-.071,.133),.148,{count:5,shade})
    if(j===1){
      const husk=twig(g,end,b,.089,-.146,.006,.681,'green')
      sprig(g,husk,b,.107,-.048,.119,{form:'lance',count:4,shade:.137})
      if(g.refined){
        berries(g,husk,b,2,.044,['#65381a','#915022','#a76129'],-1.42,1.12)
        sprig(g,husk,b-.72,.054,-.082,.071,{count:3,shade:-.162,color:'#49821c'})
      }else berries(g,husk,b,2,.041,['#bf7b30','#db9d3e','#d7bb5c'],-1.34,1.237)
    }
  }
}

// Old poles split low above a stool of younger upright suckers.
export function hazel(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,n=g.count(4,5)+stage
  const width=between(.837,1.114)+.102*stage,high=between(2.105,2.447)
  const base=stock(g,.084+stage*.027,.059)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.246),t=(i+.3)/n
    const h=high*(1.106-.334*t+spread(.091)),r=width*Math.sqrt(t)
    const girth=between(.037,.052)+stage*.008
    const foot=i<2?base:offsetStock(g,base,a,between(.104,.218)+.041*stage,girth)
    const knee=step(foot,a-.324,r*(g.refined?between(.09,.26):.129),h*.188,spread(.057))
    const elbow=step(knee,a+.448,r*.134,h*.179,spread(.091))
    const joint=step(elbow,a-.208,r*.167,h*.211,spread(.131))
    g.branch([foot,knee,elbow,joint],girth,girth*.552,{flex:between(.217,.331)})
    nutBough(g,joint,a,r*.57,h*.422,girth*.578)
    nutBough(g,elbow,a-between(.66,1.358),r*.761,h*between(.314,.479),girth*.474)
    if(i%2===0)nutBough(g,joint,a+1.316,r*.658,h*.217,girth*.422)
    if(g.refined&&i%2===1){
      const angle=a-1.42
      const outer=twig(g,foot,angle,between(.281,.53),between(.358,.61),.023,.39)
      const spur=twig(g,outer,angle+.51,.238,.286,.012,.67)
      g.cloud(outer,[.235,.16,.17],{form:'round',tilt:.59,turn:-angle,shade:-.16,openCore:true})
      g.cloud(spur,[.196,.17,.138],{form:'round',tilt:1.04,turn:-angle-.51,shade:.03})
      sprig(g,spur,angle,.132,.138,.152)
    }
    const shoot=twig(g,knee,a+.627,between(.146,.463),between(.351,.717),.019,.544)
    g.cloud(shoot,[.246,.189,.218],{form:'round',shade:-.137,turn:-a,tilt:1.027,flex:.611})
    sprig(g,shoot,a+.785,.212,.233,.151,{count:6,shade:.126})
  }
}

export function barberry(g){
  const {stage,between,spread}=g
  const n=g.count(7,8)+2*stage,phase=between(0,circle),width=between(.791,.981)+.081*stage
  const base=stock(g,.036+.015*stage,.043)
  for(let i=0;i<n;i++){
    const a=phase+spiral*i+spread(.167)
    const upright=i<3,reach=width*(upright?between(.13,.5):between(.62,1.09))
    const h=between(.59,.817)+(upright?.185:0)
    const girth=between(.013,.023)+stage*.003
    const foot=upright?base:offsetStock(g,base,a,between(.066,.156)+.039*stage,girth)
    const heel=step(foot,a,reach*.19,h*.46,spread(.083))
    const elbow=step(heel,a,reach*.23,h*.31,spread(.072))
    const crest=step(elbow,a,reach*.28,h*.18,spread(.047))
    const bend=step(crest,a,reach*.177,upright?.087:spread(.093))
    const tip=step(bend,a+spread(.5),reach*(g.refined?.088:.145),upright?.12:-between(.073,.214))
    g.branch([foot,heel,elbow,crest,bend,tip],girth,.0034,{flex:between(.38,.57)})
    g.cloud(heel,[.304,.166,.226],{form:'round',tilt:.355,shade:-.17,turn:-a,flex:.42})
    g.cloud(elbow,[.341,.177,.234],{form:'round',tilt:.569,turn:-a,shade:-.052,flex:.58})
    g.cloud(bend,[.295,.131,.173],{form:'round',turn:-a,tilt:upright?.742:-.392,shade:.039,flex:.68})
    const fork=twig(g,heel,a+.624,.264,between(.074,.236),girth*.517,.513)
    const low=twig(g,fork,a+1.106,.227,between(-.109,.037),girth*.284,.722)
    g.cloud(fork,[.276,.142,.156],{form:'round',turn:-a-.648,tilt:.18,shade:-.093,flex:.581})
    sprig(g,low,a+1.173,.184,-.068,.123,{count:7,shade:.086})
    const hand=i%2?-1:1
    for(const [j,node] of [elbow,crest,bend,tip].entries()){
      const dir=a+hand*(j%2?1:-1)*between(.57,1.16)
      const rise=between(.079,.247)-.037*j
      const end=step(node,dir,between(.12,.228),rise)
      const joint=step(node,dir,.087,rise*.63)
      g.branch([node,joint,end],.0086,.0023,{flex:.71})
      if(j>=2)g.cloud(joint,[.164,.091,.119],{form:'round',turn:-dir,tilt:.027,shade:-.034,flex:.682})
      const r=between(.136,.214)*(1.14-j*.117)
      g.cloud(end,[r,r*.61,r*.719],{form:'round',turn:-dir,tilt:.55-j*.209,shade:between(.017,.149),flex:.71})
      if(g.refined&&j>1){
        const plume=step(end,dir+.79,.026,.057)
        g.branch([end,plume],.0037,.0011,{flex:.76})
        g.cloud(plume,[.106,.084,.093],{form:'round',shade:.071,turn:-dir-.7,openCore:true})
      }
      sprig(g,end,dir,g.refined?.108:.179,between(-.081,.167),.113,{count:5,shade:.197})
      // A single spine faces away from the spur's cluster of little leaves.
      g.branch([end,step(end,dir,.054,-.057)],.0046,.0008,{bark:'pale',flex:.72})
      if(j>=2)berries(g,end,a,g.count(1,2),.023,['#ff4924','#ef281c','#ff7232'],-2.84,1.65)
    }
  }
}

function flowerHead(g,node,a){
  const pos=step(node,a,.076,g.between(.117,.204))
  g.branch([node,pos],.0056,.0027,{bark:'green',flex:.71})
  const r=g.between(.093,.155)
  g.cloud(pos,[r,r*.69,r*.95],{form:'bloom',turn:-a,shade:.092,flex:.79,
    color:g.pick(['#ffe5cf','#eebcc0','#fff0e2'])})
  for(const s of [-1,1]){
    const flower=step(pos,a+.762*s,r*.495,r*.346)
    g.accent(flower,r*.232,{form:'flower',axis:step([0,0,0],a+.762*s,.6,.8),color:'#fff4de',flex:.82})
  }
}

export function ninebark(g){
  const {between,spread,stage}=g
  const n=g.count(5,6)+2*stage,phase=between(0,circle),width=between(.843,1.081)+.089*stage
  const base=stock(g,.068+stage*.024,.074,'dark')
  for(let i=0;i<n;i++){
    const a=phase+spiral*i+spread(.33),r=width*between(.76,1.22)*(i<2?.55:1)
    const h=between(1.195,1.698)+(i<2?.348:0)+(g.refined?.16*Math.sin(i*2.7):0)
    const girth=between(.025,.037)+stage*.009
    const foot=i<2?base:offsetStock(g,base,a,between(.114,.27)+.049*stage,girth)
    const heel=step(foot,a-.17,r*.073,h*.183,spread(.044))
    const knee=step(heel,a+.316,r*.158,h*.223,spread(.086))
    const elbow=step(knee,a,r*.188,h*.337,spread(g.refined?.231:.106))
    const crest=step(elbow,a,r*.3,h*.25,spread(.091))
    const hand=step(crest,a+.28,r*.213,spread(.07))
    const tip=step(hand,a+spread(.47),r*.141,-between(.056,.241))
    g.branch([foot,heel,knee,elbow,crest,hand,tip],girth,.006,{flex:between(.36,.51)})
    // The ribbons separate from the outside of older canes below the first fork.
    if(stage>0&&i%2===0)for(const s of [-1,1]){
      const outer=step(knee,a+s*.87,girth*.97,.047)
      const strip=step(outer,a+s*.62,girth*.73,-between(.14,.28))
      g.branch([knee,outer,strip],girth*.28,girth*.09,{bark:s>0?'dark':'pale',flex:.3})
    }
    g.cloud(crest,[.462,.274,.312],{form:'leaf',turn:-a,tilt:.429,shade:-.075,flex:.54})
    g.cloud(elbow,[.429,.228,.286],{form:'leaf',turn:-a,tilt:.974,shade:-.172,flex:.43})
    const lower=twig(g,knee,a-.98,r*.314,.308,.018,.446)
    const sprout=twig(g,lower,a-.387,r*.176,.194,.009,.603)
    g.cloud(lower,[.269,.161,.197],{turn:-a+.775,tilt:.832,shade:-.097,flex:.527})
    sprig(g,sprout,a-.852,.214,.149,.158,{count:7,shade:.053})
    if(i<4){
      const inward=a+Math.PI-(g.refined?between(.13,1.3):.438)
      const stem=twig(g,knee,inward,r*.355,h*.447,.021,.517)
      const branch=twig(g,stem,inward+1.062,.192,.317,.011,.64)
      g.cloud(stem,[.392,.228,.255],{turn:-inward,tilt:.961,shade:-.061,flex:.497})
      g.cloud(branch,[.321,.181,.214],{turn:-inward-.953,tilt:.51,shade:.12,flex:.607})
      flowerHead(g,branch,inward+1.187)
    }
    for(const [j,node] of [knee,elbow,crest,hand,tip].entries()){
      const dir=a+(j%2?1:-1)*between(.55,1.27),rise=j===0?.34:.27-.062*j
      const joint=step(node,dir,between(.112,.293),rise*.82,spread(.061))
      const end=step(joint,dir+spread(.48),.143,rise*.48+spread(.036))
      g.branch([node,joint,end],.016-.002*j,.004,{flex:.62})
      const size=between(.236,.326)
      g.cloud(joint,[size,size*.628,size*.771],
        {form:'leaf',turn:-dir,tilt:.923-j*.274,shade:spread(.111)+.043*j-.097,flex:.618})
      sprig(g,end,dir,.211,rise-.064,.164,{count:6,shade:.126})
      if(j%2===0){
        const spur=twig(g,joint,dir+1.179,.226,.139,.008,.648)
        sprig(g,spur,dir+1.077,.137,.116,.156,{count:5,shade:.071})
      }
      if(j===2||g.random()<.497)flowerHead(g,end,dir)
    }
  }
}

// Opposite forks expose the red stems between leaf pairs. Low suckers
// spread the base of an old thicket along one favoured direction.
export function dogwood(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,n=g.count(6,7)+2*stage
  const width=between(.776,1.015)+.117*stage,high=between(1.7,2.062)
  const base=stock(g,.058+.018*stage,.057)
  for(let i=0;i<n;i++){
    const a=phase+spiral*i+spread(.142)
    const reach=width*(.28+.67*i/n)*between(.7,1.17)
    const h=high*(1.14-.392*i/n+spread(.129))
    const girth=between(.019,.032)+.003*stage
    const root=i<2?base:offsetStock(g,base,a+spread(.637),between(.081,.191)+.075*stage,girth)
    const ankle=step(root,a+.419,reach*.181,h*.158,spread(g.refined?.107:.061))
    const knee=step(ankle,a-.297,reach*.227,h*.155,spread(.082))
    if(g.refined&&i%3===0){
      const side=a+1.046
      const low=twig(g,ankle,side,between(.214,.412),.106,.013,.52)
      const raised=twig(g,low,side-.73,.19,.31,.011,.64)
      const tip=twig(g,low,side+.96,.12,.19,.009,.70)
      g.cloud(raised,[.283,.166,.226],{form:'leaf',tilt:.78,shade:-.11,turn:-side,flex:.62})
      sprig(g,raised,side-.76,.145,.116,.153)
      sprig(g,tip,side+.53,.114,.103,.119,{count:5})
    }
    const joint=step(knee,a,reach*.321,h*.357,spread(.106))
    const end=step(joint,a,reach*.24,h*.23,spread(.076))
    const tip=step(end,a+.58,.038,h*.1)
    g.branch([root,ankle,knee,joint,end,tip],girth,.0034,{flex:between(.36,.55)})
    g.cloud(end,[.33,.202,.216],{form:'leaf',shade:spread(.084),flex:.62,turn:-a,tilt:1.123})
    sprig(g,tip,a,.149,.164,.129,{shade:.091,count:6})
    for(const [j,node] of [knee,joint,end].entries()){
      const angle=a+1.24*j
      for(const s of [-1,1]){
        const dir=angle+s*1.52+spread(.249)
        const elbow=step(node,dir,between(.157,.301),between(.107,.278))
        const spur=step(elbow,dir+spread(.52),.106,between(.109,.277)-.044*j)
        g.branch([node,elbow,spur],.014-.003*j,.0029,{flex:.63})
        if(j===0&&s===1){
          sprig(g,spur,dir,.134,.108,.107,{form:'lance',count:5,shade:-.059})
          continue
        }
        g.cloud(elbow,[.284,.164,.217],{form:'leaf',turn:-dir,tilt:.858,shade:j*.09-.137,flex:.62})
        sprig(g,spur,dir,.208,between(.077,.176),.142,{form:'lance',shade:.137,count:6})
        if(j>0&&s===1){
          const cyme=twig(g,spur,dir,.106,.102,.006,.649,'green')
          berries(g,cyme,dir,3,.029,['#e2eddb','#ccdfe5','#fff5dc'],1.11)
        }else{
          const fork=twig(g,elbow,dir+1.231,.154,.139,.007,.628)
          sprig(g,fork,dir+1.177,.184,.137,.131,{form:'leaf',count:6,shade:.082})
        }
      }
    }
  }
}
