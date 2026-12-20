import {drawGesture} from './gestures.js'

const {sin,cos,sqrt,PI,floor}=Math,tau=PI*2
const sides=[-1,1]
const motifs=['arms','chain','harp','orrery','swarm','rays','fan','vortex','lens','horn','shell','star']

export function paintMotif(brush,name,pose){
  if(drawGesture(brush,name,pose))return
  const {ctx,k,v,t,p,ink,mid,wind,chaos,rand,cap,fract,fill,shine,path,glow,gem,flare,ring,seal}=brush
  const {step,progress:h,scale:f,origin:y,radius:r,petals:n,direction:d,spin:a}=pose
  const jitter=chaos*(.12+.06*rand(step)),time=p*tau
  if(/bolt|zap|thunder|electric|lightning|storm|spark|shockbolt/.test(name)){
    for(let j=-1;j<=1;j++){
      const x=1.79*j
      path(u=>[x*(1-u)+.37*sin(6*u+a)+jitter*3*(rand(41*j+floor(u*18)+floor(t*17))-.5),5.58-5.31*f*u],j?.048:.138,1,18)
    }
    glow(0,.35,1.08*f)
  }else if(/wing|feather|flock|angel|fin/.test(name)){
    for(const q of sides)for(let i=0;i<9;i++){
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
    ring(0,.27,2.88*f,{ratio:.12,width:.068})
  }else if(/block|cube|lift|gravel|brick/.test(name)){
    for(let i=0;i<n+5;i++){
      const b=a+i*tau/(n+5),x=2.65*cos(b),Y=.29+f*(2.08+1.79*sin(b)),w=.13+.22*rand(i)
      ctx.beginPath();for(let j=0;j<4;j++)ctx.lineTo(x+w*cos(a+i+j*PI/2),Y+w*sin(a+i+j*PI/2))
      ctx.closePath();fill(ink);shine(.044,.9)
    }
    ring(0,y,r,{ratio:.44,width:.037,opacity:1,tilt:.41})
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
    ring(0,y,r*.67,{ratio:1,width:.073})
    for(const q of sides)path(u=>[(u-.5)*6.47,y+q*1.53*f*sin(u*PI)],.117)
    gem(0,y-.42,1.13,.14,PI/2)
  }else if(/helix|coil|spiral|rise|twist|vine|creep|tree|gale|twine|whirl|vortex|stamen/.test(name)){
    for(let i=0;i<3;i++)path(u=>[(1.94-u*.86)*sin(u*tau*(1.35+.19*(v%4))+a+i*tau/3)+wind*u*u,.24+4.71*u*f],.113)
    ring(0,.29,2.42*f,{ratio:.12})
  }else if(/flora|flower|lotus|lilies|petal|leaf|bloom|seed|garden|bud/.test(name)){
    for(let i=0;i<n;i++)path(u=>{
      const b=a+i*tau/n+.84*u,r=2.37*f*sin(u*PI)
      return [r*cos(b),y+r*sin(b)]
    },.089,.93,21)
    glow(0,y,.82)
  }else if(/shield|dome|web|armor|cocoon|guard|prison|cage/.test(name)){
    const r=2.48*f
    for(let i=0;i<4;i++)ring(0,y,r,{ratio:.27+.21*i,width:.056,opacity:.76,tilt:a+PI*i/4})
    seal(0,.24,r*.78,n,.15)
  }else if(/blast|pulse|quake|crack|repel|burst|detonate|crater|explode|eruption|impact|nova|shock|spray|foam|shatter|flare/.test(name)){
    const g=/crack|crater|quake|impact/.test(name)?.31:y
    flare(0,g,.5+3.51*sqrt(h))
    ring(0,g,3.12*sqrt(h),{ratio:g<1?.14:.88,width:.112*(1-h)+.013})
  }else if(/rune|script|seal|hive|sigil|ritual|wand|book|clock|charm|gate|circle|glyph|lens|key|pent/.test(name)){
    seal(0,y,r,n);glow(0,y,r*.52)
  }else if(/heal|aura|empower|halo|bless|holy|buff|crown/.test(name)){
    seal(0,.28,2.51*f,n,.14);ring(0,4.52,r*.72,{ratio:.19,width:.076})
    for(let i=0;i<n;i++){
      const u=fract(p*2+i/n),x=3.92*(rand(i)-.5)+wind*u*u
      gem(x,.31+u*3.93,.67,.078,PI*.5)
    }
  }else{
    // Unfamiliar extension cues retain a stable school-specific silhouette.
    let hash=17
    for(const c of k+name)hash=(hash*31+c.charCodeAt(0))>>>0
    drawGesture(brush,motifs[hash%motifs.length],pose)
  }
}
