import {across,cone,golden,join,offset} from './bough.js'

// Two- and three-year fir cones stand on the upper surface of a branch.
// Spruce cones hang from the underside, beyond the last short side shoot.
function cluster(g,p,a,up){
  const n=up&&g.random()<.54?2:1,dir=up?1:-1
  for(let i=0;i<n;i++){
    const r=(up?.097:.076)*g.between(.78,1.14)*(1-i*.15)
    const b=a+(i?1.26:-1.18)
    const base=offset(p,b,r*(up?1.81:.62),dir*r*.74)
    const center=offset(base,b,r*.26,dir*r*1.98)
    g.branch([p,base,center],r*.25,r*.12,{flex:.61})
    cone(g,center,dir,r,up?i?'#997047':'#ac5b3b':'#996342')
  }
}

// A heavy spruce drapes a comb of pendant branchlets beneath the beam.
// A silver fir makes horizontal fans. Blue spruce holds its stiff needles
// above and below the branch axis, casting a dark seam under the snow.
export function evergreenArm(g,spec,root,a,r,u,i){
  const {between,spread,key}=g
  const fir=key==='fir',blue=key==='blueSpruce',spruce=key==='spruce'
  const sag=spec.sag*between(.7,1.26)*r
  const tilt=(spec.tip+u*u*(fir?.46:.73)+spread(.11))*r
  const k=spread(.228)
  const arch=spruce?Math.max(0,.31-u*1.35):0
  const low=Math.max(-root[1]+(spruce?1.31:.44),tilt*.46-sag*.77+arch)
  const elbow=offset(root,a+k*.7,r*.48,low)
  const wrist=offset(root,a+k,r*.81,Math.max(-root[1]+(spruce?1.28:.36),tilt*.74-sag*.64+arch*.72))
  const tip=offset(root,a+k*1.21,r,tilt-sag*.13)
  const path=[root,elbow,wrist,tip]
  const width=Math.max(.24,spec.width*r**.66)*between(.83,1.14)
  const gauge=.014+r*(fir?.025:.021)
  g.branch(path,gauge,.006,{profile:[gauge,gauge*.71,gauge*.39,.006],flex:blue?.26:.39})
  const side=across(a+k)
  side[1]=k*(fir?.55:1.04)
  const shade=spread(.086)+.107*Math.sin(a+u*3.1)
  g.spray(path,width,{form:'needle',style:key,count:fir?23:19,side,flex:blue?.65:.86,
    shade:shade-(blue?.158:spruce?.081:.035)})
  const open=i%3===1
  for(const s of [-1,1]){
    if(s<0&&open)continue
    const from=s>0?elbow:wrist
    const b=a+k+s*between(.71,1.26)
    const run=width*between(.35,.68)*(spruce?.67:1)
    // At ground level the shoot changes from a vertical drop to a short
    // outward sweep. Leave room for the needles past the final joint.
    const floor=Math.min(from[1]-.15,1.14+.105*Math.sin(a*3)+.081*r)
    const descent=spruce?Math.min(from[1]-floor,r*between(.16,.42)):0
    const lift=spruce?-descent:run*between(-.14,blue?.43:.19)
    const peak=offset(from,b,run,lift)
    const bend=offset(join(from,peak,.46),b+s*.71,run*.15,spruce?descent*.18:-run*.15)
    const curl=Math.max(0,1.49-peak[1])*.39-.034+.068*Math.cos(a*2+b)
    const bud=offset(peak,b-s*.56,run*.24,spruce?curl:run*(fir?.17:.38))
    const green=spruce&&u<.21&&s>0?'#2d7740':undefined
    g.spray([from,bend,peak,bud],width*(spruce?.31:.43),{form:'needle',style:key,
      side:across(b),count:spruce?12:10,flex:blue?.73:.97,
      color:blue&&s===1?'#327184':green,shade:shade+(spruce?.014:blue?-.096:.042)})
  }
  if(r>.38){
    const radii=[r*(open?.39:.43),width*(blue?.321:fir?.243:.29),width*(open?.35:.449)]
    g.cloud(elbow,radii,{form:'needle',turn:-a,tilt:tilt/r-sag/r*.46,openCore:true,
      density:blue?.84:.9,shade:shade*.61-(blue?.098:.032)})
  }
  if(u>.39&&u<.91&&g.random()<(fir?.39:.19))cluster(g,wrist,a+k,fir)
}

// A dormant bud on a long internode can grow into the light between two
// large whorls. Keep the side shoots short to preserve the open profile.
export function sideBuds(g,at,knots){
  const spruce=g.key==='spruce'
  knots.sort((p,q)=>p.t-q.t)
  const gaps=knots.slice(1).map(({a,t},i)=>({a,t,gap:t-knots[i].t}))
  gaps.sort((p,q)=>q.gap-p.gap)
  for(const {a,t,gap} of gaps.slice(0,3)){
    if(gap<.042)break
    const b=a+golden*.65,run=.47+1.12*(1-t)
    const p=at(t-gap*.54)
    const elbow=offset(p,b+.27,run*.53,spruce?-.13:.031)
    const tip=offset(p,b,run,.13+.24*t)
    const twig=offset(elbow,b-1.11,run*.42,spruce?-.27:-.12)
    const bud=offset(twig,b-.68,.18,spruce?-.16:.18)
    const leaf={form:'needle',style:g.key,shade:.061,flex:.91}
    g.branch([p,elbow,tip],.032,.006,{flex:.49})
    g.branch([elbow,twig,bud],.017,.004,{flex:.61})
    g.spray([p,elbow,tip],run*.59,{...leaf,side:across(b),count:13})
    g.spray([elbow,twig,bud],run*.37,{...leaf,side:across(b-1.06),count:9})
    g.cloud(elbow,[.56*run,.31,.39*run],{form:'needle',turn:-b,tilt:.14,
      openCore:true,density:.72,shade:.027})
  }
}

export function tipWhorl(g,at,angle){
  const white=g.key==='fir',blue=g.key==='blueSpruce'
  const spruce=g.key==='spruce'
  const root=at(1)
  const bow=offset(root,angle,.053,.17)
  const end=offset(bow,angle+.77,.036,white?.14:.24)
  const needle={form:'needle',style:g.key}
  g.spray([at(.927),root,bow,end],blue?.29:spruce?.324:.236,{...needle,count:21,flex:.98,side:across(angle)})
  for(let i=0;i<7;i++){
    const a=angle+i*golden
    const p=at(.891+.016*i+g.spread(.005))
    const r=(white?.59:spruce?.65:.49)*(1-i*.113)*g.between(.83,1.17)
    const elbow=offset(p,a+.1,r*.61,.145)
    const tip=offset(p,a,r,g.between(.26,.65)*(1-i*.052))
    g.spray([p,elbow,tip],.36-.018*i,{...needle,count:12,side:across(a),shade:g.spread(.087)})
  }
  if(!spruce)return
  // The compact current shoot rises from the centre of last year's
  // growth. Smaller side buds stay green in the gaps below the crown.
  g.cloud(at(.973),[.26,.49,.21],{form:'needle',color:'#297a42',density:.86,shade:.042})
  for(let i=0;i<8;i++){
    const a=angle+i*golden+.81
    const p=at(.635+.044*i+g.spread(.009))
    const r=(1-.094*i)*g.between(.63,1.02)
    const elbow=offset(p,a+.25,r*.65,.06+r*.11)
    const tip=offset(p,a,r,.44+g.spread(.17))
    g.branch([p,elbow,tip],.022,.006,{flex:.5})
    g.spray([p,elbow,tip],.28+r*.27,{...needle,count:11,flex:.84,side:across(a),shade:.058})
    g.cloud(elbow,[.19+r*.31,.31,.16+r*.16],{form:'needle',turn:-a,tilt:.46,
      openCore:true,density:.64,shade:.012})
  }
}
