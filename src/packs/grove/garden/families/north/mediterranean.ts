import {across,curve,golden,join,offset,turn} from './bough.js'
import {rootedLeader} from './terraces.js'

// Ascending sprays overlap like scales. A shorter secondary tip turns
// sideways at each fork to leave shallow hollows in the narrow crown.
export function column(g){
  const {spread,between,stage}=g,h=between(7.23,9.12),lean=spread(.4)
  // Equal-height trunk sections keep the young shoots evenly distributed.
  // A small bend in two planes gives the silhouette a different taper
  // viewed from either side of the wind.
  const at=rootedLeader(g,[[0,-.045,0],[.04,h*.2,.03],[0,h*.4,.074],
    [lean*.31,h*.6,-.032],[lean*.65,h*.8,.02],[lean,h,0]],.159+.026*stage,.014)
  const n=32+stage*5,a=between(0,turn)
  for(let i=0;i<n;i++){
    const u=i/n,root=at(.086+.795*u+spread(.011)),x=a+i*golden+spread(.18)
    const radius=(.591+.054*Math.sin(Math.PI*u))*(1-.62*u**4)*between(.88,1.08)
    const lift=h*(.179-.086*u**4)*between(.87,1.11)
    const p=offset(root,x,radius*.74,lift*.39)
    const q=offset(root,x+.14,radius*(.73-.21*u**3),lift)
    const tip=offset(q,x,-.083,lift*.21)
    g.branch([root,p,q],.036,.008,{flex:.37})
    // A brighter face and a blue-green edge follow each outer keel.
    // The sheltered seams between the upright shoots stay dark.
    const rib=.5+.5*Math.sin(3*x-1.42*u)
    const shade=spread(.09)+.111*u+.088*Math.cos(2.5*x)+.104*rib
    g.cloud(p,[radius*.73,lift*.62,radius*.58],{turn:-x,form:'scale',tilt:spread(.11),shade,openCore:true,
      color:rib>.69?'#509053':undefined})
    if(i%3===0)g.cloud(q,[radius*.46,lift*.48,radius*.43],{
      turn:-x,form:'scale',tilt:.15,shade:shade-.083,openCore:true,density:.72,color:rib>.61?'#609f49':'#38855a'})
    g.spray([p,q,tip],radius*.71,{form:'scale',side:across(x),flex:.73,shade:shade+.047,
      color:rib>.71?'#76a94d':undefined})
    for(const dir of [-1,1]){
      const b=x+dir*between(.7,1.3)
      const bud=offset(p,b,radius*between(.26,.53),lift*.16)
      const top=offset(bud,x,-radius*(.12+.31*u**3),lift*between(.37,.58))
      g.spray([p,bud,top],radius*.53,{form:'scale',count:14,side:across(b),flex:.83,
        color:dir>0&&rib>.32?'#669c4a':dir<0&&rib<.37?'#388361':undefined,shade:shade+.056*dir})
    }
    if(i>n*.29&&i<n*.81&&i%3===0){
      const stalk=offset(p,x,radius*.59,.15)
      g.branch([p,stalk],.011,.005)
      g.accent(stalk,.052,{form:'fruit',aspect:1.04,color:i%2?'#9d7040':'#988658'})
    }
  }
  // Long interior axes overlap the shorter sprays on the outside. Keep
  // the green seams continuous where a long external shoot curves inward.
  for(let i=0;i<3;i++){
    const x=a+i*turn/3+.41,t=.23+.17*i
    const root=at(t)
    const elbow=offset(at(t+.149),x,.25)
    const shoulder=offset(at(t+.276),x+.32,.37)
    const tip=offset(at(t+.373),x+.49,.28)
    g.branch([root,elbow,shoulder,tip],.043,.012,{flex:.29})
    g.spray([root,elbow,shoulder,tip],.48,{form:'scale',side:across(x),count:24,shade:.009})
    for(const [j,p] of [elbow,shoulder,tip].entries()){
      const r=.39-.036*i-.019*j
      g.cloud(p,[r,h*.128,r*.84],{form:'scale',turn:-x,shade:.086,density:.78})
    }
  }
  // Tight young tips form the luminous cap seen down the trunk axis.
  const bud=at(1)
  g.cloud(at(.968),[.28,.51,.26],{form:'scale',shade:.041,color:'#387945'})
  for(let i=0;i<8;i++){
    const b=a+golden*i,p=at(.851+.019*i)
    const edge=offset(p,b,(1-i*.098)*.38,.29)
    const q=offset(edge,b,-.05,between(.23,.48))
    g.spray([p,edge,q],.27,{form:'scale',side:across(b),count:13,shade:.058,color:i%2?'#509552':'#347944'})
  }
  g.spray([at(.92),bud,offset(bud,a,.037,.27)],.22,{form:'scale',count:18,shade:.19})
}

// Flaring roots start inside the old bole. A narrow, winding ridge runs
// from each shoulder into the trunk with both of its ends under the bark.
function bole(g,h,lean,angle){
  const width=.31+.095*g.stage
  const path=[[0,-.056,0],[-.103,.29,.02],[-.19,.67,.06],[.08,1.22,.13],
    [lean-.08,h*.66,.07],[lean,h*.8,.04],[lean+.46,h,.18]]
  const at=curve(path)
  g.branch(path,width,.077,{ancient:true,sculpt:true,flare:.19,flex:.05,
    profile:[width*1.07,width,width*.82,width*.74,width*.57,width*.39,.077]})
  for(let i=0;i<5;i++){
    const a=angle+i*turn/5+g.spread(.22)
    const knee=offset(path[1],a,width*1.09,-.147)
    const toe=offset(knee,a+.28,width*g.between(.63,1.38),-.103)
    const heel=offset(toe,a-.15,width*.65,-.134)
    const gauge=width*g.between(.33,.51)
    g.branch([path[2],knee,toe,heel],gauge,.018,{bark:'root',ancient:true,flex:0,
      profile:[gauge,gauge*.86,gauge*.47,.018]})
    const fork=offset(toe,a-.94,width*.68,-.081)
    g.branch([knee,offset(knee,a-.77,width*.4,-.085),fork],gauge*.51,.014,{bark:'root',flex:0})
    const rib=[knee]
    for(let j=1;j<=6;j++){
      const radius=width*(1.034-.051*j)*(j===6?.78:1)
      rib.push(offset(at(.105+.074*j),a+.27*j,radius))
    }
    g.branch(rib,width*(.169+.036*Math.cos(3*a)),.026,{bark:'root',flex:0})
    // Narrow strips of older bark split away from a root and dive back
    // below the bole. Vary their lengths to let light into the furrows.
    const split=offset(at(.123),a-.38,width*1.03)
    const turnIn=offset(at(.232+.048*Math.sin(a)),a-.21,width*.948)
    const shoulder=offset(at(.316+.039*Math.cos(a)),a+.13,width*.83)
    const under=offset(at(.407+.046*Math.cos(a)),a+.36,width*.54)
    g.branch([knee,split,turnIn,shoulder,under],width*.093,.016,
      {bark:'root',profile:[width*.093,width*.121,width*.13,width*.086,.016],flex:0})
  }
  return at
}

function olives(g,tip,b,size){
  const p=offset(tip,b,size*.73,-.074)
  const end=offset(p,b,size*.12,-size*.24)
  const other=offset(p,b+.86,size*.14,-size*.16)
  g.branch([tip,p,end],.011,.005,{flex:.61})
  g.branch([p,other],.007,.003,{flex:.69})
  const purple=g.random()<.54
  g.accent(end,.045,{form:'fruit',aspect:1.44,axis:[.17,-1,.21],color:purple?'#4b3549':'#868b34'})
  g.accent(other,.037,{form:'fruit',aspect:1.52,axis:[-.24,-1,.11],color:purple?'#624657':'#a2a546'})
}

export function groveOlive(g){
  const {between,spread,stage}=g,h=between(2.48,3.15),lean=spread(.51),a=between(0,turn)
  const at=bole(g,h,lean,a)
  const n=7+stage
  for(let i=0;i<n;i++){
    const b=a+golden*i+spread(.28),root=at(.46+.49*i/n)
    const r=between(1.09,2.14),rise=between(.67,1.51)
    const p=offset(root,b-.19,r*.55,rise*.23)
    const elbow=offset(p,b+.34,r*.31,rise*.34)
    const head=offset(root,b,r,rise)
    const base=between(.105,.156)
    g.branch([root,p,elbow,head],base,.027,{profile:[base,base*.79,base*.55,.027],flex:.32})
    for(let j=0;j<4;j++){
      const k=b+j*golden+spread(.39),start=j===0?elbow:head
      const extent=between(.49,.85)
      const tip=offset(start,k,between(.33,.86),between(.03,.61))
      g.branch([start,offset(join(start,tip,.58),k-.69,.074,-.068),tip],.034,.009)
      const tone=.146*Math.cos(k)+spread(.054)
      g.cloud(tip,[extent*.94,extent*between(.54,.91),extent*.76],{form:'lance',turn:-k,openCore:true,
        tilt:spread(.42),shade:tone,density:1.03})
      for(const sign of [-1,1]){
        const way=k+sign*between(.42,.91)
        const bend=offset(tip,way,extent*.65,between(.034,.32))
        const end=offset(bend,way+.16,extent*.54,between(-.31,.19))
        const narrow=(sign<0)===(j%2===0)
        // The opposite lanceolate pairs share the folded ash leaflet
        // profile, here on a shorter, silvery shoot with a finer stalk.
        const path=[tip,bend,end]
        const outer=Math.hypot(end[0],end[2])>2.04
        if(outer&&narrow)g.branch(path,.012,.004,{bark:'green',flex:.72})
        g.spray(path,extent*(narrow?.177:.216),{form:'lance',botany:'ash',
          count:5,flex:.94,side:across(way),
          color:sign<0&&j%2?'#9da975':undefined,shade:tone+.097})
      }
      if(g.random()<.57)olives(g,tip,k,extent)
    }
    if(i%3===0){
      const way=b+1.63
      const spur=offset(p,way,.35,.37)
      const tuft=offset(spur,way+.42,.29,.26)
      g.branch([p,spur,tuft],.046,.01)
      g.cloud(tuft,[.58,.42,.466],{turn:-way,tilt:.38,shade:.041,form:'lance',openCore:true,density:1.13})
      g.spray([spur,tuft,offset(tuft,way,.48,.18)],.14,{form:'lance',botany:'ash',count:5,flex:.86,shade:.09})
    }
  }
  const tip=offset(at(1),a+.54,.47,.42)
  g.branch([at(1),offset(at(1),a,.36,.19),tip],.055,.019)
  g.cloud(tip,[.737,.52,.662],{form:'lance',tilt:.35,turn:-a,shade:.093,openCore:true,density:1.14})
}
