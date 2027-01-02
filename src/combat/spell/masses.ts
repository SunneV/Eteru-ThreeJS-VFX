// What the body of a projectile is made of, one entry per element.
//
// `shape` gets q in body sizes: x runs back along the flight, c lies across it,
// f goes from the head (0) to the end of the tail (1) and s is the place in the
// air, so folds stay where they were left. It answers with a distance and tells
// in `share` how much of it is tail, and in `grain` what its folds do.
// `paint` sets `light` for a spot with the normal n (n3 in the world), the rim,
// and how deep the mass is behind it. `span` is the time the tail reaches back.
// `vapour` is looked through, `hollow` has only walls.

import {blaze,fire,rock} from './burning.js'
import {berg,frost} from './frozen.js'
import {ink,moon,moondust} from './moonlit.js'
import {star} from './shining.js'

// Air that is wrung like a cloth. Three strands run out of one nose.
export const gale={own:'float combed;',span:.38,wide:1.35,nose:1.25,hollow:true,shape:`
    float ring=(.16+.78*smoothstep(-1.05,.9,x))*(1.-.35*f)*smoothstep(-1.1,-.4,x),turn=s*1.55+uTime*9.;
    vec2 r=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*c;
    float a=atan(r.y,r.x),third=2.0944;
    float b=a-third*floor(a/third+.5),l=length(r);
    vec2 at=l*vec2(cos(b),sin(b));
    float thin=(.3-.2*f)*(1.+.25*sin(s*3.+floor(a/third+.5)*2.));
    float d=length((at-vec2(ring,0.))*vec2(1.,.62))-thin;
    // Between the strands the skin is drawn tight, so they stay one body.
    d=join(d,abs(l-ring*.93)-.012-.05*(1.-f),.3);
    d=join(d,length(vec3((x+.62)*.8,c))-.2,.42);
    d=max(d,-x-.95+.25*l);
    d=max(d,x-len+.6*sin(a*3.+s));
    // Hair lines lie along the strands, and gaps between them.
    float flat1=a+s*.9;
    combed=grit(vec3(cos(flat1)*7.,sin(flat1)*7.,s*.55)+seed).x*.62+grit(vec3(cos(flat1)*19.,sin(flat1)*19.,s*.9)+seed).y*.38;
    grain=2.4*(combed-.42);
    d+=.09*smoothstep(.5,.28,combed);
    return d*.7;`,paint:`
    light=mix(uBody*.9,uEdge*1.15,.5+.4*grain)*(.32+.5*(1.-share))+uCore*max(0.,grain)*.4*(1.-f);
    light*=(.5+.6*heat)*(1.-.5*f);`}

// The layers of a body, from the inside out.
export const bodies={fire:[fire],ice:[berg,frost],wind:[gale],light:[star],lunar:[moon,moondust],eclipse:[ink]}
// What comes from the sky is heavier: fire has a stone in it.
export const fallen={fire:[rock,blaze]}
