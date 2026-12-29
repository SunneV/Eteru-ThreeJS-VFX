import {DataUtils,Quaternion,Vector3} from 'three'

// Wings with a weight of their own. Every wing is a chain of five bones with a
// row of feather tips behind it, all of them masses in the world. The muscles
// draw them to a pose, but the body pulls the shoulder first and the rest
// follows as its inertia and the air allow: in a dive the wings stay behind,
// swing in and trail, at a sudden stop they fly on.
const J=6,long=(a,b,c)=>Math.sqrt(a*a+b*b+c*c)
const held=x=>Math.min(1,Math.max(0,x)),eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u
// A stroke: the shoulder lifts the arm, holds it for a blink and drives it
// down. Height of the arm, hand folded in, load of the air under the wing.
// In a long fight there are a hundred: only those of this moment are asked.
const spans=new WeakMap()
function spanOf(strokes){
  let one=spans.get(strokes)
  if(!one)spans.set(strokes,one={ordered:strokes.every(([start],i)=>!i||start>=strokes[i-1][0]),most:1.9*strokes.reduce((n,[,long])=>Math.max(n,long),0)})
  return one
}
export function strokeSum(strokes,T){
  const {ordered,most}=spanOf(strokes)
  let x=0,y=0,z=0,i=0
  if(ordered)for(let end=strokes.length;i<end;){const m=(i+end)>>1;if(strokes[m][0]<T-most)i=m+1;else end=m}
  for(;i<strokes.length;i++){
    const [start,long,power]=strokes[i],u=(T-start)/long
    if(ordered&&u<=0)break
    if(u<=0||u>=1.9)continue
    const d=held((u-.45)/.31),down=d*d*d*(d*(d*6-15)+10)
    x+=power*(eased(0,.42,u)-2.15*down+1.15*eased(.8,1.9,u))
    y+=power*eased(.02,.26,u)*(1-eased(.42,.57,u))
    z+=power*eased(.45,.6,u)*(1-eased(.72,1.1,u))
  }
  return [x,y,z]
}
// The same, read from a table: a take asks for it some hundred thousand times.
function beatTable(strokes,until){
  const fine=240,table=new Float64Array((Math.ceil(until*fine)+2)*3)
  for(let i=0;i<table.length/3;i++)table.set(strokeSum(strokes,i/fine),i*3)
  return (T,out,o)=>{
    const x=Math.max(0,Math.min(table.length/3-1.001,T*fine)),i=Math.floor(x)*3,u=x%1
    for(let k=0;k<3;k++)out[o+k]=table[i+k]+(table[i+3+k]-table[i+k])*u
  }
}
const swung=(T,from,long=.85)=>{const u=(T-from)/long;return u<=0?0:1-Math.exp(-3.1*u)*Math.cos(3.3*u)}

// How much its wings beat between its back and its breast, like those of a bird
// on its way, and not beside its body, like those of one that stands in the air.
const levels=(T,{climbs,soars})=>eased(climbs-.10,climbs+.26,T)*(1-eased(soars-.02,soars+.3,T))
// What the muscles want of a pair: lift, spread, scale, strength of the beat,
// how far its feathers are laid together and the way they then share.
function wish(k,T,[lift,spread,scale,beat],{opens,climbs,soars,stops,shows,cries,leaves,hits}){
  const o=swung(T,opens+.13*k),shut=1-Math.min(1,o)
  const pose=[mix(.84-.24*k,lift,o),mix(.86,spread,o),mix(1.46,scale,Math.min(1.1,o)),beat,shut,-1.5]
  const to=(goal,u)=>{if(u>0)for(let i=0;i<6;i++)pose[i]=mix(pose[i],goal[i],u)}
  // Level and as wide as it can on its way round.
  to([.20-.10*k,spread*1.12,scale*1.04,beat*.92,0,-1.6],levels(T,{climbs,soars}))
  // Laid back for the way up, thrown open to stop.
  to([-.62-.14*k,.9,scale*.94,0,.45,-1.6],eased(soars-.05,soars+.34,T)*(1-eased(stops-.07+.03*k,stops+.13+.03*k,T)))
  // How high it carries each pair there is its own.
  const own=.5*(lift-[1.08,.12,-.5][k])
  to([.80-.42*k+own,spread*1.06,scale*1.08,beat*.8,0,-1.6],eased(stops-.07+.03*k,stops+.16+.03*k,T))
  // They go wide for the breath before its cry, the stroke throws them down.
  to([1.02-.42*k+own,spread*1.12,scale*1.12,beat*1.05,0,-1.6],eased(cries-.6,cries-.05,T)*(1-eased(cries+.7,cries+1.1,T)))
  // It reaches up once more before it lets itself fall.
  to([1.15-.3*k,spread*1.02,scale*1.08,beat*.5,0,-1.6],eased(leaves-.45,leaves-.02,T)*.8)
  to([-.30-.22*k,.96,scale*1.02,0,.3,-1.6],eased(leaves+.18+.07*k,leaves+.8+.07*k,T))
  to([-.86-.16*k,.88,scale,0,.6,-1.66],eased(hits-.62,hits-.12,T))
  return pose
}

// What the phoenix does with its wings in its summoning. Another score brings its
// own: wish(k, T, pair), level(T): how much they beat before and behind it, not
// beside it, limp and soar: how little and how high up the muscles pull, brace:
// how hard they hold against the air, free: from when on they swing, near: when
// the ground may be under them, struck: when they burn away.
const actsOf=BIRD=>{
  const {opens,soars,stops,leaves,hits}=BIRD
  return {wish:(k,T,pair)=>wish(k,T,pair,BIRD),level:T=>levels(T,BIRD),
    limp:T=>eased(leaves-.15,leaves+.12,T)*(1-.55*eased(leaves+.7,hits-.2,T)),soar:T=>eased(soars,soars+.3,T)*(1-eased(stops-.08,stops,T)),
    brace:T=>Math.exp(-(((T-stops-.12)/.2)**2)),free:opens-.1,near:T=>T>hits-.3,struck:hits}
}
export function heaves({from,hz,columns,rows,pairs,reach,tall,strokes,BIRD,acts=actsOf(BIRD),place,turn,write}){
  const data=new Uint16Array(columns*rows*4),steps=2,dt=1/(hz*steps)
  const p=new Vector3(),q=new Quaternion(),v=new Vector3(),inverse=new Quaternion()
  const goal=pairs.map(()=>new Float64Array(J*2*3)),load=pairs.map(()=>new Float64Array(J)),size=pairs.map(()=>1)
  // Two wings a pair, two rows of masses a wing: now, before, and where the
  // muscles want them.
  const wings=pairs.flatMap((_,k)=>[-1,1].map(side=>({k,side,x:new Float64Array(J*6),was:new Float64Array(J*6),want:new Float64Array(J*6),wanted:new Float64Array(J*6)})))
  const beatAt=beatTable(strokes,acts.struck+1),w=new Float64Array(12)
  const near=w.subarray(0,3),far=w.subarray(3,6),now=w.subarray(6,9),there=w.subarray(9,12)
  function poses(T){
    const level=acts.level(T),flat=Math.cos(level*Math.PI/2),deep=Math.sin(level*Math.PI/2)
    pairs.forEach((pair,k)=>{
      if(!pair[2])return
      const late=.13*k,t=T-late,[lift,spread,scale,beat,fold,way]=acts.wish(k,T,pair),g=goal[k],wide=spread*scale
      beatAt(t,w,0);beatAt(t-.13,w,3)
      const hand=1-.09*near[1]*beat
      const bend=s=>{
        beatAt(t-.13*s,w,6)
        const x=now[0]*beat,h=eased(.4,.74,s),room=x>0?Math.min(1,Math.max(.16,1.7*(1.5-lift))):1
        return lift+.24*Math.sin(Math.PI*Math.min(1,s*1.8))-.92*eased(.34,1,s)+(.44+.36*s)*x*room+h*(.62*now[2]*s-.72*now[1])*beat
      }
      const tip=bend(1)
      size[k]=scale
      let a=0,b=0
      for(let j=0;j<J;j++){
        const s=j/(J-1)
        beatAt(t-.13*s,w,9)
        if(j)for(const m of [.75,.25]){const e=bend(s-m/(J-1));a+=.5/(J-1)*Math.cos(e);b+=.5/(J-1)*Math.sin(e)}
        const l=3.3*wide*reach*mix(1,hand,s)
        g[j*3]=.13+a*l;g[j*3+1]=2.35-.16*near[0]*beat*flat+b*l*flat+level*l*(.20*Math.sin(Math.PI*s)-.16*s*s);g[j*3+2]=-.12-.42*s*s*wide*flat-s*wide*(.42*near[0]-.34*far[2])*beat*flat-b*l*deep
        const fan=mix(-1.74,tip+.1,eased(0,1,s))+(.3*there[2]-.26*there[1])*beat*(.3+.7*s),lay=mix(mix(fan,way,fold),mix(-1.64,-.74,eased(.3,1,s)),level),e=(J+j)*3
        g[e]=g[j*3]+Math.cos(lay)*1.3*scale;g[e+1]=g[j*3+1]+Math.sin(lay)*1.3*scale;g[e+2]=g[j*3+2]+.12*scale*flat+.30*(there[2]-there[1])*scale*s*beat*deep
        load[k][j]=there[2]*beat
      }
    })
  }
  let size1=1
  const world=(wing,i,out,o)=>{const g=goal[wing.k];v.set(g[i]*wing.side,g[i+1]-2.35,g[i+2]).multiplyScalar(size1).applyQuaternion(q).add(p);out[o]=v.x;out[o+1]=v.y;out[o+2]=v.z}
  // Keeps a mass at its distance from the one that carries it.
  function hang(x,i,on,want){
    const a=x[i]-x[on],b=x[i+1]-x[on+1],c=x[i+2]-x[on+2],l=long(want[i]-want[on],want[i+1]-want[on+1],want[i+2]-want[on+2])/(long(a,b,c)||1)
    x[i]=x[on]+a*l;x[i+1]=x[on+1]+b*l;x[i+2]=x[on+2]+c*l
  }
  function step(T,free){
    // Strength of the muscles at the shoulder and at the tip, and the air.
    const limp=acts.limp(T),struck=T>acts.struck?1:0,low=acts.near(T)
    const soar=acts.soar(T),brace=acts.brace(T),root=(mix(mix(20,13,soar),9,limp)+16*brace)*(1-.9*struck),tip=(mix(mix(9.5,5,soar),2.7,limp)+4*brace)*(1-.9*struck),air=mix(.035,.075,Math.max(limp,soar))
    for(const wing of wings){
      if(!pairs[wing.k][2])continue
      const {x,was,want,wanted}=wing
      wanted.set(want)
      for(let i=0;i<J*6;i+=3)world(wing,i,want,i)
      if(!free){x.set(want);was.set(want);continue}
      for(let i=0;i<J*2;i++){
        const n=i*3,s=(i%J)/(J-1),ends=i>=J,w=(mix(root,tip,Math.sqrt(s))*(ends?.72:1))*(1-.06*wing.k)*(1+.035*wing.side),damp=2*(ends?.34:.5)*w
        if(!i){x.set(want.subarray(0,3));continue}
        let a=(x[n]-was[n])/dt,b=(x[n+1]-was[n+1])/dt,c=(x[n+2]-was[n+2])/dt
        const share=struck?0:1
        // No two wings meet the same air: each is a little late or early, and a
        // gust lifts it for a moment.
        const lively=(1-struck)*s*(1.9*Math.sin(T*2.3+wing.side*1.4+wing.k)+1.3*Math.sin(T*5.1-wing.side*2.2+i*.35))
        a+=dt*(w*w*(want[n]-x[n])+damp*((want[n]-wanted[n])/dt*share-a))
        b+=dt*(w*w*(want[n+1]-x[n+1])+damp*((want[n+1]-wanted[n+1])/dt*share-b)-9.8+lively)
        c+=dt*(w*w*(want[n+2]-x[n+2])+damp*((want[n+2]-wanted[n+2])/dt*share-c))
        const drag=1/(1+(ends?1.7:1)*air*long(a,b,c)*dt)
        was[n]=x[n];was[n+1]=x[n+1];was[n+2]=x[n+2]
        x[n]+=a*drag*dt;x[n+1]+=b*drag*dt;x[n+2]+=c*drag*dt
      }
      for(let j=1;j<J;j++)hang(x,j*3,(j-1)*3,want)
      for(let j=0;j<J;j++)hang(x,(J+j)*3,j*3,want)
      for(let n=1;n<J*6;n+=3)if(low)x[n]=Math.max(.08,x[n])
    }
  }
  for(let i=0;i<columns;i++){
    const T=from+i/hz
    // Until it opens the muscles hold it: nothing to work out in between.
    for(let k=i&&T>acts.free-.1?steps-1:0;k>=0;k--){
      const t=T-k*dt
      size1=tall(t);place(t,p);turn(t,q);poses(t)
      step(t,t>acts.free)
    }
    write(i,p,q)
    inverse.copy(q).conjugate()
    for(const [w,{k,side,x}] of wings.entries()){
      if(!pairs[k][2])continue
      for(let j=0;j<J*2;j++){
        v.set(x[j*3],x[j*3+1],x[j*3+2]).sub(p).applyQuaternion(inverse).divideScalar(size1)
        const o=((w*J*2+j)*columns+i)*4
        data[o]=DataUtils.toHalfFloat(v.x*side);data[o+1]=DataUtils.toHalfFloat(v.y+2.35);data[o+2]=DataUtils.toHalfFloat(v.z);data[o+3]=DataUtils.toHalfFloat(j<J?size[k]:load[k][j-J])
      }
    }
  }
  return data
}
