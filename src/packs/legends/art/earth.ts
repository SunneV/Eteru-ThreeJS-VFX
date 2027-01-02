import {TAU,arc,copy,ease,mix,point,radial,shift,up,Z} from './mesh.js'
import {burst} from './motion.js'

// A fractured column levers around its embedded foot. Two irregular
// cross sections and a broken cap prevent repeated straight slab faces.
function slab(frame,{start,end,offset,height,heat,key}){
  const {body,light,random}=frame
  const center=shift(mix(start,end,.5),offset,.38)
  const lateral=copy(end).sub(start)
  const crown=up(shift(center,offset,-.23+.32*random(key)),height*(.87+.28*random(key+416)))
  const twist=random(key+311)*.72
  const cut=j=>{
    const angle=j*TAU/7+twist
    const dx=Math.cos(angle)*(.58+.33*random(key+j))
    const dy=Math.sin(angle)*(.42+.21*random(key+25+j))
    const foot=shift(center,lateral,dx).addScaledVector(offset,dy)
    const shoulder=up(mix(foot,center,.14*random(key+j)),height*(.23+.21*random(key+54+j)))
    const edge=up(mix(foot,crown,.24+.29*random(key+67+j)),height*(.29-.36*dy))
    return {foot,shoulder,edge}
  }
  const first=cut(0)
  let prev=first
  for(let i=1;i<=7;i++){
    const next=i===7?first:cut(i)
    const tone=.031+.13*random(key+293+i)
    body.facet(prev.foot,prev.shoulder,next.foot,tone,.63)
    body.facet(next.foot,prev.shoulder,next.shoulder,tone,.71)
    body.facet(prev.shoulder,prev.edge,next.shoulder,tone,.8)
    body.facet(next.shoulder,prev.edge,next.edge,tone,.92)
    body.facet(prev.edge,next.edge,crown,tone+.07,.98)
    if(i===3||i===5)light.streak(prev.edge,crown,.042,.76,.98*heat)
    prev=next
  }
  light.streak(start,crown,.063,.76,1.12*heat)
}

function debris(f,start,dir,t,i,heat){
  const {body,light,random}=f
  const age=t*(1+.65*random(i+293))
  if(age<=0||age>=1)return
  const size=(.021+.102*random(i+18))*Math.sqrt(arc(age))
  const p=up(shift(start,dir,age),(.38+2.42*random(i+317))*4*age*(1-age))
  const axis=radial(i+13*age,size,size)
  const top=shift(p,axis),bottom=shift(p,axis,-1.34)
  let a=shift(p,radial(age*6,size))
  for(let j=0;j<4;j++){
    const b=shift(p,radial((j+1)*TAU/4+age*6,size))
    body.facet(a,b,top,.09,.92)
    body.facet(a,b,bottom,.33,.62*heat)
    a=b
  }
  light.flare(bottom,size*2.35,.67,heat*.81)
}

const seam=u=>point(4.45*(u-.5),.041,.68-1.42*u+.16*Math.sin(u*46)+.12*Math.sin(u*11))

export function quake(f,t){
  const {light,random}=f
  const front=ease(.02,.33,t),fade=1-ease(.68,1,t)
  light.ribbon(64,u=>({p:seam(u*front),w:arc(u)*.37,tone:.69,gain:2.31*fade}))
  for(let i=0;i<19;i++){
    const u=i/19,age=t-u*.28,lift=ease(.035,.19,age)*fade
    if(lift<.001)continue
    const a=seam(u),b=seam(u+1/19),seed=random(i)
    const h=lift*(.17+.77*arc(u)+.58*seed),heat=lift*(.55+.87*seed)
    const pillar=(1-ease(.16,.63,age))*lift
    const tip=point(.39*(seed-.5),1+2.55*seed,.53*(random(i+39)-.5)).multiplyScalar(pillar)
    light.ribbon(8,s=>({
      p:shift(a,tip,s),w:(1-s)*(.08+.28*seed),tone:.53+.2*(1-s),gain:heat*(1-s)*pillar*2.03
    }))
    light.streak(a,shift(a,tip),.053,.91,pillar*heat*1.52)
    for(const sign of [-1,1]){
      const key=i*17+sign*116,grain=random(key+113)
      const axis=point((.21+.53*grain)*sign,0,sign),gap=(.083+.19*seed)*lift
      const p=shift(a,axis,gap),q=shift(b,axis,gap),out=copy(axis).multiplyScalar((.41+.58*grain)*lift)
      slab(f,{start:p,end:q,offset:out,height:h*(.42+.69*grain),heat,key})
      const dust=up(shift(a,axis,.32+age*1.72),(.13+.55*age)*lift)
      f.mist.flare(dust,(.4+.42*grain)*lift,.18+.12*grain,.62*lift,1+grain)
      const edge=shift(p,out),fork=shift(edge,axis,seed*.58)
      light.streak(edge,fork,.049,.65,heat*2.1)
      light.streak(fork,shift(fork,axis,.22).add(point(.29,0,0)),.033,.67,heat)
      light.streak(a,p,.082,.92,heat)
      debris(f,a,axis.multiplyScalar(.74+grain),(age-.10)/.58,key,heat)
    }
  }
  burst(f,point(0,.15,0),(t-.16)/.72,2.38,2.61,.91)
}

function meteor(f,t){
  const {body,light,random,mist}=f
  const fall=Math.min(1,t/.26),size=ease(0,.09,t)*(1-ease(.26,.345,t))
  const path=point(1.8,4.05,-1.32)
  const at=up(copy(path).multiplyScalar(1-fall*fall),.19)
  const axis=path.normalize(),x=copy(axis).cross(Z).normalize(),z=copy(x).cross(axis)
  // A bevelled star with a spinning crystal heart. The upper and
  // lower ridges are distinct at grazing angles, including close to contact.
  body.bulb(at,.266*size,.68,.95)
  const front=point(.33,.31,1).normalize()
  const side=copy(front).cross(x).normalize()
  const edge=i=>{
    const a=i*TAU/10+t*6.8
    const r=(i%2?.28:.68)*size
    return shift(at,side,Math.cos(a)*r).addScaledVector(x,Math.sin(a)*r)
  }
  for(let i=0;i<10;i++){
    const p=edge(i),q=edge(i+1)
    for(const sign of [-1,1]){
      const tip=shift(at,front,sign*.31*size)
      body.facet(p,q,tip,i%2?.46:.71,1.04,1)
      light.streak(tip,p,.036*size,.87,.94)
    }
    light.streak(p,q,.071*size,.93,1.41)
    if(i%2===0)light.flare(p,.16*size,.8,1.24,2)
  }
  for(let i=0;i<9;i++){
    const a=i*TAU/9+t*12
    light.ribbon(27,u=>{
      const b=a+1.86*u+.48*Math.sin(6*u+i),k=(.19+.23*arc(u)+.16*u)*size
      const p=shift(at,axis,u*(2.59+random(i)*1.32)*size).addScaledVector(x,Math.cos(b)*k).addScaledVector(z,Math.sin(b)*k)
      return {p,w:(1-u)*size*(.071+.18*arc(u)),tone:.32+.41*(1-u),gain:1.19*(1-u)}
    })
  }
  for(let i=0;i<31;i++){
    const u=(random(i)+t*2.7)%1,v=random(i+59),r=(.31+.47*v)*size
    const p=shift(at,axis,(.28+3.55*u)*size)
      .addScaledVector(x,Math.sin(i+u*4)*r).addScaledVector(z,Math.cos(i+u*4)*r)
    const k=arc(u)*size
    if(i%2===0)mist.flare(p,k*(.61+v*.39),.24+.32*v,.49*k,1+v)
    light.streak(p,shift(p,axis,.23*k),.023*k,.77,2.1*k)
    light.flare(p,.053*k,.86,1.76*k)
  }
  light.flare(shift(at,Z,.33),size*.74,.63,.89,2)
  light.streak(shift(at,axis,.28),shift(at,axis,1.73*size),.22*size,.89,1.66)
}

export function star(f,t){
  if(t<.345)meteor(f,t)
  const {body,light,random}=f
  const age=t-.26,ground=point(0,.069,0)
  const lock=ease(0,.245,t)*(1-ease(.26,.32,t))
  for(let i=0;i<15;i++){
    const ray=radial(TAU*i/15+t+.14*random(i))
    const a=shift(ground,ray,.35*lock)
    const b=shift(ground,ray,(1.13+.46*random(i))*lock)
    const crack=shift(mix(a,b,.66),radial(i*2.4),.15*lock)
    light.streak(a,crack,.057,.52,lock)
    light.streak(crack,b,.046,.64,lock)
    light.flare(b,.084*lock,.77,.94)
  }
  if(age<0)return
  const pulse=1-ease(0,.14,age),heat=1-ease(.3,.74,age)
  const rise=ease(0,.103,age)*heat,shock=ease(0,.37,age)
  light.flare(up(ground,.41),1.16*pulse,.72,1.38*pulse,2)
  if(age===0)return
  light.ring(up(ground,.18),2.93*shock,.159*(1-shock),.82,heat*1.86)
  burst(f,ground,age/.69,2.85,3.62,.76)
  for(let i=0;i<26;i++){
    const a=TAU*i/26,ray=radial(a)
    const p=shift(ground,ray,.97*rise),q=shift(ground,radial(a+.234),.97*rise)
    const h=rise*(.22+.58*random(i))*(1+.16*Math.cos(age*46))
    slab(f,{start:p,end:q,offset:copy(ray).multiplyScalar((.48+.45*random(i+52))*rise),height:h,heat,key:i*23})
    const ash=shift(ground,ray,1.12*rise+shock*1.08)
    ash.y+=rise*(.24+.58*random(i+25))
    f.mist.flare(ash,.71*rise,.14+.23*random(i),heat*.53,1+random(i+91))
    body.facet(ground,p,q,.22,.85)
    const split=shift(shift(ground,ray,.58*rise),radial(a+1.57),.085)
    light.streak(up(ground,.026),up(split,.031),.067,.65,1.58*heat)
    light.streak(up(split,.031),up(p,.025),.045,.76,1.41*heat)
    debris(f,p,copy(ray).multiplyScalar(1.81),age/.72,i,heat)
    const plume=arc(Math.min(1,age/.55)),high=(.44+1.88*random(i+84))*plume
    light.ribbon(10,u=>{
      const point=shift(mix(ground,p,.9),radial(a+2*u),u*.49)
      return {p:up(point,u*high),w:.18*(1-u),tone:.54,gain:heat*plume*(1-u)*1.24}
    })
  }
}
