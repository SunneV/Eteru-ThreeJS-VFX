import {steel as s} from './dockForge.js'

// Port control occupies a suspended deck between the tall pylons.
function tower(d,x,z){
  const body=(tint,y,h,w,r,k=.43)=>{
    d.plate(tint,y,h,[x-w,z-r],[x+w,z-r],[x+w,z+r-k],
      [x+w-k,z+r],[x-w+k,z+r],[x-w,z+r-k])
  }
  body(s.iron,5.86,8.4,1.31,1.47)
  body(s.gun,1.12,2.1,1.89,1.73)
  body(s.alloy,5.38,.29,1.72,1.82)
  body(s.void,6.17,.77,2.03,1.96)
  body(s.gun,6.48,.41,2.28,2.08)
  body(s.iron,6.83,.38,1.71,1.76)
  for(const sign of [-1,1]){
    d.beam(s.gun,[x+1.01*sign,1,z+.95],[x+1.82*sign,5.49,z+.91],.48,.66)
    d.beam(s.brass,[x+.93*sign,1,z+1.55],[x+1.71*sign,5.49,z+1.57],.088,.12)
    d.box(s.warm,x+1.85*sign,6.3,z+1.91,.37,.09,.07)
    d.lamp(s.warm,x+1.85*sign,6.34,z+2,1.74)
    for(let i=0;i<5;i++)d.box(s.glass,x+sign*2.045,5.86,z-1.42+.59*i,.059,.19,.41)
  }
  for(let i=0;i<11;i++)d.box(i%4?s.glass:s.blue,x-1.34+.269*i,5.86,z+1.96,.21,.23,.033)
  d.drum(s.gun,x+.26,6.79,z,.58,.98,9,.35)
  d.drum(s.alloy,x+.26,7.77,z,.105,2.88,7,.056)
  d.drum(s.beacon,x+.26,10.65,z,.13,.21,7)
  d.lamp(s.beacon,x+.26,10.8,z,1.67)
  for(let i=0;i<3;i++)d.box(s.alloy,x+.25,8.12+i*.48,z,1.92-i*.52,.06,.12)
}

function serviceDeck(d){
  d.box(s.iron,1,-1.62,-13.21,29,6.72,3.83)
  d.box(s.gun,1,1.79,-13.41,29,.28,4.52)
  d.box(s.iron,1,1.2,-11.08,29,.31,.52)
  d.box(s.void,1,.6,-11.16,29,.75,.32)
  d.box(s.brass,1,1.38,-10.96,29,.086,.26)
  d.box(s.alloy,1,1.91,-11.1,29,.076,.24)
  for(let i=0;i<12;i++){
    const x=-12.29+i*2.4
    for(let j=0;j<5;j++)d.box((i+j)%3?s.glass:s.blue,x-.84+.4*j,.66,-10.987,.26,.099,.056)
    d.box(s.iron,x+1.135,.91,-10.85,.18,2.28,.6)
    d.box(s.gun,x+1.135,1.08,-10.49,.098,1.41,.2)
    d.box(s.void,x,2.05,-13.3,1.91,.37,2.44)
    d.box(s.gun,x,2.36,-13.65,1.8,.31,1.85)
    if(i%3===0){
      d.box(s.ice,x,1.94,-10.84,1.12,.071,.061)
      d.lamp(s.ice,x,1.98,-10.78,1.4)
    }
  }
  tower(d,-13.73,-10.89)
  tower(d,11.67,-12.56)
  // Two diagonal trusses carry the crane race over the service gallery.
  for(const z of [-14.14,-13.14]){
    for(const y of [2.78,3.4])d.box(s.alloy,-.88,y,z,24.7,.084,.085)
    for(let i=0;i<16;i++){
      const x=-12.8+i*1.52
      d.beam(s.gun,[x,i%2?2.78:3.4,z],[x+1.52,i%2?3.4:2.78,z],.086)
    }
  }
  // Shipyard construction cranes are distinct from the docking clamps.
  for(const x of [-6.1,2.47]){
    const a=[x,2.1,-13.46],b=[x+.67,5.97,-11.56]
    d.drum(s.iron,...a,.92,.78,12,.62)
    d.beam(s.brass,a,b,.65,.43)
    d.beam(s.iron,[x-.41,2.67,-13.56],[x+.25,6.02,-11.56],.19)
    d.beam(s.brass,[x+.27,5.87,-12.37],[x+1.39,5.87,-7.72],.36,.41)
    d.beam(s.alloy,[x+.34,6.79,-11.62],[x+1.39,6.06,-7.72],.083)
    d.box(s.iron,x+1.39,5.84,-7.72,.5,.75,.63)
    d.box(s.warm,x+1.39,5.45,-7.72,.33,.06,.38)
    d.lamp(s.warm,x+1.39,5.36,-7.72,1.73)
  }
}

function markings(d){
  // The cut stencil is laid into one panel, never projected onto the ship.
  for(const sign of [-1,1]){
    const x=sign*5.79
    d.box(s.void,x,.016,0,2.63,.036,2.36)
    const lane=(u,v,l,w)=>d.box(s.ivory,x+u,.042,v,l,.022,w)
    lane(-.49,-.69,.75,.17);lane(-.49,.69,.75,.17)
    lane(-.81,0,.148,1.15);lane(-.17,0,.148,1.15)
    lane(.56,-.69,.79,.17)
    d.plate(s.ivory,.052,.025,[x+.83,-.59],[x+.98,-.59],[x+.59,.76],[x+.39,.76])
    for(const z of [-1,1]){
      d.box(s.alloy,x,.023,z*1.38,2.82,.034,.045)
      d.box(s.brass,x-1.25,.04,z*1.41,.44,.038,.16)
      for(let j=0;j<8;j++){
        const a=x-1.17+.31*j
        d.plate(s.brass,.036,.014,[a,z*2.57],[a+.15,z*2.57],[a-.06,z*2.98],[a-.21,z*2.98])
      }
    }
  }
}

export function portDetail(d){
  serviceDeck(d)
  markings(d)
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const x=-9.2+3.98*i,z=side*8.15
      d.box(s.void,x,-.89,z,3.82,1.35,.61)
      d.box(s.gun,x,-.52,z,3.72,.54,.67)
      d.box(s.alloy,x,-.11,z,3.93,.11,.73)
      d.box(s.iron,x,-.6,z-.44*side,3.83,.18,.13)
      d.box(s.warm,x,-.6,z-.51*side,2.68,.07,.07)
      d.lamp(s.warm,x-.9,-.6,z-.63*side,.91)
      for(let j=0;j<5;j++)d.box(s.gun,x-1.56+.74*j,-.49,z-.36*side,.088,.94,.18)
    }
  }
}
