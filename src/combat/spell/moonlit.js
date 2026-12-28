// What belongs to the night: the moon with its dust, and the hole in the sun.
import {airs,flow,torn} from '../../core/matter/grit.js'

// It wants grit, crater and a seed.
export const moonGround=`
      // The ground of the moon in height: old seas, and holes in holes.
      float ground(vec3 p){
        float low=grit(p*1.5+seed).x*.6+grit(p*3.4).y*.3+grit(p*8.).z*.16;
        // Not every place has been hit, and old rims have been ground down.
        float young=smoothstep(.35,.7,grit(p*1.1+9.).w);
        return low*.75+crater(p*1.45+seed+low*.5)*.7+crater(p*3.7+3.+low)*.4*young+crater(p*8.9+7.)*.16*young;
      }`

export const moon={give:.12,span:.02,wide:1.05,nose:1.05,own:'vec3 g;'+moonGround,shape:`
    return length(vec3(x,c))-.86;`,paint:`
    float phase=mix(1.75,.4,smoothstep(0.,1.,mood.w));
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),up3=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),back=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
    vec3 sun=normalize(right*sin(phase)*.93+up3*sin(phase)*.36+back*cos(phase));
    float turn=uTime*.55;
    mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    g=vec3(q.x,spin*q.yz)*1.25;
    float h=ground(g);
    vec3 e1=vec3(.02,0.,0.),slope=vec3(ground(g+e1.xyy)-h,ground(g+e1.yxy)-h,ground(g+e1.yyx)-h)/.02;
    slope=vec3(slope.x,slope.yz*spin)*.3;
    vec3 rough=normalize(n-(slope-n*dot(slope,n)));
    vec3 lie3=normalize(fore*-rough.x+aside*rough.y+cross(aside,fore)*rough.z);
    float lit=dot(lie3,sun),day=smoothstep(-.04,.1,dot(n3,sun));
    float seas=smoothstep(.42,.6,grit(g*1.1+seed).x*.7+grit(g*2.6).y*.3);
    vec3 stone=mix(vec3(.27,.28,.32),vec3(.92,.93,.97),seas)*(.7+.45*grit(g*17.).x)*mix(uEdge,uCore,.78);
    light=stone*max(0.,lit)*day*1.35+stone*uBody*.09;
    // The night side is held by a thin line of light.
    light+=(uEdge*.55+uCore*.35)*pow(rim,3.2)*(.25+.75*day);
    light*=.62+.45*heat;`}

// The tail of a comet: dust that is so fine that it is one long shine. It does
// not burn and it does not flutter. It hangs in the air and slowly opens.
export const moondust={span:.62,wide:1.5,nose:.95,vapour:true,lift:1.3,own:airs,wall:'length(q)<.86',shape:`
    float l=length(c);${flow}
    // It turns as a whole, once in all its length, like a slow wheel.
    float wind1=flow*.22+seed,cw=cos(wind1),sw=sin(wind1);
    vec3 w=vec3(flow*.36,mat2(cw,sw,-sw,cw)*c*1.7)+seed;${torn}
    float R=(.8-.3*smoothstep(0.,.6,x))*(1.-.45*f)+.25*f;
    float d=join(length(vec3(x*(x<0.?1.:.6),c))-.88,trail(x-.2,l,R),.6);
    return d-mix(.12,.85,smoothstep(.05,.6,f))*grain-.1*smoothstep(0.,.4,f)*(hair-.5);`,paint:`
    float line=pow(hair,6.),deep1=clamp(-d*2.2,0.,1.);
    light=mix(uShade*.8+uBody*.35,mix(uBody,uEdge,.6),smoothstep(-.2,.35,grain+.5*deep1));
    light+=mix(uEdge,uCore,.5)*(line*.9+.5*deep1*deep1*(1.-f));
    // Single grains catch the sun, each for a moment.
    light+=uCore*pow(grit(vec3(flow*4.,q.yz*15.)+seed).w,20.)*(.5+.5*sin(uTime*13.+wisp*70.))*11.;
    light*=(.5+.4*heat)*(1.-.25*f);
    thick*=.2*(1.-f)*(.25+1.2*smoothstep(-.25,.4,grain)+line)*smoothstep(-.9,.1,x);`}

// Black fire. It swallows the light that falls on it, and burns only where it
// is thin: on its skin, and in threads that run through it.
export const ink={span:.52,wide:1.55,nose:1.2,vapour:true,lift:1.5,own:airs,shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow*.8,c*1.45)+seed;
    w+=(grit(w*.55).xyz-.5)*1.7;${torn}
    float tongue=grit(vec3(c/max(.08,l)*1.5,flow*.42)+seed*3.).z-.5;
    float R=.62*pow(1.-f,.42)*(1.+1.9*min(1.,f*1.6)*tongue)-.34*smoothstep(.55,1.,f);
    float d=join(length(vec3(x*(x<0.?1.:.8),c))-.62,trail(x-.05,l,R),.45);
    return d-mix(.7,1.,pull)*mix(mix(.12,.6,smoothstep(-.4,.4,x)),1.15,smoothstep(0.,.5,f))*grain;`,paint:`
    float skin1=1.-clamp((-d+.035)*mix(13.,8.,f),0.,1.),line=pow(hair,9.);
    float burn=smoothstep(.42,.75,wisp+.25*grain);
    float lip=pow(skin1,3.);
    light=uShade*.012+uBody*(lip*.55+lip*burn*1.1+line*1.2*burn)+uEdge*(lip*lip*burn*3.4+line*line*burn*2.2)+uCore*pow(skin1,8.)*burn*burn*4.*(.4+.8*heat);
    light*=(.6+.6*heat)*(1.-.4*f);
    thick*=1.9*(1.-.45*f)*mix(1.,.45,skin1);`}
