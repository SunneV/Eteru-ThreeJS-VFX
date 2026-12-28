// What the pieces are made of. In scope: n and e (face and eye), cut (along,
// across, distance to the edge), side (0 front, 1 slanting rim, 2 side), roll
// (four dice), skin (a flat coordinate on the piece), mirror, key (light from
// above), lamp (the blow as a lamp), lit (its front), heat. A skin writes
// full (its colour), solid1 (its opacity) and may cut holes with hole1.
export const skins={
  stone:`
    float rough=fbm(skin*5.),pit=fbm(skin*17.+4.),tone=.35+.65*roll.x;
    float seam=pow(1.-abs(noise(skin*3.3+roll.y*9.+(vec2(rough,pit)-.5)*1.1)*2.-1.),15.);
    vec3 dull=mix(deep,body,.18+.55*rough*tone+.2*pit);
    full=dull*(.10+1.05*key)*(.40+.95*pit)+mix(body,pale,.5)*(edge1*.30*key+lamp*(.35+.8*pit));
    full+=heated(heat*1.25*seam+heat*.12,deep,body,pale)*(seam*1.4+.10)*heat*1.3+mix(body,pale,.5)*exp(-cut.z*30.)*heat*.55;
    solid1=.97;`,
  metal:`
    float brush=noise(vec2(skin.x*3.,skin.y*60.))*.5+noise(vec2(skin.x*9.,skin.y*140.))*.5,wear=fbm(skin*4.);
    float near2=mix(dist1,length(spot.xy-strikes[0].xy),.45)+.34*(brush-.5),hot=exp(-near2*near2*17.)*exp(-late1*1.7)*on1*(.75+.35*brush);
    full=deep*(.22+.5*key)+body*(.10+.35*key*brush)+mix(body,pale,.55)*mirror*(.55+.45*brush)*(.7+.5*wear)+pale*mirror*mirror*.5;
    full*=1.-.45*smoothstep(.45,.75,wear)*(1.-edge1);
    full+=mix(body,pale,.6)*edge1*(.10+.5*key)+pale*lamp*(.4+brush);
    full=mix(full,heated(hot*1.08,vec3(.45,.03,.0),vec3(1.,.30,.05),vec3(1.,.80,.40)),smoothstep(.05,.6,hot)*.8);
    solid1=.98;`,
  bone:`
    float pores=smoothstep(.62,.80,noise(skin*vec2(9.,26.)))*.6,age1=fbm(skin*3.);
    full=mix(deep,mix(body,pale,.65),clamp(.15+.80*key+.25*age1,0.,1.))*(.25+.75*key)*(1.-.55*pores);
    full+=mix(body,pale,.6)*(lamp*1.1+pow(1.-abs(dot(n,e)),3.)*(.12+.8*heat))+body*heat*.35;
    solid1=.97;`,
  bark:`
    float ridge1=sq(1.-abs(noise(vec2(skin.x*11.,skin.y*2.1+fbm(skin*2.)*2.))*2.-1.)),moss=smoothstep(.50,.72,fbm(skin*4.+roll.x*9.));
    full=mix(deep*.35,mix(deep,body,.6),ridge1)*(.10+.95*key)+mix(body,pale,.4)*moss*.20*key+pale*lamp*(.25+.6*ridge1);
    full+=heated(heat,deep,body,pale)*pow(1.-ridge1,3.)*heat*1.1+mix(body,pale,.55)*edge1*(.12+.5*heat);
    full+=mix(body,pale,.4)*smoothstep(.72,1.,cut.x)*(.12+.8*heat)*tip1;
    solid1=.97;`,
  leaf:`
    float mid=exp(-abs(cut.y)*24.),veins=pow(1.-abs(fract(cut.x*7.-abs(cut.y)*2.2)*2.-1.),12.)*(1.-abs(cut.y));
    float through=sq(max(0.,-dot(n,e)*.0+1.-key));
    full=mix(deep,body,.25+.55*key+.2*roll.x)*(.30+.70*key)+mix(body,pale,.5)*(mid*.5+veins*.28);
    full+=mix(body,pale,.35)*(lamp*1.3+heat*(.08+.35*through+veins*.5+mid*.4))+pale*mirror*mirror*.30+mix(body,pale,.5)*edge1*(.04+.3*heat);
    hole1=step(.55+.6*roll.y,noise(skin*7.+roll.x*30.))*step(.6,roll.w);
    solid1=.95;`,
  petal:`
    float veins=pow(1.-abs(fract(cut.y*6.+.5*sin(cut.x*3.))*2.-1.),5.)*(1.-cut.x*.5),deepness=smoothstep(.0,.75,cut.x);
    vec3 silk=mix(mix(deep,body,.35),mix(body,pale,.15+.55*roll.x),deepness);
    full=silk*(.09+1.0*key)*(.55+.45*smoothstep(0.,.10,cut.z))+mix(body,pale,.5)*(veins*.07+edge1*(.05+.40*heat))+pale*mirror*mirror*.30;
    full+=mix(body,pale,.35)*(lamp*1.2+heat*(.10+.30*(1.-key)))+heated(heat,deep,body,pale)*exp(-cut.x*6.)*heat*.9;
    full*=1.-.5*exp(-cut.x*7.)*(1.-heat);
    solid1=.95;`,
  feather:`
    // Barbs leave the shaft slanting and split where the vane is torn.
    float barb=cut.x*46.-abs(cut.y)*13.,vane=sq(abs(fract(barb)*2.-1.)),shaft=1.-smoothstep(.035,.075,abs(cut.y)*(1.+cut.x));
    float split=step(.80,noise(vec2(cut.x*9.-abs(cut.y)*2.6+roll.x*30.,step(0.,cut.y)*5.+roll.y*9.)))*smoothstep(.25,.7,abs(cut.y));
    float bands=smoothstep(.45,.6,noise(vec2(cut.x*5.-abs(cut.y)+roll.z*2.,roll.w*4.)));
    full=mix(mix(deep,body,.45),mix(body,pale,.6),clamp(bands*.5+cut.x*.35+.2*roll.x,0.,1.))*(.24+.76*key)*(.72+.28*vane);
    full+=pale*shaft*(.25+.5*key)+mix(body,pale,.6)*(lamp*1.2+heat*(.12+.30*vane)+edge1*(.05+.45*heat))+pale*mirror*mirror*.30*vane;
    hole1=split;
    solid1=.95;`,
  paper:`
    float row=fract(cut.x*15.),word=step(.32,noise(vec2(cut.y*7.+roll.x*40.,floor(cut.x*15.)*3.7)))*step(abs(cut.y),.74)*step(.08,cut.x)*step(cut.x,.92);
    float ink=word*step(.34,row)*step(row,.72)*step(.30,noise(vec2(cut.y*34.,floor(cut.x*15.)*9.+roll.x*50.))),fibre=fbm(skin*vec2(9.,3.));
    float burn=smoothstep(.10,.0,cut.z-.05*noise(skin*9.));
    full=mix(body,pale,.55+.35*fibre)*(.22+.62*key)*(1.-.62*burn);
    full=mix(full,deep*.35,ink*(1.-.9*min(1.,heat*2.)));
    full+=heated(heat*1.2,deep,body,pale)*ink*heat*1.7+mix(body,pale,.4)*(lamp+burn*heat*1.1);
    solid1=.96;`,
  ice:`
    float crack=pow(1.-abs(noise(skin*3.1+roll.x*20.)*2.-1.),15.),fog=fbm(skin*4.+e.xy*.7),within=fbm(skin*2.-e.xy*1.8+9.);
    float edgeOn=pow(1.-abs(dot(n,e)),3.);
    full=mix(deep*.6,body,.10+.5*fog*key)*(.20+.55*key)+mix(body,pale,.8)*mirror*mirror*(.8+.5*roll.y)+pale*edgeOn*(.22+.4*heat);
    full+=pale*crack*(.20+.9*heat)+mix(body,pale,.5)*(edge1*(.28+.6*heat)+smoothstep(.5,.8,within)*(.12+.6*heat)+lamp*.9);
    full+=body*heat*.30;
    solid1=.80+.15*fog;`,
  // Water that keeps a shape for a moment: seen through, bright at the rim.
  aqua:`
    vec2 run1=skin*vec2(3.,1.6)+vec2(0.,clock*1.4)+n.xy*.8;
    float wavy=fbm(run1),net=pow(1.-abs(noise(run1*2.2+wavy)*2.-1.),8.),edgeOn=pow(1.-abs(dot(n,e)),2.5);
    vec3 m2=normalize(n+vec3(wavy-.5,noise(run1.yx*2.)-.5,0.)*.9);
    float shine=hall(reflect(-e,m2));
    full=mix(deep*.7,body,.25+.6*wavy)*(.22+.35*key+.6*heat)+mix(body,pale,.5)*(net*(.10+.7*heat)+edgeOn*(.20+.4*heat));
    full+=mix(body,pale,.85)*(shine*shine*(.45+.8*bright)+edge1*(.10+.45*heat)+lamp*.7);
    solid1=.52+.25*edgeOn+.2*min(1.,shine);`,
  mirror:`
    float flash1=sq(max(0.,mirror))*1.35,sweep=pow(max(0.,sin(dot(n.xy,vec2(7.,5.))+skin.x*2.2+late1*8.)),6.)*exp(-late1*3.)*on1;
    float edgeOn=pow(1.-abs(dot(n,e)),4.);
    full=deep*.20+mix(deep,body,.55)*(.05+.35*smoothstep(-.4,.9,n.y+n.x*.4))+mix(body,pale,.75)*flash1+pale*(edge1*(.30+.5*heat)+sweep*.9+edgeOn*.35);
    full+=mix(body,pale,.5)*lamp*1.1+body*heat*.22;
    if(side>1.5)full=mix(body,pale,.4)*(.15+.6*heat+mirror*.4);
    solid1=.90;`,
  radiant:`
    float core1=smoothstep(.0,.16,cut.z),grain=fbm(skin*6.-vec2(0.,clock*.8));
    full=heated(.12+heat*(.25+.42*grain)*(1.2-.5*core1)-.10*core1+.12*grain,deep,body,pale)*(.20+.50*heat+.45*key)+mix(body,pale,.6)*(edge1*(.16+.5*heat)+mirror*mirror*.6+lamp*.45);
    full+=mix(deep,body,grain)*.35;
    solid1=.90;`,
  // A struck seal: rings, notches and a sign stand out of the metal.
  seal:`
    float r1=length(cut.xy)*2.,a1=atan(cut.y,cut.x),many=5.+floor(roll.x*5.);
    float high=smoothstep(.02,.0,abs(r1-.80)-.03)+smoothstep(.02,.0,abs(r1-.62)-.012)+step(.66,r1)*step(r1,.76)*step(.4,cos(a1*many*4.));
    float star=cos(a1*many+3.*r1*(roll.y-.5))*.17+.36-r1;
    high+=smoothstep(-.02,.02,star)*(1.-smoothstep(.02,.06,abs(star-.05)))+(1.-smoothstep(0.,.02,r1-.08));
    high=min(1.,high);
    vec2 slope1=vec2(dFdx(high),dFdy(high));
    float gleam=clamp(.5+dot(slope1,vec2(-.7,.7))*1.4,0.,1.3),worn=fbm(skin*6.);
    full=mix(deep*.5,body,.12+.40*key+.25*high)*(.20+.9*key)*(.5+gleam)*(.7+.5*worn)+mix(body,pale,.6)*mirror*(.55+.5*high)+pale*mirror*mirror*.5;
    full+=heated(heat*1.1,deep,body,pale)*high*(.05+1.1*heat)+mix(body,pale,.5)*(edge1*(.15+.5*heat)+lamp*(.35+.6*high));
    solid1=.97;`,
  crust:`
    float plate1=noise(skin*4.+roll.x*30.),split=pow(1.-abs(noise(skin*3.+plate1*1.3)*2.-1.),6.),fine=pow(1.-abs(noise(skin*8.+plate1)*2.-1.),10.);
    float glow1=.22+.10*sin(clock*2.+roll.x*30.)+heat*1.35;
    full=mix(vec3(.022,.018,.018),deep*.25,plate1)*(.4+1.1*key)+mix(deep,body,.25)*mirror*.16;
    full+=heated(glow1*(split+.45*fine),deep,body,pale)*(split*1.5+fine*.7)*glow1+heated(heat,deep,body,pale)*exp(-cut.z*26.)*heat*1.2+body*lamp*.5;
    solid1=.98;`,
  shell:`
    float turn2=dot(n,e)*2.2+cut.y*.25+roll.x*.35+skin.y*.3,ridge1=pow(abs(fract(cut.x*5.)*2.-1.),3.);
    vec3 hue=.5+.5*cos(6.2832*(turn2*.7+vec3(0.,.28,.55)));
    vec3 gloss=mix(mix(deep,body,.55),hue*mix(body,pale,.4)*1.2,.45);
    full=gloss*(.14+.55*key)*(.8+.2*ridge1)+mix(gloss,pale,.55)*mirror*(.75+.4*roll.y)+pale*mirror*mirror*.6+mix(body,pale,.6)*edge1*(.12+.5*heat);
    full+=mix(body,pale,.3)*(lamp*1.1+heat*.35);
    if(side>1.5)full=heated(.15+heat*1.2,deep,body,pale)*(.25+heat*1.2);
    solid1=.98;`,
  shade:`
    float smoke1=fbm(skin*4.+vec2(0.,clock*.5)),edgeOn=sq(1.-abs(dot(n,e)));
    float torn=smoothstep(.42,.75,smoke1+.12*heat);
    full=vec3(.012,.008,.018)+deep*.30*key*(.4+smoke1)+body*(edgeOn*(.20+.9*heat)*smoke1*1.6+edge1*torn*(.12+.8*heat)+mirror*mirror*.45);
    full+=mix(body,pale,.5)*(lamp*.9*(.3+smoke1)+edge1*edgeOn*(.3+heat));
    solid1=.96;`,
  pixel:`
    vec2 g=floor(cut.xy*5.+.5);
    float on2=step(.45,fract(sin(dot(g,vec2(12.9,78.2))+floor(clock*7.)*.7+roll.x*40.)*437.5));
    full=mix(deep,body,.35+.4*roll.y)*(.22+.6*key)+heated(.2+heat,deep,body,pale)*on2*(.12+.8*heat)*(side<.5?1.:.4)+pale*edge1*(.25+.7*heat);
    full+=mix(body,pale,.5)*(lamp*.9+mirror*mirror*.35);
    solid1=.95;`,
  cloth:`
    float foil=noise(skin*9.)*.4+noise(skin*23.)*.25,seams=(1.-smoothstep(.0,.012,abs(fract(cut.x*6.)-.5)/6.))+(1.-smoothstep(0.,.014,abs(fract(cut.y*2.)-.5)*.2));
    vec3 m2=normalize(n+vec3(foil-.3,noise(skin.yx*9.+3.)*.4-.2,0.)*.8);
    float gleam=hall(reflect(-e,m2));
    full=mix(deep,body,.30+.5*key)*(.18+.6*key)+mix(body,pale,.55)*(gleam*.85+gleam*gleam*.5)+pale*seams*(.10+.6*heat)+mix(body,pale,.4)*(lamp*1.2+heat*.4+edge1*.35);
    solid1=.93;`
}
