import {Vector3} from 'three'
import {trackedContact} from './approach.js'
import {canReinforce,clamp,facing,reinforceCost} from './tactics.js'
import {chargeOf,percentOf,shieldColors} from './shieldStyle.js'

const {cos,sin,abs}=Math

export function shieldIcon(ctx,x,y,r,tint){
  ctx.beginPath()
  ctx.moveTo(x,y-r)
  ctx.lineTo(x+r*.86,y-r*.62)
  ctx.lineTo(x+r*.72,y+r*.37)
  ctx.lineTo(x,y+r)
  ctx.lineTo(x-r*.72,y+r*.37)
  ctx.lineTo(x-r*.86,y-r*.62)
  ctx.closePath()
  ctx.strokeStyle=tint
  ctx.lineWidth=1.6
  ctx.stroke()
}

export function totalShield(ctx,unit,x,y){
  let sum=0
  for(let i=0;i<6;i++)sum+=chargeOf(unit,i)
  const {hue,pearl}=shieldColors(unit)
  shieldIcon(ctx,x-18,y,5.6,unit.shields?hue:'#8596a7')
  ctx.fillStyle=unit.shields?pearl:'#acbbc9'
  ctx.textAlign='center'
  ctx.fillText(percentOf(sum/6)+'%',x+7,y+4)
}

// Only a handful of points can form the top silhouette in the stern cone.
// Cache them per geometry so the bow readout follows bank and pitch without
// a screen-space scan of every triangle on each frame.
export function crest(geometry){
  const vertices=geometry.attributes.position.array
  const indices=new Set()
  for(const slope of [0,.28,.65,1.4,6]){
    let best=-Infinity,index=0
    for(let i=0;i<vertices.length;i+=3){
      const score=vertices[i+1]+vertices[i]*slope
      if(score>best){best=score;index=i}
    }
    indices.add(index)
  }
  return Array.from(indices,i=>new Vector3().fromArray(vertices,i))
}

// Use the actual projected arcs for aiming. Labels live just beyond
// their edges, with an inset at the stern to clear the throttle.
export function sectorLabels(ctx,lens,segments){
  const marks=segments.map(()=>({x:0,y:0,w:0})),center={},top={}
  const point=new Vector3()
  let shape,rim
  function bowHeight(armor){
    if(shape!==armor.geometry){
      shape=armor.geometry
      rim=crest(shape)
    }
    let y=center.y
    for(const vertex of rim){
      point.copy(vertex).applyMatrix4(armor.matrixWorld)
      lens.project(point.x,point.y,point.z,top)
      if(top.visible)y=Math.min(y,top.y)
    }
    return y
  }
  function draw(battle,width,height,hover,armor){
    const ship=battle.units[0],{hue,pearl}=shieldColors(ship)
    const target=trackedContact(battle)
    const threat=target?facing(ship,target):-1
    const chart=lens.overview
    const compact=width<1150||height<680||chart
    const size=compact?12:clamp(Math.round(height/72),13,16)
    lens.project(ship.x,ship.y,ship.z,center)
    const diameter=Math.abs(segments[1][9].x-segments[5][9].x)
    // At default zoom a titan projects to 56–76 px on compact phones.
    // The touch layout can spread the badges into free rows around it.
    const close=!chart&&diameter>=(lens.safe.layout?52:150)
    ctx.save()
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='600 '+size+'px "Segoe UI",sans-serif'
    for(let i=0;i<6;i++){
      const segment=segments[i],anchor=segment[(segment.length-1)/2]
      const mark=marks[i],focus=hover===i,active=threat===i
      mark.w=0
      if(!anchor.visible||(!ship.shields&&!focus))continue
      const ratio=chargeOf(ship,i)
      if(!close&&!focus&&!active&&(ratio===1||!chart||diameter<70)&&!(lens.safe.layout&&ratio>1))continue
      const ready=focus&&canReinforce(ship,i)
      const text=percentOf(ratio)+'%'+(ready?'  + ϟ'+reinforceCost:'')
      const w=(compact?20:25)+(ready?25:0),h=compact?9:11
      const offset=anchor.x-center.x
      let x=anchor.x,y=anchor.y
      if(chart||!close){
        const q=Math.atan2(y-center.y,offset)
        x+=cos(q)*(w+11)
        y+=sin(q)*(h+12)
      }else if(i===0){
        x=center.x
        y=Math.min(y-10,bowHeight(armor))-h-9
      }else if(i===3){
        y-=h+11
      }else{
        x+=Math.sign(offset)*(w+11)
        y+=(i===1||i===5?-1:1)*h*.77
      }
      x=Math.round(clamp(x,lens.safe.side+w+5,width-w-5))
      y=Math.round(clamp(y,lens.safe.top+h+6,height-h-5))
      if(lens.safe.layout){
        if(!lens.safe.layout.place(mark,x,y,w,h))continue
        x=mark.x;y=mark.y
      }else{
        mark.x=x;mark.y=y
      }
      mark.w=w
      const light=active||focus||ship.flash[i]>.35
      ctx.fillStyle=focus?'#081828f5':light?'#030e1eea':'#030b16c7'
      ctx.beginPath()
      ctx.roundRect(x-w,y-h,w*2,h*2,4)
      ctx.fill()
      if(light){
        ctx.lineWidth=focus?1.5:1
        ctx.strokeStyle=focus?hue:hue+'a6'
        ctx.stroke()
      }
      if(i===0&&close){
        ctx.fillStyle=hue
        ctx.beginPath()
        ctx.moveTo(x-4,y+h+2)
        ctx.lineTo(x+4,y+h+2)
        ctx.lineTo(x,y+h+6)
        ctx.fill()
      }
      ctx.fillStyle=ratio>0?pearl:'#b5c3d1'
      ctx.fillText(text,x,y+.5)
    }
    ctx.restore()
  }
  function pick(x,y){
    return marks.findIndex(mark=>mark.w&&abs(mark.x-x)<mark.w+2&&abs(mark.y-y)<=12)
  }
  return {draw,pick}
}
