// Coordinates are on a rotating unit sphere. Sampling in three dimensions
// keeps coastlines and fractures continuous as either pole crosses the limb.
export const landscapes=`
vec3 ocean(vec3 p,int world,float gloss,float sunward,out vec3 glow){
  bool reefs=world==4;
  vec3 q=p*(reefs?3.9:2.8)+vec3(3.,11.,17.)*float(world+1);
  vec4 coast=cells(q);
  vec4 hills=cells(q*2.35+coast.bgr*1.72);
  vec4 rock=cells(q*6.37+hills.gba*2.63);
  vec4 sand=mix(rock,cells(q*19.36+rock.rgb),fineScale);
  float h=dot(vec4(coast.x,hills.z,rock.y,sand.b),vec4(.47,.29,.17,.07));
  float island=reefs?.463:.531;
  float dry=smoothstep(island-.009,island+.01,h);
  float shoal=exp(-abs(h-island)*27.);
  float cap=smoothstep(reefs?.84:.73,reefs?.97:.88,abs(p.y)+.23*(hills.x-.46));
  vec3 shallows=reefs?vec3(.09,.69,.52):vec3(.023,.38,.54);
  vec3 deep=reefs?vec3(.003,.084,.093):vec3(.005,.051,.23);
  vec3 water=mix(deep,shallows,.79*shoal+.18*rock.b);
  vec3 soil=reefs?vec3(.024,.197,.025):vec3(.083,.184,.128);
  vec3 beach=reefs?vec3(.66,.62,.147):vec3(.51,.43,.28);
  soil=mix(soil,beach,.56*shoal+.5*smoothstep(.37,.73,hills.y));
  soil*=.58+.79*sand.r+.26*rock.y;
  vec3 ground=mix(water,soil,dry);
  // A separate zonal current carries clouds faster than the continents.
  vec3 wind=spin(p,clock*.026+p.y*.47+.19*sin(9.*p.y));
  vec4 jet=cells(wind*vec3(5.,9.,5.)+coast.gba*.84);
  vec4 bank=cells(wind*vec3(13.,24.,13.)+jet.zxy*2.8);
  float cloud=smoothstep(reefs?.548:.476,.699,.48*jet.x+.36*bank.g+.16*sand.a);
  ground*=1.-.24*cloud;
  ground=mix(ground,vec3(.78,.89,.98),.97*cap);
  ground=mix(ground,vec3(.7,.82,.96)*(.64+.46*bank.a),cloud);
  float lights=smoothstep(.66,.93,sand.r)*shoal*(1.-cloud)*(1.-sunward);
  glow=vec3(1.,.51,.12)*lights*.83+vec3(.92,.9,.72)*gloss*(1.-dry)*(1.-cloud);
  return ground;
}

vec3 storm(vec3 p,int world,out vec3 glow){
  bool amber=world==1,aurora=world==7;
  vec2 f=p.xy-vec2(amber?.25:-.29,amber?.26:.3);
  vec2 vortex=f*(amber?vec2(3.48,7.4):vec2(4.01,6.12));
  float eye=length(vortex),funnel=exp(-dot(vortex,vortex)*.63);
  vec3 bend=vec3(-f.y*2.2,f.x*.54,0.)*funnel*(aurora?.36:1.75);
  vec3 q=(p+bend)*vec3(4.,15.,4.)+float(world)*1.41;
  vec4 flow=cells(q+vec3(clock*.052,0.,0.));
  vec4 fold=cells(q*vec3(1.95,2.7,1.95)+2.73*flow.rgb);
  vec4 haze=mix(fold,cells(q*vec3(4.,8.,4.)+fold.agr*2.),fineScale);
  float layer=p.y*(amber?18.:aurora?13.:24.)+bend.y*12.+(flow.y-.5)*1.74+.56*fold.g;
  float swath=.48+.22*sin(layer)+.12*sin(2.42*layer)+.075*cos(layer*5.2);
  swath+=.46*(fold.x-.5)+.22*(haze.y-.5)+.084*sin(layer*9.15)*fineScale;
  vec3 low=amber?vec3(.21,.034,.018):aurora?vec3(.002,.085,.136):vec3(.017,.018,.128);
  vec3 mid=amber?vec3(.74,.276,.082):aurora?vec3(.014,.33,.365):vec3(.077,.16,.51);
  vec3 high=amber?vec3(1.,.855,.58):aurora?vec3(.59,1.,.84):vec3(.57,.84,1.);
  vec3 color=mix(low,mid,smoothstep(.17,.55,swath));
  color=mix(color,high,smoothstep(.46,.79,swath));
  if(!aurora){
    float radius=eye+.17*(fold.b-.5);
    float wall=exp(-11.*abs(radius-1.))+.52*exp(-19.*abs(radius-1.24));
    vec3 core=amber?vec3(.68,.056,.018):vec3(.02,.062,.21);
    color=mix(color,mix(low,core,.64+.34*sin(9.*radius)),1.-smoothstep(.48,1.,radius));
    color+=high*wall*.76;
  }
  float curl=abs(abs(p.y)-.72+(flow.g-.5)*.11+.024*sin(p.x*11.+clock*.56));
  glow=aurora?vec3(.098,.95,.62)*exp(-curl*36.)*(.38+.81*haze.y):vec3(0.);
  return color*(.85+.29*haze.g);
}

float crater(vec3 p,vec3 center,float radius){
  vec3 delta=(p-normalize(center))/radius;
  float edge=length(delta);
  float wall=exp(-abs(edge-1.)*7.);
  return .47*wall*(.35+delta.y)-.48*(1.-smoothstep(.66,1.,edge));
}

vec3 terrain(vec3 p,int world,out vec3 glow){
  bool ice=world==2,fire=world==3;
  vec3 q=p*3.35+float(world)*3.;
  vec4 basin=cells(q);
  vec4 fault=cells(q*2.2+basin.xyz*1.39);
  vec4 plates=cells(q*5.7+fault.rbg*1.8);
  vec4 grit=mix(plates,cells(q*19.6+plates.xyz),fineScale);
  float ridge=.54*basin.r+.31*fault.g+.1*plates.a+.05*grit.b;
  float seam=abs(ridge-.52);
  float split=abs(.69*fault.b+.23*plates.x+.08*grit.a-.51);
  float fine=.46*grit.r+.36*plates.g+.18*fault.g;
  glow=vec3(0.);
  if(fire){
    float river=exp(-seam*mix(49.,102.,fineScale))+.61*exp(-split*mix(85.,146.,fineScale))*smoothstep(.21,.81,basin.a);
    float heat=river*(.39+.95*fine)+.33*exp(-seam*24.);
    glow=vec3(1.,.084,.005)*heat+vec3(.92,.64,.115)*smoothstep(.79,1.2,heat);
    vec3 shell=mix(vec3(.016,.013,.024),vec3(.136,.071,.074),fine);
    return shell*(.65+.54*plates.b);
  }
  float gully=abs(p.y+(ice?-.41:.24)*p.x+.087*sin(7.*p.x)+.21*(basin.y-.5)+.14*(fault.z-.5));
  float shade=crater(p,vec3(.48,.27,.87),.24)+crater(p,vec3(-.43,-.36,.71),.35)
    +crater(p,vec3(-.06,.53,.85),.12)+crater(p,vec3(-.44,.43,-.74),.29);
  float grooves=exp(-split*82.)*.6+exp(-seam*56.)+.93*exp(-gully*24.);
  float h=.42*ridge+.35*fine+.23*basin.b;
  vec3 low=ice?vec3(.018,.077,.23):vec3(.132,.019,.008);
  vec3 high=ice?vec3(.66,.9,1.):vec3(.98,.455,.14);
  vec3 color=mix(low,high,smoothstep(.26,.69,h));
  color*=max(.1,.98+shade+.37*(grit.a-.45)-(ice?.62:.35)*grooves);
  if(ice)glow=vec3(.033,.31,.71)*exp(-gully*74.);
  else{
    float ravine=1.-smoothstep(.015,.081,gully+.035*(grit.a-.5));
    float ledge=exp(-22.*abs(gully-.065));
    color*=1.-.74*ravine+.52*ledge+.26*sin(67.*ridge+2.*plates.r);
  }
  return color;
}
`
