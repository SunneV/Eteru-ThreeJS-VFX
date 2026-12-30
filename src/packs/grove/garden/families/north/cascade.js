import {across,cone,join,offset} from './bough.js'
import {larchPendant} from './larch.js'

// The two sides of one curtain see different light. Copper leaves turn
// cinnamon at the edge, while a willow exposes its pale undersides.
function glaze(key,phase){
  if(key==='weepingBeech')return phase>.66?'#b7524e':phase<-.51?'#8a354f':undefined
  if(key==='youngii')return phase>.17?'#80ad54':phase<-.37?'#448954':undefined
  if(key==='willow'&&phase>.46)return '#92b745'
}

export function fallingShoot(g,c,root,a,len,side,fork){
  const {key,between,spread}=g
  const pine=c.leaf==='needle',beech=key==='weepingBeech',willow=key==='willow'
  const width=c.tuft*(pine?between(.44,.69):beech?between(.3,.49):between(.29,.53))
  const length=Math.min(root[1]-.26,len)
  const reach=between(.18,.52)*c.tuft+length*(willow?.046:pine?.065:.032)
  const curl=side*between(.76,1.57),sun=Math.sin(a*3.17+side)
  const p=offset(root,a,reach*.83,-length*.138)
  const q=offset(root,a+curl*.53,reach*1.22,-length*.49)
  const end=offset(root,a+curl,reach+length*spread(.066),-length)
  const count=Math.min(32,Math.round(length*5.2)+8)
  const flex=between(.82,1),shade=spread(.109)
  if(pine)larchPendant(g,[root,p,q,end],a,side,width,{shade,flex,count})
  else{
    const bend=offset(join(q,end,.58),a-curl*1.91,length*spread(.056))
    const color=glaze(key,sun)
    g.spray([root,p,q,bend,end],width,{form:c.leaf,style:key,side:across(a),
      count,flex,shade:shade+(beech?.087:.06),color})
  }
  if(willow||length<1.14||!fork)return
  const b=a+side*1.57
  const twig=offset(p,b,width*between(.81,1.31),width*.27)
  const bow=offset(twig,b+.38,width*.46,-length*.24)
  const bud=offset(twig,b-.21,width*.63,-length*between(.33,.53))
  g.spray([p,twig,bow,bud],width*(beech?.88:.73),{form:c.leaf,style:key,count:12,
    side:across(b),flex:.98,shade:pine?.17:.095,color:glaze(key,-sun)})
  if(beech&&sun>.41){
    g.cloud(bow,[width*.73,width*1.25,width*.62],{form:'leaf',turn:-b,tilt:-.43,
      openCore:true,shade:shade+.031,density:.58,flex:.95})
  }
  if(key==='youngii'&&sun<-.39){
    g.accent(twig,.017,{form:'fruit',aspect:3.72,axis:[.18,-1,.21],color:'#c48e48'})
  }
}

// The longest shoots come from the downward side of each crook, not
// from a regular ring. A thinner neighbour peels away from the same elbow.
export function cascade(g,c,root,a,r,level,i){
  const {key,between,spread}=g
  const pine=c.leaf==='needle',beech=key==='weepingBeech',willow=key==='willow'
  const bend=spread(.31),sign=i%2?1:-1
  const size=c.tuft
  const rise=level-root[1]+size*(.35*Math.sin(a*2.7)+spread(.24))
  const knee=offset(root,a+bend,r*.29,rise*(beech?.86:.68))
  const arch=offset(root,a-bend*.42,r*.69,rise)
  const drop=c.tip*between(.59,1.54)
  const wrist=offset(root,a-bend*.18,r*.91,rise-drop*.35)
  const end=offset(root,a,r,rise-drop)
  const gauge=size*between(.13,.185)
  g.branch([root,knee,arch,wrist,end],gauge,.019,{bark:c.bark,flex:.33,
    profile:[gauge,gauge*.86,gauge*.58,gauge*.31,.019]})
  const form=pine?'needle':willow?'lance':'leaf'
  const phase=Math.cos(2.1*a)
  g.cloud(arch,[r*between(.31,.44),size*(beech?.81:.72),size*between(.77,1.13)],{
    form,turn:-a,tilt:spread(.27),openCore:true,shade:.116*phase})
  if(pine&&i%2===0){
    const spur=offset(wrist,a+.56,.115,.106)
    g.branch([wrist,spur],.013,.005)
    cone(g,spur,1,.045,'#a74e3f')
  }
  for(const s of [-1,1]){
    const x=a+s*between(.68,1.33),outer=s===sign
    const base=outer?arch:wrist
    const bud=offset(end,x,size*between(.54,1.08),size*(outer?.11:-.22)+spread(.14))
    const elbow=offset(join(base,bud,.49),x,size*.27,size*.33)
    g.branch([base,elbow,bud],size*.059,.012,{flex:.5})
    if(beech&&outer)g.cloud(elbow,[.67,.43,.49],{form,turn:-x,tilt:-.26,openCore:true,shade:.04,density:.8})
    if(pine&&outer){
      const twig=offset(elbow,x+s*.68,.28,.074)
      const fall=offset(twig,x+s*.46,.25,-.34)
      g.spray([elbow,twig,fall],.22,{form:'needle',style:'larch',side:across(x),count:9,flex:.93,shade:.083})
    }
    const lift=outer?.21:-.16
    g.cloud(bud,[size*between(.67,.97),size*between(.41,.69),size*between(.58,.86)],{
      form,turn:-x,tilt:-.45+lift,openCore:true,shade:.103*phase+lift*.47})
    for(let j=0;j<c.chains;j++){
      const way=x+s*((j+.5)/c.chains-.5)*2.71+spread(.18)
      const reach=size*between(.33,.79)
      const tip=offset(bud,way,reach,-size*between(.04,.44))
      g.branch([bud,offset(bud,way+.15*s,reach*.56,.052),tip],size*.023,size*.008,{flex:.61})
      const main=j===(outer?0:c.chains-1)
      const length=main?between(.76,.994):between(.27,.85)+.071*phase
      const split=j%2===0||(!pine&&outer&&j===1)
      fallingShoot(g,c,tip,way,(tip[1]-.22)*length,s*between(.38,.86),split)
    }
  }
}
