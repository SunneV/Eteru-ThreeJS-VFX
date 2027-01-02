// Different latitudes of the light field turn at independent speeds. Depth
// is preserved when the camera moves across the shaft or below the seal.
export function empowerLight(draw,{is,toon,detail}){
  if(!toon){
    const upper=is(0,3,5,8,12,13)
    draw('diffused light',detail>.61?23:11,4,`
      float phi=delta+tempo*(.13+.036*d);
      float radius=(.39+b*1.41)*launch;
      float y=u*(${upper?'5.57+1.34*d':'2.41+1.36*d'});
      float arc=(.16+.38*c)*sin(3.14159*u);
      vec2 axis=polar(phi+.23*sin(u*3.1+t*.47+delta)*force);
      pos.y=.045+y;
      pos.xz=axis*(radius*(1.-.33*u)+arc*.69)+wind*.0091*y*y;
      pos.xz+=polar(phi+1.57)*w*(.19+.23*u+.38*d);
      life=vec4((.41+.36*sin(t*1.69+delta)+.27*c),u,w,a);
    `,`
      float h=life.y;
      float shaft=exp(-life.z*life.z*3.97)*(1.-smoothstep(.76,1.,abs(life.z)));
      float v0=air(vec2(life.z*4.3+life.w*214.,h*1.82-t*.37));
      float vapor=air(vec2(life.z*9.3+v0*1.76,h*3.46-t*.61+life.w*27.));
      float height=pow(max(0.,sin(pi*h)),.72);
      alpha=height*shaft*(.018+.12*vapor+.12*release)*smoothstep(.13,.74,v0);
      col=mix(mid,tip,smoothstep(.35,.99,v0)*.62)*(.57+.59*vapor);
    `,{divisions:detail>.61?16:9})
  }

  // Diffuse energy column and distant ghost light, kept separate from
  // hard ribbon highlights so low-bloom exports preserve the silhouette.
  draw('light',2,4,`
    float h=.49+.51*launch;
    pos.y=j<.5?2.16*h:.21;
    offset=position.xy*(j<.5?vec2(2.07,2.4):vec2(2.34,.38))*h;
    life=vec4(1.,j,a,b);
  `,`
    float y=length(q);
    float field=pow(max(.0,1.-y),2.6);
    float flare=exp(-abs(q.y)*41.)*exp(-abs(q.x)*3.2);
    alpha=.19*field+.19*release*flare;
    if(style==3.)alpha*=.26;
    col=mid*(.76+release);
  `)
}

export function empowerParticles(draw,{is,amount,cinematic,natural,paint,eco}){
  const power=is(1,2,8,14)?638:386
  const factor=cinematic?1:natural?.82:paint?.42:.23
  draw('particles',power*amount*factor*(eco?.71:1),9,`
    float u0=fract(a+t*(.24+.32*d));
    float alpha=smoothstep(.0,.11,u0)*(1.-smoothstep(.72,1.,u0));
    float h=u0;
    float radius=.51+1.61*c;
    float angle=delta+u0*3.1+t*.83;
    ${is(0,3)?'h=1.-u0;':''}
    ${is(7,14)?'radius*=1.-u0;h=.12+u0*.39;':''}
    ${is(2,11)?'angle+=u0*5.8+t*1.68;radius=1.27+.79*b;':''}
    ${is(1,8,9)?'radius*=.69+phase*.91;':''}
    pos=vec3(0.,.042+4.89*h,0.);
    pos.xz=polar(angle)*radius*launch;
    pos.xz+=wind*(.11+.4*f)*u0*u0;
    pos.xz+=polar(14.*u0+delta)*.18*force;
    float scale=.014+.052*pow(e,5.);
    scale*=style>1.5?1.71:1.;
    float tail=style<1.6?(1.+d*4.71):1.;
    ${is(4)?'if(j<24.){tail=1.;scale=.114;}':''}
    offset=rot(.28*sin(delta+t))*position.xy*vec2(1.,tail)*scale;
    life=vec4(alpha,u0,j,c);
  `,`
    float r=length(q);
    float star=abs(q.x*q.y)*31.+r;
    float glint=1.-smoothstep(.31,.9,star);
    float body=length(q-vec2(0.,clamp(q.y,-.35,.2)));
    float center=.36*exp(-r*r*4.8)+.68*exp(-body*body*8.6);
    alpha=center+.46*glint;
    if(style==3.)alpha=step(abs(q.x)+abs(q.y),.69);
    if(style==2.)alpha=glint;
    ${is(4)?'if(life.z<24.)alpha=1.-smoothstep(.12,.27,min(abs(q.x),abs(q.y)));':''}
    col=ramp(.39+.61*life.w+.13*glint)*1.84;
  `)
}
