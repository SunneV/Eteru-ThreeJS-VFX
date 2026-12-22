import labels from '../../src/i18n/en/seedPlan.js'

// Aspects a form may declare: every label except the sentence templates.
export const english=Object.keys(labels).filter(key=>!['title','counts','versions'].includes(key))
