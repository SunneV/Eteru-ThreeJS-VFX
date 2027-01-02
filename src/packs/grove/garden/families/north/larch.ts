import {across,golden,join,offset} from './bough.js'

// Older side shoots bend under the branch. Their free ends curl back out
// in a different plane, so that a gust catches the two sides in succession.
export function trailingShoot(g,root,a,side,width,drop,level){
  const reach=width*(.37+.12*Math.cos(3*a))
  const clearance=1.19+.106*Math.sin(3*a)
  const depth=Math.min(Math.max(.13,root[1]-clearance),drop*(1.76+.26*Math.sin(5*a)))
  const shoulder=offset(root,a,reach*.68,-depth*.14)
  const bend=offset(shoulder,a+side*.52,reach*.33,-depth*.52)
  const end=offset(bend,a-side*.83,reach*.32,-depth*.34)
  const shade=.042*Math.sin(7*a)
  const tassel=depth>.51
  g.spray([root,shoulder,bend,end],width*(tassel?.39:.342),{
    form:'needle',style:g.key,count:tassel?14:12,side:across(a-.56*side),flex:.957+shade,
    shade:shade+.06,color:tassel?(side>0?'#37763a':'#50963e'):undefined
  })
  // Only the inner shoot on an old lower bough carries another fork.
  if(level<.4&&side>0&&depth>.51){
    const twig=offset(shoulder,a+side*1.25,reach*.58,-depth*.19)
    const tip=offset(twig,a+side,reach*.31,-depth*.35)
    g.spray([shoulder,twig,tip],width*.26,{form:'needle',style:g.key,
      side:across(a+side),count:8,flex:1,color:'#65a344',shade:.031})
  }
}

// The fresh leader extends beyond the youngest whorl on a pliant stem.
export function larchTop(g,at,angle){
  const base=at(1),a=angle+g.spread(.51)
  const bow=offset(base,a,.11,.21)
  const peak=offset(bow,a-.83,.051,.23)
  const needle={form:'needle',style:g.key,color:'#559e48'}
  g.spray([at(.936),base,bow,peak],.306,{...needle,side:across(a),count:22,flex:.97})
  const bud=offset(base,a+2.57,.14,.12)
  g.spray([base,bud,offset(bud,a+2.69,.06,.17)],.17,{...needle,side:across(a+2.57),count:8,flex:1})
  g.cloud(at(.982),[.273,.46,.24],{form:'needle',turn:-a,tilt:-.14,shade:-.037,color:'#599847',density:.92})
  for(let i=0;i<8;i++){
    const u=i/8,b=a+i*golden
    const p=at(.858+.153*u+g.spread(.008))
    const r=(.62-.44*u)*g.between(.81,1.19)
    const height=g.between(.35,.68)*(1-.44*u)
    const elbow=offset(p,b+.23,r*.58,height*.3)
    const tip=offset(p,b,r,height)
    g.spray([p,elbow,tip],.38-.155*u,{...needle,count:12,side:across(b),shade:-.071+g.spread(.058),flex:.91})
    if(i%3===0)g.cloud(elbow,[.24,.31,.16],{form:'needle',turn:-b,tilt:.53,
      color:'#47883e',shade:-.096,density:.61,openCore:true})
  }
  // Tufts of short shoots persist between the long annual whorls. An
  // older spur bears a low drooping tip, with a much paler bud above it.
  for(let i=0;i<9;i++){
    const b=a+golden*i+.82,side=i%2?1:-1
    const p=at(.647+.029*i+g.spread(.007))
    const reach=(.86-.047*i)*g.between(.72,1.14)
    const wrist=offset(p,b+.21*side,reach*.57,g.between(.04,.19))
    const tip=offset(p,b,reach,g.between(.31,.52))
    g.branch([p,wrist,tip],.019,.005,{flex:.61})
    g.spray([p,wrist,tip],.26+reach*.16,{...needle,count:11,flex:.91,side:across(b),shade:-.062})
    g.cloud(wrist,[.19+reach*.23,.26,.23],{form:'needle',color:'#4c8f44',turn:-b,tilt:.34,
      openCore:true,density:.68,shade:-.067})
    if(i%2===0)trailingShoot(g,wrist,b+.96*side,side,.69,.21,.76)
  }
}

// The pale tips are a continuation of the shaded stem. Splitting at a
// common knot preserves the deflection under wind and accumulated snow.
export function larchPendant(g,path,a,side,wide,{shade,flex,count}){
  const [root,p,q,end]=path
  const needle={form:'needle',style:g.key,side:across(a)}
  if(root[1]-end[1]<1.13){
    g.spray(path,wide,{...needle,count,color:'#53963a',shade,flex})
    return
  }
  g.spray([root,p,q],wide,{...needle,count:Math.ceil(.58*count),shade:.056+shade,flex:flex*.82})
  const bow=offset(join(q,end,.56),a+side*2.08,wide*(.21+.135*Math.sin(3*a)))
  g.spray([q,bow,end],wide*.94,{...needle,side:across(a+side),count:Math.ceil(.56*count),
    color:'#5e9f41',shade:shade*.54-.023,flex})
}
