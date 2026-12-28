import {STUDIO_FLOOR_Y as floorY} from '../../engine/soundstage.js'

// What keeps a spell from looking pasted on the picture.

// The mist is laid over the picture up to the depth it finds there. A body with
// a hard depth cuts it like a stencil, so where a body is thin its depth runs
// back to what stands behind it: the floor, or far away. `ray` is a unit vector
// in the world, `at` the distance to the body and `cover` how much hides the rest.
export const softDepth=`
      float softDepth(vec3 ray,float at,float cover){
        float far1=ray.y<-.0008?min(60.,(cameraPosition.y-(${floorY.toFixed(4)}))/-ray.y*.998):60.;
        float t=at>far1?at:mix(far1,at,smoothstep(.05,.8,cover));
        vec4 clip=projectionMatrix*viewMatrix*vec4(cameraPosition+ray*t,1.);
        return .5+.5*clip.z/clip.w;
      }`

// A grain that glows: a round hot head and a tail that thins out. p.x runs
// across (-1 to 1), p.y from the tail (-1) to the head (0), `cap` is the share
// of the length the round head takes. x is the core, y the glow around it. A tail
// thinner than a pixel stays a pixel wide and gets dimmer, or it breaks into dots.
export const streak=`
      vec2 streak(vec2 p,float cap){
        float y=(p.y+cap)/cap,w=y>0.?sqrt(max(0.,1.-y*y)):pow(max(0.,(1.+p.y)/(1.-cap)),.75);
        float held=max(w,min(1.,1.1*fwidth(p.x))),x=p.x/max(.04,held),dim=y>0.?1.:.25+.75*(1.+p.y)/(1.-cap);
        float edge=max(0.,1.-x*x);
        return vec2(edge*edge*edge*edge,edge*edge*.35)*dim*(w/max(.04,held));
      }`
