import {ClampToEdgeWrapping,DataTexture,DataUtils,FloatType,HalfFloatType,LinearFilter,NearestFilter,RGBAFormat} from 'three'
import {dice} from '../../../core/formKit/recipe.js'
import {GIANT,HEART,PERCH,PICTURES,SHADES,STORM} from './score.js'
import {giantSeats,giantStroke,seatAt} from './giant.js'

// The flight of every single one, worked out before the first picture. Each has
// a will, a weight and a pace of its own: it is pulled to where the storm wants
// it, overshoots, drifts, glides, and the stroke of its wings lifts its body.
export const RATE=60
const TAU=Math.PI*2,{abs,sin,cos,hypot,min,max,sqrt,ceil,floor,cbrt,exp}=Math
const eased=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)}

function crowd(n,own,seed){
  const roll=dice(seed,701),{places,gap}=giantSeats(n,own,roll),picture=PICTURES[own.picture],who=new Float32Array(n*4),each=[]
  // Shuffled, or the outer shell of the cluster would be the rim of the wing.
  const order=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){const j=roll.int(0,i);[order[i],order[j]]=[order[j],order[i]]}
  const wide=cbrt(n/700)
  for(let i=0;i<n;i++){
    const seat=places[i],eye=seat.part==='wing'&&hypot((seat.v-(seat.k?.52:.34))*2.1,seat.s-.64)<.17
    const shade=seat.part!=='wing'?'gold':eye?picture[3]:seat.s<.46?picture[0]:seat.s<.74?picture[1]:picture[2]
    const u=(order[i]+.5)/n,up=1-2*u,round=sqrt(max(0,1-up*up)),turn=order[i]*2.39996,shell=roll.chance(.62)?roll.range(.93,1.04):roll.range(.45,.9)
    const size=own.size*(seat.part==='wing'?roll.range(.92,1.16):seat.part==='body'?.86:.62)*roll.range(.9,1.1)
    who.set([roll.pick(SHADES[shade]),roll.next(),roll.next(),roll.next()],i*4)
    each.push({seat,size:size*.29,sits:size*max(.13,gap*.93),up,shell,
      nest:[.92*wide*shell*round*cos(turn),1.42*wide*shell*up,.92*wide*shell*round*sin(turn)],
      grows:.02+.26*(1-shell*.5)+.26*(1-up)*.5+roll.range(0,.12),wakes:STORM.wakes+(1-up)*.5*.95+roll.range(-.08,.16),
      flees:STORM.bursts+(1.05-shell)*.42+roll.range(-.03,.09),comes:STORM.gathers+roll.range(0,.95),goes:STORM.leaves+(1-seat.s)*.42+roll.range(0,.42),
      turn:roll.range(0,TAU),ring:roll.next(),far:roll.next(),free:roll.chance(.22),speed:roll.range(.82,1.18),pace:min(4.9,roll.range(3.1,4.4)/sqrt(size)),
      phase:roll.range(0,TAU),drift:Array.from({length:9},()=>roll.range(0,TAU)),rhythm:roll.range(.35,.8),bold:roll.range(.8,1.2)})
  }
  // The one that stays, in the colours of one that is known from far away.
  who[0]=roll.pick([...SHADES.blue,...SHADES.rainbow,...SHADES.fire,...SHADES.green])
  Object.assign(each[0],{stays:true,goes:STORM.leaves+.25,bold:1})
  return {who,each}
}

// What the storm asks of one at a moment: three kinds of it.
function whirl(b,own,t,out){
  const age=t-STORM.bursts,way=own.direction,open=eased(0,1.6,age)
  if(b.free){
    const a=b.turn+way*age*.55*b.speed,r=(3.2+4.6*b.far)*own.path
    out[0]=r*cos(a);out[1]=.9+6.4*b.ring;out[2]=r*sin(a)*.8;return
  }
  if(own.layout===0){
    // A funnel: narrow and fast below, wide and slow above.
    const h=b.ring,r=(1.1+3.6*h**1.3+.9*b.far)*own.path*(.55+.45*open),a=b.turn+way*age*b.speed*(3.1-1.75*h)
    out[0]=r*cos(a)+.7*h*sin(age*1.1);out[1]=.7+6.6*h;out[2]=r*sin(a)
  }else if(own.layout===1){
    // Three rings, each in a plane of its own.
    const k=floor(b.ring*3),r=(2.5+1.25*k+.7*b.far)*own.path,a=b.turn+way*(k===1?-1:1)*age*b.speed*(2.15-.35*k),tilt=[.35,-.5,.62][k]+.12*sin(age*1.3+k)
    const x=r*cos(a),z=r*sin(a),h=(b.far-.5)*.9
    out[0]=x*cos(tilt)-h*sin(tilt);out[1]=3.7+x*sin(tilt)+h*cos(tilt);out[2]=z
  }else{
    // Two streams that wind about each other. They climb inside and come down
    // outside, so nobody has to fall from the top to the bottom.
    const w=TAU*b.ring+age*.82*b.speed,h=.5-.5*cos(w),k=b.far<.5?0:Math.PI,r=(2.9+.7*sin(h*6)-.75*sin(w))*own.path,a=k+way*(h*4.4+age*2.15)+.7*(b.turn/TAU-.5)
    out[0]=r*cos(a);out[1]=.6+7*h;out[2]=r*sin(a)
  }
}

function basis(q,o,hx,hy,hz,zx,zy,zz){
  // Head and back span the body: the head is kept, the back is squared to it.
  let l=hypot(hx,hy,hz)||1;hx/=l;hy/=l;hz/=l
  const d=hx*zx+hy*zy+hz*zz;zx-=d*hx;zy-=d*hy;zz-=d*hz
  l=hypot(zx,zy,zz)
  if(l<1e-4){zx=-hy;zy=hx;zz=0;l=hypot(zx,zy)||1}
  zx/=l;zy/=l;zz/=l
  const xx=hy*zz-hz*zy,xy=hz*zx-hx*zz,xz=hx*zy-hy*zx,tr=xx+hy+zz
  let x,y,z,w
  if(tr>0){const s=.5/sqrt(tr+1);w=.25/s;x=(hz-zy)*s;y=(zx-xz)*s;z=(xy-hx)*s}
  else if(xx>hy&&xx>zz){const s=2*sqrt(max(1e-9,1+xx-hy-zz));w=(hz-zy)/s;x=.25*s;y=(hx+xy)/s;z=(zx+xz)/s}
  else if(hy>zz){const s=2*sqrt(max(1e-9,1+hy-xx-zz));w=(zx-xz)/s;x=(hx+xy)/s;y=.25*s;z=(zy+hz)/s}
  else{const s=2*sqrt(max(1e-9,1+zz-xx-hy));w=(xy-hx)/s;x=(zx+xz)/s;y=(zy+hz)/s;z=.25*s}
  q[o]=x;q[o+1]=y;q[o+2]=z;q[o+3]=w
}

// From `a` towards `b` by a share of the way, at most .34 radians a step.
const TURN=1-exp(-.52)
function turned(a,b,share){
  const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],side=d<0?-1:1,angle=Math.acos(min(1,abs(d)))
  if(angle<1e-4)return
  const u=min(share,.17/angle),s=sin(angle),x=sin((1-u)*angle)/s,y=side*sin(u*angle)/s
  for(let k=0;k<4;k++)a[k]=a[k]*x+b[k]*y
}

export function stormFlight({count,own,seed}){
  const {who,each}=crowd(count,own,seed),stroke=giantStroke(),frames=ceil(STORM.take*RATE)+2,slow=ceil(frames/2)+1,dt=1/RATE
  // Place and angle of the wings sixty times a second, the rest thirty times.
  const track=new Float32Array(frames*count*4),turns=new Uint16Array(slow*count*8),sizes=new Float32Array(slow*count),half=DataUtils.toHalfFloat
  const goal=[0,0,0],sit=new Float32Array(9),ago=new Float32Array(9),q=new Float32Array(8)
  // Its place in the giant is asked for by several parts of a frame, worked out once.
  let known=-1
  const seated=(b,f)=>{if(known!==f){known=f;seatAt(b.seat,stroke,f*dt,sit)}}
  for(const [i,b] of each.entries()){
    const p=[HEART[0]+b.nest[0],HEART[1]+b.nest[1],HEART[2]+b.nest[2]],v=[0,0,0],aim=[0,1,0],last=[0,0,0,1],g=b.drift
    const out=hypot(b.nest[0]/.85,b.nest[1]/2,b.nest[2]/.85)||1,nx=b.nest[0]/.85/out,ny=b.nest[1]/2/out,nz=b.nest[2]/.85/out
    let wx=0,wy=0,wz=0,phase=b.phase,bankX=0,bankZ=0,free=false,gone=false
    known=-1
    for(let f=0;f<frames;f++){
      const t=f*dt
      // The gusts around it, thirty times a second.
      if(f%2===0&&t>=b.flees-dt&&(t<b.comes+1.4||t>=b.goes-dt)){
        wx=sin(t*3.1*b.rhythm+g[0])+.6*sin(t*7.3*b.rhythm+g[1]);wy=sin(t*2.7*b.rhythm+g[2])+.6*sin(t*6.1*b.rhythm+g[3]);wz=sin(t*3.5*b.rhythm+g[4])+.6*sin(t*6.7*b.rhythm+g[5])
      }
      const joined=eased(b.comes+1.0,b.comes+1.75,t)*(t<b.goes?1:0)
      // It lets go with its body last: first it is free, then it turns away.
      const held=t<b.goes?joined:1-eased(b.goes,b.goes+.45,t)
      let ax=0,ay=0,az=0
      if(t<b.flees){
        // Asleep. The cluster breathes, and swells just before it bursts.
        const swell=1+.018*sin(t*2.4)+.07*eased(b.flees-.35,b.flees,t)
        p[0]=HEART[0]+b.nest[0]*swell;p[1]=HEART[1]+b.nest[1]*swell;p[2]=HEART[2]+b.nest[2]*swell
      }else if(joined<1){
        if(!free){free=true;const push=(7.2+4.6*b.far)*b.bold,tx=-nz*own.direction,tz=nx*own.direction;v[0]=nx*push+tx*3.2;v[1]=ny*push*.7+1.7;v[2]=nz*push+tz*3.2}
        if(t<b.goes){
          const age=t-b.flees
          let pull=4.3*eased(0,1.1,age),ease=.62
          if(t>b.comes){seated(b,f);const u=eased(b.comes,b.comes+.8,t);whirl(b,own,t,goal);for(let k=0;k<3;k++)goal[k]+=(sit[k]-goal[k])*u;pull=4.3+3.4*u;ease=.62+.3*u}
          else whirl(b,own,t,goal)
          const loose=1-.85*eased(b.comes+.5,b.comes+1.3,t)
          ax=(goal[0]+.42*wx*loose-p[0])*pull*pull-2*ease*pull*v[0]*.72
          ay=(goal[1]+.34*wy*loose-p[1])*pull*pull-2*ease*pull*v[1]*.8
          az=(goal[2]+.42*wz*loose-p[2])*pull*pull-2*ease*pull*v[2]*.72
        }else{
          if(!gone){
            // It keeps the speed of the wing it sat on.
            gone=true;seated(b,f);seatAt(b.seat,stroke,t-dt,ago)
            for(let k=0;k<3;k++){p[k]=sit[k];v[k]=(sit[k]-ago[k])/dt*.6}
          }
          if(b.stays){
            // It comes round in a bow and stops before the eye.
            const u=eased(b.goes+.1,STORM.stays-.25,t),pull=2.2+5.2*u,side=own.direction*(1-u)*2.4
            ax=(PERCH[0]+side+.05*wx-p[0])*pull*pull-1.9*pull*v[0];ay=(PERCH[1]+.9*(1-u)+.05*wy-p[1])*pull*pull-1.9*pull*v[1];az=(PERCH[2]+(1-u)*1.2-p[2])*pull*pull-1.9*pull*v[2]
          }else{
          const dx=p[0]-GIANT[0],dz=p[2]-GIANT[2]+.6,l=hypot(dx,dz)||1,go=(4.4+4.2*b.far)*b.bold
          ax=(dx/l*go-own.direction*dz/l*3.4+2.2*wx-v[0])*1.7;ay=(2.4+3.6*b.ring+1.3*wy-v[1])*1.7;az=(dz/l*go+own.direction*dx/l*3.4+2.2*wz-v[2])*1.7
          }
        }
        const most=52,much=hypot(ax,ay,az);if(much>most){ax*=most/much;ay*=most/much;az*=most/much}
        v[0]+=ax*dt;v[1]+=ay*dt;v[2]+=az*dt
        // The air above the water carries it: it never touches down.
        if(p[1]<1.15)v[1]+=(1.15-p[1])*(44-9*min(0,v[1]))*dt
        p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt
      }
      // How it holds its wings: folded in sleep, thrown open, beating, gliding.
      const awake=eased(b.wakes,b.wakes+.42,t),flies=eased(b.flees-.08,b.flees+.16,t),glide=eased(.35,.9,.5*(sin(t*1.9*b.rhythm+g[6])+sin(t*3.3*b.rhythm+g[7])))*eased(b.flees,b.flees+.9,t)*(1-held)
      const speed=hypot(v[0],v[1],v[2]),force=1+.18*eased(4,10,speed)+.14*(1-eased(b.flees+.3,b.flees+1.1,t))
      phase+=TAU*dt*(flies*(1-held)*b.pace*force*(1-.55*glide)+(1-flies)*.9*b.rhythm+held*1.15)
      const beat=sin(phase)+.2*sin(2*phase),wave=sin(t*7.4-b.seat.s*5.2-b.seat.y*.8)
      const asleep=1.47-.05*b.far+.05*sin(t*2.1+g[8])*eased(.3,1,t),opened=.17+.20*beat*.8+1.0*eased(b.flees-.34,b.flees-.06,t)
      const press=held?max(-.3,min(.62,(stroke.angle(t-b.seat.lag-.03)-stroke.angle(t-b.seat.lag+.03))*2.6)):0
      let fold=asleep+(opened-asleep)*awake
      fold+=(.36+(.98-.86*glide)*beat*.9-.12*glide-fold)*flies
      fold+=(.13+.085*wave+.05*beat+press-fold)*held
      const rests=b.stays?eased(STORM.stays-.75,STORM.stays-.3,t):0
      if(rests){
        // Folded, one breath, and thrown open. Then it fans slowly.
        const shut=1.36*(1-eased(STORM.stays-.09,STORM.stays+.09,t)),after=max(0,t-STORM.stays),fan=(.10+.34*(.5-.5*cos(after*2.3))-.42*exp(-after*7)*sin(after*19))*eased(STORM.stays-.09,STORM.stays+.09,t)
        fold+=(shut+fan-fold)*rests
      }
      const bob=(1-rests)*flies*(1-held)*(1-.8*glide)*.23*b.size*cos(phase)
      let sx=p[0],sy=p[1]+bob,sz=p[2]
      if(joined>0){seated(b,f);sx+=(sit[0]-sx)*joined;sy+=(sit[1]-sy)*joined;sz+=(sit[2]-sz)*joined
        if(joined>.999){p[0]=sit[0];p[1]=sit[1];p[2]=sit[2]}}
      const o=(i*frames+f)*4
      track[o]=sx;track[o+1]=sy;track[o+2]=sz;track[o+3]=fold
      // The head follows the way, with a little sluggishness; it leans into turns.
      const keen=1-exp(-dt*9)
      if(free){const s=max(1.2,speed);for(let k=0;k<3;k++)aim[k]+=(v[k]/s-aim[k])*keen;bankX+=(ax-bankX)*keen*.6;bankZ+=(az-bankZ)*keen*.6}
      if(f%2===0){
        const j=(i*2*slow+f/2)*4,fly=eased(b.flees,b.flees+.4,t),level=hypot(aim[0],aim[2])
        // On the cluster: head up along the shell, back outwards.
        basis(q,0,-nx*ny,1-ny*ny+.02,-nz*ny,nx,ny*.6,nz)
        if(fly>0){
          basis(q,4,aim[0],aim[1]*.8+.42*max(.25,level),aim[2],bankX*.055,1,bankZ*.055)
          blend(q,fly)
        }
        if(held>0){seated(b,f);basis(q,4,sit[3],sit[4],sit[5],sit[6],sit[7],sit[8]);blend(q,held)}
        if(rests>0){basis(q,4,.10*sin(t*1.3),1,-.22,-.16*own.direction+.10*sin(t*.9),.18,1);blend(q,rests)}
        // A body has inertia: it turns towards that, never faster than it could.
        if(f)turned(last,q,fly?1-(1-held)*(1-TURN):1);else for(let k=0;k<4;k++)last[k]=q[k]
        for(let k=0;k<4;k++)turns[j+k]=half(last[k])
        const grown=eased(b.grows,b.grows+.62,t),pop=1+.16*sin(Math.PI*min(1,max(0,(t-b.grows)/.62)))**2
        const small=b.stays?(1+1.15*eased(b.goes+.2,STORM.stays-.2,t))*(1-eased(STORM.melts,STORM.melts+.5,t)):1-eased(STORM.gone-1.35+.5*b.far,STORM.gone-.72+.5*b.far,t)
        const size=(b.size+(b.sits-b.size)*held)*grown*pop*small,m=j+slow*4
        // Out of sight for good: it stays where it is.
        if(!small&&t>b.goes){
          for(let k=f+1;k<frames;k++)track.copyWithin((i*frames+k)*4,o,o+4)
          for(let k=f/2;k<slow;k++)turns.copyWithin((i*2*slow+k)*4,j,j+4)
          break
        }
        sizes[i*slow+f/2]=size;turns[m]=half(size);turns[m+1]=half(held);turns[m+2]=half(flies);turns[m+3]=half(awake)
      }
    }
  }
  const sheet=(data,w,h,type,filter)=>{const m=new DataTexture(data,w,h,RGBAFormat,type);m.minFilter=m.magFilter=filter;m.wrapS=m.wrapT=ClampToEdgeWrapping;m.needsUpdate=true;return m}
  return {count,frames,slow,track,sizes,stroke,maps:{track:sheet(track,frames,count,FloatType,NearestFilter),turns:sheet(turns,slow,count*2,HalfFloatType,LinearFilter),who:sheet(who,count,1,FloatType,NearestFilter)}}
}
function blend(q,u){
  const d=q[0]*q[4]+q[1]*q[5]+q[2]*q[6]+q[3]*q[7],s=d<0?-1:1
  let l=0
  for(let k=0;k<4;k++){q[k]+=(q[k+4]*s-q[k])*u;l+=q[k]*q[k]}
  l=1/(sqrt(l)||1)
  for(let k=0;k<4;k++)q[k]*=l
}

export const flightCode=({frames,slow,count})=>`
uniform highp sampler2D uTrack,uWho;
uniform highp sampler2D uTurns;
// Place and the angle of the wings of number 'id'.
vec4 placeAt(float t,int id){
  float x=clamp(t*${RATE}.,0.,${(frames-1.002).toFixed(3)});int i=int(x);
  return mix(texelFetch(uTrack,ivec2(i,id),0),texelFetch(uTrack,ivec2(i+1,id),0),x-float(i));
}
vec4 lineAt(float t,float row){
  return textureLod(uTurns,vec2((clamp(t*${RATE/2}.,0.,${slow-1}.)+.5)/${slow}.,(row+.5)/${count*2}.),0.);
}
vec4 turnAt(float t,int id){return normalize(lineAt(t,float(id*2)));}
// Half of its span, seated in the giant, in flight, awake.
vec4 stateAt(float t,int id){return lineAt(t,float(id*2+1));}
vec3 carried(vec3 p,vec4 q){vec3 a=2.*cross(q.xyz,p);return p+q.w*a+cross(q.xyz,a);}
`
