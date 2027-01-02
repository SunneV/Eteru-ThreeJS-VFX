import {classes} from '../combat/space/classes.js'
import {fireArcs,stations,traverse} from './sockets.js'

// Local shipyard units, before applying the class scale. The normal of a
// bearing can point up, below the keel, or out through a vertical side plate.
// Only a linked pair shares a magazine and accepts a broadside weapon.
function rack(size,x,y,z,reach,bearing,arc,flank=false){
  return {size,x,y,z,reach,bearing,arc,flank}
}
function wings(size,x,y,z,reach,bearing,arc,flank=false){
  return [1,-1].map(s=>rack(size,x,y,s*z,reach,s*bearing,arc,flank))
}
function pair(size,x,y,z,reach,flank=true){
  return {...rack(size,x,y,z,reach,90,fireArcs.broadside,flank),broadside:true}
}

const bays={
  shrike:wings('S',-.944,.519,1.64,.28,65,108),
  kestrel:wings('S',-.55,.421,1.25,.33,56,112),
  manta:wings('S',-.02,.257,2.584,.42,96,108),
  caldera:[
    ...wings('S',.61,-.614,.56,.59,53,106),
    rack('M',-.533,-.37,0,.565,180,36)
  ],
  arbalest:wings('M',-.638,.27,.733,.57,91,126),
  vesper:[
    ...wings('M',1.06,.28,1.18,.59,45,102),
    rack('L',2.39,-.427,0,.81,0,66)
  ],
  aerie:[
    ...wings('M',2.435,.756,3.732,.685,44,96),
    rack('S',-3.566,.965,0,.64,180,116),
    pair('L',-1.16,1.028,4.33,.75,false)
  ],
  rampart:[
    ...wings('M',3.104,.586,1.86,.69,46,102),
    pair('L',-3.563,.42,2.338,.88),
    rack('L',-4.074,-1.03,0,.74,180,124)
  ],
  eclipse:[
    ...wings('M',1.883,.256,2.015,.83,18,78),
    pair('L',1.53,-.638,6.91,.88,false),
    ...wings('M',-1.88,.927,3.73,.816,165,60)
  ],
  monolith:[
    ...wings('L',.246,-4.687,.614,.91,45,90,true),
    pair('L',-3.5,-3.472,1.446,.94),
    ...wings('M',-2.868,4.247,1.498,.9,129,102,true)
  ],
  meridian:[
    ...wings('M',-4.852,.686,2.32,.78,140,108),
    pair('L',-1.348,.402,2.788,.82),
    ...wings('L',3.39,.462,2.37,.62,36,88),
    pair('M',1.824,.28,2.764,.82),
    rack('XL',4.34,-.579,0,1.105,0,62)
  ]
}

export function expansionMounts(key){
  const plan=bays[key]
  if(!plan)return []
  const first=stations(key).length
  const {style,scale}=classes[key]
  return plan.map(({x,y,z,reach,bearing,arc,flank,size,broadside=false},index)=>{
    const slot=first+index
    const mounts=(broadside?[1,-1]:[1]).map(s=>({
      slot,pivot:{x:x*scale,y:y*scale,z:s*z*scale},size:reach*scale,style,emitter:false,
      side:broadside?s:0,flank,...traverse(s*bearing,arc)
    }))
    return {slot,broadside,mounts,size,expansion:true}
  })
}
