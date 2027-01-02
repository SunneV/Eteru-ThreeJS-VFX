import {t} from '../i18n/runtime.js'
import {button} from './markup.js'
import {renderIcon as icon} from './icons.js'

// Phones start here: one large button that a thumb cannot miss. Its tap is
// also what a browser needs before it allows full screen and sound.
const steps=()=>`<ol>
    <li>${icon('share')}<span>${t('survivalMenu.installShare')}</span></li>
    <li>${icon('addHome')}<span>${t('survivalMenu.installAdd')}</span></li>
    <li><img width="22" height="22" src="./assets/dummy.svg" alt=""><span>${t('survivalMenu.installOpen')}</span></li></ol>`
export const installHelp=()=>`<details class="svInstall"><summary>${t('survivalMenu.installTitle')}</summary>${steps()}</details>`

// The button names the way the screen will turn.
export const turnButton=upright=>button('turn',t(upright?'survivalMenu.sideways':'survivalMenu.upright'))

export const welcome=(touch,upright?)=>`<div class="svWelcome">
  <header><small class="svTag">Eteru</small><h1>${t('survival.title')}</h1></header>
  ${touch.install?'<section class="svInstall"><b>'+t('survivalMenu.installTitle')+'</b>'+steps()+'</section>':''}
  <div class="svStart">${button('start',t('survivalMenu.play'),'svPrimary')}
    ${touch.turns?turnButton(upright):''}
    ${button('heroes',t('survivalMenu.prepare'))}</div></div>`
