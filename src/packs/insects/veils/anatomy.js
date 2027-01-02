import {loft} from '../../../core/formKit/solids.js'

// Relative lengths in thorax space. Model the two adult males separately:
// Anax has a swollen S2 and a waist on S3, Calopteryx a long straight shaft.
// Dorsal attachment coordinates are also used by the wing surfaces.
export const buildsOf={
  emperor:{
    hinge:[[.081,.194,.103],[-.119,.185,.111]],
    span:[2.61,2.483],radius:.181,neck:.245,base:-.286,length:2.894,
    rings:[0,.035,.109,.218,.348,.491,.638,.774,.886,.953,1],
    widths:[.104,.134,.116,.066,.071,.074,.078,.081,.077,.067,.047]
  },
  demoiselle:{
    hinge:[[.073,.148,.078],[-.101,.139,.073]],
    span:[2.425,2.376],radius:.135,neck:.224,base:-.265,length:2.794,
    rings:[0,.04,.109,.229,.365,.516,.66,.799,.898,.964,1],
    widths:[.069,.076,.059,.044,.042,.042,.042,.045,.049,.053,.038]
  },
  lacewing:{
    hinge:[[.122,.194,.097],[-.101,.181,.076]],
    span:[2.512,2.092],radius:.163,neck:.298,base:-.31,length:1.409,
    rings:[0,.085,.202,.333,.468,.609,.733,.845,.934,1],
    widths:[.112,.131,.149,.158,.162,.148,.126,.101,.066,.03]
  }
}

// The male emperor has two broad cerci above a single short epiproct.
// The latter projects about a third of their length below segment ten.
function emperorTail(m,x){
  for(const s of [-1,1]){
    const blade=loft([
      [-.131,.005,.004,.003,.003],[-.127,.006,.013,.006,.005],
      [-.114,.011,.021,.009,.006],[-.091,.014,.022,.011,.009],
      [-.065,.016,.018,.012,.01],[-.034,.015,.013,.014,.013],
      [-.011,.009,.015,.015,.016],[.012,.003,.017,.017,.017],[.029,0,.011,.012,.011]
    ]).rotateY(Math.PI*.5)
    const p=blade.attributes.position
    for(let i=0;i<p.count;i++){
      const u=(.029-p.getX(i))/.161
      p.setZ(i,p.getZ(i)+s*(.022+.018*Math.sin(2.42*u)+.003*u))
    }
    blade.computeVertexNormals()
    m.add(20,blade.translate(x,0,0))
  }
  m.add(21,loft([
    [-.038,-.039,.021,.007,.006],[-.034,-.042,.024,.009,.008],
    [-.008,-.049,.027,.014,.009],[.018,-.044,.029,.012,.013]
  ]).rotateY(Math.PI*.5).translate(x,0,0))
  for(let i=-2;i<=2;i++){
    const z=i*.0079
    m.line(21,[[x-.034,-.04,z],[x-.04,-.036,z],[x-.043,-.032,z]],
      u=>.0043*(1-.964*u),3,5)
  }
}

function demoiselleTail(m,x){
  for(const s of [-1,1]){
    const r=.015
    m.line(20,[[x+.032,.001,.031*s],[x-.025,.019,.042*s],[x-.088,.023,.052*s],
      [x-.131,.006,.029*s]],u=>r*(.94+.28*Math.sin(5.1*u)-.57*u*u))
    m.line(20,[[x+.015,-.04,.019*s],[x-.054,-.031,.031*s],[x-.086,-.013,.018*s]],
      u=>.85*r*(1-.89*u))
  }
}

export function abdomen(m,p,form){
  const {rings,widths,base,length}=buildsOf[form],reach=length*p.length
  for(let i=0;i<rings.length-1;i++){
    const a=widths[i]*p.girth,b=widths[i+1]*p.girth
    const section=(t,r)=>{
      const x=base-reach*(rings[i]+t*(rings[i+1]-rings[i]))
      return [x,-.021,r,1.083*r,.909*r]
    }
    const swell=form==='emperor'&&i===1?1.086:1.01
    m.hull(10+i,[section(1.025,.941*b),section(.976,1.017*b),section(.87,b),
      section(.52,(a*.47+b*.53)*swell),section(.16,.856*a+.157*b),
      section(.053,1.026*a),section(-.021,.956*a)])
  }
  if(form==='emperor')emperorTail(m,base-reach)
  if(form==='demoiselle')demoiselleTail(m,base-reach)
  return reach
}

// Store the local distance in the fractional part of the shell tag. The
// joints and the pigment stay aligned on the unevenly spaced segments.
export function markRings(geometry,form,reach){
  const {base,rings}=buildsOf[form]
  const {position,part}=geometry.attributes
  for(let i=0;i<position.count;i++){
    const segment=part.getX(i)-10
    if(segment<0||segment>=rings.length-1)continue
    const t=((base-position.getX(i))/reach-rings[segment])/(rings[segment+1]-rings[segment])
    part.setX(i,10+segment+.75*Math.max(0,Math.min(1,t)))
  }
  return geometry
}
