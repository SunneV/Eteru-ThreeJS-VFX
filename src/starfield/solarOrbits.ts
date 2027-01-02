// Catalogue order. Caption widths include the status icon, measured in em.
const scales=[.93,1.04,.81,.93,.86,1.06,.85,1.09]
const captions=[3.78,4.03,6.42,4.39,3.98,4.65,5.01,4.59]
const slots=[0,2,4,6,1,3,5,7]
const period=360

// Fit a slanted ellipse inside the exact horizontal and vertical extents.
// Diagonalising its squared radii gives Canvas axes even in portrait mode.
// The phase origin is the rightmost point, independent of the screen aspect.
function ellipse(x,y,slant){
  const delta=x*x-y*y,cross=2*slant*x*y
  const tilt=.5*Math.atan2(cross,delta)
  const rx=Math.sqrt((x*x+y*y+Math.hypot(delta,cross))*.5)
  const ry=x*y*Math.sqrt(1-slant*slant)/rx
  const cos=Math.cos(tilt),sin=Math.sin(tilt)
  const start=Math.atan2(-ry*sin,rx*cos)
  return {rx,ry,tilt,cos,sin,start}
}

// Map time is in seconds. All positions, label boxes and hit areas use CSS pixels.
export function solarOrbits(width,height,time=0){
  // Below the smallest panel, shrink the entire model before the next resize.
  const unit=Math.max(.001,Math.min(1,width/248,height/150))
  const w=Math.max(248,width/unit),h=Math.max(150,height/unit)
  const room=Math.min(w/320,h/220),compact=room<1
  const touch=compact?36:44,font=compact?10:Math.min(16,10*room**.55)
  const line=compact?12:Math.ceil(font*1.27),gap=compact?1.5:font*.21
  const radius=Math.min(58,w*(compact ? .049 : .047),h*(compact ? .056 : .057))
  const largest=radius*scales[7]
  const top=2+Math.max(touch/2,1.15*largest)
  const bottom=2+Math.max(touch/2,1.19*largest+gap+line)
  const x=w/2-2-Math.max(touch/2,1.72*largest),y=(h-top-bottom)/2
  const orbit=ellipse(x,y,compact?-.075:-.165)
  const sun={x:w*.5*unit,y:(y+top)*unit,r:radius*(compact?1.32:1.4)*unit}

  // Interleave inner and outer tracks. Keep a shared cycle to avoid conjunctions,
  // speeding up at tight turns so neighbouring targets remain distinct.
  const squeeze=Math.max(0,(174-h)/24)
  const inner=compact ? .80+.06*squeeze : .61+.22/(room*room)
  const drift=compact ? .18+.06*squeeze : .084/room+.34*(x-y)/(x+y)
  const clock=4.86+(time%period)*(2*Math.PI/period)
  const bodies=scales.map((scale,i)=>{
    // Leave room for the wide Aster Vale name between Cinder and Eidolon.
    const phase=clock+slots[i]*Math.PI/4+(i===2&&!compact ? .061 : 0)
    const angle=orbit.start+phase+drift*Math.sin(2*phase)
    const track=(inner+(1-inner)*i/7)*unit
    const rx=orbit.rx*track,ry=orbit.ry*track,r=radius*scale*unit
    const a=rx*Math.cos(angle),b=ry*Math.sin(angle)
    const x=sun.x+a*orbit.cos-b*orbit.sin,y=sun.y+a*orbit.sin+b*orbit.cos
    const labelWidth=unit*(compact?26:Math.ceil(font*captions[i]))
    const margin=labelWidth*.5+2*unit
    const labelX=Math.max(margin,Math.min(w*unit-margin,x))
    const labelY=y+1.19*r+(gap+line*.5)*unit
    return {x,y,r,rx,ry,angle,tilt:orbit.tilt,labelX,labelY,labelWidth,labelHeight:line*unit}
  })
  const result={sun,bodies,font:font*unit,compact,touch:touch*unit}
  return result as typeof result & {selected?:boolean,portrait?:boolean}
}
