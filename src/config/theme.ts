import appearance from './appearance.json';

const fonts = {
  system: 'var(--default-font)',
  serif: 'Georgia, "Songti TC", "Noto Serif TC", serif',
  mono: '"IBM Plex Mono", Menlo, "PingFang TC", monospace',
};
const keys = ['background', 'surface', 'text', 'muted', 'brand'] as const;
function variables(colors: typeof appearance.light) {
  return keys.filter((key) => /^#[0-9a-f]{6}$/i.test(colors[key])).map((key) => '--' + key + ':' + colors[key]).join(';');
}
const font = fonts[appearance.font as keyof typeof fonts] || fonts.system;
const light = variables(appearance.light);
const dark = variables(appearance.dark);
export const themeCss =
  'html:root{--font:' + font + '}' +
  'html:root:not([data-theme]),html:root[data-theme=system],html:root[data-theme=light]{' + light + '}' +
  'html:root[data-theme=dark]{' + dark + '}' +
  '@media(prefers-color-scheme:dark){html:root:not([data-theme]),html:root[data-theme=system]{' + dark + '}}';
export const defaultTheme = ['light', 'dark'].includes(appearance.defaultTheme) ? appearance.defaultTheme : 'system';
