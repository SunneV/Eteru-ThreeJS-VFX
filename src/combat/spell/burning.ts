// What burns: the ball of fire, the rock of a meteor and the fire around it.
// The recipes are read by mass.js, see masses.js for what they are given.
import {airs,flow,torn} from '../../core/matter/grit.js'

const burn=`
    // Hot where there is much of it, and where it has just left the head. The
    // thin parts are red and let the light through.
    float mass1=clamp(-d*2.6,0.,1.),h=.1+.62*mass1-.5*f+1.5*grain+.42*(hair*hair-.35)+.3*smoothstep(.1,-.6,x);
    vec3 col=mix(uShade*.7,uBody*1.05,smoothstep(-.3,.16,h));
    col=mix(col,uEdge*1.35,smoothstep(.16,.62,h));
    col=mix(col,uCore*2.3,smoothstep(.72,1.3,h));
    // Bright threads run in it, and cold soot turns between them.
    col*=.6+1.05*pow(hair,5.);
    float soot=smoothstep(.56,.8,wisp)*smoothstep(.55,.0,h)*min(1.,.35+f);
    light=mix(col,uShade*.035,soot)*(.55+.6*heat);
    thick*=mix(.34,1.15,max(mass1,soot))*(1.-.62*f);`

export const fire={span:.46,wide:1.45,nose:1.2,vapour:true,lift:7,own:airs,shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow,c*mix(1.75,1.5,pull))+seed;${torn}
    // Long tongues, each with a side of the tail to itself.
    float tongue=grit(vec3(c/max(.08,l)*1.15,flow*.55)+seed*3.).z-.5;
    float R=.6*pow(1.-f,.62)*(1.+1.5*f*tongue)-.26*smoothstep(.6,1.,f);
    float d=join(length(vec3(x*(x<0.?1.05:.74),c))-.55,trail(x,l,R),.5);
    // The head boils in lumps, the tail is torn into points and lets go.
    return d-mix(.7,1.,pull)*mix(mix(.2,.56,smoothstep(-.5,.25,x)),1.05,smoothstep(0.,.5,f))*grain-.05*(hair-.5);`,paint:burn}

// Where the stone ends and the fire begins. Both recipes ask here, so the fire
// lies on the very stone that is drawn. A stone is not a bumpy ball: it has been
// broken out of something bigger, so planes cut it, and the edges are worn.
const stone=`
      mat3 tumble;
      vec3 g;
      const vec4 cuts[9]=vec4[9](vec4(.81,.42,.41,.69),vec4(-.74,.55,-.39,.72),vec4(.12,-.93,.35,.63),vec4(-.33,.21,.92,.7),
        vec4(.45,.38,-.81,.67),vec4(-.68,-.61,.41,.74),vec4(.62,-.51,-.6,.76),vec4(-.18,.97,.16,.71),vec4(-.95,-.05,.3,.73));
      float rock(vec3 p){
        g=tumble*(p+vec3(.06,0.,0.))*vec3(1.,1.12,.9);
        float d=length(g)-.92;
        for(int i=0;i<9;i++){float e=dot(g,cuts[i].xyz)-cuts[i].w,h=max(0.,.09-abs(d-e))/.09;d=max(d,e)+h*h*.0225;}
        // Two bites that something took out of it on the way.
        float bite=.34-length(g-vec3(.62,.34,.52)),k=max(0.,.12-abs(d-bite))/.12;
        d=max(d,bite)+k*k*.03;
        d=max(d,.22-length(g-vec3(-.5,.66,-.28)));
        vec4 a=grit(g*2.7+seed),b=grit(g*6.3+a.xyz);
        return d-.15*(a.x-.5)-.07*(b.y-.5)+.05*smoothstep(.62,.8,b.z);
      }`
const roll=`
        float t1=uTime*1.5+seed,t2=uTime*.85+seed*2.;
        tumble=mat3(cos(t1),sin(t1),0.,-sin(t1),cos(t1),0.,0.,0.,1.)*mat3(1.,0.,0.,0.,cos(t2),sin(t2),0.,-sin(t2),cos(t2));`

// The rock of a meteor. Its crust is dark and cold, and it burns in its cracks.
export const rock={give:0,span:.02,wide:1.12,nose:1.12,own:stone,begin:roll,eps:.02,shape:`
    return rock(vec3(x,c))*.62;`,paint:`
    rock(q);
    vec3 at1=g;
    // Fine relief: grain, chips and pores, as a slope that the light can catch.
    vec3 slope=vec3(0.);
    float relief=0.,ramp=1.;
    for(int o=0;o<3;o++){
      vec3 p1=at1*(5.1*ramp)+seed;
      float v=grit(p1).x;
      relief+=(v-.5)/ramp;
      slope+=(vec3(grit(p1+vec3(.32,0.,0.)).x,grit(p1+vec3(0.,.32,0.)).x,grit(p1+vec3(0.,0.,.32)).x)-v);
      ramp*=2.3;
    }
    vec3 rough=normalize(n-1.05*(slope*tumble-n*dot(slope*tumble,n)));
    vec3 lie3=normalize(fore*-rough.x+aside*rough.y+cross(aside,fore)*rough.z);
    vec3 bend=(grit(at1*3.3).xyz-.5)*.5+(grit(at1*9.).xyz-.5)*.12;
    vec2 big=broken(at1*1.75+bend+seed),small=broken(at1*4.6+bend*1.7+seed);
    float front=clamp(-rough.x*.75+.35,0.,1.),alive=smoothstep(.36,.62,grit(at1*1.6+vec3(0.,uTime*.25,0.)).w+.32*front);
    // No crack is of one width: here it gapes, there it has closed again.
    vec4 worn=grit(at1*2.9+3.);
    float seam=exp(-big.x*mix(9.,46.,smoothstep(.25,.7,worn.x))),thin=exp(-small.x*26.)*smoothstep(.3,.7,small.y),glow=exp(-big.x*4.2);
    // Every slab has its own tone, dust in its hollows and rust on some sides.
    vec3 crust=mix(vec3(.028,.027,.03),vec3(.13,.115,.105),big.y*.55+.3*small.y)*(.72+1.1*relief);
    crust=mix(crust,vec3(.12,.052,.03),.55*smoothstep(.55,.75,grit(at1*2.2+7.).y));
    crust*=mix(1.,.16,max(seam,.6*thin));
    // The fire behind it is a lamp, the night above it another, and it
    // throws the shadow of its own relief.
    float lamp=max(0.,rough.x*.8+.3),sky=max(0.,dot(lie3,normalize(vec3(-.35,.85,.4))));
    vec3 lit=crust*(vec3(.5,.62,.85)*(sky*2.1+.12)+(uBody*2.6+uEdge)*lamp*lamp*1.5);
    float shine=pow(max(0.,dot(reflect(ray3,lie3),normalize(vec3(-.35,.85,.4)))),22.);
    lit+=vec3(.5,.56,.68)*shine*.5*(1.-seam);
    // White in the depth of a crack, red where its light falls on the walls.
    float hot=alive*(.75+.5*heat)*(.8+.2*sin(uTime*5.+big.y*40.));
    lit+=uShade*glow*hot*.75+uBody*(seam*1.6+thin*.7)*hot+uEdge*pow(seam,2.4)*hot*1.9+uCore*pow(seam,6.)*hot*2.4;
    // What meets the air melts. The melt runs back between the grains.
    float melt=pow(clamp(-n.x,0.,1.),2.6)*(.45+.9*(relief+.5))*smoothstep(.15,.9,heat);
    lit=mix(lit,mix(uBody*1.2,uEdge*1.6,smoothstep(.35,.75,melt))+uCore*pow(clamp(melt,0.,1.),4.)*1.6,smoothstep(.22,.8,melt));
    light=lit+uBody*pow(rim,3.)*(.25+.9*max(0.,n.x+.4));`}

// The same fire, but it has a stone to go around: a thin skin of white heat in
// front of it, and behind it everything the air has torn off.
export const blaze={...fire,span:.62,wide:1.75,nose:1.45,own:airs+stone,begin:roll,wall:'length(vec3(q.x,q.yz))<.9&&rock(q)<.0',shape:`
    float l=length(c);${flow}
    vec3 w=vec3(flow*1.1,c*1.35)+seed;${torn}
    float tongue=grit(vec3(c/max(.08,l)*1.25,flow*.5)+seed*3.).z-.5;
    float R=(.98+.12*smoothstep(0.,.8,x))*pow(1.-f,.55)*(1.+1.35*f*tongue)-.3*smoothstep(.6,1.,f);
    float d=join(length(vec3(x*(x<0.?1.22:.7),c))-.95,trail(x-.2,l,R),.5);
    return d-mix(mix(.06,.7,smoothstep(-.3,.8,x)),1.2,smoothstep(.08,.5,f))*grain-.06*(hair-.5);`,paint:burn+`
    // The skin in front is so thin that the stone is seen through it.
    float skin1=smoothstep(.75,-.35,x);
    thick*=1.-.9*skin1;light*=1.-.35*skin1;light+=(uBody*.6+uEdge*1.2)*smoothstep(.1,-.7,x)*heat;`}
