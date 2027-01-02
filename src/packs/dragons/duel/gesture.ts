import {shelf} from '../../../core/shelf.js'

// How a mage moves. What the hands, the trunk and the head aim for comes from
// mages.js; here they are things with a mass that a spring pulls there. So no
// hand ever starts or stops dead: it swings past a little and settles, the cuff
// of the sleeve hangs from the wrist like a pendulum, the trunk goes after the
// hand that strikes and the head after the one it looks at. All of it is
// worked out once for the whole take and read by the second. Metres, looking
// along +z, the right hand on -x.
const STEP=1/120,KEEP=2,HZ=60,SHOULDER=[.34,2.33,0],UPPER=.60,LOWER=.60,CUFF=.64
// The channels: first index, how many, how quick (1/s), how much it is braked.
const HAND=0,HANG=6,TURN=12,LEAN=13,SWAY=14,LUNGE=15,LOOK=16,WIND=18,GRIP=20,ALL=22
const springs=[[HAND,6,23,.66],[TURN,1,8,.72],[LEAN,1,13,.62],[SWAY,1,6,.7],[LUNGE,1,9,.7],[LOOK,2,8.5,.85],[WIND,2,5.5,.42],[GRIP,2,19,.7]]
// A hand never enters the hood, the chest or the other hand.
const HEAD=[0,2.90,.10,.80],away=(s,i,x,y,z,r,much=1)=>{
  const a=s[i]-x,b=s[i+1]-y,c=s[i+2]-z,d=Math.hypot(a,b,c)||1e-6
  if(d<r){const k=much*(r-d)/d;s[i]+=a*k;s[i+1]+=b*k;s[i+2]+=c*k}
}
function clear(s){
  for(const [i,e] of [[0,-1],[3,1]]){
    away(s,i,...HEAD as [number,number,number,number])
    // The chest is a pillar, its arm reaches only so far.
    const flat=Math.hypot(s[i],s[i+2])||1e-6,least=s[i+1]<2.5?.42:.30
    if(flat<least){s[i]*=least/flat;s[i+2]*=least/flat}
    const a=s[i]-e*SHOULDER[0],b=s[i+1]-SHOULDER[1],c=s[i+2],d=Math.hypot(a,b,c),far=(UPPER+LOWER)*.985
    if(d>far){const k=far/d;s[i]=e*SHOULDER[0]+a*k;s[i+1]=SHOULDER[1]+b*k;s[i+2]=c*k}
  }
  const x=(s[0]+s[3])/2,y=(s[1]+s[4])/2,z=(s[2]+s[5])/2
  away(s,0,x,y,z,.15);away(s,3,x,y,z,.15)
}
const tables=shelf(2)
// aims(T, out): fills what every channel is pulled to at a moment.
export function gesture(key,take,aims){
  const table=tables.borrow(key,()=>{
    const rows=Math.ceil(take*HZ)+2,data=new Float32Array(rows*ALL),s=new Float64Array(ALL),v=new Float64Array(ALL),to=new Float64Array(ALL),from=new Float64Array(ALL),next=new Float64Array(ALL),old=new Float64Array(6)
    aims(0,next);s.set(next);clear(s)
    for(const i of [0,3]){s[HANG+i]=s[i];s[HANG+i+1]=s[i+1]-CUFF;s[HANG+i+2]=s[i+2]}
    for(let n=0;n<rows*KEEP;n++){
      if(n%KEEP===0){data.set(s,n/KEEP*ALL);from.set(next);aims((n+KEEP)*STEP,next)}
      for(let i=0,u=n%KEEP/KEEP;i<ALL;i++)to[i]=from[i]+(next[i]-from[i])*u
      old.set(s.subarray(0,6))
      for(const [first,many,quick,brake] of springs)for(let i=first;i<first+many;i++){v[i]+=((to[i]-s[i])*quick*quick-2*brake*quick*v[i])*STEP;s[i]+=v[i]*STEP}
      clear(s)
      for(let i=0;i<6;i++)v[i]=(s[i]-old[i])/STEP
      // The cuff: it falls, the air brakes it, the wind lifts it, and it stays
      // as far from the wrist as the cloth is long.
      for(const i of [0,3]){
        const h=HANG+i,p=[s[h],s[h+1],s[h+2]],pull=[s[WIND]*7,-13,s[WIND+1]*7-1.4]
        for(let k=0;k<3;k++){v[h+k]+=(pull[k]-3.4*v[h+k])*STEP;s[h+k]+=v[h+k]*STEP}
        const a=s[h]-s[i],b=s[h+1]-s[i+1],c=s[h+2]-s[i+2],k=CUFF/(Math.hypot(a,b,c)||1)
        s[h]=s[i]+a*k;s[h+1]=s[i+1]+b*k;s[h+2]=s[i+2]+c*k
        for(let j=0;j<3;j++)v[h+j]=(s[h+j]-p[j])/STEP
      }
    }
    return {data,rows}
  })
  const now=new Float64Array(ALL),soon=new Float64Array(ALL)
  const read=(T,out)=>{const x=Math.min(table.rows-1.001,Math.max(0,T*HZ)),i=Math.floor(x),u=x-i,d=table.data;for(let k=0;k<ALL;k++)out[k]=d[i*ALL+k]*(1-u)+d[(i+1)*ALL+k]*u;return out}
  const three=()=>[[0,0,0],[0,0,0]]
  const pose={hands:three(),elbows:three(),palms:three(),cuffs:three(),grip:[1,1],head:[0,0],wind:[0,0,0],turn:0,lean:0,sway:0,lunge:0}
  return {
    dispose(){tables.giveBack(key)},
    // The pose at a second. The same object every time.
    at(T){
      read(T,now);read(T+1/60,soon)
      pose.turn=now[TURN];pose.lean=now[LEAN];pose.sway=now[SWAY];pose.lunge=now[LUNGE];pose.head[0]=now[LOOK];pose.head[1]=now[LOOK+1];pose.wind[0]=now[WIND];pose.wind[2]=now[WIND+1]
      for(const k of [0,1]){
        const i=k*3,e=k?1:-1,H=pose.hands[k],S=[e*SHOULDER[0],SHOULDER[1],SHOULDER[2]]
        for(let j=0;j<3;j++){H[j]=now[i+j];pose.cuffs[k][j]=now[HANG+i+j]}
        // The elbow of an arm whose bones keep their length: down, out and back.
        const d=H.map((v,j)=>v-S[j]),l=Math.min((UPPER+LOWER)*.995,Math.hypot(...d)),w=d.map(v=>v/(Math.hypot(...d)||1)),x=(UPPER*UPPER-LOWER*LOWER+l*l)/(2*l),y=Math.sqrt(Math.max(0,UPPER*UPPER-x*x))
        const pole=[e*.62,-.70,-.36],along=pole[0]*w[0]+pole[1]*w[1]+pole[2]*w[2],q=pole.map((v,j)=>v-w[j]*along),n=Math.hypot(...q)||1,E=pose.elbows[k]
        for(let j=0;j<3;j++)E[j]=S[j]+w[j]*x+q[j]/n*y
        // The hand goes on from the arm, bends back when it pushes and trails
        // behind when it moves.
        const push=Math.min(1,Math.max(0,(H[2]-.62)/.34)),v=[0,1,2].map(j=>(soon[i+j]-now[i+j])*60),speed=Math.hypot(...v),drag=.085/(1+speed*.10),P=pose.palms[k]
        let m=0
        for(let j=0;j<3;j++){P[j]=(H[j]-E[j])/LOWER-v[j]*drag+(j===1?.62*push:0);m+=P[j]*P[j]}
        for(let j=0;j<3;j++)P[j]/=Math.sqrt(m)||1
        pose.grip[k]=now[GRIP+k]
      }
      return pose
    }
  }
}
export const CHANNELS={HAND,TURN,LEAN,SWAY,LUNGE,LOOK,WIND,GRIP}
