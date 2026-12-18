// Value-noise and FBM GLSL chunks expecting a GLSL hash() function in scope.
export const noise2d='float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}'
export const n2='float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}'
export const fog='float fog(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}'
export const noiseGrid1d='float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float z=i.x+73.*i.y;return mix(mix(hash(z),hash(z+1.),f.x),mix(hash(z+73.),hash(z+74.),f.x),f.y);}'

export const fbm3='float fbm(vec2 p){return .57*noise(p)+.29*noise(p*2.08+17.28)+.14*noise(p*4.77);}'
export const fbmVortex='float fbm(vec2 p){return n2(p)*.57+n2(p*2.13)*.29+n2(p*4.5)*.14;}'
export const fbmRot4=(fine=true)=>`float fbm(vec2 p){mat2 m=mat2(1.61,1.39,-1.39,1.61);float v=.55*noise(p);p=m*p+seed;v+=.27*noise(p);p=m*p;v+=.13*noise(p);${fine?'v+=.05*noise(m*p);':''}return v;}`
