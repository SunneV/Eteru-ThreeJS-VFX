// Project depth into overlapping surfaces, longitudinal gleams and receding
// arcs. All motion is deterministic, including when seeking in reverse.
const {PI,sin,cos,sqrt,max,min,abs,floor}=Math,tau=PI*2
const sides=[-1,1]
const hexagon=Array.from({length:7},(_,i)=>[cos(i*tau/6),sin(i*tau/6)])
export function drawGesture(brush,name,pose){
  const {step,progress:h,scale:f,origin:y,radius:r,petals:n,direction:d,spin:a}=pose
  const {ctx,s,t,p,ink,mid,tip,wind,chaos,detail,cel,film,k,v,rand,cap,fract,fill,stroke,shine,path,glow,gem,flare,ring,seal}=brush
  const alive=detail&&!cel,seed=step*83
  const dark=k==='umbra'||k==='curse'||s.element==='Shadow'
  const fluid=k==='tempest'||s.element==='Water'
  const radius=max(.003,r)
  function ball(x,Y,R,opacity=1,night=dark){
    if(R<.002)return
    const g=ctx.createRadialGradient(x-.26*R,Y+.27*R,.03*R,x,Y,R)
    g.addColorStop(0,night?mid:tip);g.addColorStop(.24,night?ink:mid)
    g.addColorStop(.69,ink);g.addColorStop(.89,mid);g.addColorStop(1,tip)
    ctx.beginPath();ctx.arc(x,Y,R,0,tau);fill(g,opacity)
    if(alive){
      ctx.beginPath();ctx.ellipse(x-.35*R,Y+.44*R,.28*R,.057*R,.52,0,tau);fill(tip,.64*opacity)
      ctx.beginPath();ctx.arc(x,Y,.81*R,.98,2.61);stroke(tip,.019,.78*opacity)
    }
  }
  function debris(centerX,centerY,radius,age,amount,flatten=1){
    const count=floor((detail?amount:amount*.46)*min(1.48,s.density??1))
    for(let layer=0;layer<2;layer++){
      ctx.beginPath()
      for(let i=layer;i<count;i+=2){
        const b=rand(seed+i)*tau+age*d*.19,dist=radius*(.24+.77*rand(seed+i+77))
        const j=rand(i+88),q=dist*(.82+.31*j),dx=cos(b)*q,dy=sin(b)*q*flatten
        const X=centerX+dx+wind*age*age*.41,F=centerY+dy-.38*age*age
        const l=(layer?.055:.13)*(.69+.56*j)
        ctx.moveTo(X,F);ctx.lineTo(X-dx*l,F-dy*l+.091*age)
      }
      stroke(layer?tip:mid,layer?.017:.032,layer?.94:.61)
    }
  }
  function lens(x,Y,R,tilt,o=1){
    ctx.save();ctx.translate(x,Y);ctx.rotate(tilt)
    const g=ctx.createLinearGradient(-R,0,R,0)
    g.addColorStop(0,mid+'00');g.addColorStop(.41,mid);g.addColorStop(.5,tip);g.addColorStop(.59,mid);g.addColorStop(1,mid+'00')
    ctx.beginPath();ctx.moveTo(-R,0);ctx.lineTo(0,.028*R);ctx.lineTo(R,0);ctx.lineTo(0,-.028*R);fill(g,o)
    ctx.restore()
  }

  if(/^(motes|stars|fireflies|dust|embers|glint|sparks|swarm|moths|drift|ash|soul|gild|chimes)$/.test(name)){
    const count=detail?63:25,spark=name==='sparks'
    for(let i=0;i<count;i++){
      const u=fract(h+rand(i)),z=1-u,c=rand(i+27),size=.025+.061*c*c
      const x=(rand(i+77)-.5)*(spark?7*sin(u*PI*.72):6)+wind*u*u+.48*sin(6*u+a+i)
      const Y=.17+(spark?u*(1-u)*11.:u*4.61)+.31*cos(i+a*2)
      if(i%8===0){glow(x,Y,.42,.55);lens(x,Y,.41,.13,.73)}
      ctx.beginPath();ctx.ellipse(x,Y,size*.42,size*(spark?2.16:.76),.43*cos(i+a),0,tau);fill(i%3?tip:mid,cap(4*z)*cap(6*u))
    }
    return true
  }
  if(/^(flame|pyre|inferno|firewall|blaze|cinder|scorch|furnace|plume|smoke|mist|fog|cloud|lava)/.test(name)){
    const smoke=/smoke|mist|fog|cloud/.test(name)
    const width=name==='firewall'?3.09:name==='inferno'?1.61:1.04
    const count=(detail?15:8)+(name==='firewall'?7:0)
    for(let i=0;i<count;i++){
      const z=rand(i+16),u=fract(h*1.41+rand(i)),H=f*(2.88+1.79*z),base=(rand(i+9)*2-1)*width
      const X=base*(1-u*.31)+.39*chaos*sin(a+8*u+i)+wind*u*u
      const Y=.21+u*H
      if(smoke||i%3===0){
        const R=(.46+.76*u)*(.81+.37*z),g=ctx.createRadialGradient(X-.19*R,Y+.18*R,0,X,Y,R)
        g.addColorStop(0,smoke?tip:mid);g.addColorStop(.38,smoke?mid:ink);g.addColorStop(1,ink+'00')
        ctx.beginPath();ctx.arc(X,Y,R,0,tau);fill(g,sin(u*PI)*.44)
      }
      if(smoke)continue
      const curve=q=>[base*(1.-q*.48)+wind*q*q+.26*q*chaos*sin(a*3+9*q+i)+.12*sin(16*q-t*4+i),.13+H*q*(.72+.24*sin(t*4+i))]
      path(curve,.23+.36*rand(i+3),.82,21,i%4?mid:ink)
      if(i%2===0)path(q=>curve(q*.57),.048,.82,13,tip)
    }
    if(!smoke){glow(0,.58,1.67*f,.87);debris(0,1.56,2*f,h,33)}
    return true
  }
  if(/^(bird|wing|angel|feather|flock|fin|mane)/.test(name)){
    const spread=name==='flock'||name==='feathers'
    for(const q of sides){
      const total=detail?13:8
      for(let i=total-1;i>=0;i--){
        const z=i/total,b=.8-1.42*z+.21*sin(a+z),L=(3.91-1.54*z)*f,y0=y-.62*z
        const dx=cos(b),dy=sin(b)
        const curve=u=>[q*(.12+L*u*dx+.21*sin(u*PI)),y0+L*u*dy+.57*sin(PI*u)+.13*u*sin(8*u+t*4+i)]
        const [X,Y]=curve(1)
        if(spread&&i%3===1){gem(X+q*.5*h,Y-h*.6,.44,.085,q*b+a);continue}
        path(curve,.23-.088*z,.95,17,i%3?mid:ink)
        if(detail&&i%3===1){
          const [P,Q]=curve(.58)
          ctx.beginPath();ctx.moveTo(P,Q);ctx.quadraticCurveTo(X,Y-.41,X+.21*q,Y+.31)
          stroke(tip,.017,.84)
        }
      }
    }
    glow(0,y,1.15*f,.81);lens(0,y,1.67,0)
    return true
  }
  if(/^(bolt|zap|electric|lightning|thunder|zig|storm|sparkline|discharge|fork)/.test(name)){
    const b=floor(t*12),q=fract(t*12)
    const noise=i=>rand(i+31*b)*(1-q)+rand(i+31*(b+1))*q-.5
    for(let j=-1;j<=1;j++){
      const pos=i=>{
        const u=i/24
        return [j*2.08*(1-u)+.57*sin(a+6*u)*(1-u)+.83*noise(i+55*j)*chaos,.19+5.25*(1-u*f)]
      }
      path(u=>pos(Math.round(u*24)),j?.062:.153,.94,24)
      if(detail)for(let l=0;l<4;l++){
        const [x,Y]=pos(4+l*4),sign=l%2?1:-1
        const dx=.74+.63*rand(l),dy=.48+.92*rand(l+4)
        path(u=>[x+sign*u*dx+.34*noise(floor(u*7)+l*4)*u,Y-u*dy],.025,.73,7)
      }
    }
    glow(0,.27,1.06*f);lens(0,.27,2.16*f,.04)
    return true
  }
  if(/^(burst|impact|nova|blast|detonate|eruption|pulse|repel|shock|quake|crack|crater|tremor|fault|fissure|shatter|crash|break|rupture|crush|roar|smite|flare|press)/.test(name)){
    const low=/quake|crack|crater|tremor|fault|fissure|shock|impact|eruption/.test(name)
    const size=.21+3.48*sqrt(h),Y=low?.32:y
    if(low){
      const count=detail?14:7
      for(let i=0;i<count;i++){
        const b=tau*i/count+a*.15
        path(u=>{const angle=b+chaos*.22*(rand(floor(7*u)+i*17)-.5);return [size*u*cos(angle),Y+size*.22*u*sin(angle)]},.052,.83,8)
      }
      ring(0,Y,size,{ratio:.21,width:.097*(1-h)+.014})
    }
    const N=detail?17:9
    for(let i=0;i<N;i++){
      const b=i*tau/N,l=size*(.46+.6*rand(i)),height=low?abs(sin(b)):sin(b)
      const x=cos(b)*l,dy=height*l-.5*h*h
      const track=u=>[u*x+.17*sin(PI*u)*sin(b)+wind*h*h*u,Y+dy*u+(low?.42:.07)*sin(PI*u)]
      path(track,.023+.144*rand(i+26)**2,.66,11,i%4?mid:ink)
      if(detail&&i%3===0){const [P,Q]=track(.86);gem(P,Q,.16,.045,b+a)}
    }
    debris(0,Y,size*1.15,h,74,low?.53:1)
    glow(0,Y,.53+size*.81,.82)
    lens(0,Y,2.98*sqrt(f),.031,.91)
    return true
  }
  if(/^(sun|moon|eclipse|pit|void|pitch|null|mask|shade|sink|eye|iris|well|abyss|orb|lens|sphere|pearl|core|implosion|star$|hole|mirror|portal|rift|gate|tunnel|hour|clock)/.test(name)){
    const shadow=/eclipse|pit|void|pitch|null|mask|shade|sink|hole|rift|well|abyss/.test(name)
    const eye=/eye|iris|mask/.test(name),gate=/portal|gate|rift|tunnel/.test(name),clock=/hour|clock/.test(name)
    const R=radius*(gate?.89:clock?.96:.63)*(name==='implosion'?1-h:1)
    glow(0,y,R*1.96,.68)
    ball(0,y,R,clock?.48:.98,shadow||gate)
    if(clock){
      seal(0,y,R,12)
      for(let i=0;i<2;i++)gem(0,y,R*(.61+.28*i),.069,a*(i?3:.83),mid)
    }else if(eye){
      for(const q of sides)path(u=>[(u-.5)*6.41,y+q*1.57*f*sin(u*PI)**.81],.184,.97)
      ctx.beginPath();ctx.ellipse(0,y,R*.21,R*.82,.03,0,tau);fill(ink)
      glow(-R*.26,y+.39*R,.42,.9)
    }else if(gate||shadow){
      if(shadow) {ctx.beginPath();ctx.arc(0,y,R*.79,0,tau);fill('#090716',.97)}
      const N=detail?8:4
      for(let i=0;i<N;i++){
        const b=tau*i/N+a*.62
        path(u=>{const x=R*(.81+u*.88),q=b+u*2.7;return [x*cos(q),y+x*sin(q)*(gate?1:.45)+x*cos(q)*.29]},.074+rand(i)*.068,.78,27)
      }
      if(gate){seal(0,y,R*1.15,n);debris(0,y,R,h,48)}
    }else{
      const N=detail?12:6
      for(let i=0;i<N;i++) {
        const b=i*tau/N+a
        path(u=>{const R0=R*(.93+sin(u*PI)*(.1+.54*rand(i)));return [R0*cos(b+.9*u),y+R0*sin(b+.9*u)]},.055,.79,11)
      }
      lens(0,y,R*2.39,.13)
    }
    return true
  }
  return drawPatterns(brush,name,pose,{ball,debris,lens})
}

// Geometric glyphs and curved strokes share the same projection primitives.
function drawPatterns(brush,name,pose,{ball,debris,lens}){
  const {ctx,t,ink,mid,tip,wind,detail,k,rand,fill,stroke,shine,path,glow,gem,ring,seal}=brush
  const {progress:h,scale:f,origin:y,radius:r,petals:n,direction:d,spin:a}=pose
  const radius=max(.003,r)
  if(/^(triangle|pyramid|lattice|grid|hive|script|seal|sigil|rune|book|pages|wand|charm)/.test(name)){
    const arcane=/book|wand|pages/.test(name)
    if(name==='script'||k==='ritual'){seal(0,.21,r*1.31,n,.17);seal(0,4.45,r*.87,n,.13)}
    if(/hive|grid|lattice/.test(name)){
      ctx.beginPath()
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const x=i*r*.71,Y=y+j*r*.82+(i%2?.39*r:0)
        for(let l=0;l<hexagon.length;l++){
          const U=x+.47*r*hexagon[l][0],V=Y+.47*r*hexagon[l][1]
          if(l)ctx.lineTo(U,V);else ctx.moveTo(U,V)
        }
      }
      shine(.036,.58)
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const x=i*r*.71,Y=y+j*r*.82+(i%2?.39*r:0)
        const b=a+rand(i*3+j)*tau
        glow(x,Y,.53*r,.32)
        ctx.beginPath();ctx.arc(x,Y,.27*r,b,b+4.38)
        ctx.moveTo(x-.16*r,Y+.14*r);ctx.lineTo(x+.13*r,Y-.14*r)
        ctx.lineTo(x-.11*r,Y-.14*r);ctx.lineTo(x+.12*r,Y+.19*r)
        stroke(tip,.018,.75)
      }
      for(let i=0;i<6;i++)gem(r*.64*cos(i+a),y+r*.64*sin(i+a),.31,.064,a+i)
    }else seal(0,y,r,/triangle|pyramid/.test(name)?3:n)
    if(arcane){
      for(const q of sides)for(let i=0;i<4;i++){
        const x=1.27*q*f,Y=y+.62+.12*i+.1*sin(t*3+i)
        ctx.beginPath();ctx.moveTo(0,y);ctx.quadraticCurveTo(x*.48,Y,x,Y-.14)
        ctx.lineTo(x,y-.51+i*.13);ctx.quadraticCurveTo(x*.47,y-.46,0,y-.94)
        ctx.closePath();fill(i===3?mid:ink,.81);stroke(tip,.024,.91)
      }
    }
    glow(0,y,.81*f,.71)
    return true
  }
  if(/^(tree|roots|vine|creep|fern|grove|branch|leaf|leaves|frond|reed|trunk|thorn|seed|garden)/.test(name)){
    const plant=name!=='roots'
    for(let j=-2;j<=2;j++){
      const curve=u=>[j*.22+(j*.93+wind*.44)*u*u+.27*sin(a+u*7+j)*u,.27+f*(plant?(4.61-abs(j)*.67)*u:.13*sin(13*u)+u*.62)]
      path(curve,.16-.02*abs(j),.86,23,j%2?mid:ink)
      for(let i=1;i<6;i++){
        const [X,Y]=curve(i/6),sign=i%2?1:-1,b=sign>0?.64:PI-.64
        gem(X,Y,(.36+.44*rand(i+8*j))*f,.11,b+.17*sin(i+t),mid)
      }
    }
    glow(0,.39,r*.54,.76)
    return true
  }
  if(/^(web|cage|armor|shield|dome|ward|basket|snare|cocoon|guard|prison|hood|ark)/.test(name)){
    const R=r*1.23,Y=y+.11
    ball(0,Y,R,.21)
    for(let i=-2;i<=2;i++){
      path(u=>[R*sin(PI*u)*sin(i*.67+a*.54),Y+R*cos(PI*u)],.043,.77,24)
      const z=i*.35
      ring(0,Y+R*z,R*sqrt(1-z*z),{ratio:.14,width:.022,opacity:.63})
    }
    seal(0,.21,R*.73,n,.19)
    return true
  }
  if(/^(orbit|orrery|arms|knot|lace|galaxy|vortex|braid|spiral|halo|spirits|eon|rings|coil|shell|loop|well|aether|dream|lunar|echo)/.test(name)){
    const planar=/arms|galaxy|spiral|shell|vortex|coil/.test(name)
    const N=planar?6:k==='psyche'?4:3,R=radius*1.24
    const Y=name==='coil'?.37:y
    for(let i=0;i<N;i++){
      const tilt=(i-(N-1)*.5)*.81+.28*sin(.5*a)
      const turnX=cos(tilt),turnY=sin(tilt)
      const curve=u=>{
        const angle=i*tau/N+a+u*(planar?4.51:5.34)
        const L=R*(planar?.1+.96*u:1+.067*sin(3*angle+i))
        const x=L*cos(angle),b=L*sin(angle)*(planar?(Y<1?.18:.55):.31)
        return planar?[x+wind*u*.21,Y+b+.36*(1-u)]:[x*turnX-b*turnY,Y+x*turnY+b*turnX]
      }
      path(curve,i%2?.064:.103,.91,detail?39:19,i%2?mid:ink)
      const [x,U]=curve(.94)
      glow(x,U,.39,.66);gem(x,U,.19,.046,tilt)
      if(detail&&i%2===0)path(u=>{const [x,v]=curve(.76*u+.1);return [x+.11*sin(8*u+i),v+.14*cos(u*9+i)]},.015,.77,23,tip)
    }
    debris(0,Y,R,h,43,planar?.37:1)
    if(!planar)glow(0,Y,.57*R,.58)
    return true
  }
  if(/^(bow|harp|string|arch|bridge|gatehouse|altar|shrine|stair|step|trident|rib|horn|jaw|jaw|twin|tooth)/.test(name)){
    const ribs=/horn|trident|tooth|rib|jaw/.test(name)
    const R=2.64*f
    for(const sign of sides){
      const arc=u=>[sign*R*(ribs?.17+.81*sin(PI*u*.81):cos(u*PI*.52)),.21+4.68*sqrt(f)*(ribs?u:sin(u*PI*.52))]
      path(arc,.19,.89,32)
      path(u=>{const [x,Y]=arc(u);return [.86*x+.1*wind*u,Y*.94]},.037,.69,27)
      for(let i=0;i<7;i++){
        const [x,Y]=arc((i+.51)/7)
        if(ribs)gem(x,Y,.52*f,.13,sign>0?.81:2.33)
        else {
          ctx.beginPath();ctx.moveTo(x,Y);ctx.lineTo(x+.095*sin(a+i),.19)
          stroke(tip,.014,.61)
          glow(x,Y,.21,.76)
        }
      }
    }
    ring(0,.19,R,{ratio:.14,width:.036,opacity:.71})
    return true
  }
  if(/^(chain|lock|rope|snare|hook|lasso|whip|tether|pendulum|grapple|knot|cuff)/.test(name)){
    const L=detail?22:14
    for(let i=0;i<L;i++){
      const u=i/L,x=d*(u-.5)*7.3*f,Y=y+1.23*sin(u*5.87+a)-.71*sin(PI*u)
      const slope=Math.atan2(7.23*cos(u*5.87+a)-2.23*cos(PI*u),d*7.3*f)
      const R=4.8*f/L
      ctx.beginPath();ctx.ellipse(x,Y,R,R*(i%2?.54:.24),slope,0,tau)
      stroke(ink,.104,.83);stroke(mid,.067,.91);stroke(tip,.018,.98)
      if(i%6===0)lens(x,Y,.44,-.1,.71)
    }
    return true
  }
  if(/^(crown|fan|roar|rays|spokes|gear|wheel|scale|gild|pump|flute|drill|spiral|saw|bell|gear|gearbox|spine)/.test(name)){
    const upper=/crown|fan|scale/.test(name),N=upper?13:18
    const R=f*(upper?2.45:1.55)
    for(let i=0;i<N;i++){
      const b=upper?.16+(PI-.32)*i/(N-1):a*.61+i*tau/N,L=R*(.39+.32*rand(i))
      const x=R*cos(b)*.77,Y=y+R*sin(b)*.77-(upper?.93:0)
      gem(x,Y,L,.094+.11*rand(i+8),b+.21*sin(a+8*i),i%2?mid:ink)
      if(i%4===0)lens(x,Y,.49,.22,.71)
    }
    if(!upper)seal(0,y,R*.71,7)
    else path(u=>[R*(u-.5)*1.57,y-.83+1.51*f*sin(PI*u)],.16,.78)
    glow(0,y,.76*R,.64);return true
  }
  return false
}
