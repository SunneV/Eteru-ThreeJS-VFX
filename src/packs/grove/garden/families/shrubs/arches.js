import {circle,offsetStock,spiral,sprig,step,stock,tangent,twig} from './habit.js'

const petals=g=>({form:'bloom',...(g.refined&&{raceme:g.key})})
const bells=['#f39117','#ffb50d','#ffcb20','#ffe34f']

function flowerCane(g,points,a,drop){
  const [heel,elbow,back,crest,bend,tip]=points
  const side=tangent(a),flex=g.between(.74,.867)
  g.spray([heel,elbow,back,crest],.127,{...petals(g),side,color:bells[1],count:21,flex})
  const arch=drop?[crest,bend,drop,tip]:[crest,bend,tip]
  g.spray(arch,.118,{...petals(g),side,color:bells[2],count:16,flex:flex+.094})
  if(drop){
    // Leave buds along the outer bend so the heavy last head still has
    // a legible stalk from a distance, even when it turns towards the eye.
    const short=step(drop,a+.71,.085,-.073)
    const spur=step(short,a+.94,.048,-.086)
    g.branch([drop,short,spur],.006,.002,{flex:.71})
    g.cloud(drop,[.143,.082,.084],{form:'bloom',turn:-a,tilt:-1.12,color:bells[1],flex:.83})
    g.cloud(short,[.106,.054,.072],{form:'bloom',turn:-a-.83,tilt:-.89,color:bells[3],flex:.91})
    g.spray([drop,short,spur],.112,{...petals(g),side,color:bells[2],count:6,flex:.84})
  }
  for(const [j,node] of [elbow,back,crest,bend,tip].entries()){
    const b=a+(j%2?1:-1)*g.between(.52,1.08)
    const length=g.between(.154,.36),rise=g.between(.26,.521)-.123*j
    const mid=step(node,b,length*.46,rise*.55+.054,g.spread(.057))
    const end=step(node,b,length,rise)
    const shade=g.pick(bells.slice(1))
    g.branch([node,mid,end],.0082,.0022,{flex})
    g.spray([node,mid,end],g.between(.089,.138),{...petals(g),color:shade,side:tangent(b),count:9,flex})
    g.cloud(mid,[.178,.093,.104],{form:'bloom',turn:-b,tilt:Math.atan2(rise,length),
      color:g.pick(bells),density:1.174,flex})
    if(j%2===0){
      const dir=b+g.between(1.191,1.779)
      const shoot=twig(g,mid,dir,.181,.24-.073*j,.005,.733)
      g.cloud(shoot,[.126,.074,.089],{form:'bloom',turn:-dir,tilt:.629-.233*j,color:bells[2],flex})
      sprig(g,shoot,dir,.113,.145-.058*j,.102,{...petals(g),color:bells[3],count:8,flex})
    }
    for(const s of [-1,1]){
      const facing=step([0,0,0],b+s*1.35,.96,-.28)
      g.accent(s>0?end:node,g.between(.039,.057),{form:'flower',axis:facing,color:shade,aspect:1.131,flex})
    }
  }
}

export function forsythia(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,n=g.count(8,10)+stage
  const high=between(1.621,1.939),width=between(1.021,1.331)+.111*stage
  const base=stock(g,.052+.014*stage,.053)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.382)+.22*Math.sin(phase+i*spiral*2),t=(i+.3)/n,r=width*Math.sqrt(t)*between(.77,1.16)
    const h=high*(1.027-.372*t+spread(.091)),bend=spread(.531)
    const girth=between(.014,.023)+stage*.004
    const foot=i<3?base:offsetStock(g,base,a,between(.057,.161),girth)
    const ankle=step(foot,a-bend,r*.121,h*.14,spread(.068))
    const heel=step(ankle,a+bend,r*.079,h*.167,spread(.064))
    const elbow=step(heel,a+bend,r*.181,h*.269)
    const bow=g.refined?.71*Math.sin(2.84*i+.33):0
    const back=step(elbow,a+bend+bow,r*.211,h*.233)
    const crest=step(back,a-bend+bow*.73,r*.192,h*.183)
    const wrist=step(crest,a-bend,r*.163,h*(.146-.314*t))
    const tip=step(wrist,a-bow,r*.112,h*(.128-.442*t)+(g.refined?.07*Math.sin(a*4):0))
    const drop=g.refined&&tip[1]<wrist[1]-.119
      ?step(wrist,a-bow,r*.079,.46*(tip[1]-wrist[1]),.033):null
    const path=[foot,ankle,heel,elbow,back,crest,wrist]
    if(drop)path.push(drop)
    g.branch([...path,tip],girth,g.refined?.0059:.0031,{flex:between(.492,.596)})
    const branch=a+between(.911,1.719)
    const knee=step(ankle,branch,.201,h*.281)
    const upper=step(knee,branch,.264,h*.217)
    const spur=step(upper,branch,.217,spread(.137))
    g.branch([ankle,knee,upper,spur],girth*.578,.0032,{flex:.559})
    g.spray([knee,upper,spur],.152,{...petals(g),side:tangent(branch),color:bells[1],count:13,flex:.751})
    g.cloud(upper,[.196,.107,.116],{form:'bloom',tilt:.673,turn:-branch,color:g.pick(bells),flex:.746})
    const offshoot=twig(g,knee,branch+1.013,.267,.342,.006,.56)
    g.cloud(offshoot,[.192,.089,.092],{form:'bloom',turn:-branch-1.013,tilt:.662,color:bells[2],flex:.731})
    sprig(g,offshoot,branch+.761,.218,.128,.139,{...petals(g),color:bells[2],count:11})
    flowerCane(g,[heel,elbow,back,crest,wrist,tip],a,drop)
    // Only the earliest leaves have unfurled at the lower nodes.
    sprig(g,heel,a-.63,.154,between(.147,.22),.121,{form:'lance',count:5,shade:.152})
    if(i%2===0)sprig(g,elbow,a+.96,.142,.163,.098,{form:'lance',count:4,shade:.17})
  }
}

const roseInks=['#fff0e4','#ffc6cc','#ffabc5','#ea7593']

function roseSpur(g,node,a,reach,rise,petal){
  if(g.refined){
    reach+=.068
    rise+=rise<.16?.046:.022
  }
  const elbow=step(node,a,reach*.59,rise*.57,g.spread(.069))
  const tip=step(node,a,reach,rise)
  g.branch([node,elbow,tip],.0138,.0051,{bark:'green',flex:.636})
  for(const s of [-1,1])sprig(g,elbow,a+s*1.196,.177,g.between(.029,.133),.137,
    {form:'vine',count:4,shade:g.between(.073,.21)})
  const h=g.refined?g.between(.13,.73):g.between(.197,.883),axis=step([0,0,0],a,Math.sqrt(1-h*h),h)
  const size=g.refined?g.between(.091,.142):g.between(.071,.109)
  g.accent(tip,size,{form:'flower',axis,color:g.pick([petal,petal,roseInks[0]]),flex:.791})
  if(g.random()<.524){
    const bud=twig(g,elbow,a+1.228,.097,g.between(.081,.138),.0042,.728,'green')
    g.accent(bud,size*.264,{form:'bud',axis:step([0,0,0],a+1.228,.6,.8),aspect:1.441,color:roseInks[3],flex:.779})
  }
}

// The arch can change heading twice as it scrambles over older wood.
export function wildRose(g){
  const {stage,between,spread}=g
  const phase=g.random()*circle,n=g.count(5,6)+stage,width=between(.976,1.264)+.088*stage
  const color=g.pick(roseInks.slice(1)),base=stock(g,.046+.016*stage,.061)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.432),hook=between(.51,1.304)*(i%2?1:-1)
    const h=between(1.039,1.447)+(i<2?.395:0),r=width*between(.821,1.076)*(i<2?.56:1)
    const girth=between(.014,.019)+stage*.004
    const foot=i<2?base:offsetStock(g,base,a,between(.061,.131),girth)
    const heel=step(foot,a+hook,r*.22,h*.319)
    const elbow=step(heel,a-hook*.71,r*.211,h*.307)
    const back=step(elbow,a+hook*.34,r*.213,h*.246)
    const crest=step(back,a,r*.206,h*.128)
    const wrist=step(crest,a-hook*.37,r*.22,-between(.019,.271))
    const tip=step(wrist,a-hook,r*.211,-between(.119,.322))
    const cane=[heel,elbow,back,crest,wrist,tip]
    g.branch([foot,...cane],girth,.0042,{flex:between(.413,.586)})
    g.spray(cane,g.refined?.184:.224,{form:'vine',side:tangent(a),count:19,shade:-.082,flex:.651})
    g.cloud(heel,[.329,.219,.306],{form:'leaf',shade:-.147,flex:.437,turn:-a,tilt:.453})
    for(const [j,node] of cane.entries()){
      const b=a+(j%2?1:-1)*between(.621,1.477)
      if(j<4){
        const fang=step(node,b+Math.PI,.05,.024)
        g.branch([node,fang,step(fang,b+Math.PI,.017,-.057)],.0072,.0008,{bark:'dark',flex:.623})
      }
      if(j>0)g.cloud(node,[.286,.153,.187],{form:'leaf',turn:j===5?hook-a:-a,shade:spread(.126),tilt:1.03-.398*j,flex:.639})
      if(j===0||j===2){
        const dir=b-1.785
        const side=twig(g,node,dir,.378,.281,.012,.514)
        const fork=twig(g,side,dir+.671,.217,.132,.007,.589)
        g.cloud(side,[.268,.163,.222],{form:'leaf',turn:-dir,tilt:.431,shade:.045,flex:.586})
        g.cloud(fork,[.237,.142,.191],{form:'leaf',turn:-dir-.722,tilt:.212,shade:.097,flex:.644})
        roseSpur(g,fork,dir-.71,.218,.14,color)
      }
      if(j===3||j===5||g.random()<.61)roseSpur(g,node,b,between(.151,.344),between(.183,.348)-.031*j,color)
      else sprig(g,node,b,.306,.157,.18,{form:'vine',count:5,shade:.113})
    }
  }
}

const ivory=['#fff5df','#f7f5de','#fffdf4','#f8e9da']

function wreath(g,cane,a){
  const side=tangent(a)
  g.spray(cane,.195,{form:'lance',count:26,side,shade:-.041,flex:.694})
  g.spray(cane.slice(2),.185,{...petals(g),count:23,side,color:ivory[0],flex:.786})
  for(const [j,node] of cane.entries()){
    const b=a+(j%2?1:-1)*g.between(.612,1.332)
    const reach=g.between(.159,.321),rise=g.between(.137,.231)-j*.068
    const elbow=step(node,b,reach*.552,rise*.38+.062)
    const tip=step(node,b,reach,rise)
    const flex=.653+.047*j
    g.branch([node,elbow,tip],.0114,.0036,{flex})
    g.spray([node,elbow,tip],.153,{form:'leaf',count:7,side:tangent(b),shade:.064,flex})
    const r=g.refined?g.between(.071,.109):g.between(.085,.124)
    const head=step(elbow,b,.033,r*.664)
    if(g.refined){
      const chain=step(node,b,reach*.21,rise*.23+.042)
      g.cloud(chain,[r*.78,r*.53,r*.721],{form:'bloom',turn:-b,tilt:.41-.22*j,
        shade:-.123,color:ivory[3],flex,openCore:true})
    }
    g.branch([elbow,head],.004,.002,{bark:'green',flex})
    g.cloud(head,[r*1.165,r*.724,r],{form:'bloom',turn:-b,tilt:.444-.173*j,color:g.pick(ivory),flex})
    g.accent(tip,r*.364,{form:'flower',color:g.pick(ivory),axis:step([0,0,0],b,.8,.6),flex})
    if(j===3||j===5)g.cloud(node,[.174,.083,.111],
      {form:'bloom',turn:-a,tilt:.712-.364*j,color:g.pick(ivory),flex})
  }
}

// Each older cane reverses from rising to trailing. Short inner canes
// hold their bouquets high while long outer tips brush the ground.
export function spirea(g){
  const {between,spread,stage}=g
  const phase=g.random()*circle,n=g.count(7,9)+stage
  const high=between(1.397,1.756),width=between(1.017,1.341)+stage*.105
  const base=stock(g,.059+.014*stage,.054)
  for(let i=0;i<n;i++){
    const a=phase+i*spiral+spread(.204),t=(i+.4)/n
    const h=high*(1.101-.371*t+spread(.061)),r=width*(.433+.637*t)*between(.869,1.12)
    const girth=between(.015,.023)+stage*(g.refined?.002:.004)
    const foot=i<3?base:offsetStock(g,base,a,between(.069,.184),girth)
    const knee=step(foot,a,r*.147,h*.306,spread(.116))
    const elbow=step(knee,a,r*.22,h*.406,spread(.119))
    const back=step(elbow,a,r*.211,h*.219)
    const crest=step(back,a,r*.218,h*.069,spread(.045))
    const hand=step(crest,a,r*.178,-h*(.049+.122*t))
    const drop=step(hand,a,r*.094,-h*(.122+.101*t),spread(.039))
    const tip=step(drop,a,r*.038,-h*(.163+.089*t))
    g.branch([foot,knee,elbow,back,crest,hand,drop,tip],girth*1.14,.0052,{flex:between(.401,.564)})
    const dir=a+between(.691,1.267)
    const fork=twig(g,knee,dir,.274,.32,.014,.541)
    const lateral=twig(g,fork,dir-.562,.281,.146,.008,.647)
    const low=twig(g,lateral,dir-.276,.17,-.259,.005,.684)
    g.cloud(fork,[.324,.137,.179],{form:'lance',turn:-dir,tilt:.813,shade:-.094,flex:.537})
    g.cloud(lateral,[.283,.119,.155],{form:'leaf',turn:-dir+.496,tilt:-.211,shade:.062,flex:.591})
    g.spray([fork,lateral,low],.18,{...petals(g),side:tangent(dir),count:13,color:ivory[1],flex:.757})
    g.cloud(low,[.154,.071,.087],{form:'bloom',turn:-dir+.33,tilt:-.914,color:ivory[3],flex:.71})
    sprig(g,low,dir-.77,.109,-.187,.129,{form:'leaf',count:7,shade:-.049})
    g.cloud(elbow,[.391,.173,.253],{form:'lance',turn:-a,tilt:.984,shade:-.102,flex:.547})
    g.cloud(back,[.381,.152,.213],{form:'lance',turn:-a,tilt:.46,shade:.034,flex:.621})
    wreath(g,[elbow,back,crest,hand,drop,tip],a)
  }
}
