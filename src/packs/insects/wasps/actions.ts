import {smooth,bell} from '../../../shared/meadow/motion.js'
import {contact,timetable} from './scores.js'
import * as paths from './routes.js'

const hold=(a,b,t)=>smooth(a,a+.12,t)*(1-smooth(b-.12,b,t))

function scan(f,t){
  const watch=hold(2.917,3.847,t)
  f.scan=watch*(.446*bell((t-3.234)*7)-.304*bell((t-3.563)*7))
  f.glance=-.125*watch+.173*bell((t-3.582)*5.31)
  f.nod=-.059*watch
  f.pressure=.167*watch
  f.heave=.072*watch
}
function ambush(f,t,p,mass){
  const hover=hold(4.786,5.944,t)
  f.hover=smooth(4.493,4.987,t)*(1-smooth(5.849,6.254,t))
  f.y+=hover*(.077*Math.sin(t*5.91+p.pattern)+.03*Math.sin(t*13.97))
  f.scan+=.274*hover*Math.sin((t-4.786)*6.41)
  // Briefly lift and sight down the face before the vertical dive.
  const sight=bell((t-5.824)*8.71)
  f.y+=.129*sight
  f.glance-=.241*hover+.096*sight
  const skim=contact.asianhornet[0].start
  f.heel=.052*hover*Math.sin(t*5.67)-.071*bell((t-5.38)*4.42)
  f.y-=.11*mass*bell((t-skim-.052)*11.3)
}

export const wipe=side=>side>0?3.11:3.433
function groom(f,t){
  f.groomNear=bell((t-wipe(1))*10.79)
  f.groomFar=bell((t-wipe(-1))*10.88)
  const effort=f.groomNear+f.groomFar
  f.brace=.084*(f.groomFar-f.groomNear)
  f.glance=-.27*effort
  f.nod=-.089*effort
  f.heave=-.148*effort
  f.pressure=.21*effort
}
// Follow the bent antenna from the scape out to the flagellum. The
// rotation order is the same as the head in the shell vertex shader.
function comb(toe,f,side){
  const reach=side>0?f.groomNear:f.groomFar
  if(reach<.0001)return
  const u=smooth(-.109,.112,f.time-wipe(side))
  const x=.987+.249*u
  const arch=smooth(.85,1.625,x)
  const tilt=arch*(.334*f.feel+.066*Math.sin(f.time*12.7+side+f.pattern))
  const y=.274+.151*u+.038*Math.sin(u*Math.PI)-.168*reach*smooth(.84,1.223,x)
  const z=side*(.142+.103*u)+arch*arch*(side*.079*Math.cos(f.time*7.68+side)+.17*f.lash)
  const a=.464+(x-.839)*Math.cos(tilt)-y*Math.sin(tilt)
  const b=(x-.839)*Math.sin(tilt)+y*Math.cos(tilt)
  const c=Math.cos(f.head),s=Math.sin(f.head)
  const yy=a*s+b*c,roll=-.66*f.bank
  toe.x+=(.375+a*c-b*s-toe.x)*reach
  toe.y+=(yy*Math.cos(roll)-z*Math.sin(roll)-toe.y)*reach
  toe.z+=(yy*Math.sin(roll)+z*Math.cos(roll)-toe.z)*reach
}

function skips(f,t){
  const [first,second]=contact.yellowjacket
  const gap=.5*(first.end+second.start)
  f.heel=.269*bell((t-first.start-.039)*9.83)-.263*bell((t-second.start-.044)*9.57)
  f.reach*=1-.537*bell((t-gap)*17.23)
  // Leave the first footprint before banking to set down the other.
  f.y+=.184*bell((t-gap)*13.56)
  f.glance-=.088*bell((t-gap+.071)*13.72)
  f.glance+=.14*bell((t-second.end-.048)*11.48)
}

function stalk(f,t){
  const {land,lift}=timetable.paperwasp
  const stretch=hold(land+.221,lift-.136,t)
  f.scan=.142*stretch*Math.sin(f.walk*2*Math.PI+.671)
  f.nod=-.070*stretch*Math.sin(f.walk*4*Math.PI)
  f.glance=-.076*stretch
  f.heave=.192*stretch+.092*bell((t-lift+.128)*11.)
  f.pressure=.079*stretch
}
function arc(f,t){
  const skim=contact.paperwasp[0].start
  f.heel=-.317*hold(skim-.318,skim+1.267,t)+.172*bell((t-skim-1.228)*5.5)
  f.glance-=.093*f.reach
  // Follow the inside foot into the curve. Countersteer the head as
  // the shoulders roll back out of the low pass.
  f.scan+=.156*f.reach-.146*bell((t-skim-1.228)*5.5)
}

const studies={
  asianhornet:{start:2.05,stop:3.11,thrust:2.714,unfold:.481,clearance:.734,gesture:scan,soar:ambush},
  yellowjacket:{start:2.265,stop:2.961,thrust:3.584,unfold:.416,clearance:.717,gesture:groom,soar:skips,comb},
  paperwasp:{start:1.934,stop:3.897,thrust:2.089,skate:-.229,unfold:.655,clearance:.812,gesture:stalk,soar:arc}
}

export function studyOf(form){
  const pair=contact[form],pass=side=>pair[side>0?0:1]
  return {...studies[form],...timetable[form],route:paths[form],skim:pair[0].start,release:pair[1].end,pass}
}
