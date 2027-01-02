// Hull plans use local (bow, outboard) deck outlines, or (bow, height)
// profiles for the sides. A pair [intercept, slope] follows a raked hull.
// Mirroring here keeps seams, lamps and armor on exactly the same plane.
const at=(plane,x)=>Array.isArray(plane)?plane[0]+x*plane[1]:plane

function mirrored(batch,side){
  function skin(color,...sections){
    batch.loft(color,...sections.map(([x,y,z,h,w])=>[x,y,side*z,h,w]))
  }
  function deck(color,y,h,...outline){
    batch.plate(color,[0,h,0],...outline.map(([x,z])=>[x,at(y,x),side*z]))
  }
  function flank(color,z,w,...outline){
    batch.plate(color,[0,0,side*w],...outline.map(([x,y])=>[x,y,side*at(z,x)]))
  }
  return {skin,deck,flank}
}

export function plating(d,side){
  return {...mirrored(d,side),lit:mirrored(d.lights,side)}
}
