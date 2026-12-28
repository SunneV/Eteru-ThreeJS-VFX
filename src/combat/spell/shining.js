// Light as matter. Nothing in it flutters: the star breathes, and its tail is a
// sheaf of straight threads, each of its own length.
import {airs,flow,torn} from '../../core/matter/grit.js'

export const star={span:.42,wide:1.5,nose:1.3,vapour:true,lift:0,own:airs,shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow*.16,c*3.4)+seed;${torn}
    float d=join(length(vec3(x*(x<0.?.95:.6),c))-.55,trail(x,l,(.2+.14*smoothstep(.2,1.6,x))*pow(1.-f,.55)),.34);
    // Long and short threads in turn, torn off at different lengths.
    return d-mix(.05,.62,smoothstep(.1,.7,x))*grain-.09*smoothstep(0.,.6,x)*(hair-.5);`,paint:`
    float heart1=smoothstep(.7,.05,length(vec3(x*(x<0.?1.:.5),q.yz))),line=pow(hair,7.);
    light=mix(uBody*.75,uEdge*1.2,clamp(.3+1.9*grain+.6*heart1,0.,1.))*(.28+1.1*line);
    light+=uCore*(pow(heart1,2.4)*3.+line*line*(1.-f)*1.6);
    light*=.5+.6*heat;
    // Light hides nothing: only its heart is solid.
    thick*=mix(.14+.6*line,.9,heart1)*(1.-.7*f);`}
