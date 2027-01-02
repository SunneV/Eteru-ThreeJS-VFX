import {floristIgnition,floristEdge} from '../../packs/atlas/florist.js'

// Carmine Florist's front burns into the paper from both ends of a
// performance. Apply that threshold to the entire archer in model space.
export const nightEdge=`
  float nightEdge(vec2 grain,float phase,float t,float ignition){
    vec2 grid=grain*5.;
    float pigment=fbm(grid)-.5+.12*(noise(11.*grid)-.5);
    float rise=.32;
${floristIgnition}
${floristEdge}
    return burn;
  }`
