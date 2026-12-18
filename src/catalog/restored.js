import {searchOf} from '../core/registry.js'

// Reviewed hero examples. Each entry is addressable, including variants
// that normally live under a cluster card.
export const restoredIds=[24,351,151,4,717,433,656,803,1771,1981,2501,203,251,8,21,445,101,168,478,709,801,952,970,1861,2621,2645,280,607,804,805,807,820,822,833,839,850,1,44,1301,1357,1501,2301,2351,2451,419,537,710,942]
export const isRestored=e=>restoredIds.includes(e.id)
export const studyIds=[4767,4761,4773,4779]
export const isStudy=e=>!!searchOf(e).study
export const clipIndex=e=>({aureole:1,current:2,kiln:e.variant<6?3:4})[e.kind]
