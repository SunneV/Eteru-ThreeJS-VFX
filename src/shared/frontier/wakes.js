const {PI,cos,sin,abs,min,max,hypot,round}=Math,tau=2*PI

// Sample the original splines, then launch torn filaments, metal filings
// and wake vortices at the arrival time of each sample.
function trails({path,puff,solid},{water,element,strokes,fine,quality,random,stage}){
  const stone=element==='Earth',fire=element==='Fire'
  const {plus}=stage
  const limit=min(strokes.length,fine?36:20)
  for(let i=0;i<limit;i++){
    const {t,dt,w,fn,kind}=strokes[i]
    const start=fn(0),end=fn(1),span=hypot(...end.map((x,j)=>x-start[j]))
    const count=max(4,round(quality*(water?57:fire?26:kind===1?10:17)))
    const curl=random()*tau
    for(let j=0;j<count;j++){
      const u=(j+random())/count,p=fn(u),q=fn(min(1,u+.02))
      const v=q.map((x,k)=>x-p[k]),speed=1/max(.005,hypot(...v))
      const force=random()*2.2+.65
      const direction=v.map((x,k)=>x*speed*force+(random()-.5)*(water?4.6:2.1)+(k===1?(water?2.54:fire?2.1:1.13):0))
      puff(t+u*dt,p,direction,(.013+.023*random())*(water?1.57:1),water?5:0,15+random()*18)
      if(j%5===0) puff(t+u*dt,p,direction.map(x=>x*.18),.18+.31*random(),1,18+random()*17)
      if(stone&&j%6===0)solid(t+u*dt,p,direction,.046+.077*random(),0,26)
    }
    if(span<.7||kind===1)continue
    const width=water?.65:fire?.48:.12+w*.91
    path(t+1,dt*1.07,width,u=>plus(fn(u),0,.09*sin(u*8+curl),-.047),{kind:water?5:6,persist:28,div:30})
    for(let j=0;j<(water?5:fine?2:1);j++){
      const a=curl+j*2.39
      path(t+random()*4,dt+random()*2,.019+random()*.048,u=>{
        const b=u*8+a,d=width*(.32+.24*sin(u*PI))*sin(u*PI)
        return plus(fn(u),cos(b)*d,sin(b)*d,cos(b)*d)
      },{kind:water?5:7,persist:28,div:28})
    }
  }
}

function impacts({path,puff},dust,{hits,fine,random,stage}){
  const {ring,plus}=stage
  for(const [t,o,m] of hits){
    if(o[1]<.3){
      puff(t,o,[0,0,0],m*2.23,6,47)
      for(let j=0;j<(fine?10:5);j++){
        const a=j*2.39996
        dust(t+2,ring(o,a,m*.58),[1.9*cos(a),.25,1.9*sin(a)],m*.69,3)
      }
    }
    for(let j=0;j<(fine?16:8);j++){
      const a=j*2.4,d=m*(.72+random()*1.34)
      const x=d*cos(a),y=o[1]<.3?abs(d*sin(a)):d*sin(a)
      path(t+random()*3,9+random()*8,.02+.07*random(),u=>plus(o,u*x,u*y+.38*sin(PI*u),.62*u*sin(a*7)),{kind:7,persist:16,div:12})
    }
  }
}

// The incoming wall breaks against the wedge into paired curling sheets.
function wedge({path,puff},dust,{quality,random,stage}){
  const {both}=stage
  both(s=>{
    for(let j=0;j<7;j++){
      const a=j*.34+s*.32
      path(23+j*1.64,34,.64-j*.052,u=>[
        s*(.12+3.41*u+.6*sin(PI*u)),2.29*(1-u)+.28+sin(PI*u)*(1.14+.95*sin(a+4*u)+.18*s),
        1.33*u+.31*j+.53*sin(u*tau+a)
      ],{kind:5,persist:39,div:59})
      for(let k=0;k<round(31*quality);k++){
        const u=random(),v=s*(1.2+random()*2.93)
        puff(25+j+u*22,[s*(.22+u*2.43),2.13-u*1.62,1.12+u],[v,1.86+random()*4.25,random()*2],.013+.063*random(),5,42)
      }
    }
    dust(39,[s*1.67,.24,1.21],[s*1.6,1.13,.34],1.29,28)
    puff(49,[s*2,.13,1.34],[0,0,0],2.42,3,44)
  })
}

export function frontierWakes(batches,dust,context){
  trails(batches,context)
  impacts(batches,dust,context)
  if(context.variant===77)wedge(batches,dust,context)
}
