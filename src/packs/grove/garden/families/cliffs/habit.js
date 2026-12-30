const turn=2.39996323
const move=([x,y,z],a,r,h,s=0)=>[x+r*Math.cos(a)-s*Math.sin(a),y+h,z+r*Math.sin(a)+s*Math.cos(a)]
const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
export function stem(g,at,line,base,options={}){
  const reach=g.between(.96,1.08)*(.83+.17*g.stage)
  const tilt=g.spread(.16),depth=g.spread(.25)
  const path=line.map(([x,y,z],i)=>{
    const u=i/(line.length-1)
    return [at[0]+x*reach+g.spread(.11)*u,at[1]+y+tilt*u,at[2]+z+depth*u]
  })
  const r=base*(.74+.26*g.stage)
  const profile=path.map((_,i)=>r*(1.17-.98*(i/(path.length-1))**1.28))
  g.branch(path,r*1.17,r*.19,{flex:.21,sculpt:true,profile,...options})
  return path
}

function needle(g,p,a,r,shade,form){
  for(let i=0;i<4;i++){
    const angle=a+turn*i
    const length=g.between(.66,1.07)*r
    const q=move(p,angle,length*.57,.21*r,.13*r)
    const tip=move(p,angle,length,r*g.between(-.11,.34))
    g.spray([p,q,tip],r*g.between(.32,.54),{form,shade,flex:.71,count:11})
  }
}

function drape(g,p,a,size,tint){
  const length=size*g.between(.65,1.36)
  const q=move(p,a,size*.23,-.33*length)
  const tip=move(p,a,size*.27,-length,-size*.16)
  g.spray([p,q,tip],size*.29,{form:'trail',flex:.84,count:10,color:tint})
}

function blossom(g,p,a,r){
  const twig=move(p,a,r*.71,.17*r)
  const end=move(twig,a,.38*r,-.35*r)
  g.branch([p,twig,end],.022,.006,{flex:.61})
  for(const start of [twig,end]){
    const color=g.pick(['#ffcfdd','#f895af','#feecdb'])
    g.accent(start,r*.075,{form:'flower',color,axis:[g.spread(.46),g.between(-.5,1),.7]})
  }
}

function pad(g,p,a,r,s,shade){
  const b=g.spread(.11)+s.tilt
  const form=s.needle?'needle':'round'
  g.cloud(p,[r*s.width,r*s.deep,r*.84],{form,turn:-a,tilt:b,shade,flex:.54})
  for(const sign of [-1,1]){
    const angle=a+sign*g.between(.71,1.36)
    const q=move(p,angle,r*.46,g.between(.06,.17)*r,sign*.15)
    const end=move(p,angle,r*g.between(.68,.95),s.drop*r+g.spread(.21)*r,-sign*.06)
    g.branch([p,q,end],r*.066,r*.019,{flex:.57,bark:s.bark})
    g.cloud(end,[r*s.width*.63,r*s.deep*.72,r*.71],{form,turn:-angle,tilt:b*.77,shade:shade+g.spread(.14),flex:.76})
    if(s.needle)needle(g,end,angle,r*.68,shade,s.needle)
    if(s.drape)for(const d of [q,end])drape(g,d,angle,r,s.blossom?'#ef8aa2':null)
    if(s.blossom)blossom(g,end,angle,r)
  }
}

export function limbs(g,path,s,rows){
  const expansion=[.87,1,1.12][g.stage]
  for(const [i,[at,a,w,rise,size]] of rows.entries()){
    const origin=path.at(at),angle=a+g.spread(.21)
    const target=move(origin,angle,w*expansion,rise+g.spread(.12))
    const elbow=move(lerp(origin,target,.41),angle,-.11,rise<0?.06:.28,g.spread(.23))
    const knee=move(lerp(origin,target,.69),angle,.018,-.054,g.spread(.14))
    const girth=size*.118*expansion
    g.branch([origin,elbow,knee,target],girth,girth*.24,{bark:s.bark,flex:.29})
    const pigment=g.spread(.097)-.09+.18*i/rows.length
    pad(g,target,angle,size*expansion,s,pigment)
    if(w>1.16||i%3===0){
      const cross=angle+(i%2===0?1:-1)*1.13
      const peak=move(knee,cross,.75*size,g.between(.16,.62))
      const hinge=move(knee,cross,.42*size,.19,.15)
      g.branch([knee,hinge,peak],girth*.68,girth*.16,{bark:s.bark,flex:.39})
      pad(g,peak,cross,size*.68*expansion,s,pigment-.04)
    }
  }
  pad(g,path.at(-1),s.angle??0,s.r*expansion,s,.04)
}

export function snag(g,p,a,r){
  const heel=move(p,a,.49*r,r*.12,-.17*r)
  const elbow=move(p,a,.64*r,r*.36)
  const end=move(p,a,r,r*.44)
  g.branch([p,heel,elbow,end],r*.09,.014,{bark:'silver',flex:.18})
  const fork=move(heel,a-1.42,.34*r,r*.113)
  g.branch([heel,fork,move(fork,a,.31*r,-.21*r)],r*.05,.01,{bark:'silver',flex:.24})
}
