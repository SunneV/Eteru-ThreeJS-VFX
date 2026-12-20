const {sin,cos,PI}=Math,tau=2*PI
const roundedShots=new Set([1,3,6,11,15,22,25,27])
const stoneShots=new Set([1,6,22])
const spinningShots=new Set([4,9,13,16,19,21,23,28])
const wideShots=new Set([7,8,14,26])

// Projected silhouettes use the head stations of the 3D fletching profiles.
const heads={
  hawk:[.17,.063,.07,.166,.44,.102,.75,0],
  broadhead:[.16,.077,.004,.197,.42,.162,.75,0],
  piercer:[.17,.063,.29,.073,.65,.035,.75,0],
  leaf:[.17,.05,.21,.117,.34,.174,.47,.149,.61,.083,.75,0],
  bolt:[.17,.126,.32,.145,.49,.129,.75,0],
  moon:[.16,.087,.01,.22,.36,.157,.59,.07,.75,0],
  thorn:[.18,.081,.06,.158,.39,.082,.28,.157,.55,.09,.75,0],
  crystal:[.16,.056,.31,.155,.62,.08,.75,0]
}

// The arrow profile is independent of flight, wound state and palette.
function prepareArrow([name,head]){
  const bolt=name==='bolt',end=bolt?-.73:-1.17,w=bolt?.058:.036,len=bolt?.31:.51
  const parts=[
    ['dark',[end,-w,.21,-w,.21,w,end,w]],
    ['hot',[end,0,.2,0,.2,w*.56,end,w*.56]]
  ]
  for(const side of [-1,1]){
    const q=[.17,0]
    for(let i=0;i<head.length;i+=2)q.push(head[i],head[i+1]*side)
    parts.push([side>0?'hot':'tint',q],
      ['tint',[end+.06,side*w,end+.055,side*.18,end+len,side*w]],
      ['hot',[end+.05,side*.18,end+.19,side*.12,end+len,side*w]])
  }
  return [name,{parts,stops:[end,-.06,.07,.15],w}]
}
const profiles=Object.fromEntries(Object.entries(heads).map(prepareArrow))
const facets=Array.from({length:10},(_,i)=>[cos(i*tau/10),sin(i*tau/10)])
const stars=new Map()
function star(n){
  if(stars.has(n))return stars.get(n)
  const points=[]
  for(let i=0;i<2*n;i++){
    const r=i%2?.13:.48
    points.push(r*cos(i*PI/n),r*sin(i*PI/n))
  }
  stars.set(n,points)
  return points
}

export const isFletched=body=>Boolean(profiles[body.head])

export function missile(frame,{x,y,theta,size,strength:a,sword,contact,body}){
  const {ctx,s,t,glow,poly,dark,hot,tint,ink,ring,stroke,sample}=frame
  if(a<=0)return
  const {head:profile,variant:v}=body
  glow(x,y,size*(sword?.98:.74),a*.69)
  ctx.save();ctx.translate(x,y);ctx.rotate(theta);ctx.scale(size,size)
  const shape=(c,p)=>poly(c,p,a)
  if(profiles[profile]){
    ctx.translate(-.75*contact,0)
    const {parts,stops,w}=profiles[profile]
    for(const [color,points] of parts)shape(frame[color],points)
    for(const u of stops){
      ink(u===.15?hot:tint,a);ctx.fillRect(u,-1.7*w,.043,3.4*w)
    }
    if(profile==='crystal')shape('#ffffff',[.23,.045,.36,.112,.68,.018])
  }else if(s.payload==='icicle'){
    ctx.translate(-.94*contact,0)
    shape('#429dda',[-.68,0,-.61,-.29,-.31,-.17,.94,0,-.31,.17,-.61,.29])
    shape('#c6efff',[-.61,-.29,-.31,-.17,.94,0,-.31,.02])
    shape('#f6feff',[-.29,.21,-.18,.03,.59,0])
  }else if(sword){
    ctx.translate(-(v===29?1.12:.9)*contact,0)
    // Three crossguards and tip profiles use the same summoning geometry.
    const w=v===20?.123:v===29?.062:.086,l=v===29?1.12:.9
    shape(dark,[-.76,-.044,-.76,.044,-.3,.058,-.3,-.058])
    shape(tint,[-.38,-w,.53,-w,l,0,.53,w,-.38,w])
    shape(hot,[-.38,w,.53,w,l,0,-.38,0])
    shape(tint,[-.43,0,-.38,.29,-.21,.38,-.29,.17,-.29,-.17,-.21,-.38,-.38,-.29])
    shape(hot,[-.47,0,-.35,.088,-.21,0,-.35,-.088])
    ring(-.77,0,.056,{width:.05,strength:a,color:hot})
  }else if(roundedShots.has(v)){
    const stone=stoneShots.has(v),drop=v===3||v===25
    if(stone)ctx.rotate(t*4)
    ctx.beginPath()
    for(let k=0;k<10;k++){
      const [dx,dy]=facets[k],r=.26+(stone?.16*(sample(k)-.5):0)
      ctx.lineTo(dx*r-(drop&&k===5?.38:0),dy*r)
    }
    ink(v===15||stone?dark:tint,a);ctx.fill()
    if(stone)shape(tint,[-.17,.19,.07,.07,-.09,-.24,.19,.08])
    else ring(0,0,.26,{width:.046,strength:a,color:hot})
    if(v!==15)glow(.055,.058,.17,a)
  }else if(spinningShots.has(v)){
    ctx.rotate(t*7)
    if(v===9||v===16){
      ring(0,0,.35,{width:.095,strength:a});ring(0,0,.35,{width:.024,strength:a,color:hot})
      ring(0,0,.18,{width:.029,strength:a,color:hot})
    }else if(v===13||v===23||v===28){
      shape(hot,star(v===13?5:v===23?8:4))
    }else{
      ctx.beginPath();ctx.moveTo(0,.63);ctx.quadraticCurveTo(.8,0,0,-.63)
      ctx.quadraticCurveTo(.24,0,0,.63);ink(tint,a);ctx.fill();stroke(hot,.033,a)
    }
  }else{
    const w=v===10?.053:wideShots.has(v)?.161:.111
    const l=v===2||v===5?.93:.62
    shape(tint,[-l,0,-.22,w,l,0,-.22,-w]);shape(hot,[-.22,w,l,0,-l,0])
    if(v===0||v===17)shape(hot,[-.5,0,-.74,.19,-.7,0,-.74,-.19])
    if(v===14||v===26)shape(tint,[-.34,0,-.24,.29,-.15,0,-.24,-.29])
  }
  ctx.restore()
}
