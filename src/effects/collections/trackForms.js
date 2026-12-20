// Keep the index order of tracksCatalog. A preset selects one shape and one
// surface independently. The final row is also the fallback for custom forms.
const {sin,cos,abs,PI}=Math
const forms=[
  boots,bareFoot,boots,skeleton,horseshoe,hoof,clovenHoof,clovenHoof,paw,paw,
  bear,hare,bird,bird,bird,clovenHoof,reptile,troll,reptile,salamander
]

export function drawTrackForm(form,pen){
  const draw=forms[form]??salamander
  draw(pen,form)
}

function boots({oval,bar,groove},form){
  oval(-.014,.204,.204,.245,-.077)
  bar(-.013,.185,.021,-.085,.186,{tip:.139})
  bar(.023,-.247,.026,-.314,.134,{tip:.133})
  if(!form){
    for(const d of [-1,1]){
      for(let i=0;i<4;i++)groove(-.01,.324-i*.096,d*.214,.404-i*.096,.014)
      groove(.01+d*.091,-.064,.01+d*.142,.38,.012)
      groove(.024,-.241,.026+d*.148,-.184,.011)
      groove(.025,-.36,.026+d*.147,-.292,.011)
    }
    groove(-.2,-.08,.18,-.116,.028)
    for(let i=0;i<7;i++)bar(-.083+i*.035,-.391,.0+i*.019-.04,-.432,.018,{tip:.011,pressure:.64})
  }else{
    bar(-.014,.258,-.08,.45,.171,{tip:.025})
    for(let j=0;j<6;j++){
      const y=.32-.085*j
      groove(-.22,y,.0,y+.031,.009);groove(.0,y+.031,.23,y,.009)
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++)oval(side*.156,.285-j*.079,.015,.015,0,{cut:true})
      groove(.025,-.158,.02+side*.132,-.37,.014)
    }
    oval(.02,-.308,.034,.034,0,{cut:true})
  }
}

function bareFoot({oval,groove}){
  oval(.017,-.283,.124,.163,.03)
  oval(.092,-.088,.077,.219,.16,{pressure:.92})
  oval(-.012,.12,.213,.127,-.25)
  oval(-.12,.071,.087,.1,-.28)
  const toes=[[-.158,.339,.068,.096],[-.045,.35,.043,.071],[.048,.322,.042,.062],[.13,.278,.037,.054],[.196,.223,.032,.046]]
  for(const [x,y,a,b] of toes)oval(x,y,a,b,.21-x*.98)
  groove(.024,-.215,.13,-.166,.007)
}

function skeleton({oval,bar,chain}){
  oval(.015,-.358,.093,.083,.05)
  oval(.022,-.221,.067,.053,.17)
  oval(-.064,-.212,.037,.059,.18)
  for(let i=0;i<5;i++){
    const x=i*.085-.168,y=.16-.018*i+.035*sin(i*.88)
    bar(x*.72,-.16,x,y-.057,.023,{tip:.011,pressure:.8})
    oval(x,y,.031,.035)
    chain(x,y+.046,x+.028*i-.053,y+.286-i*.023,.025-i*.002)
  }
}

function horseshoe({oval,bar}){
  for(let i=0;i<29;i++){
    const a=PI*i/28
    oval(.315*cos(a),.34*sin(a)+.045,.064,.065)
  }
  for(const side of [-1,1]){
    bar(side*.314,.051,side*.243,-.299,.065,{tip:.057})
    bar(side*.249,-.314,side*.184,-.326,.056,{tip:.046})
    for(let i=0;i<3;i++)oval(side*(.295-i*.018),-.045-.089*i,.018,.025,0,{cut:true})
    for(let i=0;i<3;i++){
      const a=.34+i*.389
      oval(.309*side*cos(a),.344*sin(a)+.045,.018,.023,side*a,{cut:true})
    }
  }
  bar(-.084,.405,.084,.405,.024)
}

function hoof({oval,bar,groove}){
  oval(0,.01,.341,.387)
  oval(0,-.041,.277,.356,0,{cut:true})
  oval(0,.057,.257,.244,0,{pressure:.42})
  for(const d of [-1,1]){
    bar(.136*d,-.312,.005*d,.127,.072,{tip:.032,pressure:.92})
    oval(.23*d,-.26,.072,.111,d*.32)
    groove(.195*d,-.38,.075*d,.152,.022)
  }
  groove(.001,-.335,0,-.143,.016)
}

function clovenHoof({oval,bar,groove,claw},form){
  const elk=form===6,evil=form===15
  for(const s of [-1,1]){
    oval(.157*s,-.043,elk?.119:.139,elk?.211:.245,-s*.1)
    bar(s*.145,-.028,s*(evil?.202:.066),elk?.353:evil?.414:.24,elk?.12:.144,{tip:evil?.01:elk?.017:.071})
    oval(.23*s,-.358,elk?.033:.076,elk?.056:.059,-s*.53)
    if(evil){
      claw(.239*s,.041,s*.133,.211,.061)
      groove(.158*s,-.312,.094*s,.176,.015)
      groove(.106*s,-.041,.285*s,.075,.016)
    }
  }
}

function paw({oval,claw},form){
  const wolf=form===8
  oval(0,-.119,wolf?.167:.203,wolf?.104:.139)
  oval(0,-.062,.105,.09)
  for(const s of [-1,1]){
    oval(.109*s,-.212,wolf?.076:.098,.098,s*.23)
    if(!wolf)oval(0,-.207,.069,.112)
    oval(.216*s,.055,wolf?.075:.097,wolf?.125:.099,-s*.42)
    oval(.084*s,.192+(wolf?.0:s*.018),.076,wolf?.133:.113,-s*.189)
    if(wolf){claw(.093*s,.335,.021*s,.094,.021);claw(.252*s,.183,.026*s,.085,.019)}
  }
}

function bear({oval,groove,claw}){
  oval(.003,-.265,.184,.146)
  oval(.021,-.117,.277,.126,.005)
  for(let i=-2;i<=2;i++){
    const x=.141*i,y=.138-.021*i*i+.014*i
    oval(x,y,.065,.084,-.15*i)
    claw(x+.011*i,y+.111,.013*i,.136,.024)
  }
  groove(-.18,-.21,.213,-.214,.009)
}

function hare({oval}){
  oval(0,-.195,.089,.224)
  oval(.0,.038,.137,.137)
  for(let i=-1;i<3;i++)oval((i-.5)*.084,.294-abs(i-.5)*.071,.035,.086,-i*.211)
  oval(.138,-.095,.021,.065,.33,{pressure:.51})
}

function bird({oval,bar,claw,chain},form){
  const eagle=form===13,duck=form===14
  oval(0,-.122,.064,.057)
  if(duck){
    for(let i=-10;i<=10;i++)bar(0,-.159,.034*i,.312-.122*sin(PI*Math.abs(i*.1))-.071*abs(i*.1),.061,{tip:.026,pressure:.55})
    oval(.0,-.205,.038,.052,0,{pressure:.95})
  }
  const radii=duck?[.343,.428,.343]:[.304,.375,.264]
  for(let i=-1;i<=1;i++){
    let x=i*(eagle?.311:.332),y=radii[i+1]-(eagle?.088:0)
    if(duck)bar(0,-.152,x,y,.018,{tip:.013})
    else chain(0,-.118,x,y,eagle?.052:.025)
    if(!duck)claw(x,y+.021,-.047*i,eagle?.142:.058,eagle?.041:.013)
  }
  if(eagle){
    bar(0,-.134,-.198,-.268,.065,{tip:.051})
    claw(-.198,-.287,.048,-.141,.036)
  }else bar(0,-.14,-.069,duck?-.311:-.419,.027,{tip:.009})
}

function reptile({oval,bar,groove,claw,chain},form){
  const drake=form===16
  oval(0,-.115,.209,.168)
  oval(.04,-.282,.103,.124)
  for(let i=-1;i<=1;i++){
    let x=i*(drake?.284:.255),y=.26-abs(i)*.089
    chain(i*.04,-.087,x,y,drake?.075:.051,{count:2,taper:.75})
    claw(x+.011*i,y+.007,-i*.021,drake?.187:.125,drake?.056:.03)
  }
  for(let j=0;j<4;j++){
    groove(-.212,-.27+j*.076,.0,-.21+j*.076,.009)
    groove(.212,-.27+j*.076,.0,-.21+j*.076,.009)
  }
  if(!drake){
    bar(.169,-.15,.297,-.21,.066,{tip:.032})
    claw(.31,-.207,.103,-.154,.035)
    bar(-.051,-.23,-.112,-.459,.034,{tip:.005})
  }
}

function troll({oval,groove}){
  oval(.012,-.219,.189,.191,.11)
  oval(0,-.015,.266,.17,-.064)
  for(let i=-1;i<=1;i++){
    const x=.196*i,y=.297-.041*i*i-.022*i
    oval(x,y,.086,.117-i*.013,-.27*i)
  }
  groove(.033,.035,-.2,-.082,.013)
  groove(.024,-.13,.207,-.039,.016)
}

function salamander({oval,bar}){
  oval(0,-.066,.084,.103,.17)
  for(let i=-2;i<=2;i++){
    const a=.81*i, len=.346-.029*abs(i)
    const x=Math.sin(a)*len,y=Math.cos(a)*len-.036
    const X=x+.065*sin(a+.35),Y=y+.069*cos(a+.35)
    bar(0,-.059,x,y,.032,{tip:.017,pressure:.83})
    bar(x,y,X,Y,.017,{tip:.012})
    oval(X,Y,.036,.038)
  }
  bar(0,-.097,.094,-.328,.071,{tip:.034,pressure:.67})
}
