// Ocean plate of the 2D fallback: the authored still and its spray.
import {hueOf} from '../../core/color.js'

const {sin,cos,PI,max,min}=Math
function ocean(ctx,s,t,wx,image){
  const pic=image('sea_'+s.id),k=s.variant,f=t/s.duration
  const spray=[3,1.3,1.6,2.4,1.9,1.93,2.4,2.53][k]
  const height=[3.35,5.42,4.21,3.54,2.57,3.46,3.94,4.48][k]
  ctx.save()
  const extent=s.loop?1:min(1,Math.sqrt(max(0,f*3.1)),Math.sqrt(max(0,(1-f)*3)))
  if(pic){
    const shift=hueOf(s.colors[1])-hueOf('#189cca')
    ctx.save();ctx.translate(0,2.68);ctx.scale(1,-1)
    ctx.filter='hue-rotate('+shift+'deg)'
    ctx.globalAlpha*=extent
    ctx.drawImage(pic,-6.406,-4.49,12.812,8.98)
    ctx.restore()
  }
  ctx.globalCompositeOperation='lighter'
  const amount=s.density*(s.lod>1?68:195),a0=ctx.globalAlpha
  ctx.lineWidth=.014
  for(let i=0;i<amount;i++){
    const u=(i*.382111+t*(.52+.19*(i%4)))%1
    const a=2.397*i+t*(k<2?2.36:.38)
    const r=(.36+.63*extent)*spray*(k===0?.89+.14*cos(i):.21+.92*u)
    const x=r*cos(a)+wx*.052*u*u
    const y=k===0?2.55+sin(a)*1.45+cos(i)*.56*u:.2+height*(k===7?1-u:4*u*(1-u))*(.34+.66*(i%17)/17)
    ctx.globalAlpha=.57*a0*sin(PI*u)
    ctx.strokeStyle=i%4?s.colors[2]:s.colors[1]
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.lineTo(x+.093*sin(a),y+(k===0?-.067*cos(a):.026+.11*(u-.5)));ctx.stroke()
  }
  ctx.restore()
}
export const drawOcean=(ctx,s,t,wx,wz,kit)=>ocean(ctx,s,t,wx,kit.picture)
