import {limb,stone} from '../../core/formKit/index.js'

// The head of the dragon, in metres from the joint of its neck: x to its side,
// y up, z the way it looks. A short deep skull with a hard brow over small
// eyes, a bridge down the nose, lips that hold teeth of very different length,
// and horn that grows in rings. The jaw is written down shut, from its own
// joint, and hangs open by `gape` where the body is laid out.
export const HEAD=[0,.05,3.74]
const SIZE=1.27,HINGE=[0,-.14,.24]
const add3=(p,q)=>p.map((v,k)=>v+q[k]*SIZE)
export const onHead=p=>add3(HEAD,p),JAW=onHead(HINGE)
export const EYE={at:[.136,.076,.555],r:.042*SIZE}
export const onJaw=gape=>{const c=Math.cos(gape),s=Math.sin(gape);return ([x,y,z])=>add3(JAW,[x,y*c-z*s,y*s+z*c])}
export const eyeAt=s=>onHead([EYE.at[0]*s,EYE.at[1],EYE.at[2]])
const sided=s=>([x,y,z])=>[x*s,y,z]

// put(bone,a,b,ra,rb,{blend,wide,flat,cut}): a round cone of the one mass.
export function headCones(put,gape){
  const low=onJaw(gape),of=(bone,to)=>(a,b,ra,rb,more)=>put(bone,to(a),to(b),ra*SIZE,rb*SIZE,{...more,blend:more.blend*SIZE}),head=of('head',onHead),jaw=of('jaw',low)
  // Skull, bridge of the nose, muzzle and a blunt nose.
  head([0,.02,.02],[0,.075,.34],.200,.180,{blend:.09,wide:1.10})
  head([0,.112,.32],[0,.060,.86],.095,.050,{blend:.05})
  head([0,-.015,.32],[0,-.040,.90],.172,.102,{blend:.07})
  head([0,-.030,.90],[0,-.062,1.03],.092,.066,{blend:.05,wide:1.05})
  for(const s of [-1,1]){
    const at=sided(s)
    // The brow hangs over the eye, from there a ridge runs back to the horn.
    head(at([.048,.112,.84]),at([.122,.168,.60]),.022,.044,{blend:.03})
    head(at([.122,.168,.60]),at([.200,.180,.36]),.044,.050,{blend:.04})
    head(at([.200,.180,.36]),at([.150,.17,.10]),.050,.078,{blend:.07})
    // The bone under the eye, out to the hinge of the jaw.
    head(at([.095,.010,.80]),at([.176,.000,.47]),.024,.046,{blend:.04})
    head(at([.176,.000,.47]),at([.208,-.035,.18]),.046,.078,{blend:.06})
    head(at([.165,-.05,.10]),at([.172,-.150,.22]),.112,.092,{blend:.07})
    // Its lip rolls over the teeth: up at the corner, down, up again and down
    // over the fang.
    const lip=[[.170,-.098,.27,.040],[.160,-.146,.45,.046],[.138,-.120,.68,.042],[.094,-.138,.88,.046],[.046,-.120,1.020,.034],[0,-.132,1.065,.030]]
    for(let i=0;i<lip.length-1;i++)head(at(lip[i].slice(0,3)),at(lip[i+1].slice(0,3)),lip[i][3],lip[i+1][3],{blend:.03})
    // Its nose is flat on top: an edge runs from each nostril to the brow.
    head(at([.060,.050,.98]),at([.070,.092,.72]),.030,.030,{blend:.035})
    // Nostrils: two swellings, open to the front and the side.
    head(at([.052,.050,.90]),at([.062,.010,1.050]),.036,.034,{blend:.03})
    head(at([.092,.006,1.085]),at([.100,.036,.985]),.021,.012,{blend:.026,cut:true})
    // The socket under the brow.
    head(at([.188,.072,.625]),at([.200,.086,.500]),.036,.034,{blend:.02,cut:true})
    // Lids: the upper one falls towards the nose, the lower one runs up behind
    // the eye.
    head(at([.112,.094,.675]),at([.170,.124,.565]),.016,.024,{blend:.02})
    head(at([.170,.124,.565]),at([.198,.120,.470]),.024,.026,{blend:.03})
    head(at([.116,.046,.670]),at([.166,.030,.575]),.012,.017,{blend:.02})
    head(at([.166,.030,.575]),at([.184,.052,.480]),.017,.020,{blend:.03})
    // The jaw: deep at its angle, slim in its middle, strong at the chin.
    jaw(at([.160,-.075,-.05]),at([.150,-.125,.12]),.098,.088,{blend:.06})
    jaw(at([.150,-.125,.12]),at([.106,-.104,.44]),.088,.058,{blend:.05})
    jaw(at([.106,-.104,.44]),at([.060,-.086,.68]),.058,.046,{blend:.04})
    jaw(at([.060,-.086,.68]),at([.016,-.074,.775]),.046,.040,{blend:.03})
  }
  jaw([0,-.150,.06],[0,-.110,.70],.085,.048,{blend:.06,wide:1.4})
  jaw([0,-.090,.755],[0,-.150,.770],.040,.017,{blend:.04,wide:1.1})
  // The mouth is hollow above and below.
  head([0,-.180,.32],[0,-.160,.96],.090,.056,{blend:.018,wide:1.24,cut:true})
  jaw([0,-.018,.08],[0,-.014,.70],.076,.036,{blend:.018,wide:1.15,cut:true})
}

// Horn that grew a ring every year: each ends in a rim over the next.
const ringed=(thick,rings,much=.40)=>v=>{const u=v*rings%1;return (thick*(1-v)**.86+.004)*(1+much*(u**2.2-.35)*(1-.6*v))}
const real=g=>{g.computeVertexNormals();return g}
// add(bone,kind,geometry), kinds as in rig.js.
export function headHorn(add,{gape,roll,pick}){
  const low=onJaw(gape),path=(points,of,s)=>points.map(([x,y,z])=>of([x*s,y,z])),fine=pick(12,7,4)
  // Its rims have to catch the light, so its normals follow the real surface.
  const horn=(bone,points,s,thick,rings,rows)=>add(bone,0,real(limb(path(points,bone==='jaw'?low:onHead,s),{sides:fine,rows:pick(rows,Math.ceil(rows/2.6),Math.ceil(rows/7)),radius:pick(1,0,0)?ringed(thick,rings):v=>thick*(1-v)**.86+.004})))
  const thorn=(bone,points,s,thick)=>add(bone,0,limb(path(points,bone==='jaw'?low:onHead,s),{sides:pick(7,5,4),rows:pick(7,4,2),radius:v=>thick*(1-v)**.8+.002}))
  for(const s of [-1,1]){
    // Two great horns, back and then up. Under them a fan along the cheek.
    horn('head',[[.120,.12,.20],[.190,.245,-.04],[.285,.315,-.36],[.350,.350,-.70],[.360,.450,-1.02],[.320,.630,-1.26]],s,.108,19,130)
    horn('head',[[.180,.07,.14],[.300,.110,-.10],[.390,.110,-.38],[.430,.165,-.64]],s,.062,12,72)
    horn('head',[[.205,-.01,.12],[.335,.000,-.08],[.415,-.010,-.32]],s,.046,8,32)
    horn('head',[[.205,-.08,.14],[.315,-.105,-.02],[.372,-.135,-.20]],s,.038,6,26)
    horn('jaw',[[.170,-.12,-.04],[.250,-.175,-.15],[.288,-.225,-.31]],s,.034,6,24)
    thorn('head',[[.200,.200,.36],[.232,.255,.27],[.246,.315,.15]],s,.038)
    thorn('head',[[.168,.190,.47],[.188,.232,.40],[.198,.275,.31]],s,.028)
    thorn('head',[[.126,.182,.58],[.138,.214,.53],[.142,.242,.46]],s,.020)
    thorn('head',[[.215,.02,.30],[.262,.035,.22],[.300,.040,.12]],s,.026)
    thorn('jaw',[[.040,-.150,.74],[.052,-.200,.68],[.056,-.232,.58]],s,.020)
    thorn('jaw',[[.100,-.150,.46],[.120,-.196,.38],[.128,-.226,.27]],s,.022)
    thorn('jaw',[[.138,-.190,.18],[.166,-.238,.09],[.178,-.270,-.03]],s,.027)
    add('head',4,stone(roll,{detail:pick(3,2,0),cuts:0,radius:EYE.r}).translate(...eyeAt(s)))
    // Teeth: two fangs over a lower lip, the others small and none like its
    // neighbour. v runs from the corner of the mouth to its front.
    const tooth=(bone,of,[x,y,z],long,thick,back,out)=>{const dir=bone==='jaw'?1:-1;add(bone,2,limb([of([x*s,y-dir*.03,z]),of([(x+out*.7)*s,y+dir*long*.45,z+back*.12]),of([(x+out*.6)*s,y+dir*long,z-back])],{sides:pick(6,5,4),rows:pick(6,4,2),radius:v=>thick*(1-v**1.5)**.9+.0012}))}
    const upper=[[.150,-.176,.46,.044],[.147,-.172,.525,.054],[.142,-.162,.59,.044],[.135,-.152,.655,.060],[.127,-.152,.715,.052],[.119,-.160,.775,.074],[.096,-.172,.875,.165],[.076,-.166,.945,.062],[.052,-.156,.995,.074],[.020,-.150,1.035,.060]]
    const lower=[[.112,-.062,.20,.044],[.106,-.058,.27,.056],[.100,-.054,.34,.046],[.092,-.052,.41,.062],[.080,-.050,.48,.050],[.070,-.048,.55,.066],[.052,-.044,.665,.135],[.032,-.042,.735,.054],[.012,-.040,.775,.050]]
    if(pick(1,1,0)){
      for(const [x,y,z,long] of upper)tooth('head',onHead,[x,y+.012,z],long*roll.range(.9,1.12),.011+long*.12,long*.30,.020)
      for(const [x,y,z,long] of lower)tooth('jaw',low,[x,y-.004,z],long*roll.range(.9,1.12),.010+long*.12,long*.22,.012)
    }
  }
  // Bosses down the nose, the first of them a small horn.
  for(const [z,y,tall,r] of [[.915,.128,.085,.036],[.79,.140,.040,.030],[.67,.158,.036,.030],[.55,.182,.034,.030],[.42,.200,.040,.032]])
    add('head',0,limb([onHead([0,y-.035,z+.02]),onHead([0,y+tall*.5,z-tall*.1]),onHead([0,y+tall,z-tall*.8])],{sides:pick(8,5,4),rows:pick(6,4,2),radius:v=>r*(1-v)**.75+.002}))
  add('jaw',5,limb([low([0,-.105,.10]),low([0,-.072,.34]),low([0,-.058,.54]),low([0,-.034,.69])],{sides:pick(9,6,4),rows:pick(12,6,3),flat:.62,radius:v=>.066*(1-v**3)**.7*(1-.4*v)+.002}))
}
