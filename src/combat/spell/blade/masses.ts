import {airs,flow,torn} from '../../../core/matter/grit.js'
import {fire} from '../burning.js'
import {berg} from '../frozen.js'
import {ink,moondust} from '../moonlit.js'
import {gale} from '../masses.js'
import {star} from '../shining.js'

// A flying cut is the same matter as a flying body, only drawn out along an
// edge. The edge is sharp, behind it the mass swells, and then it runs out into
// whatever the element does when it is pulled: there is no comb stuck to it.
//
// c.x goes from horn to horn (-1 to 1), c.y through the blade, u back from the
// edge. The paints are those of the bodies.
export const bend=.6

const edge=`
    float y=c.x,z=c.y,taper=sqrt(max(0.,1.-y*y)),u=x-${bend.toFixed(3)}*y*y,horn=max(0.,abs(y)-1.);`
// A lens with a sharp front, L long and W thick.
const lens=(L,W)=>`
    float L=max(.02,${L});
    f=clamp(u/L,0.,1.);
    float belly=${W}*taper*(1.-exp(-9.*max(0.,u)))*(1.-f),over=max(max(-u,u-L),horn);
    float d=over>0.?length(vec2(max(0.,abs(z)-belly),over)):abs(z)-belly;
    x=(u-.16)*3.;share=smoothstep(0.,.5,f);`
const reach=.85
const of=(matter,wide,shape,more?)=>({...matter,wide,lift:0,wall:null,begin:'',shape:edge+shape,...more})
// Matter that is looked through: the place on the blade comes first, so that the
// flow knows how far behind the edge it is.
const airy=(L,W,scale)=>lens(L,W)+flow+`
    vec3 w=vec3(flow*${scale[0]},y*${scale[1]},z*${scale[2]})+seed;`+torn

export const blades={
  fire:of(fire,.46,`
    float tongue=grit(vec3(y*4.2,s*.4,2.)+seed*3.).z-.5;
    z+=.09*sin(s*1.7+y*3.+seed)*min(1.,u*2.);`+airy('len*taper*(1.+1.5*tongue)','.22',['.95','4.6','4.6'])+`
    return d-taper*mix(.02,.3,smoothstep(0.,.4,f))*grain;`,{own:airs}),
  ice:of({...berg,own:'float unused;'},.4,`
    // Every splinter has its own length and leans out of the plane its own way.
    float n5=y*6.5+.35*sin(y*9.+seed)+seed*3.,i=floor(n5),r=hash(vec2(i,floor(seed*7.))),part=abs(n5-i-.5);
    z-=(r-.5)*.5*max(0.,u-.05);`+lens('len*taper*(.45+.95*r)','.3')+`
    // They narrow to a point and stand in one block behind the edge.
    float side=(part-.5*(1.-1.4*f))/6.5+.5*max(0.,abs(z)-.03)*part;
    float block=max(max(-u,u-.2*taper),max(abs(z)*1.15+.25*u-.11*taper,horn));
    d=join(max(d+.35*belly*part,side*.8),block,.07);
    grain=r;
    return d*.5;`),
  wind:of(gale,.44,`
    // Two sheets of air that cross each other again and again. Pressed into one
    // at the edge, they fray into threads behind it.
    float turn=u*9.+y*5.+s*.7+seed,apart=.15*sin(turn)*smoothstep(0.,.35,u);`+lens('len*taper*(1.1+.45*sin(y*9.+s))','.2')+`
    float fray=.5+.5*sin(y*46.+3.*sin(s*2.+y*7.));
    d=over>0.?length(vec2(max(0.,min(abs(z-apart),abs(z+apart))-.01),over)):join(abs(z-apart),abs(z+apart),.05)-.008-.3*belly;
    d+=.05*f*fray;
    grain=.75*fray-.3;share=.2+.5*f;f=.15+.6*f;
    return d*.75;`),
  light:of(star,.42,`
    // Straight threads, close together, each of its own length. Nothing here
    // flutters: they are only drawn out of the edge and let go.
    float reach1=grit(vec3(y*13.,s*.12,1.)+seed*3.).x*.6+grit(vec3(y*37.,s*.2,4.)+seed).y*.4;`+airy('len*taper*(.35+1.7*reach1*reach1)','.13',['.12','21.','7.'])+`
    u1=u;taper1=taper;
    return d-taper*mix(.0,.16,smoothstep(.05,.5,f))*grain;`,{own:airs+'float u1,taper1;',paint:`
    float line=pow(hair,5.),bow=exp(-abs(u1-.035)*30.)*taper1;
    light=mix(uBody*.8,uEdge*1.25,clamp(.35+1.7*grain,0.,1.))*(.3+1.3*line)*(1.-.55*f)+uCore*(line*line*(1.-f)*1.9+bow*3.1);
    light*=.55+.6*heat;
    thick=max(thick*(.16+.7*line)*(1.-f),bow*30.)*step(-.03,u1);`}),
  lunar:of(moondust,.42,`
    // One long shine. It hangs in slow folds that run away from the edge.
    float slow=s*.7,fall1=y*7.+.9*sin(slow+seed)+u*1.3+seed;
    z+=.1*sin(fall1)*smoothstep(0.,.5,u);`+airy('len*taper*(1.1+.3*sin(y*6.+seed)+.16*sin(y*14.+seed*2.))','.13',['.3','7.','4.'])+`
    u1=u;taper1=taper;
    return d-taper*mix(.0,.16,smoothstep(0.,.35,f))*grain;`,{own:airs+'float u1,taper1;',paint:moondust.paint+`
    // The edge itself is a young moon.
    float sickle=exp(-abs(u1-.03)*34.)*taper1;
    light+=(uEdge*.7+uCore*1.5)*sickle*heat;thick=max(thick*2.2,sickle*26.)*step(-.02,u1);`}),
  eclipse:of(ink,.46,`
    float tongue=grit(vec3(y*5.,s*.35,1.)+seed*3.).z-.5;
    z+=.1*sin(s*1.3+y*4.+seed)*min(1.,u*2.);`+airy('len*taper*(1.05+1.3*tongue)','.2',['.8','4.2','4.2'])+`
    return d-taper*mix(.03,.3,smoothstep(0.,.45,f))*grain;`,{own:airs})
}

// The edge is there at once, the tail as soon as there is a way behind it.
export const createBlades=(tilt)=>({masses:blades,tilt,bend,tail:reach,least:.18})
