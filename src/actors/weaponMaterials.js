import * as T from 'three'

// Share finish descriptions. Every weapon owns its actual Three.js materials,
// including repeated parts such as the two guard pieces and collar ferrules.
const standard={
  steel:{color:0xc8d2e2,metalness:.86,roughness:.24},
  darkSteel:{color:0x2a3140,metalness:.75,roughness:.38},
  trim:{color:0xd8a64e,metalness:.82,roughness:.28},
  bowString:{color:0xffe7ac}
}
const crescent={
  shaft:{color:0x6c1424,roughness:.24,metalness:.28,clearcoat:.75,clearcoatRoughness:.2},
  gold:{color:0xf0be4a,metalness:.86,roughness:.22},
  ruby:{color:0xff4d6d,emissive:0xff1a3c,emissiveIntensity:2.6,roughness:.12,metalness:.1},
  ribbon:{color:0xd81c2e,emissive:0x4a0810,emissiveIntensity:.25,roughness:.55,side:T.DoubleSide}
}
const crystal={
  shaft:{color:0x323b4d,metalness:.84,roughness:.28},
  setting:{color:0xc9d6ea,metalness:.9,roughness:.2},
  jewel:{color:0x78f0ff,emissive:0x1cb5ff}
}
const violet={
  shaft:{color:0x3a261c,metalness:.2,roughness:.68},
  setting:{color:0x7b4fc8,metalness:.3,roughness:.5},
  jewel:{color:0xb89cff,emissive:0x7250ff}
}

const defaultColors={shadow:'#1b2234',body:'#8fa8c8',highlight:'#ffd888'}
export function weaponColors(colors){
  if(colors==null)return defaultColors
  const [shadow,body,highlight]=colors
  return {shadow,body,highlight}
}

export const steel=()=>new T.MeshStandardMaterial(standard.steel)
export const darkSteel=()=>new T.MeshStandardMaterial(standard.darkSteel)
export const goldTrim=()=>new T.MeshStandardMaterial(standard.trim)
export const bowString=()=>new T.LineBasicMaterial(standard.bowString)
export const handle=({shadow})=>new T.MeshStandardMaterial({color:shadow,metalness:.15,roughness:.78})
export const accent=({body,highlight})=>new T.MeshStandardMaterial({
  color:highlight,emissive:body,emissiveIntensity:2.2,roughness:.15,metalness:.1
})

export function crescentMaterials(){
  return {
    shaftMat:new T.MeshPhysicalMaterial(crescent.shaft),
    goldMat:new T.MeshStandardMaterial(crescent.gold),
    rubyMat:new T.MeshStandardMaterial(crescent.ruby),
    ribbonMat:new T.MeshStandardMaterial(crescent.ribbon)
  }
}

export function crystalMaterials({highlight}){
  // The accent can be a CSS string, numeric sRGB or a Color. Match Three's
  // color conversion without constructing a disposable glow material.
  const isViolet=new T.Color(highlight).getHexString()==='c070ff'
  const finish=isViolet?violet:crystal
  return {
    isViolet,
    ironMat:new T.MeshStandardMaterial(finish.shaft),
    silverMat:new T.MeshStandardMaterial(finish.setting),
    crystalMat:new T.MeshPhysicalMaterial({
      ...finish.jewel,emissiveIntensity:2.3,roughness:.1,metalness:.15,clearcoat:.9
    })
  }
}
