import {shotPlan,positionAt,hasTarget,guided,blades,flightCurve,flightProgress} from './plan.js'
import {drawImpactField} from './impactField.js'
import {volleyBody} from './catalog.js'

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

// Orthographic combat preview. All poses and particle positions are functions
// of local time so reverse playback, seeking and dropped frames are equivalent.
export function drawCombat(ctx,s,t,wx=0,wz=0,form){
  const {sin,cos,PI,max,min,sqrt,abs,hypot,floor}=Math,tau=PI*2
  const duration=max(.16,s.duration||3),clock=t/duration
  const v=s.variant??0, wind=wx+.17*wz, chaos=s.turbulence??1
  const [dark,tint,hot]=s.colors
  const toon=s.style==='toon',film=s.style==='cinematic',real=s.style==='natural'
  const detail=s.quality==='eco'||s.lod>=2?0:1, steps=detail?32:17
  const clamp=x=>max(0,min(1,x))
  const smooth=x=>clamp(x)**2*(3-2*clamp(x))
  const fade=(a,b,x)=>smooth((x-a)/(b-a))
  const hash=n=>{const h=sin(17.23*n+v*1.41+(s.seed||0))*5513.41;return h-floor(h)}
  const base=ctx.globalAlpha*(real?.82:1)*(1-fade(.89,1,clock))
  function ink(color,a=1){ctx.globalAlpha=clamp(base*a);ctx.fillStyle=color}
  function stroke(color,w,a=1){
    ctx.globalAlpha=clamp(base*a);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
  }
  function poly(color,p,a=1){
    ctx.beginPath();ctx.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1])
    ink(color,a);ctx.fill()
  }
  function ring(x,y,r,w,a,c=tint,aspect=1){
    if(r<=0||a<=0)return
    ctx.beginPath();ctx.ellipse(x,y,r,r*aspect,0,0,tau);stroke(c,w,a)
  }
  function glow(x,y,r,a=1,c=hot){
    if(r<=0||a<=.001)return
    const light=ctx.createRadialGradient(x,y,0,x,y,r)
    light.addColorStop(0,c);light.addColorStop(.19,tint);light.addColorStop(1,'transparent')
    ink(light,a);ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  // Stroke the spine once, then fill a tapered strip along its normals.
  function ribbon(fn,w,a,blade=false,crackle=false,n=steps){
    if(a<=.005)return
    const right=[],left=[]
    ctx.beginPath()
    let p=fn(0),last=p
    ctx.moveTo(...p)
    for(let i=0;i<=n;i++){
      const u=i/n,q=i<n?fn((i+1)/n):p
      if(crackle&&i<n-1)q[1]+=.22*(hash(i+floor(t*14))-.5)
      const dx=q[0]-last[0],dy=q[1]-last[1]
      const f=blade?.08+.92*sin(PI*u):.035+.965*u
      const k=w*f*(toon?1.24:real?.69:1)/max(.001,hypot(dx,dy))
      if(i)ctx.lineTo(p[0],p[1])
      left.push(p[0]-dy*k,p[1]+dx*k);right.push(p[1]-dx*k,p[0]+dy*k)
      last=p;p=q
    }
    if(!toon)stroke(tint,w*2.7,a*.13)
    stroke(hot,max(.012,w*.26),a)
    poly(tint,left.concat(right.reverse()),a*(toon?.79:.51))
    if(detail&&w>.095){
      ctx.beginPath();ctx.moveTo(left[0],left[1])
      for(let j=2;j<left.length;j+=2)ctx.lineTo(left[j],left[j+1])
      stroke(hot,.018,a*.73)
    }
  }
  function impact(x,y,h,size,seed=0,dx=0,dy=0){
    if(h<0||h>=1)return
    const a=1-smooth(h),ground=y<.65,R=size*sqrt(h)
    glow(x,y,size*(.85+1.6*h),a*a)
    ring(x,y,R*1.8,.042,a,tint,ground?.18:.96)
    ring(x,y,R*1.62,.015,a*.84,hot,ground?.2:1)
    ctx.beginPath()
    const n=max(6,min(53,Math.round((detail?30:14)*(s.density??1)*size)))
    for(let i=0;i<n;i++){
      const b=hash(i+seed)*tau,speed=(.51+hash(i+31)*2.39)*size
      const ox=cos(b)*speed+dx,oy=(ground?abs(sin(b)):sin(b))*speed+dy+.59
      const X=x+h*ox+h*h*.065*wind,Y=y+h*oy-h*h*1.76
      const k=.029+.053*hash(i+7)
      ctx.moveTo(X,max(.012,Y));ctx.lineTo(X-ox*k,max(.02,Y-(oy-h*3.5)*k))
    }
    stroke(tint,.042,a*.66);stroke(hot,.014,a)
  }
  function gate(x,y,r,a){
    if(a<.01)return
    glow(x,y,r*1.5,a*.68)
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ink(dark,a*.88);ctx.fill()
    ring(x,y,r,.065,a);ring(x,y,r,.019,a,hot)
    ring(x,y,r*.76,.024,a,hot);ring(x,y,r*1.11,.012,a)
    ctx.beginPath()
    for(let k=0;k<36;k++){
      const angle=k*tau/36+t*.83,px=cos(angle)*r,py=sin(angle)*r
      const l=k%3?1.02:1.16
      ctx.moveTo(x+.86*px,y+.86*py);ctx.lineTo(x+l*px,y+l*py)
    }
    stroke(hot,.026,a*.81)
  }
  function missile(x,y,theta,size,a,sword,contact,body){
    if(a<=0)return
    const {head:profile,variant:v}=body
    glow(x,y,size*(sword?.98:.74),a*.69)
    ctx.save();ctx.translate(x,y);ctx.rotate(theta);ctx.scale(size,size)
    const shape=(c,p)=>poly(c,p,a)
    if(heads[profile]){
      ctx.translate(-.75*contact,0)
      const bolt=profile==='bolt',end=bolt?-.73:-1.17,w=bolt?.058:.036
      const head=heads[profile],len=bolt?.31:.51
      shape(dark,[end,-w,.21,-w,.21,w,end,w])
      shape(hot,[end,0,.2,0,.2,w*.56,end,w*.56])
      for(const side of [-1,1]){
        const q=[.17,0]
        for(let i=0;i<head.length;i+=2)q.push(head[i],head[i+1]*side)
        shape(side>0?hot:tint,q)
        shape(tint,[end+.06,side*w,end+.055,side*.18,end+len,side*w])
        shape(hot,[end+.05,side*.18,end+.19,side*.12,end+len,side*w])
      }
      for(const u of [end,-.06,.07,.15]){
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
      ring(-.77,0,.056,.05,a,hot)
    }else if([1,3,6,11,15,22,25,27].includes(v)){
      const stone=[1,6,22].includes(v),drop=v===3||v===25
      if(stone)ctx.rotate(t*4)
      ctx.beginPath()
      for(let k=0;k<10;k++){
        const d=k*tau/10,r=.26+(stone?.16*(hash(k)-.5):0)
        ctx.lineTo(cos(d)*r-(drop&&k===5?.38:0),sin(d)*r)
      }
      ink(v===15||stone?dark:tint,a);ctx.fill()
      if(stone)shape(tint,[-.17,.19,.07,.07,-.09,-.24,.19,.08])
      else ring(0,0,.26,.046,a,hot)
      if(v!==15)glow(.055,.058,.17,a)
    }else if([4,9,13,16,19,21,23,28].includes(v)){
      ctx.rotate(t*7)
      if(v===9||v===16){
        ring(0,0,.35,.095,a);ring(0,0,.35,.024,a,hot)
        ring(0,0,.18,.029,a,hot)
      }else if(v===13||v===23||v===28){
        const p=[],n=v===13?5:v===23?8:4
        for(let i=0;i<2*n;i++){const r=i%2?.13:.48;p.push(r*cos(i*PI/n),r*sin(i*PI/n))}
        shape(hot,p)
      }else{
        ctx.beginPath();ctx.moveTo(0,.63);ctx.quadraticCurveTo(.8,0,0,-.63)
        ctx.quadraticCurveTo(.24,0,0,.63);ink(tint,a);ctx.fill();stroke(hot,.033,a)
      }
    }else{
      const w=v===10?.053:[7,8,14,26].includes(v)?.161:.111
      const l=v===2||v===5?.93:.62
      shape(tint,[-l,0,-.22,w,l,0,-.22,-w]);shape(hot,[-.22,w,l,0,-l,0])
      if(v===0||v===17)shape(hot,[-.5,0,-.74,.19,-.7,0,-.74,-.19])
      if(v===14||v===26)shape(tint,[-.34,0,-.24,.29,-.15,0,-.24,-.29])
    }
    ctx.restore()
  }
  function volley(){
    const paths=shotPlan(s),n=paths.length,pattern=s.pattern||'line'
    const guide=guided(s)
    const unit=max(.515,1.12-.41*sqrt((n-1)/9)),sword=blades(s)
    const body=volleyBody(s),drawSword=sword&&body.native
    const curve=flightCurve(s)
    for(const path of paths){
      const {i,base:span,delay,passes}=path
      const dt=(t-delay)/span,load=t/span-.009*i
      if(dt>=1||(!sword&&dt<0))continue
      const bias=n===1?0:2*i/(n-1)-1,ang=i*tau/n+.16*v
      const row=i>=5?1:0,cols=row?n-5:min(5,n),off=i-5*row-.5*(cols-1)
      const source=off*min(1.71,6.42/max(1,cols-1))
      const crown=(n>5?3.88-row*1.83:3.31)-.42*(off/max(1,.5*(cols-1)))**2
      // The leading edge continues along the incoming tangent when a
      // previous shot has already removed this part of the shield.
      const progress=h=>flightProgress(passes?h:min(h,1),s,curve)
      function point(u){
        if(guide){
          const [x,y]=positionAt(path,u,wx,wz,chaos)
          return [x,y]
        }
        const c=4*u*(1-u),lift=.88+.16*(v%5)
        let x,y
        if(sword){
          const target={fan:2.73*bias-.83,line:-.41+1.36*bias,helix:-1.32,rain:source-1.47,swarm:.34*bias,orbit:-2.24*bias}[pattern]??0
          const a=ang+u*tau*1.4
          x=source+(target-source)*u-c*(.54+.19*cos(ang))
          y=crown*(1-u)+u*(pattern==='helix'?.19:.29+.57*abs(sin(ang)))+c*.26
          if(pattern==='helix'){x+=cos(a)*c*.54;y+=sin(a)*c*.54}
          if(pattern==='swarm'||pattern==='orbit')x+=cos(a)*c*.48
        }else switch(pattern){
          case 'fan':x=-3.17+(6.18-.21*abs(bias))*u;y=1.77+lift*c+(1.46*u+.26)*bias;break
          case 'line':x=-3.21+6.29*u;y=1.84-1.45*u+lift*c+bias*(.97-.48*u);break
          case 'helix':x=-3.13+6.24*u;y=1.87+.64*c+sin(ang+u*tau*(1.15+.16*(v%4)))*(.6+.49*c);break
          case 'rain':x=2.94*bias-1.42*(1-u)+.67*c;y=5.38*(1-u)+.19+.26*c;break
          case 'swarm':x=-3.01+5.94*u+.45*sin((ang+u*5.7)*1.63)*c;y=2.36-.97*u+.7*c+sin(ang+u*5.7)*(1-u)*1.62;break
          default:{
            const a=ang-2.95*fade(0,.61,u),r=1.81*(1-fade(.22,1,u))
            x=cos(a)*r-.75+3.23*fade(.13,1,u);y=2.42-1.58*fade(.16,1,u)+sin(a)*r
          }
        }
        x+=wind*((.014+.007*(v%3))*u*u+.029*c)
        return [max(-3.92,min(3.92,x)),y+chaos*.071*sin(8.7*u+i*13+v)*c]
      }
      const flight=(dt-.184)/.515,u=progress(flight),[x,y]=point(u)
      const life=(sword?fade(.013,.16,load):fade(.016,.14,dt))*(1-(passes?fade(.84,.95,dt):fade(.699,.756,dt)))
      const charge=fade(0,.158,dt)*(1-fade(.18,.263,dt))
      if(sword){
        const open=fade(0,.118,load)*(1-fade(.192,.416,dt))
        gate(guide?path.p0[0]:source,guide?path.p0[1]:crown,unit*.85*open,open)
      }else if(charge>0){
        const [px,py]=point(0)
        glow(px,py,unit*1.26,charge);ring(px,py,unit*(.94-charge*.48),.032,charge,hot)
      }
      if(flight>0&&flight<1.53&&(!passes||dt<.95)){
        const lo=max(0,flight-.53),hi=passes?flight:min(1,flight)
        const a=fade(0,.12,flight)*(1-(passes?fade(.84,.95,dt):fade(.97,1.52,flight)))
        const past=h=>{
          const p=point(progress(lo+(hi-lo)*h))
          p[0]+=wind*.076*(1-h)**2;p[1]+=.23*chaos*sin(t*4.5+i)*(1-h)**2
          return p
        }
        const trailWidth=drawSword||heads[body.head] ? .1 : .19
        ribbon(past,unit*trailWidth,a,false,v===10||v===11)
        if(detail&&!toon&&n<=16)ribbon(h=>{
          const p=past(h);p[1]+=.17*sin(h*PI)*sin(t*5+h*11+ang);return p
        },.036,a*.76)
      }
      if(life>0){
        const a=point(max(0,u-.006)),b=point(passes?u+.006:min(1,u+.006))
        missile(x,y,Math.atan2(b[1]-a[1],b[0]-a[0]),unit*sqrt(life),life,drawSword,guide?fade(.15,.83,u):0,body)
      }
      if(dt>=.699&&!passes){
        const h=(dt-.699)/.301
        impact(x,y,h,unit,i*29,hasTarget(s)?-.73:0)
        if(detail&&hasTarget(s)){
          const rad=unit*(1-Math.exp(-4.6*h))
          ring(x-.2*rad,y,1.98*rad,.043,(1.-fade(.12,.72,h))*.46,hot,1.12)
        }
      }
    }
  }
  function blade(){
    const j=floor(v/10),accent=v%10,arcFlash=j>=16
    const mirror=[1,4,7,9].includes(accent)?-1:1
    const c0=[0,2.14,0],low=[0,.09,.08]
    const scale=[1,.94,1.065,1.02,.92,1,.98,.89,1.05,1.1][accent]*(real?.91:1)
    const stretch=[1,1.07,.95,.91,1.03,1.08,.96,1.03,.96,1.01][accent]
    const project=p=>[p[0]*mirror*scale,max(.035,p[1]*stretch-(p[2]||0)*.09)]
    let seed=0
    const rnd=()=>hash(++seed),random=(a,b)=>a+(b-a)*rnd()
    function trace(start,dt,w,fn,role=0,tail=.32){
      const f=clock-start
      if(f<=0||f>dt+tail)return
      const x0=clamp((f-tail)/dt),x1=clamp(f/dt)
      const p=u=>{
        const k=x0+(x1-x0)*u,[x,y]=project(fn(k)),age=(f-k*dt)/tail
        return [x+.129*wind*age**2,y+.08*age*chaos*sin(9*k+t*4)]
      }
      const a=smooth(f/.03)*(1-smooth((f-dt)/tail))
      const electric=accent===6||accent===1&&arcFlash
      ribbon(p,w,a,true,electric,role===2?6:steps)
      if(role!==2){
        if([5,7,8].includes(accent))ribbon(u=>{
          const [x,y]=p(u)
          return [x-.11,y+1.23*w*(accent===7?sin(u*tau*3):1)]
        },w*(accent===8?.84:.28),a*.68,true)
        if(f<=dt)glow(...p(1),w*2.65,a)
      }
    }
    const cut=(at,dt,w,fn,hero)=>trace(at,dt,w,fn,0,(hero?.43:.34)+(accent===9?.089:0))
    function hit(at,p=c0,power=1,axis=[0,0]){
      impact(...project(p),(clock-at)/.48,power,at*99,axis[0]*mirror,axis[1])
    }
    function charge(p,from,to,size){
      const u=(clock-from)/(to-from)
      if(u<=0||u>=1)return
      const [x,y]=project(p)
      glow(x,y,size*1.35,smooth(u))
      ring(x,y,size*(1.13-u),.031,sin(u*PI),hot)
    }
    // Mirrored from the blade score to preserve its timed contacts in 2D.
    // Each attack has its own beats. Control points are in local metres. The
    // first contact is deliberately offset from the crest of the last stroke.
    const quad=(a,b,c)=>u=>a.map((v,i)=>v*(1-u)**2+2*u*(1-u)*b[i]+u*u*c[i])
    const slash=(t,d,x,y,z,w=.23,h=.49)=>cut(t,d,w,f=>[x*(2*f-1),2.21+y*(2*f-1)+h*sin(PI*f),z+1.15*sin(PI*f)])
    const round=(t,d,angle,finish,h,rise,radius,w)=>cut(t,d,w,f=>{
      const a=angle+(finish-angle)*f
      return [radius*sin(a),h+rise*f+.31*cos(a),radius*.62*cos(a)]
    })
    const swing=(at=.12,power=1)=>cut(at,.22,.38*power,
      quad([-1.83,4.46,-.84],[2.28,4.19,.76],[0,.09,.08]),true)
    const lunge=(t,y,v=1,d=1)=>cut(t,.134,.18*v,quad([-2.8*d,y,-1.31],[.05,y+.18,.0],[2.51*d,y+.09,1.08]))
    const shower=(at,p=c0,n=12)=>{for(let i=0;i<n;i++){
      const a=tau*(rnd()+i)/n,r=1.46+1.75*rnd(),dx=cos(a)*r,dy=sin(a)*r,h=random(-1.25,1.25)
      trace(at+.041*rnd(),random(.075,.143),random(.013,.062),u=>[p[0]+dx*u,p[1]+dy*u,p[2]+h*u],2,.212,0,9)
    }}
    const leap=(at,d,height,phase)=>cut(at,d,.226,f=>{
      const a=f*tau*1.83+phase,R=1.09+sin(f*PI)*.91
      return [R*cos(a),.25+height*f,R*.79*sin(a)]
    })
    const crescent=(at,radius,polarity,x,thick,tilt=0)=>cut(at,.15,thick,f=>{
      const angle=(f-.5)*PI*1.23
      return [x+polarity*radius*(cos(angle)-.41)+tilt*sin(angle),2.44+radius*sin(angle),.45-.77*cos(angle)]
    },true)
    switch(j){
      case 0:
        charge([-1.83,4.46,-.84],0,.15,.65);swing()
        hit(.336,low,1.53,[.11,0.,.6]);break
      case 1:
        round(.043,.236,-1.67,1.67,2.52,-.72,2.89,.36)
        hit(.179,c0,.87,[1,0,0]);round(.319,.182,1.8,-1.67,1.44,-1.21,2.64,.27)
        hit(.49,[-2.49,.18,0],.86,[-1,0,0]);break
      case 2:
        slash(.025,.107,-1.2,-.53,0,.117,.18);hit(.131,c0,.55,[-1,0,0])
        cut(.18,.212,.27,quad([-.95,.36,-.17],[.13,1.29,1.13],[1.68,3.98,-.38]));hit(.289,c0,.91,[.49,.78,0]);break
      case 3:
        cut(.05,.17,.27,quad([-.79,4.16,-.52],[.45,3.06,1.2],low))
        hit(.211,low,.86);cut(.209,.145,.18,quad([0,.09,.12],[1.13,2.97,.94],[.74,3.01,.12]))
        cut(.376,.15,.42,quad([.74,3.01,.12],[-.83,2.51,.64],low),true)
        hit(.521,low,1.68);break
      case 4:
        for(let i=0;i<3;i++){
          const a=i*.147+.033,y=i===0?1.18:i===1?3.11:2.18
          cut(a,.123,i===2?.23:.12,quad([-2.96,y,-1.3],[.23,1.96,.14],[1.75,2.13,.77]),i===2)
          hit(a+.118,[1.75,2.13,.77],.51+i*.21,[1,0,0])
        }break
      case 5:
        slash(.054,.16,2.13,-1.24,0,.221,-.22)
        hit(.133,c0,.81,[.76,.34,0]);slash(.237,.164,-2.36,-1.71,.15,.26,.4)
        hit(.319,[0,2.53,.1],1.01,[-.74,.35,0]);break
      case 6:
        for(let i=0;i<4;i++){
          const x=i*.77-2.36
          cut(.03+i*.076,.14,.12+.048*i,f=>[x+sin(PI*f)*1.01,.43+2.55*f,cos(f*PI)*1.27])
        }
        hit(.337,[.96,1.68,.21],1.17,[1,0,0]);hit(.399,[1.25,.1,.2],1.05,[.67,0,0]);break
      case 7:
        cut(.044,.27,.235,f=>[2.26*sin(f*PI*1.55),2.43+1.4*cos(f*PI*1.55),.64-f*1.72])
        cut(.32,.147,.258,quad([-2.22,2.66,-1.04],[.55,.18,.49],[1.2,2.34,.63]));hit(.43,[.88,1.86,.34],.93);break
      case 8:
        hit(.05,[-2.07,.05,-.56],.65)
        cut(.047,.23,.157,quad([-2.07,.17,-.59],[-3.16,4.93,.75],[.69,4.67,.17]))
        cut(.31,.168,.34,quad([.69,4.67,.17],[2.17,4.3,.73],[.71,.079,.26]),true)
        hit(.475,[.71,.079,.26],1.33);break
      case 9:
        for(let i=0;i<4;i++){
          const y=1.44+i*.38,d=i%2?1:-1,t=.022+i*.112
          cut(t,.11,.11,quad([-1.52*d,y-.5,.36],[.01,y+.18,1.05],[1.56*d,y+.25,-.37]))
          hit(t+.06,[.23,y,.85],.42,[d,0.,0.])
        }lunge(.478,2.25,.78);hit(.57,[1.48,2.19,.65],.69);break
      case 10:
        slash(.048,.15,2.23,-.83,0,.21,.03);slash(.06,.099,-1.42,-.93,.38,.175,.1)
        hit(.146,c0,1.06,[-.2,1,0]);swing(.306,1.03);hit(.52,low,1.22);break
      case 11:
        round(.014,.274,-2.54,3.76,1.41,1.73,2.74,.22)
        round(.283,.291,3.76,10.43,3.14,-2.86,3.14,.36)
        hit(.399,[0,2.21,1.25],.89,[1,0,0]);hit(.56,[-2.26,.09,-.59],1.19);break
      case 12:
        cut(.022,.234,.14,quad([-2.72,.13,.62],[-.27,.1,.53],[.44,.15,.04]))
        hit(.21,[.05,.12,.17],.81,[1,0,0])
        cut(.24,.215,.257,quad([.35,.17,.19],[2.42,1.75,.71],[.38,3.41,0]))
        hit(.379,[1.38,2.18,.27],.84,[0,.64,0]);break
      case 13:
        for(let i=0;i<4;i++)hit(.061+.073*i,[-2.48+.66*i,.09,-.12],.39,[-.93,0,0])
        cut(.022,.287,.138,quad([-2.75,.13,-.41],[-1.85,.04,.48],[0,.09,.08]))
        cut(.296,.203,.36,quad(low,[2.72,1.41,.84],[1.77,4.56,-.52]),true)
        hit(.411,[1.63,2.23,.29],1.06,[.71,.94,0]);break
      case 14:
        for(let i=0;i<3;i++){
          const x=i*1.05-.96,t=.035+i*.134
          cut(t,.169,.087,quad([-3.37,3.76+i*.49,-1.2],[x-1,2.68,.04],[x,.07,.53]))
          hit(t+.162,[x,.07,.53],.7+i*.15,[.83,0,0])
        }break
      case 15:
        cut(.045,.362,.154,f=>[-2.74+4.57*f,2.3+sin(f*PI*3.35)*(.87+f*.42),.63*cos(f*tau*2)])
        round(.278,.185,-1.7,2.56,2.,-.37,1.59,.18)
        hit(.46,[1.63,1.46,-.74],1.15,[.91,-.22,0]);break
      case 16:
        slash(.052,.126,2.47,-1.71,.15,.25,-.16);slash(.17,.117,-2.48,-1.74,0,.24,.21)
        slash(.315,.12,3,.18,.28,.31,.05);charge(c0,.29,.514,.73);hit(.511,c0,1.28);shower(.51);break
      case 17:
        leap(.033,.319,4.15,0);leap(.09,.31,4.14,PI)
        charge([0,4.35,0],.22,.433,.72)
        cut(.437,.153,.44,quad([0,4.6,.12],[-1.25,3.6,.91],low),true)
        hit(.586,low,1.62);break
      case 18:
        charge([-1.89,2.19,0],.001,.173,.78);slash(.166,.098,2.98,.12,.26,.176,.0)
        for(let i=0;i<7;i++){
          const a=i*2.39
          cut(.34+i*.028,.059,.128,quad([-2.64*cos(a),2.22-1.91*sin(a),-.13],[.38,2.23,.34],[2.64*cos(a),2.22+1.91*sin(a),.17]))
        }hit(.552,c0,1.09);break
      case 19:
        cut(.043,.181,.227,u=>[-1.49+sin(u*PI)*.94,.37+3.99*u,0])
        for(const s of [-1,1])trace(.082,.154,.054,quad([-1.52,2.26+s*1.96,0],[-2.1,2.26+s,.04],[-2.73,2.26,0]))
        charge([-2.74,2.27,0],.06,.312,.79)
        for(let i=-1;i<=1;i++)cut(.301+i*.031,.167,.179,quad([-2.69,2.26,.14],[.47,2.47+i*1.47,.31],[2.16,2.17+i*.21,.48]),!i)
        hit(.48,[2.16,2.18,.48],1.19,[.5,0,0]);break
      case 20:
        hit(.052,low,.9);crescent(.062,1.96,-1,0,.36,-.27)
        cut(.155,.157,.266,quad(low,[.41,1.89,.91],[0,3.66,0]));hit(.299,[0,3.66,0],.81)
        for(const s of [-1,1])cut(.379,.168,.3,quad([s*2.84,1.11,0],[s*1.17,4.52,.47],[0,3.14,.44]))
        hit(.539,[0,3.14,.44],1.27);shower(.536,[0,3.14,.44]);break
      case 21:
        for(const s of [-1,1])for(let i=-1;i<=1;i++)
          cut(.009+.123*(s+1)+.047*(i+1),.141,.186,quad([-s*1.87+i*.57,4.02,-.26],[s*.55+i*.57,2.19,.84],[s*1.87+i*.57,.32,.11]))
        hit(.163,c0,.67);hit(.413,c0,1.13);break
      case 22:
        for(let i=0;i<7;i++){
          const a=i*tau/7
          cut(.054+i*.054,.155,.143,f=>{
            const d=2.14*sin(PI*f),w=a+f*PI/3.5
            return [d*cos(w),2.37+d*sin(w),-.44*cos(f*tau)]
          })
        }
        charge(c0,.361,.543,1.09);hit(.554,c0,1.14);break
      case 23:
        charge([-2.7,2.13,0],.013,.216,.88)
        for(const s of [-1,1])cut(.2,.213,.174,f=>{
          const a=tau*2.4*f,r=s*(1.07-.93*f)
          return [-2.7+4.79*f,2.16+sin(a)*r,cos(a)*r]
        })
        lunge(.296,2.14,1.66);hit(.435,[2.14,2.14,.52],1.09,[.67,0,0]);shower(.53,[2.,2.15,.42]);break
      case 24:
        for(let i=0;i<6;i++){
          const x=(i-2.5)*.8,t=.032+i*.054
          cut(t,.147,.139,quad([x-1.25,4.97,-.46],[x-.23,2.39,.31],[x,.12,.07]))
          hit(t+.146,[x,.12,.07],.57,[.5,0,0])
        }
        swing(.407,1.15);hit(.62,low,1.69);break
      case 25:
        for(let i=0;i<12;i++){
          const a=i*tau/12
          trace(.007+i*.016,.271,.101,f=>{const b=a+f*1.7,d=(1-f)*2.65;return [d*cos(b),2.4+.84*d*sin(b),.92*sin(b*2)]},0,.206)
        }
        charge(c0,.125,.487,1.3)
        hit(.486,c0,1.56);shower(.487,c0,23)
        round(.53,.163,.02,tau,2.19,.11,3.24,.226);break
      case 26:
        crescent(.058,1.81,-1,-1.05,.234);crescent(.168,1.81,1,1.07,.24)
        charge(c0,.18,.362,.91)
        crescent(.346,2.29,1,.28,.72,1.12)
        hit(.512,[.11,.064,0],1.28);shower(.424);break
      case 27:{
        const pts=[[-2.82,.81,-.15],[1.83,3.61,.14],[-1.72,2.8,-.52],[2.41,.77,.71]]
        for(let i=0;i<3;i++){
          const a=pts[i],b=pts[i+1]
          cut(.061+i*.133,.096,.192,quad(a,[.17,b[1]+.41,.72],b))
          hit(.151+i*.133,b,.54+i*.151)
        }
        slash(.469,.092,2.46,.14,.13,.31);break
      }
      case 28:
        for(const s of [-1,1])cut(.042+.068*(s+1),.28,.174,f=>[2.36*sin(f*tau),2.33+s*1.5*sin(f*tau)+.49*cos(f*tau),1.24*cos(tau*f)])
        cut(.408,.162,.48,quad([0,4.67,.31],[.42,2.22,1.12],low),true)
        hit(.54,c0,1.39);break
      case 29:
        crescent(.017,1.79,-1,-.38,.384,.91)
        slash(.17,.115,1.79,-1.04,.02,.168,.0);slash(.289,.113,2.21,.84,.16,.193,.11)
        cut(.383,.134,.347,quad([-.39,4.47,.24],[.14,2.13,.57],[.31,.37,.11]),true)
        hit(.47,c0,1.04);break
      case 30:
        cut(.029,.371,.342,f=>[-2.39+4.86*sin(PI*f),2.26+sin(tau*f)*1.66,-1.68*cos(tau*f)],true)
        hit(.215,[2.43,2.28,1.57],.88)
        crescent(.38,2.09,-1,-.44,.395,-.7)
        hit(.537,[-1.34,2.46,-.43],1.11);break
      case 31:
        for(let i=0;i<8;i++){
          const a=i%2?1:-1,b=sin(i*4.82)*1.84
          slash(.012+i*.058-.002*i*i,.101,a*(2.94-.12*i),b,.19*i-.6,.129+.012*i,.17)
        }
        charge(c0,.231,.52,1.42)
        crescent(.419,2.24,1,0,.68,-1.14)
        hit(.546,c0,1.72);hit(.619,low,1.01);shower(.551,c0,27);break
    }
  }
  ctx.save()
  try{
    ctx.lineJoin='round';ctx.lineCap='round'
    if(form==='volley'&&hasTarget(s))drawImpactField(ctx,s,t,shotPlan(s))
    if(clock>0&&clock<1){
      if(form==='volley')volley()
      else if(form==='blade')blade()
    }
  }finally{ctx.restore()}
}
export const drawVolley=(ctx,s,t,wx,wz)=>drawCombat(ctx,s,t,wx,wz,'volley')
export const drawBlade=(ctx,s,t,wx,wz)=>drawCombat(ctx,s,t,wx,wz,'blade')
