import {bankStatus} from './batteryStatus.js'

// Yard coordinates are normalized to the radius handed to the schematic.
// A leader labels each bearing without moving the actual mounting point.
const {sin,cos,abs,min}=Math
const bow=-Math.PI*.5,turn=Math.PI*2
const gold='#ffd386',ice='#a1e9ff',faint='#93a9bf',deep='#051523'

// Reject a leader lane that runs through an adjacent turret. This is
// particularly important for the bays behind the wings of the Eclipse.
function crosses(m,line,other){
  const u=(m.side*other.x-m.elbow)/(.774-m.elbow)
  if(u<0||u>1)return false
  return abs(m.y+u*(line-m.y)-other.y)<.127
}

export function rackLayout(spec,scale,deck=false){
  const marks=[],limit=deck?3:5,spacing=deck?.326:.18
  const row=[[],[]]
  const generator={x:spec.generator.z*scale,y:-spec.generator.x*scale}
  for(const seat of spec.slots)for(const m of seat.mounts){
    const x=m.pivot.z*scale,y=-m.pivot.x*scale
    const a=bow+m.center,elbow=min(.736,abs(x)+.11)
    const gun=deck?spec.loadout.find(g=>g.slot===seat.slot):null
    if(!deck||gun)marks.push({x,y,a,elbow,arc:m.arc,half:m.half,slot:seat.slot,empty:!seat.weapon,gun})
  }
  for(const m of marks){
    const right=abs(m.x)>.01?m.x>0:row[1].length<=row[0].length
    m.side=right?1:-1
    const occupied=row[+right]
    const destination=m.y+.17*sin(m.a)
    let best=Infinity
    for(let i=-limit;i<=limit;i++){
      if(occupied.includes(i))continue
      const lane=i*spacing
      const blocked=marks.some(other=>crosses(m,lane,other))||crosses(m,lane,generator)
      const score=abs(lane-destination)+(blocked?2:0)
      if(score>=best)continue
      best=score
      m.line=lane
    }
    occupied.push(Math.round(m.line/spacing))
  }
  return {marks,generator,deck}
}

export function rackHit(layout,x,y){
  let nearest=.133,found=-1
  const visit=(p,id)=>{
    const d=Math.hypot(x-p.x,y-p.y)
    if(d<nearest){nearest=d;found=id}
  }
  visit(layout.generator,-2)
  for(const mark of layout.marks){
    if(abs(x-mark.side*.99)<.23&&abs(y-mark.line)<(layout.deck?.16:.088))return mark.slot
    visit(mark,mark.slot)
  }
  return found
}

function stroke(ctx,path,color,width){
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke(path)
}
function fill(ctx,path,color){
  ctx.fillStyle=color
  ctx.fill(path)
}

function sweep(ctx,Path,m,chosen){
  const {x,y,a,half,empty}=m
  // Restrict the arc length to the available space. Neither its opening
  // nor its origin changes when the gun is close to the nose or stern.
  const length=min(chosen?.48:.35,1.05-Math.hypot(x,y))
  const sector=new Path()
  sector.moveTo(x,y)
  sector.arc(x,y,length,a-half,a+half)
  sector.closePath()
  if(chosen||!empty)fill(ctx,sector,chosen?'#f9b74942':'#4dc8fe18')
  if(empty)ctx.setLineDash([.026,.025])
  stroke(ctx,sector,'#020a1380',chosen?.022:.015)
  stroke(ctx,sector,chosen?'#ffd285e8':empty?'#8193adb4':'#76cbeaa8',chosen?.012:.007)
  ctx.setLineDash([])
}

// Centerline mounts can sit just one badge apart. Their bearing arrows
// live on the leaders where the next turret cannot hide them.
function bearingArrow(ctx,Path,x,y,a,color){
  const arrow=new Path(),dx=cos(a),dy=sin(a)
  const tip=.056,base=-.043
  arrow.moveTo(x+dx*tip,y+dy*tip)
  arrow.lineTo(x+dx*base-dy*.041,y+dy*base+dx*.041)
  arrow.lineTo(x+dx*base+dy*.041,y+dy*base-dx*.041)
  arrow.closePath()
  stroke(ctx,arrow,deep,.021)
  fill(ctx,arrow,color)
}

const ink=(m,chosen)=>chosen?gold:m.empty?faint:ice

function label(ctx,Path,m,chosen){
  const {x,y,line,side,empty}=m
  const color=ink(m,chosen)
  const path=new Path()
  path.moveTo(x,y)
  path.lineTo(side*m.elbow,y)
  path.lineTo(side*.774,line)
  stroke(ctx,path,'#00101acc',.025)
  stroke(ctx,path,chosen?gold:empty?'#7489a1a0':'#95ddf8b5',chosen?.012:.007)
  bearingArrow(ctx,Path,side*.825,line,m.a,color)
}

function socket(ctx,Path,m,chosen,deck){
  const tag=new Path()
  tag.arc(m.x,m.y,deck?.083:.066,0,turn)
  const tint=ink(m,chosen)
  stroke(ctx,tag,'#040c16',.04)
  fill(ctx,tag,chosen?tint:deep)
  if(m.empty)ctx.setLineDash([.045,.019])
  stroke(ctx,tag,tint,chosen?.016:.012)
  ctx.setLineDash([])
}

function reactor(ctx,Path,{x,y},chosen,fault){
  const casing=new Path()
  for(let i=0;i<6;i++){
    const a=bow+i*turn/6
    const px=x+.095*cos(a),py=y+.095*sin(a)
    if(i===0)casing.moveTo(px,py)
    else casing.lineTo(px,py)
  }
  casing.closePath()
  const tint=fault?'#ff8b6a':chosen?gold:'#77e9c7'
  stroke(ctx,casing,deep,.04)
  fill(ctx,casing,chosen?tint:'#072025')
  stroke(ctx,casing,tint,.013)
  const bolt=new Path()
  bolt.moveTo(x+.034,y-.073)
  bolt.lineTo(x-.047,y+.009)
  bolt.lineTo(x-.009,y+.009)
  bolt.lineTo(x-.037,y+.073)
  bolt.lineTo(x+.048,y-.012)
  bolt.lineTo(x+.011,y-.012)
  bolt.closePath()
  fill(ctx,bolt,chosen?deep:tint)
}

function capacitor(ctx,m,chosen,unit,time,radius){
  const {loaded,repair}=bankStatus(unit,m.gun,time)
  const width=radius*.371,x=m.side*.994*radius-width*.5,y=(m.line+.068)*radius
  ctx.fillStyle='#284158'
  ctx.fillRect(x,y,width,.038*radius)
  ctx.fillStyle=repair?'#ff906e':chosen?gold:loaded>=1?'#7ce5cf':ice
  ctx.fillRect(x,y,width*loaded,.038*radius)
}

export function drawRacks(ctx,Path,layout,selected,radius,unit=null,time=0){
  ctx.scale(radius,radius)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const {marks,generator}=layout
  for(const active of [false,true])for(const m of marks){
    if((m.slot===selected)===active)sweep(ctx,Path,m,active)
  }
  for(const m of marks)label(ctx,Path,m,m.slot===selected)
  for(const m of marks)socket(ctx,Path,m,m.slot===selected,unit)
  reactor(ctx,Path,generator,selected===-2,unit?.faults.reactor)
  // Paint type in logical pixels. Subpixel font sizes would amplify
  // inherited tracking by the entire radius of the schematic.
  ctx.scale(1/radius,1/radius)
  ctx.font='600 '+radius*(unit?.148:.129)+'px "Segoe UI",sans-serif'
  for(const m of marks){
    ctx.fillStyle=unit?.faults[m.gun?.id]?'#ff9975':ink(m,m.slot===selected)
    ctx.fillText(m.arc+'°',m.side*1.047*radius,(m.line-(unit?.035:0))*radius,.306*radius)
    if(unit)capacitor(ctx,m,m.slot===selected,unit,time,radius)
  }
  ctx.font='bold '+radius*(unit?.121:.106)+'px "Segoe UI",sans-serif'
  for(const m of marks){
    ctx.fillStyle=m.slot===selected?deep:ink(m,false)
    ctx.fillText(String(m.slot+1),m.x*radius,m.y*radius,.1*radius)
  }
}
