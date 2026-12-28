import {masses} from '../masses.js'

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
const of=(skin,wide,shape,more)=>({...masses[skin],wide,shape:edge+shape,...more})

export const blades={
  fire:of('fire',.46,`
    vec3 w=vec3(s*1.6,y*7.,z*6.)+seed;
    w+=.8*sin(w.yzx*1.15+s*.5);
    grain=gyre(w);
    float fine=gyre(w*vec3(1.7,2.4,2.4)+grain*1.5),tongue=gyre(vec3(y*8.5,s*.6,2.)+seed*3.);
    z+=.09*sin(s*1.7+y*3.+seed)*min(1.,u*2.);`+lens('len*taper*(1.+.75*tongue)','.27')+`
    d-=taper*((.015+.1*f)*grain+mix(.05*abs(fine)-.02,.11-.26*abs(fine),smoothstep(0.,.4,f)));
    grain+=.6*fine;
    return d*.72;`),
  ice:of('ice',.4,`
    // Every splinter has its own length and leans out of the plane its own way.
    float n5=y*6.5+.35*sin(y*9.+seed)+seed*3.,i=floor(n5),r=hash(vec2(i,floor(seed*7.))),part=abs(n5-i-.5);
    z-=(r-.5)*.5*max(0.,u-.05);`+lens('len*taper*(.45+.95*r)','.3')+`
    // They narrow to a point and stand in one block behind the edge.
    float side=(part-.5*(1.-1.4*f))/6.5+.5*max(0.,abs(z)-.03)*part;
    float block=max(max(-u,u-.2*taper),max(abs(z)*1.15+.25*u-.11*taper,horn));
    d=join(max(d+.35*belly*part,side*.8),block,.07);
    grain=r;
    return d*.5;`),
  wind:of('wind',.44,`
    // Two sheets of air that cross each other again and again. Pressed into one
    // at the edge, they fray into threads behind it.
    float turn=u*9.+y*5.+s*.7+seed,apart=.15*sin(turn)*smoothstep(0.,.35,u);`+lens('len*taper*(1.1+.45*sin(y*9.+s))','.2')+`
    float fray=.5+.5*sin(y*46.+3.*sin(s*2.+y*7.));
    d=over>0.?length(vec2(max(0.,min(abs(z-apart),abs(z+apart))-.01),over)):join(abs(z-apart),abs(z+apart),.05)-.008-.3*belly;
    d+=.05*f*fray;
    grain=.75*fray-.3;share=.2+.5*f;f=.15+.6*f;
    return d*.75;`),
  light:of('light',.3,`
    // Threads drawn out of the edge at even steps, every second one shorter.
    float n5=(y*(1.-.32*u)+.06*u*sin(s*1.4+seed))*11.,i=floor(n5),b=(n5-i-.5)/11.,odd=mod(i,2.),third=step(1.5,mod(i,4.))*(1.-odd);`+lens('len*taper*(.5+.32*(1.-odd)+.5*third)','.2')+`
    float bead=pow(.5+.5*cos(s*6.2832),6.),R=(.011+.004*(1.-odd)+.012*bead)*pow(1.-f,.5)*step(.12,taper);
    float thread=length(vec2(length(vec2(b,z)),max(0.,max(-u,u-L))))-R;
    float bow=max(length(vec2(max(0.,abs(u-.06*taper)-.045*taper),z*1.3))-.04*taper,horn);
    grain=bead*.6;f=max(f,smoothstep(.02,.16,u)*.55);
    return join(bow,thread,.07+.06*exp(-7.*max(0.,u)))*.55;`),
  lunar:of('lunar',.46,`
    // One sheet of silk. It hangs in folds that run away from the edge.
    float slow=s*.9,fall1=y*8.+.9*sin(slow+seed)+u*1.3+seed;
    z+=(.13*sin(fall1)+.055*sin(fall1*2.6-u*3.+slow*2.))*smoothstep(0.,.5,u);`+lens('len*taper*(1.05+.34*sin(y*6.+seed)+.2*sin(y*14.+seed*2.))','.15')+`
    grain=sin(fall1*2.+slow);
    d-=.014*taper;share=1.;
    return d*.42;`,{steps:72}),
  eclipse:of('eclipse',.46,`
    vec3 w=vec3(s*1.4,y*6.5,z*5.)+seed;
    w+=.85*sin(w.zxy*1.1+s*.5);
    grain=gyre(w);
    float fine=gyre(w*vec3(1.6,2.6,2.6)-grain),tongue=gyre(vec3(y*10.,s*.5,1.)+seed*3.);
    z+=.1*sin(s*1.3+y*4.+seed)*min(1.,u*2.);`+lens('len*taper*(1.05+.62*tongue)','.24')+`
    d-=taper*((.01+.12*f)*grain+(.012+.08*f)*fine);
    return d*.45;`,{steps:66})
}

// The edge is there at once, the tail as soon as there is a way behind it.
export const createBlades=(tilt)=>({masses:blades,tilt,bend,tail:reach,least:.18})
