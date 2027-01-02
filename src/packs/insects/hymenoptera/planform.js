import {Vector4} from 'three'

// Length and chord are relative to the thorax. Crown moves the broadest
// section outboard. Camber, sweep at rest and the stroke arc vary separately.
const profiles={
  honeybee:   {span:1.946,width:.644,crown:.09,bow:.039,sweep:1.306,rise:.082,arc:.426},
  bumblebee:  {span:1.795,width:.691,crown:-.073,bow:.067,sweep:1.282,rise:.125,arc:.461},
  masonbee:   {span:1.936,width:.686,crown:.122,bow:.022,sweep:1.292,rise:.096,arc:.488},
  carpenter:  {span:1.911,width:.671,crown:.161,bow:.093,sweep:1.345,rise:.103,arc:.416},
  hornet:     {span:2.149,width:.571,crown:.104,bow:.047,sweep:1.423,rise:.033,arc:.462},
  asianhornet:{span:2.092,width:.566,crown:.052,bow:.036,sweep:1.404,rise:.044,arc:.454},
  yellowjacket:{span:2.126,width:.574,crown:.154,bow:.043,sweep:1.411,rise:.041,arc:.498},
  paperwasp:  {span:2.163,width:.541,crown:.213,bow:.028,sweep:1.458,rise:.054,arc:.427}
}

// Cross-vein landmarks along the leading and trailing edges of the
// submarginal row, then the radial extent of the stigma. Osmia lacks
// the second partition. Xylocopa has a distinctly swept first partition.
const cells={
  honeybee:    [1.451,1.668,1.617,.119],
  bumblebee:   [1.488,1.727,1.539,.112],
  masonbee:    [1.589,0,1.601,.164],
  carpenter:   [1.563,1.632,1.319,.052],
  hornet:      [1.361,1.535,1.307,.137],
  asianhornet: [1.358,1.597,1.261,.119],
  yellowjacket:[1.416,1.581,1.366,.154],
  paperwasp:   [1.446,1.613,1.414,.138]
}

// A tegula and two articulated axillary plates surround the actual roots.
// Reuse the two points in the membrane solver, including in the reflection.
export function hinge(own){
  const high=own.socket??0
  return own.girth!==undefined?new Vector4(.088,.246,.317,.186):
    new Vector4(.081,.261+.641*high,.298+.717*high,.177)
}

export function mounts(m,own,detail){
  const {x,y,z,w}=hinge(own)
  const sides=detail.pick(11,8,6)
  for(const s of [-1,1]){
    m.oval(1,[x-.043,y-.027,(z-.018)*s],[.139,.091,.086],.284,-.15*s,sides)
    m.oval(1,[x-w,y-.053,(z-.034)*s],[.102,.085,.092],-.28,.061*s,sides)
    m.oval(1,[x,y,z*s],[.064,.047,.061],.187,0,sides)
    m.oval(1,[x-w,y-.033,(z-.016)*s],[.054,.042,.055],-.149,0,sides)
    m.line(1,[[x+.096,y-.018,(z+.004)*s],[x+.04,y+.047,(z+.018)*s],
      [x-.063,y+.05,(z+.022)*s],[x-.124,y+.02,(z-.006)*s]],q=>.011+.006*Math.sin(Math.PI*q),sides,4)
  }
}

export function dimensions({record,own,uniforms}){
  const p=profiles[record.form],veins=cells[record.form]
  const width=p.width*(own.chord??1)
  const rise=p.rise+.157*((own.waist??1)-1)
  return {...uniforms,uHinge:{value:hinge(own)},uCells:{value:new Vector4(...veins)},
    uWing:{value:new Vector4(p.span*own.span,width,p.crown,p.bow)},
    uRest:{value:new Vector4(p.sweep,rise,p.arc,own.waist??own.girth)}}
}
