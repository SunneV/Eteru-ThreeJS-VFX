import {t} from '../i18n/runtime.js'
import {escapeHtml as esc,translatedHtml as th} from './dom.js'
import {games} from './games.js'
import {icon} from './icons.js'

// The frigate is an actual shipyard portrait. Paint the distant planet and
// split its rings at the horizon, keeping the chooser independent of WebGL.
function ringedPlanet(){
  return `<svg class="gameSky" viewBox="0 0 720 510" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="gameSun" cx="30%" cy="25%" r="73%">
        <stop stop-color="#ffebbc"/><stop offset=".27" stop-color="#e4a95c"/>
        <stop offset=".55" stop-color="#965b44"/><stop offset="1" stop-color="#33253e"/>
      </radialGradient>
      <radialGradient id="gameNight" cx="17%" cy="23%" r="75%">
        <stop stop-color="#fae7ad" stop-opacity=".41"/><stop offset=".59" stop-color="#653742" stop-opacity="0"/>
        <stop offset=".79" stop-color="#191b30" stop-opacity=".86"/><stop offset="1" stop-color="#102035"/>
      </radialGradient>
      <radialGradient id="gameGlow">
        <stop stop-color="#f8c892" stop-opacity=".68"/><stop offset="1" stop-color="#fc8851" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gameCorona" x2="1" y2="1">
        <stop stop-color="#fff5c3"/><stop offset=".52" stop-color="#fbba84" stop-opacity=".71"/>
        <stop offset=".88" stop-color="#5a6587" stop-opacity=".36"/>
      </linearGradient>
      <linearGradient id="gameDust">
        <stop stop-color="#7e6a76" stop-opacity=".21"/><stop offset=".23" stop-color="#eac6a0"/>
        <stop offset=".76" stop-color="#eaae79"/><stop offset="1" stop-color="#725b67" stop-opacity=".4"/>
      </linearGradient>
      <pattern id="gameStars" width="157" height="117" patternUnits="userSpaceOnUse" fill="#e1f3ff">
        <circle cx="7" cy="12" r="1"/><circle cx="58" cy="40" r=".72"/><circle cx="106" cy="25" r="1.28"/>
        <circle cx="16" cy="86" r=".74"/><circle cx="133" cy="92" r=".94"/><circle cx="77" cy="79" r="1.16"/>
        <path opacity=".6" d="M92 57h1v1h-1zm18 43h1v1h-1zM31 34h1v1h-1zm91 13h1v1h-1z"/>
      </pattern>
      <clipPath id="gameHorizon"><circle r="159"/></clipPath>
    </defs>
    <path d="M0 0h720v510H0z" fill="url(#gameStars)" opacity=".74"/>
    <g fill="#e5f3ff">
      <path d="M119 62l1.5 9L129 73l-8.5 1-1.5 9-1.6-9-9-1 9-2z"/>
      <path d="M653 302l1 7 6 1-6 1-1 7-1-7-7-1 7-1z"/>
      <circle cx="267" cy="107" r="2"/><circle cx="51" cy="191" r="1.8"/>
    </g>
    <ellipse cx="451" cy="21" rx="211" ry="206" fill="url(#gameGlow)"/>
    <g transform="translate(537 103) rotate(-23)">
      <g fill="none" stroke="url(#gameDust)">
        <ellipse rx="292" ry="62" stroke-width="14" opacity=".53"/>
        <ellipse rx="315" ry="70" stroke-width="4"/><ellipse rx="329" ry="77" stroke-width="2"/>
      </g>
      <circle r="159.5" stroke="url(#gameCorona)" stroke-width="3" fill="none"/>
      <g clip-path="url(#gameHorizon)">
        <circle r="159" fill="url(#gameSun)"/>
        <g fill="none">
          <path stroke="#fde2a3" stroke-width="14" opacity=".57" d="M-174-69Q-2-2 176-74M-179 4Q5 78 172 9"/>
          <path stroke="#973e2f" stroke-width="8" opacity=".4" d="M-171-48Q-12 8 179-41M-170-107Q2-49 167-108"/>
          <path stroke="#6b3b40" stroke-width="6" opacity=".49" d="M-175-16Q14 43 171-12M-176 31Q4 98 180 38"/>
          <path stroke="#ffe0a2" stroke-width="3" opacity=".68" d="M-167-41Q-5 19 171-34M-164 22Q14 90 179 28"/>
          <path stroke="#39182b" stroke-width="11" opacity=".37" d="M-170 61Q-5 137 171 71"/>
        </g>
        <circle r="159" fill="url(#gameNight)"/>
      </g>
      <g stroke="url(#gameDust)" fill="none">
        <path stroke-width="14" opacity=".87" d="M-292 0A292 62 0 0 0 292 0"/>
        <path stroke-width="4" d="M-315 0A315 70 0 0 0 315 0"/>
        <path stroke-width="2" d="M-329 0A329 77 0 0 0 329 0"/>
      </g>
    </g>
  </svg>`
}

const survivalArt='<img class="gameArena" src="./assets/stills/studio/survival.png" width="720" height="510" alt="">'
const starfieldArt=()=>'<span class="gameOrbit">'+ringedPlanet()+
  '<span class="gameJets"></span>'+
  '<img class="gameFrigate" src="./assets/stills/studio/starfield.webp" alt=""></span>'

export function gamesCover(){
  return '<span class="gameCover" aria-hidden="true">'+survivalArt+starfieldArt()+'</span>'
}

export function gameChooser(){
  return '<div class="gameTiles">'+games.map(game=>{
    const {key,title,summary}=game
    const picture=key==='survival'?survivalArt:starfieldArt()
    return `<button type="button" class="gameTile" data-act="workspace:${key}"
      aria-labelledby="title-${key} play-${key}" aria-describedby="hint-${key}">
      <span class="gamePoster" aria-hidden="true">${picture}</span>
      <span class="gameCopy"><strong id="title-${key}">${esc(title)}</strong>
        <small id="hint-${key}">${esc(t(summary))}</small>
        <span class="gamePlay" id="play-${key}">${icon('play')}<span>${th('workspace.playGame')}</span></span>
      </span>
    </button>`
  }).join('')+'</div>'
}

export function localizeGames(dialog){
  for(const game of games){
    const button=dialog.querySelector('[data-act="workspace:'+game.key+'"]')
    button.querySelector('small').textContent=t(game.summary)
    button.querySelector('.gamePlay span').textContent=t('workspace.playGame')
  }
  for(const key of ['home','close']){
    const button=dialog.querySelector('[data-act="'+key+'"]')
    button.title=t('common.'+key)
    button.setAttribute('aria-label',button.title)
  }
}
