import {systems} from './catalog.js'
import {button,icon,label} from './instruments.js'

// Each portrait uses the same north pole, weather and light as its world
// in the flight view. A single filtered swatch provides all the terrain.
// Palette stops go from the deepest basin to the highest cloud bank.
const worlds=[
  {size:.93,tilt:-16,air:'#80d2ff',rock:'#09295b #1259a1 #2586a8 #a0bcb6 #f1f8ff',moon:[65,-24,8]},
  {size:1.04,tilt:22,air:'#ffc278',rock:'#7c342d #aa5a37 #e39d56 #f6d395 #ffe7c0',bands:3,ring:25},
  {size:.81,tilt:-30,air:'#9edcff',rock:'#1e4065 #517e9f #9fc2de #c9ecff #f8ffff',moon:[-67,-18,11]},
  {size:.93,tilt:10,air:'#ff7a42',rock:'#41171e #202032 #ff6925 #392130 #8c3730',lava:true},
  {size:.86,tilt:30,air:'#62eee0',rock:'#0b394a #117969 #73a164 #dfcd73 #effeec',moon:[-50,-47,8]},
  {size:1.06,tilt:-23,air:'#86bcff',rock:'#111742 #2d428d #546bc0 #72bada #dbf5ff',bands:5,ring:15},
  {size:.85,tilt:-10,air:'#fbc287',rock:'#52281e #934124 #c48046 #f0bf7a #ffe9ba',moon:[59,-33,12]},
  {size:1.09,tilt:17,air:'#79f2db',rock:'#122941 #116973 #2dabb2 #86d6bc #dbffef',bands:2,ring:20,moon:[66,-26,5]}
]

function terrain(id,world,i){
  const {colors,bands,lava}=world
  const stops=['R','G','B'].map((ch,j)=>{
    const values=colors.map(hex=>+(parseInt(hex.slice(1+j*2,3+j*2),16)/255).toFixed(3))
    return `<feFunc${ch} type="table" tableValues="${values.join(' ')}"/>`
  }).join('')
  const frequency=bands?'.042 .24':lava?'.084':'.048'
  return `<filter id="${id}-rock" filterUnits="userSpaceOnUse" x="-51" y="-51" width="102" height="102" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="4" seed="${19+31*i}"/>
    <feColorMatrix values="2.1 .6 0 0 -.84 2.1 .6 0 0 -.84 2.1 .6 0 0 -.84 0 0 0 0 1"/>
    <feComponentTransfer>${stops}</feComponentTransfer>
  </filter>`
}

function climate({bands,lava,colors},i){
  if(bands){
    const belts=Array.from({length:11},(_,j)=>{
      const y=j*8-40,k=bands+Math.cos(j*2.7)*3
      return `<path d="M-50 ${y}Q4 ${y+k*2} 50 ${y}" stroke="${colors[j%5]}" stroke-width="${1+j%4}"/>`
    }).join('')
    const wind=i===7
      ? '<path d="M-39-31Q5-6 44-23M-45-24Q-24-11 0-15T49-11" fill="none" stroke="#92ffdd" stroke-width="2" opacity=".57"/>'
      : `<g transform="translate(${i===5?'-17 -19':'16 6'}) rotate(-4)" opacity=".68">
        <ellipse rx="12" ry="5" fill="${colors[4]}"/>
        <ellipse rx="10" ry="4" fill="${colors[0]}"/>
        <ellipse rx="7" ry="2.7" fill="${colors[2]}"/>
      </g>`
    return `<g opacity=".42" fill="none">${belts}</g>${wind}`
  }
  if(lava)return `<g fill="none" stroke="#ffaf52" stroke-width="1.25" opacity=".8">
    <path d="M-22-48-28-26-17-23-18-19 1-13 12-20 24-19 37-30M-53 7-20 6-16 1-7 6 8 4 15 11 19 24 31 28 40 34"/>
    <path stroke-width=".76" d="M-30-28-17-4-7 6-11 20-6 28-14 49M1-13 8 4 16 3 21-1 35 5 45 4"/>
  </g>`
  const clouds=i===0||i===4
  if(clouds)return `<g fill="none" transform="rotate(${i===0?0:-98})" stroke="#e8ffff" opacity=".38">
    <path stroke-width="3" d="M-41-22Q-10-49 13-38T50-13M-24 36Q-47 15-32 6Q-25 2-23 8T-31 13"/>
    <path d="M-46-17Q-5-54 26-29M-3-7Q13 7 28-4T45-6M-29 36Q-48 21-39 6"/>
  </g>`
  return `<g transform="rotate(${i===2?0:72})" stroke="#fff4dd" stroke-width="1" fill="#171d27" opacity=".27">
    <ellipse cx="22" cy="-13" rx="8" ry="7"/><circle cx="7" cy="-4" r="3"/>
    <ellipse cx="-24" cy="21" rx="10" ry="7"/><ellipse cx="-31" cy="3" rx="3" ry="4"/>
  </g>`
}

function belt({ring,air},front){
  if(!ring)return ''
  return [[74,10,.39],[63,6,.47],[82,1.5,.76],[69,1,.62]].map(([r,width,alpha])=>{
    const d=`M-${r} 0A${r} ${ring*r/74} 0 0 ${front?0:1} ${r} 0`
    return `<path d="${d}" stroke="${width===1?'#fff5da':air}" opacity="${alpha}" stroke-width="${width}" fill="none"/>`
  }).join('')
}

function portrait(world,i){
  const id='sf-sphere-'+i,{air,tilt,moon,colors}=world
  const satellite=moon?`<circle cx="${moon[0]}" cy="${moon[1]}" r="${moon[2]}" fill="url(#${id}-satellite)" />`:''
  return `<svg class="sf-sphere" viewBox="-98 -98 196 196" aria-hidden="true">
    <defs>
      ${terrain(id,world,i)}
      <clipPath id="${id}-limb"><circle r="50"/></clipPath>
      <radialGradient id="${id}-night" cx="77%" cy="17%" r="80%">
        <stop stop-color="#fffde7" stop-opacity=".36"/><stop offset=".31" stop-color="${air}" stop-opacity="0"/>
        <stop offset=".59" stop-color="#020819" stop-opacity=".32"/><stop offset=".72" stop-color="#010717" stop-opacity=".83"/>
        <stop offset="1" stop-color="#020616" stop-opacity=".96"/>
      </radialGradient>
      <radialGradient id="${id}-air"><stop offset=".77" stop-color="${air}" stop-opacity="0"/>
        <stop offset=".94" stop-color="${air}" stop-opacity=".14"/><stop offset="1" stop-color="${air}" stop-opacity=".67"/>
      </radialGradient>
      <radialGradient id="${id}-satellite" cx="81%" cy="17%" r="80%">
        <stop stop-color="#fff8d8"/><stop offset=".42" stop-color="#8996a6"/><stop offset=".69" stop-color="#1b3148"/>
        <stop offset="1" stop-color="#030a17"/>
      </radialGradient>
    </defs>
    <g transform="rotate(${tilt})">
      ${belt(world,false)}
      <g clip-path="url(#${id}-limb)">
        <circle r="50" filter="url(#${id}-rock)" fill="${colors[1]}"/>
        ${climate(world,i)}
        <circle r="50" fill="url(#${id}-night)"/>
        <circle r="50" fill="url(#${id}-air)"/>
        ${world.ring?`<path d="M-71 0A71 ${world.ring+5} 0 0 0 71 0" stroke="#03081b" stroke-width="3" fill="none" opacity=".32"/>`:''}
      </g>
      <path d="M-21-45.5A50 50 0 0 1 50 0" fill="none" stroke="${air}" stroke-width="1.5" opacity=".9"/>
      ${belt(world,true)}
    </g>
    ${satellite}
  </svg>`
}

const portraits=worlds.map((world,i)=>portrait({...world,colors:world.rock.split(' ')},i))

// A lane bends away from the adjacent column. The route and each hit
// target use the same normalized positions, even on a narrow phone.
function lane(i,cleared){
  const [x,y]=systems[i-1].at,[a,b]=systems[i].at
  const bulge=[0,-9,4,8,-3,-9,4,8][i]
  const midX=(x+a)/2+(Math.abs(y-b)>20?bulge:0)
  const midY=(y+b)/2+(Math.abs(y-b)>20?0:bulge)
  const status=i===cleared?'sf-next-hop':i<cleared?'sf-flown':''
  return `<path class="${status}" d="M${x} ${y}Q${midX} ${midY} ${a} ${b}"/>`
}

export function starChart(index,cleared){
  let route='',nodes=''
  for(const [i,sys] of systems.entries()){
    if(i)route+=lane(i,cleared)
    const [x,y]=sys.at
    const status=i<cleared?'cleared':i>cleared?'locked':'available'
    const hint=sys.name+' · '+label(status,i>cleared?{name:systems[i-1].name}:undefined)
    const badge=icon(i<cleared?'check':i>cleared?'lock':'logo')
    const name=`<span class="sf-place">${badge}${sys.name}</span>`
    const style='sf-world '+status+(y<50?' sf-north':'')
    const {size,air}=worlds[i]
    nodes+=`<div class="sf-waypoint" style="--sf-x:${x}%;--sf-y:${y}%;--sf-size:${size};--sf-rim:${air}">
      ${button('system',portraits[i]+name,{value:i,style,pressed:i===index,hint})}</div>`
  }
  return `<div class="sf-atlas sf-window"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><g>${route}</g></svg>${nodes}</div>`
}
