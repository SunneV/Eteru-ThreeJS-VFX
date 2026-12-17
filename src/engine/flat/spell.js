import {drawGesture} from './gestures.js'
import {spellSchedule,pyreHold} from '../events/flames.js'

// Lightweight Canvas previews. Named cues are projected onto a small set of
// painted gestures. The shader version remains the reference for export.
export function drawSpell(ctx,s,t,wx=0,wz=0){
  const {sin,cos,PI,max,min,abs,sqrt,floor}=Math,tau=2*PI
  const cap=x=>min(1,max(0,x)),fract=x=>x-floor(x)
  const k=s.kind,v=s.variant??s.id??0
  const pause=k==='pyre'&&pyreHold(v)
  if(pause){
    const x=t/s.duration,[stop,hold]=pause
    t=s.duration*(x<stop?x:x<stop+hold?stop:stop+(x-stop-hold)*(1-stop)/(1-stop-hold))
  }
  const p=fract(t/(s.duration||3))
  if(!s.loop&&(t<=0||t>=s.duration))return
  const [ink,mid,tip]=s.colors,cel=s.style==='toon',film=s.style==='cinematic'
  const wind=(wx+.19*wz)*.12,chaos=s.turbulence??1
  const base=ctx.globalAlpha*(s.loop?1:cap(p*20)*cap((1-p)*7))
  const detail=s.quality==='eco'||s.lod>=2?0:1
  const rand=i=>fract(sin(72.63*i+.151*v+(s.seed||0))*5143.341)
  const time=p*tau, family=floor(v/10), mirror=v%2?1:-1
  let alpha=1,scale=1,phase=0,spin=0,origin=2.41
  function fill(c,a=1){ctx.fillStyle=c;ctx.globalAlpha=cap(base*alpha*a);ctx.fill()}
  function stroke(c,w,a=1){
    ctx.strokeStyle=c;ctx.globalAlpha=cap(base*alpha*a);ctx.lineWidth=w;ctx.stroke()
  }
  function shine(w,a=1,c=mid){
    if(film&&detail)stroke(c,w*2.75,.136*a)
    stroke(c,w,a*.84);stroke(tip,max(.012,w*(cel?.47:.24)),a)
  }
  function ring(x,y,r,ratio=1,w=.04,a=1,tilt=0){
    if(r<=.001)return
    ctx.beginPath();ctx.ellipse(x,y,abs(r),abs(r*ratio),tilt,0,tau);shine(w,a*.78)
    if(!detail||r<.6)return
    // Broken caustics emphasize the near half of the rim.
    const start=spin*.56+ratio*2.1+r
    ctx.beginPath()
    for(let i=0;i<5;i++){
      const b=start+i*tau/5,R=r+w*(i%2?-1.31:1.04)
      ctx.moveTo(x+R*(cos(b)*cos(tilt)-sin(b)*ratio*sin(tilt)),y+R*(cos(b)*sin(tilt)+sin(b)*ratio*cos(tilt)))
      ctx.ellipse(x,y,R,R*ratio,tilt,b,b+.24+.47*rand(i))
    }
    stroke(tip,max(.009,w*.27),.76*a)
  }
  function glow(x,y,r,a=1){
    if(r<=.002)return
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,tip);g.addColorStop(.15,mid+'df');g.addColorStop(.42,mid+'69');g.addColorStop(1,mid+'00')
    ctx.beginPath();ctx.arc(x,y,r,0,tau);fill(g,a)
  }
  // The projected stroke uses an analytic taper and a subpixel spine.
  // Cache samples once for both sides, the hot core and the secondary filament.
  const X=[],Y=[],U=[],V=[]
  function path(fn,w,a=1,n=detail?38:20,c=mid){
    if(w<.001||a<.01)return
    for(let i=0;i<=n;i++){const point=fn(i/n);X[i]=point[0];Y[i]=point[1]}
    if(w<.047||!detail||cel){
      ctx.beginPath()
      for(let i=0;i<=n;i++)ctx.lineTo(X[i],Y[i])
      shine(w,a,c);return
    }
    for(let i=0;i<=n;i++){
      const prev=max(i-1,0),next=min(i+1,n),dx=X[next]-X[prev],dy=Y[next]-Y[prev]
      const taper=n<=2?1-i/n*.58:.04+.96*sqrt(max(0,sin(PI*i/n)))
      const weight=w*taper*(.79+.14*sin(i*.57+spin))/sqrt(dx*dx+dy*dy+.0000001)
      U[i]=dy*weight;V[i]=-dx*weight
    }
    const body=(width,color,o)=>{
      ctx.beginPath()
      for(let i=0;i<=n;i++)ctx.lineTo(X[i]+U[i]*width,Y[i]+V[i]*width)
      for(let i=n;i>=0;i--)ctx.lineTo(X[i]-U[i]*width,Y[i]-V[i]*width)
      ctx.closePath();fill(color,o*a)
    }
    if(film)body(1.58,c,.16)
    body(.73,c,.74);body(.223,tip,.92)
    ctx.beginPath()
    for(let i=0;i<=n;i++){
      const k=.96+.34*sin(i*.49+t*5)
      ctx.lineTo(X[i]-U[i]*k,Y[i]-V[i]*k)
    }
    stroke(tip,.012,.51*a)
  }
  function gem(x,y,l,w,angle,c=mid){
    const dx=l*cos(angle),dy=l*sin(angle),u=w*sin(angle),z=w*cos(angle)
    ctx.beginPath();ctx.moveTo(x-u,y+z);ctx.lineTo(x+dx,y+dy)
    ctx.lineTo(x+u,y-z);ctx.lineTo(x-dx*.29,y-dy*.29);ctx.closePath()
    if(detail&&l>.54&&!cel){
      const g=ctx.createLinearGradient(x-dx*.29,y-dy*.29,x+dx,y+dy)
      g.addColorStop(0,ink);g.addColorStop(.47,c);g.addColorStop(.84,mid);g.addColorStop(1,tip)
      fill(g,.96);stroke(tip,.012,.76)
      ctx.beginPath();ctx.moveTo(x+u,y-z);ctx.lineTo(x+.24*dx,y+.24*dy);ctx.lineTo(x-dx*.29,y-dy*.29);fill(ink,.52)
    }else fill(c)
    ctx.beginPath();ctx.moveTo(x-u,y+z);ctx.lineTo(x+dx,y+dy);ctx.lineTo(x+.12*dx,y+.12*dy);fill(tip,.61)
  }
  function seal(x,y,r,n=5,tilt=1){
    ring(x,y,r,tilt,.074);ring(x,y,r*.89,tilt,.024)
    ctx.beginPath()
    for(let i=0;i<n;i++){
      const a=i*tau/n+spin,b=a+tau*(n>4?2:1)/n
      ctx.moveTo(x+.86*r*cos(a),y+.86*r*sin(a)*tilt)
      ctx.lineTo(x+.86*r*cos(b),y+.86*r*sin(b)*tilt)
      for(let j=0;j<4;j++){
        const d=a+j*tau/n*.25
        ctx.moveTo(x+r*cos(d),y+tilt*r*sin(d));ctx.lineTo(x+r*cos(d)*(j?1.06:1.2),y+tilt*r*sin(d)*(j?1.06:1.2))
      }
    }
    shine(.025,.68)
    if(!detail||r<.35)return
    ctx.save();ctx.translate(x,y);ctx.scale(r,r*tilt)
    ctx.rotate(-spin*1.35)
    ctx.beginPath()
    for(let i=0;i<n*6;i++){
      const b=i*tau/(n*6),C=cos(b),S=sin(b)
      const mark=(d,l)=>ctx.lineTo(C*d-l*S,S*d+l*C)
      ctx.moveTo(.913*C,.913*S)
      mark(.964,.013);mark(.939,-.021)
      if(i%4===0)mark(.973,-.015)
    }
    stroke(tip,.008,.94)
    ctx.beginPath()
    for(let i=0;i<=88;i++){
      const b=tau*i/88,R=.415+.116*cos(n*b)
      ctx.lineTo(R*cos(b),R*sin(b))
    }
    stroke(mid,.023,.82);stroke(tip,.006,.91)
    ctx.restore()
  }
  function flare(x,y,r){
    glow(x,y,r*.84,.93)
    const n=min(58,max(8,Math.round((detail?34:17)*(s.density??1))))
    ctx.beginPath()
    for(let i=0;i<n;i++){
      const a=rand(i)*tau,d=r*(.26+.78*rand(i+27)),u=phase*phase
      const X=x+d*cos(a)+wind*u,Y=y+d*(y<1?abs(sin(a)):sin(a))-u*.91
      ctx.moveTo(X,Y);ctx.lineTo(X-.15*d*cos(a),Y-.15*d*sin(a)+u*.11)
    }
    shine(.036,.84)
  }
  const brush={ctx,s,t,p,ink,mid,tip,wind,chaos,detail,cel,film,v,k,rand,cap,fract,fill,stroke,shine,path,glow,gem,flare,ring,seal}
  function paint(name,step){
    const h=phase,f=scale,y=origin,r=1.94*f,n=4+(v+step)%5
    const d=mirror*(step%2?-1:1),a=spin,jitter=chaos*(.12+.06*rand(step))
    if(drawGesture(brush,name,step,h,f,y,r,n,d,a))return
    if(/bolt|zap|thunder|electric|lightning|storm|spark|shockbolt/.test(name)){
      for(let j=-1;j<=1;j++){
        const x=1.79*j
        path(u=>[x*(1-u)+.37*sin(6*u+a)+jitter*3*(rand(41*j+floor(u*18)+floor(t*17))-.5),5.58-5.31*f*u],j?.048:.138,1,18)
      }
      glow(0,.35,1.08*f)
    }else if(/wing|feather|flock|angel|fin/.test(name)){
      for(const q of [-1,1])for(let i=0;i<9;i++){
        const b=.91-.19*i+.19*sin(time)
        gem(q*.25,y+.11*i,3.55*f*(1-i*.061),.21,q>0?b:PI-b,i%3?mid:ink)
      }
      glow(0,y,1.04)
    }else if(/crystal|shard|spike|rock|steel|stone|wall|pillar|spire|pyre|flame|fang|thorn|prism|mount|ice/.test(name)){
      const count=7+v%6
      for(let i=0;i<count;i++){
        const x=(i/(count-1)-.5)*5.7,l=(2.23+rand(i)*2.46)*f
        const b=PI*.5-.17*x+jitter*sin(a+i)
        gem(x,.37,l,.24+.19*rand(i+13),b,i%3?mid:ink)
      }
      ring(0,.27,2.88*f,.12,.068)
    }else if(/block|cube|lift|gravel|brick/.test(name)){
      for(let i=0;i<n+5;i++){
        const b=a+i*tau/(n+5),x=2.65*cos(b),Y=.29+f*(2.08+1.79*sin(b)),w=.13+.22*rand(i)
        ctx.beginPath();for(let j=0;j<4;j++)ctx.lineTo(x+w*cos(a+i+j*PI/2),Y+w*sin(a+i+j*PI/2))
        ctx.closePath();fill(ink);shine(.044,.9)
      }
      ring(0,y,r,.44,.037,1,.41)
    }else if(name==='rainbow'){
      for(let i=0;i<7;i++)path(u=>[(4.46-.18*i)*cos(PI*u),.18+(4.36-.18*i)*sin(PI*u)],.187,.78,40,'hsl('+i*45+',95%,62%)')
    }else if(/aurora|veil|flag|ribbon|river|wave|wind|brush|fog|smoke|pool|trail/.test(name)){
      if(name==='flag')path(u=>[-2.81,u*4.85],.053,1,2)
      for(let i=0;i<n;i++)path(u=>name==='flag'?[-2.81+4.24*u,4.78-i*.29+u*.44*sin(a+8*u+i*.14)]:[(u-.5)*7.4+wind*u,y+(i-n/2)*.34+sin((4+v%4)*u+a+.39*i)*.74*f],.072+.035*i,.67,30)
    }else if(/meteor|shower|rain|lance|spear|arsenal|sword|barrage|hail|comet|salvo/.test(name)){
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*.88,u=fract(h*1.35+i/n*.61),Y=5.56-u*4.86,X=x+d*1.67*(1-u)
        path(q=>[X+q*d*.54,Y+q*1.74],.054,.72,2)
        gem(X,Y,.75,.115,-PI/2-d*.32);glow(X,Y,.49,.79)
      }
    }else if(/beam|laser|projectile|shoot|launch|jet|cannon|throw|slug|arrow|blastwave/.test(name)){
      const vertical=name==='beam'||name==='cannon',x=vertical?0:(cap(h*1.62)*2-1)*3.42*d
      for(let i=-1;i<=1;i++)path(u=>vertical?[i*.18*sin(16*u+a),.16+u*5.36]:[x-5.44*u*d,y+.32*i*sin(u*tau+a)+.43*sin(u*PI)],i?.049:.253)
      glow(x,vertical?.16:y,1.3*f)
    }else if(/cross|slash|edge|cut|wedge|arc|slice|scar|crescent|sweep|scoop|strike|blade|claw|slash|split/.test(name)){
      const count=/cross|claw/.test(name)?3:1
      for(let i=0;i<count;i++){
        const tilt=(.29+1.02*rand(step))*d+i*1.21
        const curve=(u,g)=>{const b=(u*f-.5)*PI*1.28,l=2.53*sin(b),q=g*(cos(b)-.37);return [l*cos(tilt)-q*sin(tilt),y+l*sin(tilt)+q*cos(tilt)]}
        path(u=>curve(u,1.62),.169);path(u=>curve(u,1.26),.036)
        glow(...curve(1,1.62),.44)
      }
    }else if(/eye|eclipse|pit|void|pitch|null|mask|shade|sink/.test(name)){
      ctx.beginPath();ctx.arc(0,y,r*.67,0,tau);fill(ink,.98)
      ring(0,y,r*.67,1,.073)
      for(const q of [-1,1])path(u=>[(u-.5)*6.47,y+q*1.53*f*sin(u*PI)],.117)
      gem(0,y-.42,1.13,.14,PI/2)
    }else if(/helix|coil|spiral|rise|twist|vine|creep|tree|gale|twine|whirl|vortex|stamen/.test(name)){
      for(let i=0;i<3;i++)path(u=>[(1.94-u*.86)*sin(u*tau*(1.35+.19*(v%4))+a+i*tau/3)+wind*u*u,.24+4.71*u*f],.113)
      ring(0,.29,2.42*f,.12)
    }else if(/flora|flower|lotus|lilies|petal|leaf|bloom|seed|garden|bud/.test(name)){
      for(let i=0;i<n;i++)path(u=>{
        const b=a+i*tau/n+.84*u,r=2.37*f*sin(u*PI)
        return [r*cos(b),y+r*sin(b)]
      },.089,.93,21)
      glow(0,y,.82)
    }else if(/shield|dome|web|armor|cocoon|guard|prison|cage/.test(name)){
      const r=2.48*f
      for(let i=0;i<4;i++)ring(0,y,r,.27+.21*i,.056,.76,a+PI*i/4)
      seal(0,.24,r*.78,n,.15)
    }else if(/blast|pulse|quake|crack|repel|burst|detonate|crater|explode|eruption|impact|nova|shock|spray|foam|shatter|flare/.test(name)){
      const g=/crack|crater|quake|impact/.test(name)?.31:y
      flare(0,g,.5+3.51*sqrt(h))
      ring(0,g,3.12*sqrt(h),g<1?.14:.88,.112*(1-h)+.013)
    }else if(/rune|script|seal|hive|sigil|ritual|wand|book|clock|charm|gate|circle|glyph|lens|key|pent/.test(name)){
      seal(0,y,r,n);glow(0,y,r*.52)
    }else if(/heal|aura|empower|halo|bless|holy|buff|crown/.test(name)){
      seal(0,.28,2.51*f,n,.14);ring(0,4.52,r*.72,.19,.076)
      for(let i=0;i<n;i++){
        const u=fract(p*2+i/n),x=3.92*(rand(i)-.5)+wind*u*u
        gem(x,.31+u*3.93,.67,.078,PI*.5)
      }
    }else{
      // Unfamiliar extension cues retain a stable school-specific silhouette.
      const hash=Array.from(k+name).reduce((x,c)=>(x*31+c.charCodeAt(0))>>>0,17)
      const motifs=['arms','chain','harp','orrery','swarm','rays','fan','vortex','lens','horn','shell','star']
      drawGesture(brush,motifs[hash%motifs.length],step,h,f,y,r,n,d,a)
    }
  }
  // Programs without explicit cues use a short sequence of motifs that
  // represents the school's characteristic movement and elemental material.
  function cue(name,start,end,index){
    const age=s.loop?fract(p-start):p-start
    const sustained=s.loop&&end-start>=.999
    if(!sustained&&(age<=0||age>=end-start))return
    phase=age/(end-start)
    alpha=sustained?1:cap(phase*8)*cap((1-phase)*3)
    scale=sustained?1+.047*sin(time*2):1-(1-cap(phase*2.42))**3
    spin=mirror*(time+.21*v)+index*.84
    origin=2.35+.23*sin(spin)
    paint(name.toLowerCase(),index)
  }
  function cues(){
    if(s.cues||s.spiritScore||s.script){
      const script=k==='prism'?prismGlyphs:psycheGlyphs
      const program=s.cues||s.spiritScore||s.script
      program.split(' ').forEach((row,i)=>{
        if(s.cues){
          const [name,start,end]=row.split(':')
          cue(name,+start/100,+end/100,i)
        }else if(s.script){
          const action=script[row[0]]||'orb'
          const start=parseInt(row.slice(1),10)/100
          cue(action,start,start+.39,i)
        }else{
          const start=parseInt(row,10)/100
          cue(row.replace(/^\d+/,''),start,start+.39,i)
        }
      })
      return
    }
    const token={Fire:'flame',Water:'wave',Air:'spiral',Earth:'rock',Ice:'ice',Lightning:'bolt',Shadow:'eclipse',Nature:'bloom',Metal:'sword',Cosmos:'meteor',Light:'wings'}[s.element]||'orb'
    const core={
      cataclysm:'nova throne meteor arsenal sink eclipse gate spiral crown dome shower helix pulse meteor coil wings beam orbit crater sun',
      frontier:'shield throw arc chain quake wind strike ice vine wings',
      elemental:'coil river wall crescent ice wave quake cube stone spear wind arc pulse flame bloom spiral bolt crown seed wings gale',
      empower:'bless aura rise seal sword armor orb wings shield trail eye lens',
      vault:'seal orb clock gate sword wall cross orbit fang crown'
    }[k]
    let events=s.sequence||s.score
    if(typeof events==='string')events=events.split(' ')
    if(k==='babylon')events=[s.source,'gate',s.flight,s.impact]
    if(!Array.isArray(events)){
      if(core){
        const themes=core.split(' '),subject=themes[family%themes.length]
        events=[k==='empower'?'aura':token,subject,['cross','helix','rain','gate','shield','orbit','rise','bolt','pulse','wings'][v%10],k==='empower'?'heal':'impact']
      }else events=[k]
    }
    const starts={gesture:[0,.14,.31,.57],mythos:[0,.155,.338,.579],pyre:[0,.126,.29,.531],ritual:[0,.185,.387,.627],babylon:[0,.13,.29,.49]}[k]||[0,.12,.301,.54]
    events.forEach((names,i)=>{
      const start=starts[i]??i/events.length
      const scored=['mythos','ritual','pyre'].includes(k)
      const length=scored?spellSchedule(k)[i]?.[1]??.445:k==='babylon'?[.77,.52,.53,.51][i]:events.length===1?1:s.loop?.56:i===events.length-1?1-start:.445
      for(const name of String(names).split('+'))cue(name,start,start+length,i)
    })
  }
  ctx.save()
  try{
    ctx.lineCap=ctx.lineJoin='round'
    cues()
    // Ambient motes continue between cues and react to crosswind.
    alpha=1
    ctx.beginPath()
    for(let i=0;i<(detail?36:14);i++){
      const u=fract(p*2+rand(i)),x=(rand(i+5)-.5)*4.84+wind*u*u+.34*sin(time+i),y=.21+u*4.62
      ctx.moveTo(x,y);ctx.lineTo(x+.026*wind,y+.13*sin(PI*u))
    }
    shine(cel?.052:.025,.63)
  }finally{ctx.restore()}
}

// Both alphabets mirror the coordinates of the original score tables.
function alphabet(names){
  const codes='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  return Object.fromEntries(names.split(' ').map((name,i)=>[codes[i],name]))
}
const prismGlyphs=alphabet('triangle flame crown pyramid jet wings eruption lattice spire river scoop rain crack flame sink peaks blaze spear hail cross shards split fan slash beam bolt spiral gem vortex shower spark horizon burst cube pillar dart helix iris cut ribbon cone wind snow edge lens stairs shatter slice jet rift flare shock')
const psycheGlyphs=alphabet('aura cube blast sink eye brush collapse arc ripple lift spiral knot wall quake orbit pulse fault repel rise tunnel bolt split pendulum cross fall deflect dome tower cloud well spark brush crack gravel quake wind helix gate launch coil halo nova cube drain pulse ribbon rift hail pool sigil dust orb')
