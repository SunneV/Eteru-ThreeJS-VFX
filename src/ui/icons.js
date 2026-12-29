const paths={
  pencil:'m15 5 4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  select:'M5 3l14 10-7 1-3 7Z',
  move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3',
  rotate:'M4 10a8 8 0 1 1 2 8M4 4v6h6M10 12h4M12 10v4',
  scale:'M3 13v8h8v-8ZM12 3h9v9M21 3 11 13M3 8V3h4M16 21h5v-4',
  path:'M3 16h5v5H3zM16 3h5v5h-5zM5 16C5 1 19 23 19 8',
  mannequin:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3 10h18M9 10l1 5-3 7M15 10l-1 5 3 7',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  hiddenEye:'M3 3l18 18M10 5C16 4 21 9 22 12l-3 4M6 6l-4 6c3 5 9 9 15 6M9 9a4 4 0 0 0 6 6',
  solo:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8l6 4-6 4Z',
  up:'M5 12l7-7 7 7M12 5v15',
  down:'M5 12l7 7 7-7M12 19V4',
  sound:'M3 9v6h4l5 4V5L7 9ZM15.5 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12',
  mist:'M3 7h8a2 2 0 1 0-2-2M6 12h13a2 2 0 1 0-2-2M3 17h10a2 2 0 1 1-2 2M17 17h4',
  cube:'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10m-5-17 9 5',
  video:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
  alpha:'M3 3h18v18H3zM3 12h18M12 3v18M3 9l6-6m-2 9 5-5m0 11 6-6m-2 9 5-5',
  folder:'M3 18V5h7l2 3h7v3M3 19l3-8h16l-3 8z',
  link:'M10 14l4-4M7 12l-2 2a4 4 0 0 0 6 6l3-3M17 12l2-2a4 4 0 0 0-6-6l-3 3',
  grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
  rail:'M3 4h18v16H3zM12 4v16m3-12h3m-3 4h3m-3 4h3',
  backFrame:'M5 5v14M19 5 9 12l10 7V5z',
  nextFrame:'M19 5v14M5 5l10 7-10 7V5z',
  loopRange:'M4 20V4m16 0v16M7 8h7a3 3 0 0 1 0 6H8m3-3-3 3 3 3',
  shuffle:'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-1 4-3M14 9c1-2 2-3 4-3h3m-4-4 4 4-4 4',
  pulse:'M2 12h5l3-9 4 18 3-9h5',
  copy:'M5 16H3V3h13v2M8 8h13v13H8z',
  layers:'m2 8 10-5 10 5-10 5L2 8Zm0 4 10 5 10-5M2 16l10 5 10-5',
  repeat:'M3 11V9a4 4 0 0 1 4-4h13l-3-3m3 3-3 3M21 13v2a4 4 0 0 1-4 4H4l3 3m-3-3 3-3',
  chevron:'M6 9l6 6 6-6',
  left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
  undo:'M9.5 5.5 3 12l6.5 6.5M3 12h12a6 6 0 0 1 6 6',
  redo:'m14.5 5.5 6.5 6.5-6.5 6.5M21 12H9a6 6 0 0 0-6 6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  plus:'M4 12h16M12 4v16',minus:'M4 12h16',
  full:'M3 9V4h5M16 4h5v5M3 15v5h5m8 0h5v-5',
  exit:'M8 3v5H3m13-5v5h5M3 16h5v5m8 0v-5h5',
  turn:'M3 3h7v13H3zM13 14h8v7H8M14 4a6 6 0 0 1 6 6m-2.6-2.4L20 10.2l2.6-2.6',
  restart:'M3 10a9 9 0 1 1 2.5 8M3 4v6h6',
  close:'m6 6 12 12M6 18 18 6',
  search:'M16 16l5 5M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0',
  help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM9.1 8.8C9.5 5 15 5.5 15 9c0 2.5-3 2.3-3 5m0 3h.01',
  info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 11v6M12 7.2h.01',
  flag:'M5 22V3m0 1c5-3 9 3 15 0v10c-6 3-10-3-15 0',
  star:'m12 2 3.04 6.42 7.06.87-5.22 4.93 1.33 7-6.21-3.49-6.21 3.49 1.33-7L1.9 9.29l7.06-.87z',
  check:'m4 12 5 5L20 6',
  wind:'M3 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-2.8-4M5 16h9a3 3 0 1 1-3 3',
  focus:'M2 12h5m10 0h5M12 2v5m0 10v5M20 12a8 8 0 1 0-16 0 8 8 0 0 0 16 0M12 12h.01',
  eye:'M2 12Q12-4 22 12 12 28 2 12ZM15.2 12a3.2 3.2 0 1 0-6.4 0 3.2 3.2 0 0 0 6.4 0',
  off:'M3 3l18 18M6 6.5Q3 9 2 12q5.5 9 14 6.5M10 4.5q7-1 12 7.5l-2 3',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 3 3 4-6 6 7M8 8h.1',
  code:'M7 6l-6 6 6 6M17 6l6 6-6 6m-3-15-4 18',
  file:'M14 2H5v20h14V7ZM14 2v6h5M9 13h6m-6 4h4',
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m-4 6h4m10-6h4m-4 6h4',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  save:'M3 3h14l4 4v14H3zM7 3v6h9V3M7 21v-8h10v8',
  zip:'M4 3h16v5H4zM5 8v13h14V8m-9 4h4',
  library:'M3 4h5v16H3zM8 7h5v13H8zM14 6.4l4-1.1 3.9 14-3.9 1.1zM3 8h5m0 8h5',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  graph:'M2 4h7v5H2zM15 4h7v5h-7zM8.5 15h7v5h-7zM9 6.5h6M5.5 9v3.5h13V9M12 12.5V15',
  tracks:'M3 4h10v4H3zM9 10h12v4H9zM5 16h9v4H5z',
  bug:'M8 9a4 4 0 0 1 8 0M7 9h10v6a5 5 0 0 1-10 0zM12 10v10M3 7l4 3m14-3-4 3M2.5 14H7m10 0h4.5M4 20.5 7.6 17m12.4 3.5L16.4 17',
  plug:'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v4',
  plan:'M9 5h12M9 12h12M9 19h12M3.5 5h.1m-.1 7h.1m-.1 7h.1',
  keyboard:'M2 6h20v12H2zM6 10h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M7.5 14h9',
  wand:'m4 20 10.5-10.5m0 0 2.5-2.5 3 3-2.5 2.5m-3-3 3 3M15 3v2m0 8v2m-5-6H8m14 0h-2'
}
export function icon(name,filled=false) {
  let inner='<path d="'+paths[name]+'"/>'
  if(name==='dice')inner='<g transform="rotate(-16 12 12)"><rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3.1" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></g>'
  if(name==='pause')inner='<path fill="currentColor" stroke="none" d="M5 4Q5 3 6 3H9Q10 3 10 4V20Q10 21 9 21H6Q5 21 5 20ZM14 4Q14 3 15 3H18Q19 3 19 4V20Q19 21 18 21H15Q14 21 14 20Z"/>'
  if(name==='play')inner='<path d="M6 4 20 12 6 20z" fill="currentColor"/>'
  return '<svg class="ico ico-'+name+'" viewBox="0 0 24 24" fill="'+(filled?'#f7b731':'none')+'" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+inner+'</svg>'
}

export function compass(){
  let marks=''
  for(let i=0;i<32;i++)marks+='<path d="M40 11v'+(i%4?3:6)+'" stroke="#996f43" stroke-width="'+(i%4?1:1.75)+'" transform="rotate('+i*11.25+' 40 40)"/>'
  return '<svg viewBox="0 0 80 80" class="compass" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#f3d9a1" stroke="#735637" stroke-width="1.7"/><circle cx="40" cy="40" r="35.5" fill="#fff7df" stroke="#fffbeb" stroke-width="2.5"/><circle cx="40" cy="40" r="32" fill="#fff5da" stroke="#c69e68"/><g id="rose">'+marks+'<path d="m22 22 18 12 18-12-12 18 12 18-18-12-18 12 12-18Z" fill="#ecd7ad"/><path fill="#fff5da" d="M33 8h14v14H33z"/><text x="40" y="20" text-anchor="middle" fill="#725437" font-family="Georgia,serif" font-size="12" font-weight="bold">N</text></g><g id="needle"><path d="M40 16 47 40 40 64 33 40Z" fill="#2b5b54" stroke="#412d22" stroke-width="1.35"/><path d="m40 17 6 23H34Z" fill="#db5839"/><path d="M40 18 34 40H40Z" fill="#ffb059"/><path d="M40 62 46 40H40Z" fill="#63978b"/><circle cx="40" cy="40" r="4" fill="#ffdc79" stroke="#513e24" stroke-width="1.6"/></g></svg>'
}

// A small set of engraved silhouettes for the cinematic workspace.
const glyphs={
  book:'M4 10Q15 7 24 14Q33 7 44 10V37Q33 35 24 41Q15 35 4 37ZM24 14V41M9 16Q15 15 20 19M9 21Q15 20 20 24M9 26Q15 25 20 29M35 14L37 21L42 23L37 25L35 32L33 25L28 23L33 21Z',
  sliders:'M10 6V16M10 23V42M24 6V28M24 35V42M38 6V11M38 18V42M10 15L15 20L10 25L5 20ZM24 26L29 31L24 36L19 31ZM38 9L43 14L38 19L33 14Z',
  palette:'M25 42C12 42 5 35 5 24C5 12 13 5 25 5C35 5 43 12 43 20C43 28 38 29 32 28C26 27 24 29 27 34C31 39 30 42 25 42ZM11 24a2.1 2.1 0 1 1 4.2 0a2.1 2.1 0 1 1-4.2 0M15 15a2 2 0 1 1 4 0a2 2 0 1 1-4 0M24 12a2 2 0 1 1 4 0a2 2 0 1 1-4 0M32 18a2 2 0 1 1 4 0a2 2 0 1 1-4 0',
  wand:'M7 39L25 20L29 24L10 42ZM17 14L26 12L30 3L33 12L43 15L34 19L31 28L27 19ZM7 9V17M3 13H11M38 30V42M32 36H44M21 25L24 28',
  wind:'M4 21H32C45 21 45 7 36 7C31 7 29 10 29 13M8 15H18C24 15 24 6 18 7M7 27H38M14 33H25C34 33 33 42 26 42C23 42 21 40 21 38',
  island:'M3 38L19 9L25 20L31 13L45 38ZM11 24L17 21L21 24L24 19M20 38L31 19L34 26L38 25M8 42H40M31 6H42M38 10H44',
  layers:'M24 4L44 15L24 26L4 15ZM4 23L24 34L44 23M4 31L24 42L44 31',
  fire:'M22 44C10 43 4 33 12 20C13 26 16 28 17 26C15 16 27 13 22 3C37 10 28 20 35 21Q39 19 37 15C49 33 35 44 25 44C32 39 31 33 25 26Q25 32 20 34Q16 38 22 44Z',
  drop:'M24 4C24 4 8 21 8 29A16 15 0 0 0 40 29C40 21 24 4 24 4M14 28Q14 36 22 38',
  spark:'M24 3L27 19L38 11L30 21L45 24L30 27L37 37L27 30L24 45L21 30L11 37L18 27L3 24L18 21L11 11L21 19Z',
  sword:'M12 32L33 7L42 6L41 15L17 36M11 26L23 38M17 31L35 13M14 34L6 42L4 40L12 32',
  bolt:'M30 3L8 28H23L18 45L40 19H25Z',
  portal:'M40 24C40 35 33 44 24 44S8 35 8 24S15 4 24 4S40 13 40 24ZM25 9C10 9 9 38 23 38Q33 38 33 25Q32 17 24 18Q19 19 21 25',
  wing:'M24 24Q14 5 4 7Q2 22 13 25C2 29 10 47 20 37L24 29L28 37C38 47 46 29 35 25Q46 22 44 7Q34 5 24 24ZM24 21V36M24 22Q23 15 19 12M24 22Q25 15 29 12M13 25L21 26M35 25L27 26',
  leaf:'M10 37C1 15 17 15 40 5Q42 47 10 37ZM5 43L32 16M16 32L16 24M23 25L29 25',
  snow:'M24 3V45M6 14L42 34M6 34L42 14M18 7L24 13L30 7M18 41L24 35L30 41M7 22L15 19L13 11M35 37L33 29L41 26M7 26L15 29L13 37M35 11L33 19L41 22',
  shield:'M24 4L41 10Q42 35 24 44Q6 35 7 10ZM24 11L34 15Q34 31 24 36Z',
  camera:'M4 15H14L18 8H30L34 15H44V39H4ZM32 27A8 8 0 1 1 16 27A8 8 0 1 1 32 27M38 20H38.5M27 27A3 3 0 1 1 21 27',
  film:'M4 10H44V38H4ZM4 17H44M4 31H44M11 10V17M19 10V17M28 10V17M36 10V17M11 31V38M19 31V38M28 31V38M36 31V38M21 20L28 24L21 28Z',
  gem:'M24 4L41 16L24 44L7 16ZM7 16H41M24 4L17 16L24 44L31 16Z',
  sun:'M35 24a11 11 0 1 1-22 0a11 11 0 1 1 22 0M24 4V9M24 39V44M4 24H9M39 24H44M9 9L13 13M35 35L39 39M9 39L13 35M35 13L39 9',
  moon:'M36 34Q17 33 18 6C-4 14 6 45 25 42Q37 42 43 32ZM33 5L35 12L41 14L35 16L33 23L31 16L25 14L31 12Z',
  heart:'M24 42L8 27C-4 14 15 0 24 15C35 0 51 15 40 27ZM8 24H16L20 19L25 31L30 24H40',
  smoke:'M6 40H40M10 35Q3 30 13 22Q20 16 15 11M20 35Q12 28 23 20Q32 12 24 4M30 35Q24 29 34 22Q39 18 37 12',
  stones:'M7 19L16 7L30 10L35 20L43 25L40 38L18 41L5 33ZM7 19L15 24L35 20M15 24L18 41M16 7L23 15L30 10'
}
export function engraving(name){
  return '<svg class="etch etch-'+name+'" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(glyphs[name]||glyphs.spark)+'"/></svg>'
}
export function socialBadge(name){
  if(name==='github'){
    return '<svg class="socialIco socialIco-github" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" fill="currentColor"/><path fill="var(--mark-cut,#0e1014)" d="M8.8 22v-2.7c-4 .8-3.7-2.1-5.3-3.1-.7-.5.2-.8.9-.5 1.8.6 1.8 3.2 4.5 2 .1-.8.4-1.3.8-1.6-3.4-.4-5.4-1.8-5.4-5.5 0-1.3.5-2.4 1.4-3.3-.4-1.1-.3-2.3.1-3.1 1.4-.1 2.8.8 3.6 1.3a14 14 0 0 1 5.2 0c.8-.5 2.2-1.4 3.6-1.3.4.8.5 2 .1 3.1.9.9 1.4 2 1.4 3.3 0 3.7-2 5.1-5.4 5.5.6.5.9 1.3.9 2.5V22Z"/></svg>'
  }
  if(name==='x'){
    return '<svg class="socialIco socialIco-x" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor"/><path d="M6.8 6.8 17.2 17.2" stroke="var(--mark-cut,#0e1014)" stroke-width="2.65" stroke-linecap="round"/><path d="M17.2 6.8 6.8 17.2" stroke="var(--mark-cut,#0e1014)" stroke-width="1.55" stroke-linecap="round"/></svg>'
  }
  return '<svg class="socialIco socialIco-yt" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.8" width="20" height="14.4" rx="4.2" fill="currentColor"/><path d="M10.1 8.9 15.8 12 10.1 15.1Z" fill="var(--mark-cut,#0e1014)"/></svg>'
}
