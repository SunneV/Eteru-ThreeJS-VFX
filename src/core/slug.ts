// Lower-case ASCII words joined by dashes: keys of presets and categories.
export const slug=text=>String(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/×/g,'x')
  .replace(/[’'`]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
