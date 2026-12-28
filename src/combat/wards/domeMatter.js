// What a dome is made of. The three that stand in pieces share the way they
// fall: the last blow drives its neighbours inward, the shock runs around the
// dome and lets go of the rest, which slides down along the curve.
const collapse=`
  if(kind.x>2.5){
    start=max(after,strikes[0].w<9.?strikes[0].w:-1.);
    vec3 at3=after>=0.?hole:strikes[0].xyz,n3=normalize(at3+vec3(0.,.001,0.));
    vec3 s3=normalize(cross(n3,vec3(.13,.98,.07))),u3=cross(s3,n3);
    float a=dice.x*6.2832,r=dice.y*.5;
    base.xyz=(modelMatrix*vec4(at3+(s3*cos(a)+u3*sin(a))*r,1.)).xyz;
    push=(s3*cos(a)+u3*sin(a))*(.8+4.2*dice.z*dice.z)+n3*(.8+3.6*dice.w);
    offset*=1.4;spin=24.*dice.w+8.;delay=.01+.04*dice.w;
  }else{
    float far=distance(hub,hole)/length(hub);
    vec3 off3=normalize(hub-hole+n*.02),blow3=-normalize(hole+vec3(0.,.001,0.));
    // A volley lets it slump. One great blow blows it away.
    float near=1.-smoothstep(.05*might,.75*might,far);
    push=blow3*(near*(2.6+6.*dice.y)+(1.-near)*(might-.6)*(1.+3.4*dice.y*dice.y))*might+off3*(1.+3.6*dice.z*dice.z)*(.4+near)+n*(.3+2.6*dice.x*dice.x)*(1.-near);
    push.y+=(.4+1.8*dice.w*near)*might*might;
    delay=.05+wait+(far*.17+.05*dice.x)*min(1.6,life)*.75/might;
    spin=1.5+7.*dice.y*dice.y;
    // A plate that gave way earlier is gone for good.
    if(loose>.0&&clock>crackAt&&dice.w<lost){start=clock-crackAt;delay=.02+.05*dice.y;}
  }
`
const wounded=`
  loose=smoothstep(crackAt,crackAt+.09,clock);
  if(after>=0.)loose=max(loose,smoothstep(0.,.05,after-.03*distance(hub,hole)/length(hub)));
`
const extra=`
  attribute float crackAt;
  uniform float lost,might;
`
const shared=`
  vec3 wave=waves(rest),radial=normalize(rest);
  float graze=1.-abs(dot(radial,toEye));
  // The wall unrolled: patterns must not smear where it turns away.
  vec2 skin=vec2(atan(rest.x,rest.z)*length(rest.xz),rest.y*1.2);
  float grain=noise(skin*2.3+seed);
  // The foot stands on the ground: a torn hem, not a drawn circle.
  float hem=exp(-max(0.,rest.y)*(5.+9.*noise(vec2(atan(rest.x,rest.z)*9.,seed))))*(.25+.75*noise(vec2(atan(rest.x,rest.z)*31.,clock*.7+rest.y*3.)));
  float tense=strain*(.5+.5*grain);
  // Only the wounds change colour, the body of the dome keeps its own.
  vec3 sore=mix(body,vec3(1.,.21,.05),.8*smoothstep(.3,.9,damage)*smoothstep(.35,.7,noise(skin*1.7+seed*2.)));
`

// Hex: deep cells of light. One looks into them: walls that glow at the lip
// and fall off into the dark. A blow drives the struck ones in, the ring
// around them out like pistons, and burns some of them away.
const hex={extra,
  settle:wounded+`
    float ring=wave.y*smoothstep(.05,.3,off(hub,strikes[0].xyz,blows[0]));
    home+=n*(.34*ring*(.35+.65*dice.x)-.42*wave.y*exp(-sq(off(hub,strikes[0].xyz,blows[0])*3.4))-.05*loose*dice.y);
    home+=n*.05*loose*exp(-wave.z*5.)*sin(wave.z*40.+dice.y*6.28);
    arm*=1.-.04*dice.z-.05*loose;
    arm=tumble(axis,loose*(dice.z-.5)*.22)*arm;
  `,
  launch:collapse,
  matter:shared+`
    float idle=pow(max(0.,sin(clock*.7+roll.x*60.)),24.)*.16;
    float lit=wave.x*(.8+.4*roll.z);
    float whole=max(clamp(lit*2.6-.12*grain,0.,1.),max(flying,smoothstep(.1,.6,tense)));
    vec3 tint=mix(body,sore,loose*(1.-.75*smoothstep(0.,.2,after)));
    float heat=lit*1.05+tense*.9+loose*.24*(.6+.4*sin(clock*6.+roll.x*40.))+flying*.5*exp(-max(0.,after)*1.8);
    float wide=.018+.03*roll.y,frame=1.-smoothstep(wide*.7,wide+fwidth(gap)*1.2,gap);
    if(sort.x>2.5){
      light=heated(.5+.4*roll.y,deep,tint,pale)*1.4;cover=1.;
    }else if(sort.x>1.5){
      float lip=exp(-gap*2.6);
      vec3 vein=heated(heat*lip+.05,deep,tint,pale);
      light=(deep*.2+vein*(.25+1.2*heat)*lip+pale*hall(reflect(-toEye,n))*.10)*whole;
      cover=whole*.9;
    }else{
      // Into the cell: how deep is the wall that this line of sight meets?
      vec3 slope3=toEye-n*dot(toEye,n);
      float run=dot(-slope3,bevel)/max(.16,dot(toEye,n)),deepness=.34+.2*roll.w;
      float hit=run>.001?gap/run/deepness:9.;
      float wall=1.-smoothstep(.96,1.,hit);
      float fall=wall*pow(max(0.,1.-hit),1.4);
      vec3 inside=heated(heat*(.18+1.05*fall),deep,tint,pale)*(.10+1.1*fall)*(.3+1.3*heat);
      // The floor of the cell carries a worn grain and a slow spark.
      float worn=fbm(skin*5.+roll.x*30.);
      inside+=(1.-wall)*(deep*(.10+.3*worn)+tint*pow(worn,4.)*heat*1.6);
      inside*=.35+.65*smoothstep(0.,.10,gap);
      vec3 m=normalize(n+bevel*frame*.7);
      float mirror=hall(reflect(-toEye,m));
      vec3 border=deep*.4+mix(body,pale,.5)*mirror*mirror*.8+heated(heat*(.3+.9*grain),deep,tint,pale)*(.06+.9*heat);
      vec3 solid1=mix(inside,border,frame)+mix(tint,pale,.4)*lampAt(m)*lit*.8;
      float burnt=loose*(1.-flying)*smoothstep(.45,.7,fbm(skin*4.+roll.y*20.));
      solid1*=1.-.7*burnt;
      float ghost=frame*(.05+.5*pow(graze,5.)+idle)*smoothstep(.2,.8,grain+.4*pow(graze,3.));
      light=mix(mix(tint,pale,.35)*(ghost*.8+.05*pow(graze,6.)),solid1,whole);
      cover=mix(ghost*.25+.05*pow(graze,4.)+loose*.12,.86,whole);
    }
    light+=heated(.35+heat,deep,tint,pale)*hem*.55*(1.-flying);
    cover+=hem*.2*(1.-flying);
  `}

// Prism: a cut stone turned inside out. The blow runs over it from facet to
// facet, each one turns once around itself and throws its own colour.
const prism={extra,
  settle:wounded+`
    float t1=max(0.,wave.z),own=off(hub,strikes[0].xyz,blows[0]);
    float swing=strikes[0].w<0.?0.:exp(-t1*3.4)*sin(t1*(13.+7.*dice.x))*(1.-smoothstep(.2,1.05,own));
    vec3 flat1=normalize(cross(n,normalize(hub-strikes[0].xyz+vec3(.01,.02,.01))));
    arm=tumble(flat1,swing*(.9+.7*dice.y)+loose*(dice.z-.5)*.3)*arm*(1.-.03*loose);
    home+=n*(-.22*wave.y*exp(-own*own*9.)+.05*swing-.05*loose*dice.y);
  `,
  launch:collapse,
  matter:shared+`
    float bent=1.-smoothstep(0.,.05,gap);
    vec3 m=normalize(n+bevel*bent*.5);
    float mirror=hall(reflect(-toEye,m)),edgeOn=pow(1.-abs(dot(m,toEye)),3.);
    // Where the light leaves the stone it has come apart into its colours.
    float angle=dot(m,vec3(3.1,4.7,2.3))+dot(toEye,m)*3.2+roll.x*1.4+gap*2.2;
    vec3 split=.5+.5*cos(6.2832*(angle*.55+vec3(0.,.33,.67)));
    split*=split*split*1.9;
    float lit=wave.x*(.55+.8*roll.y),flash=pow(max(0.,sin(angle*5.+wave.z*9.)),3.)*exp(-wave.z*3.)*smoothstep(.03,.2,wave.x);
    float line=(1.-smoothstep(.002,.004+.016*grain*grain+fwidth(gap)*1.2,gap))*(.35+.9*grain);
    // Most facets stay dark: a stone lives from the few that burn.
    float burns=smoothstep(.45,.85,roll.w+.5*mirror);
    vec3 tint=mix(body,sore,loose*.7),fire=mix(mix(tint,pale,.35),split,.68)*(.22+1.25*burns);
    float whole=clamp(lit*1.8+flying+tense,0.,1.);
    if(sort.x>2.5){light=split*1.6+pale*mirror;cover=.9;}
    else if(sort.x>1.5){
      float seen=max(clamp(lit*1.6,0.,1.),max(flying,max(loose*.6,tense)));
      light=(deep*.25+fire*(.25+.9*mirror)+pale*exp(-gap*6.)*(.2+.7*lit))*seen;cover=seen*.8;
    }else{
      float ghost=pow(graze,4.)*.35+line*(.03+.5*pow(graze,4.))*smoothstep(.3,.8,grain);
      light=mix(tint,pale,.4)*ghost*.7+fire*mirror*mirror*(.05+.35*edgeOn+.9*whole);
      light+=fire*(flash*.9+lit*lit*.35+lampAt(m)*lit*.9)+deep*whole*.35+fire*tense*.35;
      light+=mix(pale,split,.5)*line*(.8*lit+.8*tense+.2*loose+.5*flying)+vec3(1.)*sq(max(0.,flash))*.5*burns;
      cover=.03+ghost*.4+.5*mirror*mirror*whole+line*(.25*whole+.2*loose)+whole*(.34+.2*roll.z)+loose*.10;
    }
    light+=mix(tint,split,.4)*hem*.6*(1.-flying);cover+=hem*.2*(1.-flying);
  `}

// Glass: blown in one piece. It is hardly there, it rings when it is struck,
// it carries every crack to the end and then falls as what it always was.
const glass={extra,
  settle:`
    loose=after>=0.?smoothstep(0.,.045,after-.035*distance(hub,hole)/length(hub)):0.;
    float own=off(hub,strikes[0].xyz,blows[0]);
    home-=n*.12*wave.y*exp(-own*own*7.);
    arm=tumble(axis,loose*(dice.z-.5)*.10)*arm*(1.-.02*loose);
    home-=n*loose*.04*dice.y;
  `,
  launch:collapse,
  matter:shared+`
    // A struck bell: the wall swings in standing waves that die away slowly.
    float d=off(rest,strikes[0].xyz,blows[0])*span,t1=strikes[0].w;
    float tone=t1<0.?0.:exp(-t1*2.1)*smoothstep(d-.4,d,t1*9.);
    float bell=sin(d*5.5+seed)*cos(clock*37.)*tone;
    float slope=(1.-smoothstep(.0,.05,gap))*max(loose,flying);
    vec3 m=normalize(n+vec3(cos(d*5.5),.4*sin(d*7.),sin(d*4.))*tone*cos(clock*37.)*.06+bevel*slope*.8);
    vec3 way=reflect(-toEye,m);
    float mirror=hall(way),edgeOn=pow(1.-abs(dot(m,toEye)),4.);
    float line=(1.-smoothstep(.001,.003+.016*grain*grain+fwidth(gap)*1.1,gap))*loose*(.25+1.1*grain);
    float heat=wave.x+tense;
    vec3 vein=heated(heat*.9+.1*loose,deep,body,pale);
    if(sort.x>2.5){light=pale*(.25+1.6*mirror*mirror)+body*.1;cover=.8;}
    else if(sort.x>1.5){
      float lip=exp(-gap*5.),seen=max(loose*.7,flying);
      light=(body*.12+vein*(.2+heat)*lip+mix(body,pale,.75)*(mirror*.6+lip*.3))*seen;cover=seen*.75;
    }else{
      light=mix(body,pale,.7)*mirror*mirror*(.05+1.1*edgeOn+.9*tone+.8*flying+.4*loose*roll.y);
      light+=mix(body,pale,.4)*pow(graze,5.)*.42+deep*(.02+.35*flying*(.4+roll.w)+.12*loose);
      light+=vein*(line*(.3+1.3*heat)+exp(-gap*20.)*loose*heat*.4*roll.z)+body*wave.x*wave.x*.30+pale*max(0.,bell)*.10*(.3+graze);
      light+=mix(body,pale,.4)*tense*roll.w*roll.w*.45;
      cover=.03+.26*pow(graze,3.)+.4*mirror*mirror*(edgeOn+.3+.6*tone)+line*.5+flying*(.24+.2*roll.z)+loose*.08+.16*wave.x;
    }
    light+=mix(body,pale,.5)*hem*.45*(1.-flying);cover+=hem*.18*(1.-flying);
  `}

export const domeMatters={hex,prism,glass}
