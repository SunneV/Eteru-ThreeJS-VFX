import {SCENES} from '../catalog/scenes.js'

const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

export function renderSceneCatalogHtml(){
  const cards=SCENES.map(sc=>{
    const swatches=sc.palette.map(c=>`<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')
    const actorPills=sc.actors.map(a=>`<span class="scBadge">${esc(a.side)}: ${esc(a.label)}</span>`).join('')
    const chapters=(sc.chapters??[]).map(ch=>`
      <button type="button" class="scChapterCard" data-act="playScene:${esc(sc.id)}:${ch.timeRange[0]}">
        <div class="scChapHead">
          <span class="scActTag">${esc(ch.act)}</span>
          <span class="scTime">${ch.timeRange[0].toFixed(1)}s–${ch.timeRange[1].toFixed(1)}s</span>
        </div>
        <strong class="scChapTitle">${esc(ch.title)}</strong>
        <p class="scChapDesc">${esc(ch.summary)}</p>
        <div class="scBlockTags">${ch.blocks.map(b=>`<code>${esc(b.replace(/^blk-/,''))}</code>`).join('')}</div>
      </button>
    `).join('')

    return `
      <div class="scHeroCard">
        <div class="scPaletteStrip">${swatches}</div>
        <div class="scHeroBody">
          <div class="scMetaTop">
            <span class="scCat">${esc(sc.category)}</span>
            <span class="scStats">${sc.duration.toFixed(0)}s · ${sc.shotCount} Shots · ${(sc.chapters??[]).length} Acts</span>
          </div>
          <h3>${esc(sc.name)}</h3>
          <p class="scSub">${esc(sc.subtitle)}</p>
          <p class="scDesc">${esc(sc.description)}</p>
          <div class="scCastRow">
            <span class="scBadge scStageBadge">Stage: ${esc(sc.stage)}</span>
            ${actorPills}
          </div>
          <div class="scActions">
            <button type="button" class="action green" data-act="playScene:${esc(sc.id)}:0">Play Full 44s Scene</button>
            <button type="button" class="action" data-act="sceneTool:${esc(sc.id)}:nodes">Node Graph (N)</button>
            <button type="button" class="action" data-act="sceneTool:${esc(sc.id)}:nle">NLE Sequencer (T)</button>
            <button type="button" class="action" data-act="shareDoc">Copy #doc= Share URL</button>
            <button type="button" class="action" data-act="livePop">Live MCP</button>
          </div>
        </div>
      </div>
      <div class="scSectionHead">
        <strong>13-Act Choreography Breakdown</strong>
        <span>Click any Act to jump directly to its timestamp</span>
      </div>
      <div class="scChapterGrid">${chapters}</div>
    `
  }).join('')

  return `<div class="scCatalog">${cards}</div>`
}
