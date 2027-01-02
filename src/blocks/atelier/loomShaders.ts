import {PALETTE_COLOR_FRAG} from '../shared.js'

export const spindleShader={
  vertex:`
    varying vec2 vUv;
    void main(){
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uEnv,uIntensity,uLook,uTension;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float band=sin(vUv.y*3.14159265);
      float majorTick=smoothstep(0.82,0.97,cos(vUv.x*TAU*12.0));
      float minorTick=smoothstep(0.90,0.99,cos(vUv.x*TAU*48.0))*0.55;
      float seamLine=exp(-pow(abs(vUv.y-0.5)*7.5,2.0));
      float filigree=seamLine*0.75+(majorTick+minorTick)*band;
      float pulse=0.72+0.28*sin(vUv.x*TAU*3.0-uTime*4.5);
      float a=sat(filigree*band*pulse*(0.45+0.55*uTension)*uEnv);
      if(a<0.01)discard;
      vec3 col=rampPalette(sat(0.35+0.65*filigree),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*(1.0+0.6*majorTick),a);
    }
  `
}

export const threadShader={
  vertex:`
    attribute float aEdge;
    varying vec2 vUv;
    varying float vEdge;
    void main(){
      vUv=uv;
      vEdge=aEdge;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uTime,uPhase,uEnv,uIntensity,uLook,uHarmonics,uTension,uSnap;
    varying vec2 vUv;
    varying float vEdge;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float across=1.0-abs(vEdge*2.0-1.0);
      float core=pow(sat(across),2.4);
      float sheen=pow(sat(across),0.75)*0.45;
      float nodeWave=abs(sin(vUv.x*3.14159265*uHarmonics));
      float antinode=0.55+0.75*nodeWave*uTension;
      float travel=0.75+0.35*sin(vUv.x*22.0-uTime*14.0);
      float endFade=smoothstep(0.0,0.06,vUv.x)*smoothstep(1.0,0.93,vUv.x);
      float lum=(core*1.55+sheen)*antinode*travel*(1.0+uSnap*1.4);
      float alpha=sat(lum*endFade*uEnv);
      if(alpha<0.008)discard;
      vec3 col=rampPalette(sat(0.32+core*0.68+uSnap*0.25),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*lum,alpha);
    }
  `
}

export const needleShader={
  vertex:`
    varying vec3 vLocal;
    void main(){
      vLocal=position;
      vec4 wp=instanceMatrix*vec4(position,1.0);
      gl_Position=projectionMatrix*modelViewMatrix*wp;
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook;
    varying vec3 vLocal;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float tip=sat(0.55+0.45*abs(vLocal.y));
      vec3 col=rampPalette(sat(0.55+tip*0.45),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.9,sat(uEnv*0.95));
    }
  `
}

export const rosetteShader={
  vertex:`
    varying vec2 vUv;
    void main(){
      vUv=uv*2.0-1.0;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uSnap,uEnv,uIntensity,uLook;
    varying vec2 vUv;
    ${PALETTE_COLOR_FRAG}
    void main(){
      float r=length(vUv);
      if(r>1.0||uSnap<0.01)discard;
      float ang=atan(vUv.y,vUv.x);
      float rays=pow(abs(cos(ang*3.0)),14.0)*exp(-r*2.4);
      float crossSlash=pow(abs(cos(ang*2.0+0.52)),26.0)*exp(-r*1.6);
      float ring=exp(-pow((r-0.22-uSnap*0.58)*11.0,2.0))*(1.0-uSnap*0.65);
      float core=exp(-r*9.5)*(1.0-uSnap*0.4);
      float val=(rays*1.3+crossSlash*1.6+ring*1.4+core*1.8)*sin(uSnap*3.14159265);
      float a=sat(val*uEnv);
      if(a<0.01)discard;
      vec3 col=rampPalette(sat(0.4+val*0.5),uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.8,a);
    }
  `
}

export const dustShader={
  vertex:`
    void main(){
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
    }
  `,
  fragment:`
    uniform vec3 uShadow,uMid,uHigh;
    uniform float uEnv,uIntensity,uLook;
    ${PALETTE_COLOR_FRAG}
    void main(){
      vec3 col=rampPalette(0.82,uShadow,uMid,uHigh);
      gl_FragColor=vec4(col*uIntensity*1.6,sat(uEnv*0.88));
    }
  `
}
