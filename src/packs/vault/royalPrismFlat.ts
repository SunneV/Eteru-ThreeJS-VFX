const spectra=['#ff467c','#ff9040','#ffe568','#38ffcc','#34b5ff','#b561ff']

// Orthographic fallback using the same clock, refraction spectrum, rise and
// staggered releases as the 3D jewel. Local units are metres, +Y points up.
export function drawRoyalPrism(ctx,s,time,wx=0,wz=0){
  const {sin:S,cos:C,PI:pi,min,max}=Math,tau=2*pi
  const t=time*5.2/(s.duration||5.2)
  if(t<=0||t>=5.2)return
  const [ink,gem,warm]=s.colors
  const film=s.style==='cinematic',cel=s.style==='toon',detail=(s.lod??0)<2
  const sat=x=>max(0,min(1,x))
  const phase=(a,b)=>{const u=sat((t-a)/(b-a));return u*u*(3-2*u)}
  const flash=(x,d)=>Math.exp(-((t-x)**2)/(d*d))
  const base=ctx.globalAlpha*phase(.01,.4)*(1-phase(4.38,5.19))
  const rise=phase(.02,.84),tail=phase(4.21,5.13),lock=phase(.81,1.72),hit=phase(1.16,1.42)
  const h=1.16+1.24*rise+.109*S(t*2.24)+.19*hit-.66*tail
  const scale=.13+.87*rise-.76*tail+.072*flash(1.37,.19)
  const impact=flash(1.26,.15)+.37*flash(1.72,.1)+.67*flash(3.9,.18)
  const pulse=phase(3.88,4.98)
  const random=i=>{const x=S(i*13.47+(s.seed??2733)*.1)*35714.379;return x-Math.floor(x)}
  ctx.save()
  function fill(c,a=1){ctx.fillStyle=c;ctx.globalAlpha=base*sat(a);ctx.fill()}
  function stroke(c,a=1,w=.02){ctx.strokeStyle=c;ctx.globalAlpha=base*sat(a);ctx.lineWidth=w;ctx.stroke()}
  function ring(cx,cy,rx,ry,{angle=0,color,alpha,width=.02}){
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,angle,0,tau);stroke(color,alpha,width)
  }
  function path(points){
    ctx.beginPath()
    for(const p of points)ctx.lineTo(...p)
  }
  function glint(cx,cy,radius,color,alpha){
    if(radius<=.002||alpha<=0)return
    const paint=ctx.createRadialGradient(cx,cy,0,cx,cy,radius)
    paint.addColorStop(0,'#ffffff');paint.addColorStop(.14,color);paint.addColorStop(1,color+'00')
    ctx.beginPath();ctx.arc(cx,cy,radius,0,tau);fill(paint,alpha)
  }
  function gradient(x,y,a,b,tones){
    const g=ctx.createLinearGradient(x,y,a,b)
    for(let i=0;i<tones.length;i++)g.addColorStop(i/(tones.length-1),tones[i])
    return g
  }
  const gold=gradient(-1,0,1,.05,['#855028','#f7a940','#ffefae','#ae6332','#ffe492','#b55e2c'])
  ctx.globalCompositeOperation='lighter'
  glint(0,h,2.52,gem,.26+.21*impact)
  ring(0,h,2.1,2.1,{angle:0,color:gem,alpha:.37*lock,width:.018})
  if(pulse>0)ring(0,h,.71+pulse*3.67,.71+pulse*3.67,{angle:0,color:'#9cebff',alpha:pulse*(1.-pulse)*2,width:.032})
  for(const z of [.48,.54])ring(0,.15,3.1*z,.5*z,{angle:0,color:warm,alpha:.67})
  const beam=phase(.24,1.21)*(1-phase(3.52,4.07))
  const contact=(h-1.42)*phase(.38,1.26)
  if(beam>.001){
    const column=gradient(-.31,0,.31,0,[gem+'00',gem,'#f1ffff',gem,gem+'00'])
    path([[-.31,.1],[.31,.1],[.18,contact],[-.18,contact]])
    fill(column,.44*beam)
    path([[0,.12],[0,contact]]);stroke('#fff7d9',beam,.048)
    glint(0,.13,.61,gem,.82*beam)
  }
  for(let id=0;id<6;id++){
    const side=id<3?-1:1,row=Math.abs(id-2.5)-.5
    const g=phase(1.86+.084*(row+.5),2.52+.084*(row+.5))
    const fly=sat((t-3.23-.061*(row+.5))/.58)**2
    if(g<.01||fly>.99)continue
    const angle=(.91-.525*row)*g+.72*(1-g)+.034*S(t*3+row*2)
    const cs=C(angle),sn=S(angle)
    const xy=(f,x)=>{
      const d=.78+(2.98+.27*row)*f*g+6.6*fly
      const y=.17*row-.14-.51*S(pi*f)*g+(.19+.078*S(pi*f))*(1-f**2.25)*min(1,f*9)*x
      return [side*(d*cs-y*sn),h+.22+d*sn+y*cs]
    }
    const a=g*(1-fly)
    const curve=x=>Array.from({length:detail?33:15},(_,j)=>xy(j/(detail?32:14),x))
    const color=spectra[id],center=curve(0),upper=curve(1)
    path(center);stroke(color,a*.13,.68)
    path(upper.concat(curve(-1).reverse()))
    fill(color,a*.72);stroke(color,a,.039)
    path(upper.concat(curve(.32).reverse()));fill('#feffff',a*.47)
    path(center);stroke('#e7ffff',a,.026)
    path(curve(-1.28));stroke(color,a*.51,.015)
    if(detail){
      path(Array.from({length:34},(_,j)=>xy(.12+j*.017,.31*S(j*.86))))
      stroke('#ffefbb',a*.84,.016)
    }
    glint(...xy(.98,0) as [number,number],.21,color,.7*a)
  }
  ctx.globalCompositeOperation='source-over'
  ctx.save()
  ctx.translate(0,h);ctx.scale(scale,scale);ctx.rotate(.095*S(t*1.89))
  const spin=t*.72+rise*1.41+phase(3.4,4.91)*1.82
  const jewel=(a,r,y)=>[r*C(a),y-.09*r*S(a)]
  for(let i=0;i<10;i++){
    const a=spin+i*tau/10,b=a+tau/10
    if(S((a+b)*.5)<0)continue
    const p=jewel(a,.88,.18),q=jewel(b,.88,.18),m=jewel((a+b)*.5,.64,.82)
    const c=jewel(a,.39,1.22),d=jewel(b,.39,1.22)
    const bright=.5+.5*C(a*2.4+spin)
    const face=(points,tone)=>{
      path(points);ctx.closePath();fill(tone,.98);stroke('#bcdaff',.51,.012)
    }
    face([p,q,[0,-1.62]],gradient(p[0],p[1],0,-1.62,[ink,bright>.47?gem:'#4c6ec7',bright>.71?'#eafbff':'#8bbfff',ink]))
    face([p,q,m],bright>.55?gem:ink)
    face([p,m,c,jewel(a-.1*pi,.64,.82)],gradient(c[0],c[1],p[0],p[1],[gem,ink]))
    face([c,m,d],bright>.51?'#5ea1e9':gem)
    face([c,d,[0,1.72]],gradient(0,.97,0,1.72,[ink,gem,'#cafaff']))
  }
  ctx.translate(0,.67*(1-lock))
  const at=(a,r,y)=>[r*C(a),y-r*.13*S(a)]
  for(let i=0;i<10;i++){
    const a=spin-t*.37+i*tau/10
    if(S(a)<0)continue
    const z=at(a,i%2?1:1.13,i%2?.67:.99)
    path([at(a-.17,.97,.22),z,at(a+.17,.97,.22)]);fill(gold)
    path([at(a,.98,.18),z]);stroke('#ffe7a4',.92,.025)
    glint(...z as [number,number],.115,'#53d4ff',.96)
    if(i%2===0){path([at(a-.15,.97,.16),at(a,.55,-.65),at(a+.15,.97,.16)]);fill(gold)}
  }
  const arc=y=>Array.from({length:33},(_,i)=>at(pi*i/32,.97,y))
  path(arc(.32).concat(arc(.115).reverse()));fill(gold);stroke('#ffe098',.96,.024)
  for(let i=0;i<22;i++){
    const a=i*pi/22
    path([at(a,.97,.14),at(a+.061,.97,.28)]);stroke('#662c19',.77,.018)
  }
  ctx.restore()
  ctx.globalCompositeOperation='lighter'
  for(const side of [-1,1])ring(0,h,1.62*scale,.52*scale,{angle:side*(.83+.24*S(t)),color:warm,alpha:.68,width:.017})
  glint(0,h-1.42,.84,warm,hit*(1-tail)*.73+impact)
  glint(0,h+1.28,.6,'#74eeff',.52*rise)
  const n=Math.max(16,Math.round((film&&detail?340:124)*(s.density??1)))
  for(let i=0;i<n;i++){
    let age=(random(i)+t*.29)%1
    const angle=random(i+101)*tau+t*.74
    let r=.47+2.42*random(i+5),y=4.67*age
    if(i%3===0){
      age=sat((t-(i%2===0?1.26:3.9))/1.31)
      r=.58+3.16*age;y=h+r*S(angle)+1.36*age-3.91*age*age
    }
    const x=r*C(angle)+.131*(wx+.2*wz)*age*age
    const b=(.009+.019*random(i+8))*S(age*pi)
    if(b<.001||y<0)continue
    ctx.beginPath();ctx.ellipse(x,y,b,b*(cel?1:1.76),angle,0,tau);fill(i%2?warm:'#a9ecff',.72)
  }
  ctx.restore()
}
