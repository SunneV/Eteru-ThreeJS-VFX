import {mulberry32} from '../../core/rng.js'

// One pair of wings on a body, worked out once in seconds. The body is a mass
// that falls and is thrown up by the air under its strokes. A wing is an arm of
// seven masses that hangs on it and a row of seven feather tips behind the arm.
// Muscles draw them to a pose, hard at the shoulder and softly at the tip. The
// rest is inertia, weight and air: wings come after their body, tips after
// their wings. Lengths are shares of the arm, angles count up from the level.
export const COLUMNS=128,ROWS=32,J=7
const N=J*2,{PI,sin,cos,exp,max,min,abs,sqrt,ceil,atan2}=Math
const held=x=>min(1,max(0,x)),eased=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,u)=>a+(b-a)*u

// A stroke is [moment it lands, seconds, strength]. It takes .55 of its time to
// rise with the hand folded in, stands for a blink, comes down in .25, that is
// 2.2 times as fast, and swings back. `keeps`: how much of it stays, as a fist
// stays closed. x: arm up 1, down -1, y: hand folded in, z: feathers pressed.
function addStroke(out,fine,from,[land,long,power],keeps){
  const last=out.length/3-1,a=max(0,ceil((land-.86*long-from)*fine)),b=min(last,ceil((land+1.02*long-from)*fine))
  for(let i=a;i<=(keeps?last:b);i++){
    const u=(from+i/fine-land)/long,d=held((u+.25)/.25),down=d*d*d*(d*(d*6-15)+10)
    out[i*3]+=power*(eased(-.85,-.3,u)-2.05*down+1.05*eased(.03,1,u)-keeps*.95*eased(.03,1,u))
    out[i*3+1]+=power*eased(-.84,-.56,u)*(1-eased(-.3,-.13,u))
    out[i*3+2]+=power*eased(-.24,-.09,u)*(1-eased(.02,.34,u))
  }
}

// When it strokes and how hard. The heaviest stroke lands on the first of
// `hits`, the others go round it, nearly but never quite evenly.
export function wingPlan({seed=1,seconds,opens=0,hits=[],leaves=null,loop=false,size=4,beats=undefined,keeps=0}){
  const roll=mulberry32(Math.imul(seed|0,2654435761)^0x51f15e),range=(a,b)=>a+(b-a)*roll()
  // A bigger wing is slower, as a longer pendulum is.
  const pace=min(1.5,max(.55,sqrt(size/4))),end=leaves??seconds,long=min(1.12*pace*range(.88,1.1),loop?seconds*.45:max(.5,(end-opens)*.62))
  const unfolds=min(.62*pace*range(.9,1.12),(end-opens)*.45,hits.length?max(.22,(hits[0]-opens)*.8):9)
  const first=loop?0:opens+unfolds*.75+.45*long,limp=!loop&&roll()<.34
  const most=beats??2+Math.floor(roll()*3),room=(loop?seconds:end-first)/(long*.98)
  const many=max(1,min(most,Math.floor(room+(loop?0:1))))
  const heavy=hits[0]??(loop?seconds*range(.2,.8):first+(end-first)*range(.25,.75))
  const strokes=[[heavy,long*range(.94,1.06),range(1.16,1.34)]]
  for(const at of hits.slice(1))if(strokes.every(s=>abs(s[0]-at)>.42*long))strokes.push([at,long*.9,range(.86,1.02)])
  const place=(at,early?)=>{
    const gap=min(...strokes.map(s=>abs(loop?(((at-s[0])%seconds)+seconds*1.5)%seconds-seconds/2:at-s[0])))
    if(gap<.6*long)return false
    strokes.push([at,min(long*range(.86,1.08),gap*1.25),range(.58,.96)*(early?.86:1)])
    return true
  }
  if(loop)for(let i=1,step=seconds/many;i<many;i++)place((heavy+step*(i+range(-.17,.17)))%seconds)
  else{
    let left=many-strokes.length
    for(let at=heavy-long*range(.9,1.24);left>0&&at>first-.12*long&&place(at,true);at-=long*range(.9,1.2))left--
    for(let at=heavy+long*range(.94,1.34);left>0&&at<end-.1*long&&place(at);at+=long*range(.94,1.3))left--
  }
  // It leaves with one more hard stroke, or it lets go of everything.
  if(!loop&&leaves!=null&&!limp){
    const at=leaves+.3*long
    if(strokes.every(s=>abs(s[0]-at)>.5*long))strokes.push([at,long*.86,strokes[0][2]*range(.84,.97)*(1-.35*keeps)])
  }
  strokes.sort((a,b)=>a[0]-b[0])
  return {seconds,opens,leaves,loop,pace,unfolds,limp,strokes,breath:range(0,2*PI),slow:range(1.9,2.7),
    uneven:[range(-.014,.014),range(.94,1.06),range(-.05,.05)]}
}

// The masses of both wings, step by step. `lead` and `trail` are the resting
// angles of the front edge and of the last feathers, `fold` is where the closed
// wing lies. `loose`: how freely the body moves, 0 for one that is rooted.
function fly(plan,{lead,trail,fold,swing,keeps,loose,low,high},write){
  const {seconds,opens,leaves,loop,pace,unfolds,limp,strokes,breath,slow,uneven}=plan
  // Limp wings hang down on their own side of the upright.
  const sinks=cos(lead)<0?-1:1
  const span=seconds/(loop?COLUMNS:COLUMNS-1),steps=ceil(span*88/pace),dt=span/steps,rate=1/dt,fine=150,lagging=.45
  // A loop runs in for a while, the end is then laid over what came before 0.
  const before=loop?Math.min(COLUMNS,ceil(1.9*pace/span)):0,from=-before*span-lagging,beat=new Float64Array((ceil((seconds-from+.1)*fine)+2)*3)
  // The air answers a little later than the muscles pull.
  for(const s of strokes)for(const turn of loop?[-seconds,0,seconds]:[0])addStroke(beat,fine,from,[s[0]+turn-.055*pace,s[1],s[2]],keeps)
  const ends=beat.length/3-2,b=new Float64Array(3)
  const beatAt=t=>{const x=min(ends,max(0,(t-from)*fine)),i=x|0,u=x-i,n=i*3;for(let k=0;k<3;k++)b[k]=beat[n+k]+(beat[n+3+k]-beat[n+k])*u}
  const x=new Float64Array(N*6),was=new Float64Array(N*6),want=new Float64Array(N*6),wanted=new Float64Array(N*6),load=new Float64Array(N*2)
  const shares=Float64Array.from({length:J},(_,j)=>(j+1)/J),stiff=shares.map(s=>mix(25,9.5,sqrt(s))/pace)
  const turns=2*PI/(loop?seconds/max(1,Math.round(seconds/slow)):slow),calmA=shares.map(s=>(.045+.03*s)*cos(1.1*s)),calmB=shares.map(s=>(.045+.03*s)*sin(1.1*s))
  let Y=0,V=0,lean=0,leans=0,tilt=0,tilts=0,push=0,open=loop?1:0
  function poses(t){
    const gone=leaves==null?0:eased(leaves,leaves+.55*pace,t),slack=limp?gone:.5*gone
    const sway=sin(t*turns+breath),back=cos(t*turns+breath)
    open=0
    for(let side=0;side<2;side++){
      const T=t+(side?uneven[0]:-uneven[0]),strong=swing*(side?uneven[1]:2-uneven[1]),done=loop||T>opens+1.3*unfolds
      for(let j=0;j<J;j++){
        const s=shares[j],e=done?1:eased(opens+.16*s*unfolds,opens+(.62+.38*s)*unfolds,T),shut=1-e
        const f=done?1:eased(opens+(.18+.2*s)*unfolds,opens+(.8+.4*s)*unfolds,T)
        open+=e/N
        const calm=(1-slack)*e*(sway*calmA[j]-back*calmB[j])
        beatAt(T-.10*pace*s)
        const up=b[0]*strong*e*(b[0]>0?1-.45*slack:.84),hand=b[1]*strong*e,press=b[2]*strong*e
        const turn=(fold-lead)*shut+up*(.44+.2*s)-.3*hand*s*s+calm-sinks*(limp?.75:.95)*slack*s+(side?1:-1)*uneven[2]*e
        const far=s*(1-.34*shut-.13*hand*s-.06*slack),deep=s*(-.24*up+.12*press+.34*shut-.2*slack)
        let n=(side*N+j)*3,a=lead+turn
        want[n]=far*cos(a);want[n+1]=far*sin(a)+Y;want[n+2]=deep
        beatAt(T-(.055+.10*s)*pace)
        // The feathers close on the way up and are bent open by the air below.
        a=trail+(fold-.1-trail)*(1-f)+(b[0]*(.34+.2*s)-.32*b[1]*s+.2*b[2]*s)*strong*f+1.15*calm-sinks*(limp?.45:.3)*slack+(side?1:-1)*uneven[2]*f
        n+=J*3
        const l=s*(1-.36*(1-f)-.05*b[1]*strong)
        want[n]=l*cos(a);want[n+1]=l*sin(a)+Y;want[n+2]=deep*.8-.1*b[0]*strong*f*s
      }
    }
    beatAt(t)
    return gone
  }
  // Keeps a mass at its distance from the one that carries it.
  function hang(i,on){
    const a=on<0?0:x[on],h=on<0?Y:x[on+1],c=on<0?0:x[on+2],p=x[i]-a,q=x[i+1]-h,r=x[i+2]-c
    const d=want[i]-(on<0?0:want[on]),e=want[i+1]-(on<0?Y:want[on+1]),f=want[i+2]-(on<0?0:want[on+2]),l=sqrt((d*d+e*e+f*f)/max(1e-9,p*p+q*q+r*r))
    x[i]=a+p*l;x[i+1]=h+q*l;x[i+2]=c+r*l
  }
  const heavy=9.8/4/pace/pace
  function step(t,free){
    wanted.set(want)
    const gone=poses(t)
    if(!free){x.set(want);was.set(want);return}
    const slack=limp?gone:.45*gone,weak=1-(limp?.74:.4)*gone
    push=0
    for(let side=0;side<2;side++){
      let sum=0
      for(let i=0;i<N;i++){
        const n=(side*N+i)*3,j=i%J,tip=i>=J,w=stiff[j]*(tip?.8:1)*weak,damp=2*(tip?.33:.57)*w,s=shares[j]
        let a=(x[n]-was[n])*rate,c=(x[n+1]-was[n+1])*rate,d=(x[n+2]-was[n+2])*rate
        const X=x[n],H=x[n+1]-Y,r=sqrt(X*X+H*H)||1,down=(H*a-X*c)/r
        // Air under the feathers, little of it while the hand is folded in.
        const area=1-.72*held(b[1]),L=down>0?min(1.4,down*down*.036)*area:-min(.35,down*down*.02)*area
        load[side*N+i]=L;sum+=L*s
        a+=dt*(w*w*(want[n]-x[n])+damp*((want[n]-wanted[n])*rate-a))
        c+=dt*(w*w*(want[n+1]-x[n+1])+damp*((want[n+1]-wanted[n+1])*rate-c)-heavy*(slack+.25*s))
        d+=dt*(w*w*(want[n+2]-x[n+2])+damp*((want[n+2]-wanted[n+2])*rate-d))
        const drag=1/(1+(tip?.62:.34)*sqrt(a*a+c*c+d*d)*dt)
        was[n]=x[n];was[n+1]=x[n+1];was[n+2]=x[n+2]
        x[n]+=a*drag*dt;x[n+1]+=c*drag*dt;x[n+2]+=d*drag*dt
      }
      for(let j=0;j<J;j++)hang((side*N+j)*3,j?(side*N+j-1)*3:-1)
      for(let j=0;j<J;j++)hang((side*N+J+j)*3,(side*N+j)*3)
      push+=sum/8
      tilts+=(side?1:-1)*sum*.22*dt
    }
    // The body: its weight, the glide that carries it, the thrust of a stroke.
    const carries=1-.9*held(b[1])*open-(limp?.8*gone:0),soft=(1-.7*gone)*13/pace/pace
    V+=dt*(heavy*(carries-1+1.75*push)-soft*Y-(3.4/pace)*(1-.4*gone)*V+(limp?0:.35*heavy*gone))
    Y+=V*dt*loose
    leans+=dt*(58*(-.13*b[0]*open+(limp?.22:-.1)*gone-lean)-7.5*leans);lean+=leans*dt
    tilts-=dt*(34*tilt+5*tilts);tilt+=tilts*dt
  }
  // Near a stop the turn runs out softly: wings do not pass through each other
  // over the head nor through the ground.
  const soft=.4,stop=(a,end)=>a>end-soft?end-soft*exp((end-soft-a)/soft):a
  const row=new Float32Array((N*2+2)*4),put=i=>{
    for(let k=0;k<N*2;k++){
      const n=k*3,j=k%J,rest=k%N<J?lead:trail,X=x[n],H=x[n+1]-Y,ca=cos(rest),sa=sin(rest),r=sqrt(X*X+H*H)
      const turn=atan2(H*ca-X*sa,X*ca+H*sa)
      row[k*4]=k%N<J?-stop(-stop(turn,high-lead),lead-low):turn;row[k*4+1]=x[n+2]/max(.02,r);row[k*4+2]=r/shares[j]-1;row[k*4+3]=load[k]
    }
    row.set([Y,lean,push,tilt,open,leaves==null?0:eased(leaves,seconds,i*span),V,b[0]],N*8)
    write(i,row)
  }
  poses(-before*span);x.set(want);was.set(want)
  put(-before)
  for(let i=1-before;i<COLUMNS;i++){
    for(let k=steps-1;k>=0;k--){
      const t=i*span-k*dt
      step(t,loop||t>opens-.02)
    }
    put(i)
  }
  return before
}

// The whole flight as numbers: COLUMNS moments, one block of four values a
// row. Rows 0 to 13 are the left wing (seven of the arm from the shoulder out,
// seven of the feather tips), 14 to 27 the right one: turn round the shoulder,
// sweep to the front, stretch, load of the air. Row 28 is the body: height,
// lean, push of the air, tilt. Row 29: opened, gone, speed up, arm up or down.
export function flyWings(options){
  const plan=wingPlan(options),{lead=.72,trail=-1,fold=-1.3,swing=1,keeps=0,loose=1,low=-9,high=Math.max(1.56,lead+.9)}=options
  const data=new Float32Array(COLUMNS*ROWS*4),lines=N*2+2,early=[]
  const before=fly(plan,{lead,trail,fold,swing,keeps,loose,low,high},(i,row)=>{
    if(i<0){early.push(row.slice());return}
    for(let k=0;k<lines;k++)for(let c=0;c<4;c++)data[(k*COLUMNS+i)*4+c]=row[k*4+c]
  })
  // The end of a loop melts into the run in before its start.
  if(plan.loop)for(let m=1;m<before;m++){
    const i=COLUMNS-before+m,u=eased(0,before,m),old=early[m]
    for(let k=0;k<lines*4;k++){const at=((k>>2)*COLUMNS+i)*4+(k&3);data[at]+=(old[k]-data[at])*u}
  }
  return {data,plan}
}
